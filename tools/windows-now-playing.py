"""Share the active Windows media session with LockInLah over loopback.

GET  /now-playing  -> {"track": {...} | null}
GET  /thumbnail    -> the current song's cover image (PNG or JPEG)
POST /control      -> body {"action": "toggle" | "next" | "previous"} or {"action": "seek", "position": seconds}
Only the LockInLah site (checked by Origin and Host) can use it, so no connection code is needed.
"""

import asyncio
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import hashlib
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
from threading import Event, Thread


PORT = int(os.environ.get("RQ_MUSIC_PORT", "8767"))
VERSION = 5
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


def handler_for(snapshot, control, thumbnail):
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
                (self.path.split("?", 1)[0] in ("/now-playing", "/thumbnail") and method == "GET") or (self.path == "/control" and method == "POST"))
            self.reply(204 if permitted else 403)

        def do_GET(self):
            path = self.path.split("?", 1)[0]
            if path not in ("/now-playing", "/thumbnail") or not self.allowed():
                self.reply(403)
                return
            if path == "/now-playing":
                self.reply(200, snapshot())
                return
            image = thumbnail()
            if not image:
                self.reply(404)
                return
            data, kind = image
            self.send_response(200)
            self.send_header("Access-Control-Allow-Origin", self.headers["Origin"])
            self.send_header("Vary", "Origin")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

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
            if action == "autostart":
                val = body.get("enable")
                state = autostart(bool(val)) if isinstance(val, bool) else autostart()
                self.reply(200, {"ok": True, "autostart": state})
                return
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
            return track, session, item
        paused = (track, session, item)
    return paused or (None, None, None)


async def read_thumbnail(item):
    """The cover image Windows has for this song, as (bytes, content type), or None."""
    from winrt.windows.storage.streams import DataReader
    ref = getattr(item, "thumbnail", None)
    if ref is None:
        return None
    stream = await asyncio.wait_for(ref.open_read_async(), timeout=2)
    size = min(int(stream.size), 3_000_000)
    kind = stream.content_type if stream.content_type in ("image/png", "image/jpeg", "image/webp") else "image/png"
    reader = DataReader(stream.get_input_stream_at(0))
    count = await asyncio.wait_for(reader.load_async(size), timeout=2)
    data = bytes(memoryview(reader.read_buffer(count)))
    return (data, kind) if data else None


async def main():
    from winrt.windows.media.control import GlobalSystemMediaTransportControlsSessionManager

    loop = asyncio.get_running_loop()
    manager = await GlobalSystemMediaTransportControlsSessionManager.request_async()
    state = {"snapshot": {"track": None, "version": VERSION}, "session": None, "thumb": None, "thumb_for": None, "tries": 0}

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

    with LocalServer(("127.0.0.1", PORT), handler_for(lambda: state["snapshot"], control, lambda: state["thumb"])) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        say("LockInLah music helper is running.")
        say("Open Music in LockInLah on this laptop. Keep this window open (you can minimise it).")
        try:
            while not QUIT.is_set():
                try:
                    track, session, item = await read_track(manager)
                    state["session"] = session
                    key = (track["title"], track["artist"], track["app"]) if track else None
                    if key != state["thumb_for"] or (track and state["thumb"] is None and state["tries"] < 5):
                        state["tries"] = 0 if key != state["thumb_for"] else state["tries"] + 1
                        state["thumb_for"] = key
                        try:
                            state["thumb"] = await read_thumbnail(item) if item is not None else None
                        except Exception:  # no cover or the app refused
                            state["thumb"] = None
                    if track and state["thumb"]:
                        track["thumb"] = hashlib.sha1(state["thumb"][0]).hexdigest()[:12]
                    state["snapshot"] = {"track": track, "version": VERSION}
                except (OSError, RuntimeError, asyncio.TimeoutError):
                    state["snapshot"] = {"track": None, "unavailable": True, "version": VERSION}
                await asyncio.sleep(1)
        finally:
            server.shutdown()


# ---------- the .exe: runs hidden with a tray icon and can start with Windows ----------
APP = "LockInLah music helper"
FROZEN = getattr(sys, "frozen", False)
QUIT = Event()
RUN_KEY = r"Software\Microsoft\Windows\CurrentVersion\Run"
RUN_NAME = "RevisionQuizMusic"
HOME = Path(os.environ.get("LOCALAPPDATA", str(Path.home()))) / "RevisionQuiz"
# Keep the existing install and startup entry so upgrades replace older copies.
INSTALLED = HOME / "RevisionQuiz-Music.exe"
ASSETS = Path(sys._MEIPASS) if FROZEN else Path(__file__).resolve().parents[1]
TRAY_ICON = ASSETS / "icons" / "icon-64.png"


def say(message):
    if sys.stdout:
        print(message, flush=True)


def box(message, buttons=0x40):
    """Windows message box. 0x40 = info, 0x30 = warning, 0x24 = Yes/No question. Returns 6 for Yes."""
    if not FROZEN:
        say(message)
        return 0
    import ctypes
    return ctypes.windll.user32.MessageBoxW(None, message, APP, buttons | 0x10000)


def autostart(enable=None):
    """Read, or turn on/off, starting with Windows (current user only, no admin)."""
    import winreg
    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, RUN_KEY, 0, winreg.KEY_READ | winreg.KEY_SET_VALUE) as key:
        if enable is True:
            winreg.SetValueEx(key, RUN_NAME, 0, winreg.REG_SZ, f'"{INSTALLED}"')
        elif enable is False:
            try:
                winreg.DeleteValue(key, RUN_NAME)
            except FileNotFoundError:
                pass
        try:
            winreg.QueryValueEx(key, RUN_NAME)
            return True
        except FileNotFoundError:
            return False


def port_busy():
    with socket.socket() as probe:
        probe.settimeout(0.5)
        return probe.connect_ex(("127.0.0.1", PORT)) == 0


def install():
    """Copy the downloaded .exe to its own folder and run it from there. Returns True if this copy should exit."""
    here = Path(sys.executable).resolve()
    if here == INSTALLED.resolve():
        return False
    HOME.mkdir(parents=True, exist_ok=True)
    first = not INSTALLED.exists()
    try:
        shutil.copy2(here, INSTALLED)
    except OSError:
        return False  # cannot copy (in use): just run from here
    if (first or not autostart()) and box("Installed. Start the music helper automatically when Windows starts?\n\n"
                     "You can change this later from the LockInLah icon near the clock.", 0x24) == 6:
        autostart(True)
    elif autostart():
        autostart(True)  # keep the startup entry pointing at the new copy
    subprocess.Popen([str(INSTALLED)], close_fds=True, creationflags=0x00000008)  # DETACHED_PROCESS
    return True


def tray():
    try:
        import pystray
        from PIL import Image

        with Image.open(TRAY_ICON) as icon_file:
            img = icon_file.convert("RGBA")
    except (ImportError, OSError):
        return None

    def toggle_start(icon, _item):
        autostart(not autostart())

    def quit_app(icon, _item):
        QUIT.set()
        icon.stop()

    menu = pystray.Menu(
        pystray.MenuItem(APP + " is running", None, enabled=False),
        pystray.MenuItem("Start with Windows", toggle_start, checked=lambda _item: autostart()),
        pystray.MenuItem("Quit", quit_app),
    )
    icon = pystray.Icon(RUN_NAME, img, APP, menu)
    icon.run_detached()
    return icon


if __name__ == "__main__":
    if sys.platform != "win32":
        sys.exit("Run this helper on the Windows laptop playing your music.")
    if port_busy():
        box("The music helper is already running. Look for the LockInLah icon near the clock.\n\n"
            "To update it, right-click that icon, choose Quit, then open the new file again.")
        sys.exit(0)
    if FROZEN and install():
        sys.exit(0)
    icon = tray() if FROZEN else None
    try:
        asyncio.run(main())
    except ModuleNotFoundError:
        box("Install Windows media support: py -m pip install winrt-Windows.Foundation winrt-Windows.Media.Control winrt-Windows.Storage.Streams", 0x30)
    except OSError as error:
        box(str(error), 0x30)
    except KeyboardInterrupt:
        pass
    finally:
        if icon:
            icon.stop()
