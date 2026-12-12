#!/usr/bin/env python3
"""Share a single folder of videos with a phone on the same local network."""

import argparse
from html import escape
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from ipaddress import IPv4Address
from pathlib import Path
import re
import secrets
import socket
from threading import Event, Thread

MEDIA_TYPES = {".mp4": "video/mp4", ".webm": "video/webm"}
PRIVATE_NETWORKS = ("10.", "172.", "192.168.", "169.254.", "127.")
PAGE = """<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>Smart Watch Folder</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#11141c;color:#edf1fa;font:16px system-ui,sans-serif}
main{max-width:800px;margin:auto;padding:18px}
h1{font-size:clamp(20px,6vw,28px);margin:0 0 4px}
p{color:#aab6cd;margin:0 0 12px;overflow-wrap:anywhere}
video{display:block;width:100%;max-height:56dvh;min-height:100px;background:#05070d;border-radius:12px}
.controls{display:flex;gap:8px;justify-content:space-between;align-items:center;margin:10px 0 16px}
.controls p{margin:0}
input[type=search]{width:100%;padding:12px;color:inherit;background:#192130;border:1px solid #43506a;border-radius:9px;font:inherit}
button{min-height:42px;padding:6px 12px;border:1px solid #43506a;border-radius:9px;background:#192130;color:inherit;font:inherit;cursor:pointer}
button:disabled{opacity:.45;cursor:default}
ul{list-style:none;padding:0;display:grid;gap:4px}
li button{width:100%;text-align:left;overflow-wrap:anywhere}
li button[aria-current=true]{border-color:#9cb8ff;background:#263954}
</style>
<main>
  <h1>Smart Watch Folder</h1>
  <p>Sharing <strong>__FOLDER__</strong> · __COUNT__</p>
  <video id="player" playsinline controls preload="metadata"></video>
  <div class="controls"><p id="status" role="status">Choose a video.</p><button id="next" type="button" disabled>Next</button></div>
  <input id="search" type="search" aria-label="Search videos" placeholder="Search videos">
  <ul id="videos">__FILES__</ul>
  <p id="empty" hidden>No matching videos.</p>
</main>
<script>
const player = document.getElementById('player');
const status = document.getElementById('status');
const next = document.getElementById('next');
const search = document.getElementById('search');
const rows = [...document.querySelectorAll('#videos button')];
let current = -1;
function play(index) {
  const button = rows[index];
  if (!button) return;
  rows[current]?.removeAttribute('aria-current');
  current = index;
  button.setAttribute('aria-current', 'true');
  status.textContent = button.textContent;
  next.disabled = index + 1 >= rows.length;
  player.src = button.dataset.src;
  player.play().catch(() => {});
}
document.getElementById('videos').onclick = event => {
  const index = rows.indexOf(event.target.closest('button'));
  if (index >= 0) play(index);
};
next.onclick = () => play(current + 1);
player.onended = () => play(current + 1);
player.onerror = () => {
  status.textContent = 'This video could not play. Check that the computer is still sharing the folder and try a different file.';
};
search.oninput = () => {
  const query = search.value.trim().toLowerCase();
  let found = false;
  for (const button of rows) {
    button.parentElement.hidden = !button.textContent.toLowerCase().includes(query);
    if (!button.parentElement.hidden) found = true;
  }
  document.getElementById('empty').hidden = found;
};
</script>
</html>"""


def local_address(value):
    address = IPv4Address(value)
    parts = value.split(".")
    if not value.startswith(PRIVATE_NETWORKS) or (
        parts[0] == "172" and not 16 <= int(parts[1]) <= 31
    ):
        raise ValueError("Choose a private IPv4 address on this computer.")
    return str(address)


def default_address():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as conn:
        conn.connect(("192.0.2.1", 9))
        return local_address(conn.getsockname()[0])


def video_files(folder):
    return sorted(
        (
            path for path in folder.rglob("*")
            if path.suffix.lower() in MEDIA_TYPES and path.is_file()
            and path.resolve().is_relative_to(folder)
        ),
        key=lambda path: path.relative_to(folder).as_posix().casefold(),
    )


def byte_range(header, size):
    """Return an inclusive browser byte range or raise on an invalid request."""
    match = re.fullmatch(r"bytes=([0-9]*)-([0-9]*)", header)
    if not match or not any(match.groups()) or not size:
        raise ValueError
    first, last = match.groups()
    if first:
        start = int(first)
        end = min(int(last), size - 1) if last else size - 1
    else:
        start, end = max(0, size - int(last)), size - 1
    if not 0 <= start <= end < size:
        raise ValueError
    return start, end


def make_server(folder, host, port):
    folder = folder.resolve(strict=True)
    if not folder.is_dir():
        raise ValueError("Choose a folder.")
    files = video_files(folder)
    if not files:
        raise ValueError("Choose a folder with MP4 or WebM videos.")
    prefix = "/" + secrets.token_urlsafe(24) + "/"
    labels = []
    for index, path in enumerate(files):
        name = escape(path.relative_to(folder).as_posix())
        labels.append(f'<li><button type="button" data-src="video/{index}">{name}</button></li>')
    slots = {
        "__COUNT__": f"{len(files)} video{'s' if len(files) != 1 else ''}",
        "__FILES__": "".join(labels),
        "__FOLDER__": escape(folder.name),
    }
    page = re.sub(r"__(?:COUNT|FILES|FOLDER)__", lambda match: slots[match[0]], PAGE).encode()
    sharing = Event()
    sharing.set()

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def do_GET(self):
            self.serve(True)

        def do_HEAD(self):
            self.serve(False)

        def send_content(self, status, mimetype, size, range_header=None):
            self.send_response(status)
            self.send_header("Content-Type", mimetype)
            self.send_header("Content-Length", str(size))
            self.send_header("Cache-Control", "private, no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Content-Security-Policy", "default-src 'none'; media-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'")
            self.send_header("Accept-Ranges", "bytes")
            if range_header:
                self.send_header("Content-Range", range_header)
            self.end_headers()

        def serve(self, body):
            if not sharing.is_set():
                self.send_error(HTTPStatus.NOT_FOUND)
                return
            self.connection.settimeout(15)
            path = self.path.split("?", 1)[0]
            if path == prefix:
                self.send_content(HTTPStatus.OK, "text/html; charset=utf-8", len(page))
                if body:
                    self.wfile.write(page)
                return
            if not path.startswith(prefix):
                self.send_error(HTTPStatus.NOT_FOUND)
                return
            match = re.fullmatch(r"video/([0-9]{1,9})", path[len(prefix):])
            if not match or int(match[1]) >= len(files):
                self.send_error(HTTPStatus.NOT_FOUND)
                return
            original = files[int(match[1])]
            try:
                file = original.resolve(strict=True)
                if not file.is_relative_to(folder):
                    raise OSError
                with file.open("rb") as source:
                    size = source.seek(0, 2)
                    header = self.headers.get("Range")
                    mimetype = MEDIA_TYPES[original.suffix.lower()]
                    if header is None:
                        start, length = 0, size
                        self.send_content(HTTPStatus.OK, mimetype, length)
                    else:
                        try:
                            start, end = byte_range(header, size)
                        except ValueError:
                            self.send_content(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE,
                                              "text/plain", 0, f"bytes */{size}")
                            return
                        length = end - start + 1
                        self.send_content(HTTPStatus.PARTIAL_CONTENT, mimetype, length,
                                          f"bytes {start}-{end}/{size}")
                    if body:
                        source.seek(start)
                        while length and sharing.is_set():
                            data = source.read(min(length, 256 * 1024))
                            if not data:
                                break
                            self.wfile.write(data)
                            length -= len(data)
            except (BrokenPipeError, ConnectionResetError, TimeoutError):
                pass
            except OSError:
                self.send_error(HTTPStatus.NOT_FOUND)

    server = ThreadingHTTPServer((host, port), Handler)
    server.sharing = sharing
    return server, f"http://{host}:{server.server_port}{prefix}"


def run_window(host, port):
    import tkinter as tk
    from tkinter import filedialog, messagebox, ttk

    window = tk.Tk()
    window.title("LockInLah · Watch on your phone")
    window.columnconfigure(0, weight=1)
    controls = ttk.Frame(window, padding=16)
    controls.grid(sticky="ew")
    controls.columnconfigure(0, weight=1)
    ttk.Label(controls, text="Watch on your phone", font=("TkDefaultFont", 15, "bold")).grid(sticky="w")
    ttk.Label(controls, wraplength=435, text="Choose a video folder, then open the private link on your phone while both devices are on the same Wi-Fi.").grid(sticky="w", pady=(6, 12))
    link = tk.StringVar()
    ttk.Entry(controls, textvariable=link, state="readonly", width=55).grid(sticky="ew", pady=(8, 0))
    message = tk.StringVar(value="No folder is shared.")
    ttk.Label(controls, textvariable=message, wraplength=435).grid(sticky="w", pady=(6, 0))
    server = None

    def stop():
        nonlocal server
        if server:
            server.sharing.clear()
            server.shutdown()
            server.server_close()
            server = None
        link.set("")
        message.set("No folder is shared.")
        copy.state(["disabled"])
        stop_button.state(["disabled"])

    def choose():
        nonlocal server
        chosen = filedialog.askdirectory(title="Choose a folder to share", mustexist=True)
        if not chosen:
            return
        if server:
            stop()
        try:
            folder = Path(chosen)
            server, url = make_server(folder, host or default_address(), port)
        except (OSError, ValueError) as error:
            messagebox.showerror("Could not share folder", str(error))
            return
        Thread(target=server.serve_forever, daemon=True).start()
        link.set(url)
        message.set(f"Sharing {folder.name}. Keep this window open while watching.")
        copy.state(["!disabled"])
        stop_button.state(["!disabled"])

    def copy_link():
        window.clipboard_clear()
        window.clipboard_append(link.get())
        message.set("Link copied. Open it on your phone.")

    buttons = ttk.Frame(controls)
    buttons.grid(sticky="w", pady=(8, 0))
    ttk.Button(buttons, text="Choose folder", command=choose).pack(side="left")
    copy = ttk.Button(buttons, text="Copy link", command=copy_link)
    copy.pack(side="left", padx=6)
    stop_button = ttk.Button(buttons, text="Stop sharing", command=stop)
    stop_button.pack(side="left")
    copy.state(["disabled"])
    stop_button.state(["disabled"])
    window.protocol("WM_DELETE_WINDOW", lambda: (stop(), window.destroy()))
    window.mainloop()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", nargs="?", type=Path, help="Share this folder without opening the desktop chooser.")
    parser.add_argument("--host", help="Private IPv4 address to bind, such as 192.168.1.10.")
    parser.add_argument("--port", default=8764, type=int)
    args = parser.parse_args()
    try:
        host = local_address(args.host) if args.host else None
        if not args.folder:
            run_window(host, args.port)
            return
        server, url = make_server(args.folder, host or default_address(), args.port)
    except (OSError, ValueError, ImportError) as error:
        parser.exit(1, f"{error}\n")
    with server:
        print(f"Open this private link on your phone:\n{url}\nKeep this window open. Press Ctrl+C to stop.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
