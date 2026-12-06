"""Share the active Windows media session with Revision Quiz over loopback.

GET  /now-playing  -> {"track": {...} | null}
POST /control      -> body {"action": "toggle" | "next" | "previous"} or {"action": "seek", "position": seconds}
Only the Revision Quiz site (checked by Origin and Host) can use it, so no connection code is needed.
"""

import asyncio
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import socket
import sys
from threading import Thread


PORT = 8767
VERSION = 4
ORIGINS = frozenset({
    "https://hub234jq.github.io",
    "http://localhost:8765",
    "http://127.0.0.1:8765",
})
APP_NAMES = {
    "spotify": "Spotify",
    "chrome": "Chrome",
    "msedge": "Edge",
    "firefox": "Firefox",
    "zunemusic": "Media Player",
    "microsoft.media": "Media Player",
    "applemusic": "Apple Music",
    "itunes": "iTunes",
    "vlc": "VLC",
    "youtube": "YouTube Music",
}


def app_name(app_id):
    low = (app_id or "").lower()
    for key, name in APP_NAMES.items():
        if key in low:
            return name
    return ""


class LocalServer(ThreadingHTTPServer):
    """Loopback only, and no other program may share or take over the port."""
    allow_reuse_address = False
    daemon_threads = True

    def server_bind(self):
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


def handler_for(snapshot, control):
    class Handler(BaseHTTPRequestHandler):
        timeout = 5  # drop slow or stuck connections

        def log_message(self, *_args):
            pass

        def allowed(self):
            origin = self.headers.get("Origin")
            host = self.headers.get("Host")
            return origin in ORIGINS and host == f"127.0.0.1:{self.server.server_port}"

        def reply(self, status, data=None):
            self.send_response(status)
            if self.allowed():
                self.send_header("Access-Control-Allow-Origin", self.headers["Origin"])
                self.send_header("Vary", "Origin")
            self.send_header("Cache-Control", "no-store")
            if status == 204:
                self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
                self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type")
                self.send_header("Access-Control-Allow-Private-Network", "true")
            if data is not None:
                payload = json.dumps(data).encode("utf-8")
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            if data is not None:
                self.wfile.write(payload)

        def do_OPTIONS(self):
            method = self.headers.get("Access-Control-Request-Method")
            permitted = self.allowed() and (
                (self.path == "/now-playing" and method == "GET") or (self.path == "/control" and method == "POST"))
            self.reply(204 if permitted else 403)

        def do_GET(self):
            if self.path != "/now-playing" or not self.allowed():
                self.reply(403)
                return
            self.reply(200, snapshot())

        def do_POST(self):
            if self.path != "/control" or not self.allowed():
                self.reply(403)
                return
            try:
                length = min(int(self.headers.get("Content-Length", "0")), 200)
                body = json.loads(self.rfile.read(length) or b"{}")
                action = body.get("action")
                position = body.get("position")
            except (ValueError, AttributeError):
                action, position = None, None
            if action == "seek":
                if isinstance(position, bool) or not isinstance(position, (int, float)) or not 0 <= position <= 86400:
                    self.reply(400, {"ok": False})
                    return
            elif action not in {"toggle", "next", "previous"}:
                self.reply(400, {"ok": False})
                return
            self.reply(200, {"ok": bool(control(action, position))})

    return Handler


def seconds(value):
    try:
        return max(0.0, value.total_seconds())
    except AttributeError:
        return 0.0


def timeline(session, playing):
    """Position and length in seconds; the position is moved on by the time since Windows last updated it."""
    try:
        line = session.get_timeline_properties()
        duration = seconds(line.end_time) - seconds(line.start_time)
        position = seconds(line.position) - seconds(line.start_time)
        if playing:
            updated = line.last_updated_time
            if updated is not None and updated.year > 1601:
                position += max(0.0, (datetime.now(timezone.utc) - updated).total_seconds())
        if duration <= 0:
            return 0.0, 0.0
        return round(min(position, duration), 1), round(duration, 1)
    except (OSError, RuntimeError, AttributeError, TypeError, ValueError):
        return 0.0, 0.0


async def read_track(manager):
    current = manager.get_current_session()
    sessions = [current] if current is not None else []
    sessions.extend(manager.get_sessions())
    paused = None
    for session in sessions:
        info = session.get_playback_info()
        status = info.playback_status.name.lower()
        if status not in {"playing", "paused"} or (status == "paused" and paused is not None):
            continue
        item = await asyncio.wait_for(session.try_get_media_properties_async(), timeout=2)
        title = (item.title or "").strip() if item is not None else ""
        if not title:
            continue
        playing = status == "playing"
        position, duration = timeline(session, playing)
        controls = info.controls
        track = {
            "title": title[:250],
            "artist": (item.artist or "").strip()[:250],
            "album": (item.album_title or "").strip()[:250],
            "app": app_name(session.source_app_user_model_id),
            "playing": playing,
            "position": position,
            "duration": duration,
            "canNext": bool(controls.is_next_enabled),
            "canPrevious": bool(controls.is_previous_enabled),
            "canToggle": bool(controls.is_play_pause_toggle_enabled or controls.is_play_enabled or controls.is_pause_enabled),
            "canSeek": bool(controls.is_playback_position_enabled),
        }
        if playing:
            return track, session
        paused = (track, session)
    return paused or (None, None)


async def main():
    from winrt.windows.media.control import GlobalSystemMediaTransportControlsSessionManager

    loop = asyncio.get_running_loop()
    manager = await GlobalSystemMediaTransportControlsSessionManager.request_async()
    state = {"snapshot": {"track": None, "version": VERSION}, "session": None}

    async def run_control(action, position=None):
        session = state["session"] or manager.get_current_session()
        if session is None:
            return False
        if action == "toggle":
            return await session.try_toggle_play_pause_async()
        if action == "next":
            return await session.try_skip_next_async()
        if action == "seek":
            return await session.try_change_playback_position_async(int(position * 10_000_000))
        return await session.try_skip_previous_async()

    def control(action, position=None):
        try:
            return asyncio.run_coroutine_threadsafe(run_control(action, position), loop).result(timeout=4)
        except Exception:  # the media app refused or is closing
            return False

    with LocalServer(("127.0.0.1", PORT), handler_for(lambda: state["snapshot"], control)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        print("Revision Quiz music helper is running.", flush=True)
        print("Open Music in Revision Quiz on this laptop. Keep this window open (you can minimise it).", flush=True)
        try:
            while True:
                try:
                    track, session = await read_track(manager)
                    state["session"] = session
                    state["snapshot"] = {"track": track, "version": VERSION}
                except (OSError, RuntimeError, asyncio.TimeoutError):
                    state["snapshot"] = {"track": None, "unavailable": True, "version": VERSION}
                await asyncio.sleep(1)
        finally:
            server.shutdown()


def stop(message):
    print(message, flush=True)
    if getattr(sys, "frozen", False):  # the .exe closes its window at once, so wait
        input("Press Enter to close.")
    sys.exit(1)


if __name__ == "__main__":
    if sys.platform != "win32":
        stop("Run this helper on the Windows laptop playing your music.")
    try:
        asyncio.run(main())
    except ModuleNotFoundError:
        stop("Install Windows media support: py -m pip install winrt-Windows.Foundation winrt-Windows.Media.Control")
    except OSError as error:
        if getattr(error, "winerror", None) == 10048 or error.errno in (98, 10048):
            stop("The music helper is already running. You can close this window.")
        stop(str(error))
    except KeyboardInterrupt:
        pass
