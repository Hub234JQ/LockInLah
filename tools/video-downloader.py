"""Local Anime Watch download helper."""

import argparse
import json
import re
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
  input,button,select {font:inherit;border-radius:.65rem;padding:.7rem .85rem}
  input,select {min-width:0;border:1px solid #4c5870;background:#1b2333;color:inherit}
  button {justify-self:start;border:0;background:#bad1ff;color:#17263f;font-weight:650}
  button:disabled {opacity:.5}
  p {line-height:1.5;overflow-wrap:anywhere}
  #hint {color:#aab8d1}
  a {color:#bad1ff}
  [hidden] {display:none}
</style>
<main>
  <h1>Video downloader</h1>
  <form id="download">
    <label for="url">Video page or direct media URL</label>
    <input type="url" id="url" maxlength="4096" placeholder="https://…" required>
    <button type="submit" id="find" disabled>Find video</button>
    <label for="quality" id="quality-label" hidden>Download quality</label>
    <select id="quality" hidden></select>
    <button type="button" id="save" hidden>Download video</button>
  </form>
  <p id="hint">Paste an individual episode or video link. Available quality depends on the source.</p>
  <p id="status" role="status"></p>
  <p id="details" hidden></p>
  <p id="fallback" hidden>
    <a id="source" target="_blank" rel="noopener noreferrer">Open the video page in Chrome</a>,
    press Play and use the LockInLah Video Finder extension.
    <a href="https://github.com/Hub234JQ/LockInLah#chrome-video-finder" target="_blank" rel="noopener noreferrer">Extension setup</a>
  </p>
</main>
<script nonce="__NONCE__">
const form = document.getElementById('download');
const input = document.getElementById('url');
const find = document.getElementById('find');
const save = document.getElementById('save');
const quality = document.getElementById('quality');
const qualityLabel = document.getElementById('quality-label');
const status = document.getElementById('status');
const details = document.getElementById('details');
const fallback = document.getElementById('fallback');
const source = document.getElementById('source');
let checkedUrl = '';
input.value = new URLSearchParams(location.hash.slice(1)).get('url') || '';
if (location.hash) history.replaceState(null, '', location.pathname);

function setBusy(busy) {
  find.disabled = input.disabled = save.disabled = quality.disabled = busy;
}

function resetFormats() {
  checkedUrl = '';
  quality.hidden = qualityLabel.hidden = save.hidden = fallback.hidden = details.hidden = true;
}

function describe(info) {
  const fields = [];
  if (info.width && info.height) fields.push(info.width + ' × ' + info.height);
  if (Number.isFinite(info.duration) && info.duration >= 0) {
    const seconds = Math.round(info.duration);
    fields.push(Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0'));
  }
  if (typeof info.audio === 'boolean') fields.push(info.audio ? 'Audio present' : 'No audio track');
  return fields.join(' · ');
}

function show(job) {
  setBusy(job.state === 'downloading');
  status.textContent = job.message;
  details.textContent = job.info ? describe(job.info) : '';
  details.hidden = !details.textContent;
}

async function refresh() {
  try {
    const response = await fetch('/job', {cache:'no-store'});
    if (!response.ok) throw new Error('Could not read download status.');
    const job = await response.json();
    show(job);
    if (job.state === 'downloading') window.setTimeout(refresh, 1000);
  } catch (error) {
    setBusy(false);
    status.textContent = error.message;
  }
}

async function post(path, payload) {
  const response = await fetch(path, {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify(payload)
  });
  const data = await response.json();
  if (!response.ok && !(path === '/job' && response.status === 409)) {
    const error = new Error(data.message);
    error.unsupported = data.unsupported === true;
    throw error;
  }
  return data;
}

input.addEventListener('input', resetFormats);
form.addEventListener('submit', async event => {
  event.preventDefault();
  resetFormats();
  setBusy(true);
  const url = input.value.trim();
  status.textContent = 'Checking available video formats…';
  try {
    const result = await post('/probe', {url});
    checkedUrl = url;
    quality.replaceChildren(...result.heights.map(height => new Option(height + 'p', height)));
    if (!result.heights.length) quality.add(new Option('Source quality', ''));
    quality.hidden = qualityLabel.hidden = save.hidden = false;
    status.textContent = [result.title, describe(result)].filter(Boolean).join(' · ');
  } catch (error) {
    status.textContent = error.message || 'Could not find the video.';
    if (error.unsupported) {
      source.href = url;
      fallback.hidden = false;
    }
  } finally {
    setBusy(false);
  }
});

save.addEventListener('click', async () => {
  if (!checkedUrl || checkedUrl !== input.value.trim()) return;
  setBusy(true);
  status.textContent = 'Starting download…';
  details.hidden = true;
  try {
    const job = await post('/job', {url:checkedUrl, height:quality.value ? Number(quality.value) : null});
    show(job);
    if (job.state === 'downloading') window.setTimeout(refresh, 1000);
  } catch (error) {
    setBusy(false);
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


class VideoProbeError(Exception):
    def __init__(self, message, *, unsupported=False):
        super().__init__(message)
        self.unsupported = unsupported


def positive_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and 0 < value < float('inf')


def error_text(text, default):
    errors = [line[7:].strip() for line in text.splitlines() if line.startswith('ERROR: ')]
    return re.sub(r'https?://\S+', '[video URL]', errors[-1], flags=re.IGNORECASE)[:500] if errors else default


def extractor_args():
    args = [
        sys.executable, '-I', '-m', 'yt_dlp',
        '--ignore-config', '--no-playlist', '--playlist-items', '1',
        '--socket-timeout', '20', '--retries', '3', '--fragment-retries', '3',
    ]
    if shutil.which('node'):
        args.extend(['--js-runtimes', 'node'])
    return args


def probe_video(url):
    try:
        result = subprocess.run(
            extractor_args() + ['--skip-download', '--dump-json', '--', url],
            capture_output=True, encoding='utf-8', errors='replace', timeout=55,
        )
    except subprocess.TimeoutExpired as exc:
        raise VideoProbeError('The video source took too long to respond.') from exc
    except OSError as exc:
        raise VideoProbeError('Could not run the video extractor.') from exc
    if result.returncode:
        message = error_text(result.stderr, 'The source did not return a downloadable video.')
        if 'unsupported url' in message.lower():
            raise VideoProbeError('The downloader could not find a video on this page.', unsupported=True)
        raise VideoProbeError(message)
    try:
        info = json.loads(result.stdout.strip().splitlines()[0])
    except (ValueError, IndexError) as exc:
        raise VideoProbeError('Could not read the video formats.') from exc
    formats = [f for f in info.get('formats', [info]) if not f.get('has_drm')]
    videos = [f for f in formats if f.get('vcodec') != 'none' and f.get('ext') != 'mhtml']
    if not videos:
        raise VideoProbeError('No downloadable video format was found.')
    can_merge = bool(shutil.which('ffmpeg'))
    if not can_merge:
        videos = [f for f in videos if f.get('acodec') != 'none']
        if not videos:
            raise VideoProbeError('Install FFmpeg to download the available video and audio streams.')
    heights = sorted({
        int(f['height']) for f in videos
        if positive_number(f.get('height')) and f['height'] <= 16384
    }, reverse=True)
    return {
        'title': str(info.get('title') or 'Video')[:300],
        'duration': info['duration'] if positive_number(info.get('duration')) else None,
        'heights': heights,
    }


def saved_video_info(filename):
    ffprobe = shutil.which('ffprobe')
    if not ffprobe:
        return {}
    try:
        result = subprocess.run(
            [ffprobe, '-v', 'error', '-show_entries',
             'format=duration:stream=codec_type,width,height', '-of', 'json', filename],
            capture_output=True, encoding='utf-8', errors='replace', timeout=15, check=True,
        )
        info = json.loads(result.stdout)
    except (OSError, ValueError, subprocess.SubprocessError):
        return {}
    streams = info.get('streams', [])
    video = next((s for s in streams if s.get('codec_type') == 'video'), {})
    details = {'width': video.get('width'), 'height': video.get('height'),
               'audio': any(s.get('codec_type') == 'audio' for s in streams)}
    try:
        duration = float(info.get('format', {}).get('duration', 'nan'))
    except (TypeError, ValueError):
        duration = None
    if positive_number(duration):
        details['duration'] = duration
    return details


class Downloads:
    def __init__(self, output):
        self.output = output
        self.lock = threading.Lock()
        self.job = {'state': 'idle', 'message': f'Files save to {output}.'}

    def status(self):
        with self.lock:
            return self.job.copy()

    def start(self, url, height=None):
        with self.lock:
            if self.job['state'] == 'downloading':
                return False
            self.job = {'state': 'downloading', 'message': 'Finding the video…'}
        threading.Thread(target=self.run, args=(url, height), daemon=True).start()
        return True

    def update(self, state, message, info=None):
        with self.lock:
            self.job = {'state': state, 'message': message}
            if info:
                self.job['info'] = info

    def run(self, url, height):
        args = extractor_args() + [
            '--no-simulate', '--progress', '--newline',
            '--progress-template', 'download:progress:%(progress._percent_str)s',
            '--print', 'after_move:file:%(filepath)s',
            '--paths', str(self.output), '--output', '%(title).120B [%(id).60B] %(height|source)s.%(ext)s',
        ]
        can_merge = bool(shutil.which('ffmpeg'))
        if height:
            best = f'b[height={height}]'
            selector = f'bv[height={height}]+ba/{best}/bv[height={height}]' if can_merge else best
            args.extend(['--format', selector])
        elif not can_merge:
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
                        error = error_text(line, error)
                code = process.wait()
        except OSError as exc:
            self.update('error', f'Could not run the download helper. {exc}')
            return
        if code == 0 and filename:
            info = saved_video_info(filename)
            message = f'Saved to {filename}'
            if height and info.get('height') and height != info['height']:
                message += f'. Requested {height}p. The saved file is {info["height"]}p.'
            self.update('done', message, info)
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
        if self.path not in ('/job', '/probe'):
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
        if self.path == '/probe':
            if not self.server.probe_lock.acquire(blocking=False):
                return self.send_json(409, {'message': 'Another video is being checked. Try again shortly.'})
            try:
                return self.send_json(200, probe_video(url))
            except VideoProbeError as exc:
                return self.send_json(422, {'message': str(exc), 'unsupported': exc.unsupported})
            finally:
                self.server.probe_lock.release()
        height = payload.get('height')
        if height is not None and (type(height) is not int or not 1 <= height <= 16384):
            return self.send_json(400, {'message': 'Choose a valid video resolution.'})
        started = self.server.downloads.start(url, height)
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
        server.probe_lock = threading.Lock()
        print(f'LockInLah video downloader: {server.origin} (Ctrl+C to stop)', flush=True)
        if options.open:
            webbrowser.open(server.origin)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
