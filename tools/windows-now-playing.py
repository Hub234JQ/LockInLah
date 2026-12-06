"""Share the active Windows media session with Revision Quiz over loopback."""

import asyncio
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import secrets
import sys
from threading import Thread


PORT = 8767
ORIGINS = frozenset({
    "https://hub234jq.github.io",
    "http://localhost:8765",
    "http://127.0.0.1:8765",
})


def connection_code():
    folder = Path(os.environ.get("LOCALAPPDATA", str(Path.home()))) / "RevisionQuiz"
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / "now-playing.key"
    try:
        with path.open("x", encoding="ascii") as file:
            file.write(secrets.token_urlsafe(24))
    except FileExistsError:
        pass
    code = path.read_text(encoding="ascii").strip()
    if not re.fullmatch(r"[A-Za-z0-9_-]{32}", code):
        raise ValueError(f"Invalid connection code in {path}. Close the helper and rename that file to reset it.")
    return code


def handler_for(code, snapshot):
    class Handler(BaseHTTPRequestHandler):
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
                self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
                self.send_header("Access-Control-Allow-Headers", "Authorization")
                self.send_header("Access-Control-Allow-Private-Network", "true")
            if data is not None:
                payload = json.dumps(data).encode("utf-8")
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            if data is not None:
                self.wfile.write(payload)

        def do_OPTIONS(self):
            permitted = (self.path == "/now-playing" and self.allowed()
                         and self.headers.get("Access-Control-Request-Method") == "GET")
            self.reply(204 if permitted else 403)

        def do_GET(self):
            if self.path != "/now-playing" or not self.allowed():
                self.reply(403)
                return
            auth = self.headers.get("Authorization", "")
            if not secrets.compare_digest(auth.encode(), f"Bearer {code}".encode()):
                self.reply(401)
                return
            self.reply(200, snapshot())

    return Handler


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
        track = {"title": title[:250], "artist": (item.artist or "").strip()[:250], "playing": status == "playing"}
        if track["playing"]:
            return track
        paused = track
    return paused


async def main():
    from winrt.windows.media.control import GlobalSystemMediaTransportControlsSessionManager

    manager = await GlobalSystemMediaTransportControlsSessionManager.request_async()
    latest = {"track": None}
    code = connection_code()
    with ThreadingHTTPServer(("127.0.0.1", PORT), handler_for(code, lambda: latest)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        print("Windows now playing is ready. Keep this window open.", flush=True)
        print(f"In Revision Quiz, open Music and enter this connection code: {code}", flush=True)
        try:
            while True:
                try:
                    latest = {"track": await read_track(manager)}
                except (OSError, RuntimeError, asyncio.TimeoutError):
                    latest = {"track": None, "unavailable": True}
                await asyncio.sleep(2)
        finally:
            server.shutdown()


if __name__ == "__main__":
    if sys.platform != "win32":
        sys.exit("Run this companion on the Windows laptop playing your music.")
    try:
        asyncio.run(main())
    except ModuleNotFoundError:
        sys.exit("Install Windows media support: py -m pip install winrt-Windows.Foundation winrt-Windows.Media.Control")
    except (OSError, ValueError) as error:
        sys.exit(str(error))
    except KeyboardInterrupt:
        pass
