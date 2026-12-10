"""Local Anime Watch download helper."""

import argparse
import json
import secrets
import shutil
import subprocess
import sys
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


PAGE = """<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LockInLah Video Downloader</title>
<style>
  :root {color-scheme:dark;font:16px system-ui;background:#101521;color:#e9f0ff}
  main {max-width:38rem;margin:8vh auto;padding:0 1rem}
  h1 {font-size:1.65rem;margin-bottom:1.25rem}
  form {display:grid;gap:.85rem}
  input,button {font:inherit;border-radius:.65rem;padding:.7rem .85rem}
  input {min-width:0;border:1px solid #4c5870;background:#1b2333;color:inherit}
  button {justify-self:start;border:0;background:#bad1ff;color:#17263f;font-weight:650}
  button:disabled {opacity:.5}
  p {line-height:1.5;overflow-wrap:anywhere}
  #hint {color:#aab8d1}
</style>
<main>
  <h1>Video downloader</h1>
  <form id="download">
    <label for="url">Video page or direct media URL</label>
    <input type="url" id="url" maxlength="4096" placeholder="https://…" required>
    <button type="submit" disabled>Download video</button>
  </form>
  <p id="hint">Downloads one video at a time. Paste an individual episode or video link to choose which one.</p>
  <p id="status" role="status"></p>
</main>
<script nonce="__NONCE__">
const form = document.getElementById('download');
const input = document.getElementById('url');
const button = form.querySelector('button');
const status = document.getElementById('status');
input.value = new URLSearchParams(location.hash.slice(1)).get('url') || '';
if (location.hash) history.replaceState(null, '', location.pathname);

function show(job) {
  button.disabled = job.state === 'downloading';
  status.textContent = job.message;
}

async function jobStatus() {
  const response = await fetch('/job', {cache:'no-store'});
  if (!response.ok) throw new Error('Could not read download status.');
  const job = await response.json();
  show(job);
  if (job.state === 'downloading') window.setTimeout(refresh, 1000);
}

async function refresh() {
  try {
    await jobStatus();
  } catch (error) {
    button.disabled = false;
    status.textContent = error.message;
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  button.disabled = true;
  status.textContent = 'Starting download…';
  try {
    const response = await fetch('/job', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({url:input.value.trim()})
    });
    const job = await response.json();
    if (!response.ok && response.status !== 409) throw new Error(job.message);
    show(job);
    if (job.state === 'downloading') window.setTimeout(refresh, 1000);
  } catch (error) {
    button.disabled = false;
    status.textContent = error.message || 'Could not start the download.';
  }
});
refresh();
</script>
</html>"""


def valid_url(value):
    if not isinstance(value, str) or not 0 < len(value) <= 4096:
        return False
    if any(character.isspace() or ord(character) < 32 for character in value):
        return False
    try:
        url = urlsplit(value)
        return url.scheme in ('http', 'https') and bool(url.hostname) and url.username is None and url.password is None
    except ValueError:
        return False


class Downloads:
    def __init__(self, output):
        self.output = output
        self.lock = threading.Lock()
        self.job = {'state': 'idle', 'message': f'Files save to {output}.'}

    def status(self):
        with self.lock:
            return self.job.copy()

    def start(self, url):
        with self.lock:
            if self.job['state'] == 'downloading':
                return False
            self.job = {'state': 'downloading', 'message': 'Finding the video…'}
        threading.Thread(target=self.run, args=(url,), daemon=True).start()
        return True

    def update(self, state, message):
        with self.lock:
            self.job = {'state': state, 'message': message}

    def run(self, url):
        args = [
            sys.executable, '-I', '-m', 'yt_dlp',
            '--ignore-config', '--no-playlist', '--playlist-items', '1',
            '--no-simulate', '--progress', '--newline',
            '--progress-template', 'download:progress:%(progress._percent_str)s',
            '--print', 'after_move:file:%(filepath)s',
            '--socket-timeout', '20', '--retries', '3', '--fragment-retries', '3',
            '--paths', str(self.output), '--output', '%(title).120B [%(id).60B].%(ext)s',
        ]
        if shutil.which('node'):
            args.extend(['--js-runtimes', 'node'])
        if not shutil.which('ffmpeg'):
            args.extend(['--format', 'b'])
        error = 'The source did not return a downloadable video.'
        filename = ''
        try:
            with subprocess.Popen(
                args + ['--', url], stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                text=True, encoding='utf-8', errors='replace',
            ) as process:
                for line in process.stdout:
                    line = line.strip()
                    if line.startswith('progress:'):
                        self.update('downloading', f'Downloading {line.removeprefix("progress:").strip()}')
                    elif line.startswith('file:'):
                        filename = line.removeprefix('file:')
                    elif line.startswith('ERROR:'):
                        error = line.removeprefix('ERROR:').strip()[:500]
                code = process.wait()
        except OSError as exc:
            self.update('error', f'Could not run the download helper. {exc}')
            return
        if code == 0 and filename:
            self.update('done', f'Saved to {filename}')
        else:
            self.update('error', error)


class Handler(BaseHTTPRequestHandler):
    def send_body(self, status, content_type, body, policy="default-src 'none'"):
        self.send_response(status)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        self.send_header('Content-Security-Policy', policy + "; frame-ancestors 'none'; base-uri 'none'")
        self.end_headers()
        self.wfile.write(body)

    def send_json(self, status, payload):
        self.send_body(status, 'application/json; charset=utf-8', json.dumps(payload).encode())

    def do_GET(self):
        if self.headers.get('Host') != self.server.authority:
            return self.send_json(403, {'message': 'Open the downloader at its local address.'})
        if self.path == '/job':
            return self.send_json(200, self.server.downloads.status())
        if self.path != '/':
            return self.send_json(404, {'message': 'Page not found.'})
        nonce = secrets.token_urlsafe(24)
        self.send_body(
            200, 'text/html; charset=utf-8', PAGE.replace('__NONCE__', nonce).encode(),
            f"default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-{nonce}'; connect-src 'self'; form-action 'self'",
        )

    def do_POST(self):
        if (self.headers.get('Host') != self.server.authority
                or self.headers.get('Origin') != self.server.origin):
            return self.send_json(403, {'message': 'Start downloads from the local downloader page.'})
        if self.path != '/job':
            return self.send_json(404, {'message': 'Page not found.'})
        if self.headers.get_content_type() != 'application/json':
            return self.send_json(415, {'message': 'Expected a JSON request.'})
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= 32768:
                raise ValueError
            payload = json.loads(self.rfile.read(length))
            url = payload.get('url') if isinstance(payload, dict) else None
        except (UnicodeError, ValueError):
            url = None
        if not valid_url(url):
            return self.send_json(400, {'message': 'Enter a valid HTTP or HTTPS URL without login credentials.'})
        started = self.server.downloads.start(url)
        self.send_json(202 if started else 409, self.server.downloads.status())

    def log_message(self, format, *args):
        pass


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--open', action='store_true', help='Open the downloader in the default browser')
    parser.add_argument('--port', type=int, default=8766)
    parser.add_argument('--output', type=Path, default=Path.home() / 'Downloads' / 'LockInLah')
    options = parser.parse_args()
    options.output.mkdir(parents=True, exist_ok=True)
    with ThreadingHTTPServer(('127.0.0.1', options.port), Handler) as server:
        server.authority = f'127.0.0.1:{server.server_port}'
        server.origin = 'http://' + server.authority
        server.downloads = Downloads(options.output.resolve())
        print(f'LockInLah video downloader: {server.origin} (Ctrl+C to stop)', flush=True)
        if options.open:
            webbrowser.open(server.origin)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
