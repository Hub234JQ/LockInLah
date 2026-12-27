"""Private HTTPS video lookup and attachment downloads for LockInLah."""
import argparse
import hmac
import http.client
import ipaddress
import json
import math
import os
import re
import secrets
import selectors
import shutil
import socket
import ssl
import subprocess
import sys
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote, urljoin, urlsplit

from anime_stream import AnimeStreams, stream_route
from live_watch import LiveWatchRelay, MAX_REQUEST as LIVE_WATCH_MAX_REQUEST
from phone_audio import PhoneAudioRelay, MAX_REQUEST as PHONE_AUDIO_MAX_REQUEST

HOST_PATTERN = re.compile(r'[a-z0-9-]+(?:\.[a-z0-9-]+)+')
ACCESS_KEY_PATTERN = re.compile(r'[A-Za-z0-9._~+/-]{32,}={0,2}')
TICKET_PATTERN = re.compile(r'/download/([A-Za-z0-9_-]{43})')
VIDEO_TYPES = {'mp4': 'video/mp4', 'webm': 'video/webm', 'mov': 'video/quicktime',
               'mkv': 'video/x-matroska', 'm4v': 'video/mp4'}
MAX_BYTES = 1024 ** 3
MERGE_BYTES = 400 * 1024 ** 2
MERGE_SECONDS = 85
TIMEOUT = 15
PAGE_BYTES = 2 * 1024 ** 2
METADATA_BYTES = 512 * 1024
MP4_TYPES = {'mp4', 'mov', 'm4v'}
LOOKUP_ENDPOINTS = {'/probe', '/details', '/site-page', '/library-clip', '/convert-audio'}
TICKET_SECONDS = 600
MAX_TICKETS = 48
IPV6_TRANSLATION = tuple(map(ipaddress.ip_network, ('64:ff9b::/96', '64:ff9b:1::/48')))


class SourceError(Exception):
    pass


class SourceHostError(SourceError):
    def __init__(self, host):
        super().__init__('The hosted downloader is unavailable for this source.')
        self.host = host


class SourcePolicy:
    def __init__(self, hosts):
        self.clip_cdn_enabled = 'vid-*-cdn.eporner.com' in hosts
        self.hosts = frozenset(hosts) - {'vid-*-cdn.eporner.com'}

    def address(self, url):
        if (not isinstance(url, str) or len(url) > 4096
                or any(char.isspace() or ord(char) < 32 for char in url)):
            raise SourceError('Enter a valid HTTPS video link.')
        try:
            address = urlsplit(url)
            if (address.scheme != 'https' or address.port not in (None, 443)
                    or address.username is not None or address.password is not None):
                raise SourceError('The hosted downloader is unavailable for this source.')
            if address.hostname not in self.hosts:
                raise SourceHostError(address.hostname)
            return address
        except ValueError as exc:
            raise SourceError('Enter a valid HTTPS video link.') from exc

    def connect(self, host):
        if host not in self.hosts:
            raise OSError('Source host is not configured.')
        addresses = socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)
        for family, sock_type, proto, _, address in addresses:
            ip = ipaddress.ip_address(address[0])
            ip = getattr(ip, 'ipv4_mapped', None) or ip
            # is_global alone also accepts multicast and some IPv6 transition addresses.
            if (not ip.is_global or ip.is_multicast or ip.is_reserved
                    or getattr(ip, 'sixtofour', None) or getattr(ip, 'teredo', None)
                    or any(ip in network for network in IPV6_TRANSLATION)):
                continue
            peer = socket.socket(family, sock_type, proto)
            peer.settimeout(TIMEOUT)
            try:
                peer.connect(address)
                return peer
            except OSError:
                peer.close()
        raise OSError('No public address is available for this source.')


class QuietHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        # Watch URLs and download tickets belong to the current user.
        pass

    def setup(self):
        self.request.settimeout(TIMEOUT)
        super().setup()


class ExtractorProxy(QuietHandler):
    """Allow only TLS tunnels to configured public source hosts, including redirects."""

    def do_GET(self):
        # The p1 extractor starts its metadata lookup with an HTTP URL.
        # Upgrade that exact endpoint without forwarding plaintext traffic.
        match = re.fullmatch(
            r'http://www\.eporner\.com/xhr/video/[A-Za-z0-9_]{1,64}\?[A-Za-z0-9_.=&%+-]{1,512}',
            self.path)
        if not match or 'www.eporner.com' not in self.server.policy.hosts:
            self.send_error(403)
            return
        self.send_response(307)
        self.send_header('Location', 'https' + self.path[4:])
        self.send_header('Content-Length', '0')
        self.end_headers()

    def do_CONNECT(self):
        host, _, port = self.path.rpartition(':')
        if port != '443' or host not in self.server.policy.hosts:
            self.send_error(403)
            return
        try:
            peer = self.server.policy.connect(host)
        except OSError:
            self.send_error(502)
            return
        try:
            with peer, selectors.DefaultSelector() as ready:
                self.send_response(200, 'Connection Established')
                self.end_headers()
                for source, target in ((self.connection, peer), (peer, self.connection)):
                    ready.register(source, selectors.EVENT_READ, target)
                deadline = time.monotonic() + 55
                while time.monotonic() < deadline:
                    events = ready.select(TIMEOUT)
                    if not events:
                        break
                    for key, _ in events:
                        data = key.fileobj.recv(65536)
                        if not data:
                            return
                        key.data.sendall(data)
        except OSError:
            pass


class SourceConnection(http.client.HTTPSConnection):
    def __init__(self, host, policy, timeout=TIMEOUT):
        super().__init__(host, timeout=timeout, context=ssl.create_default_context())
        self.policy = policy

    def connect(self):
        with_peer = self.policy.connect(self.host)
        try:
            with_peer.settimeout(self.timeout)
            self.sock = self._context.wrap_socket(with_peer, server_hostname=self.host)
        except BaseException:
            with_peer.close()
            raise


def inspect_video(url, proxy_port):
    args = [
        sys.executable, '-I', '-m', 'yt_dlp', '--ignore-config', '--no-plugin-dirs',
        '--no-js-runtimes', '--no-remote-components', '--no-cache-dir',
        '--compat-options', 'no-certifi', '--no-playlist', '--playlist-items', '1',
        '--proxy', f'http://127.0.0.1:{proxy_port}', '--socket-timeout', '12',
        '--retries', '0', '--extractor-retries', '0', '--skip-download', '--dump-json', '--', url,
    ]
    environment = {key: value for key, value in os.environ.items()
                   if not key.lower().endswith('_proxy') and key not in ('LOCKINLAH_VIDEO_TOKEN', 'LOCKINLAH_PHONE_AUDIO_TOKEN')}
    try:
        result = subprocess.run(args, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                                env=environment, timeout=55, check=True)
        return json.loads(result.stdout.splitlines()[0])
    except subprocess.TimeoutExpired as exc:
        raise SourceError('The video source took too long to respond.') from exc
    except (subprocess.CalledProcessError, IndexError, ValueError, OSError) as exc:
        raise SourceError('The hosted downloader could not find a video on this page.') from exc


def positive_number(value):
    return (isinstance(value, (int, float)) and not isinstance(value, bool)
            and 0 < value < math.inf)


def attachment_title(value):
    title = re.sub(r'[^\w .()-]', '_', str(value), flags=re.UNICODE).strip(' .')
    return title[:100] or 'Video'


def direct_files(info, policy, can_merge=False):
    files, video_tracks = [], []
    audio_track = None
    seen = set()
    for source in reversed(info.get('formats') or [info]):
        url = source.get('url')
        extension = source.get('ext')
        if source.get('protocol') != 'https' or source.get('has_drm'):
            continue
        video_codec = str(source.get('vcodec') or '')
        audio_codec = str(source.get('acodec') or '')
        audio_only = video_codec == 'none'
        video_only = audio_codec == 'none'
        if audio_only:
            if (not can_merge or audio_track or extension not in {'m4a', 'mp4'}
                    or not audio_codec.startswith(('aac', 'mp4a'))):
                continue
        elif video_only:
            if (not can_merge or extension != 'mp4' or not video_codec.startswith(('avc1', 'h264'))
                    or not positive_number(source.get('height'))):
                continue
        elif extension not in VIDEO_TYPES:
            continue
        try:
            policy.address(url)
        except SourceError:
            continue
        if url in seen:
            continue
        dimensions = {}
        for name in ('width', 'height', 'filesize'):
            value = source.get(name)
            if positive_number(value):
                dimensions['size' if name == 'filesize' else name] = int(value)
        headers = {name: value for name, value in (source.get('http_headers') or {}).items()
                   if name.lower() in ('referer', 'user-agent') and isinstance(value, str)
                   and len(value) <= 4096 and value.isascii()
                   and all(32 <= ord(char) <= 126 for char in value)}
        file = {'url': url, 'extension': extension, 'headers': headers, **dimensions}
        if (audio_only or video_only) and file.get('size', 0) >= MERGE_BYTES:
            continue
        seen.add(url)
        if audio_only:
            audio_track = file
        elif video_only:
            video_tracks.append(file)
        else:
            files.append(file)
    if audio_track:
        heights = {file.get('height') for file in files}
        for video in video_tracks:
            height = video['height']
            if height in heights or video.get('size', 0) + audio_track.get('size', 0) > MERGE_BYTES:
                continue
            files.append({'extension': 'mp4', 'video_track': video, 'audio_track': audio_track,
                          **{key: video[key] for key in ('width', 'height') if key in video}})
            heights.add(height)
    return sorted(files, key=lambda item: item.get('height', 0), reverse=True)[:12]


def open_source(url, policy, headers, *, accepted=(200,), timeout=TIMEOUT, attempts=5):
    for _ in range(attempts):
        address = policy.address(url)
        path = address.path or '/'
        if address.query:
            path += '?' + address.query
        connection = SourceConnection(address.hostname, policy, timeout)
        try:
            connection.request('GET', path, headers=headers)
            response = connection.getresponse()
            if response.status in accepted:
                return connection, response, url
            redirect = response.getheader('Location')
            if response.status not in (301, 302, 303, 307, 308) or not redirect:
                raise SourceError('The source returned HTTP ' + str(response.status) + '.')
            url = urljoin(url, redirect)
        except Exception:
            connection.close()
            raise
        connection.close()
    raise SourceError('The source redirected the request too many times.')


def open_file(file, policy):
    connection, response, _ = open_source(file['url'], policy, file['headers'])
    return connection, response


def read_bounded(response, limit, seconds):
    data = bytearray()
    deadline = time.monotonic() + seconds
    while len(data) < limit:
        if time.monotonic() >= deadline:
            raise TimeoutError('Reading the source took too long.')
        chunk = response.read1(min(65536, limit - len(data)))
        if not chunk:
            break
        data.extend(chunk)
    return data


def read_site_page(url, policy):
    connection, response, final_url = open_source(url, policy, {'Accept': 'text/html'}, timeout=8)
    try:
        if response.headers.get_content_type() not in {'text/html', 'application/xhtml+xml'}:
            raise SourceError('The saved site did not return a web page.')
        data = read_bounded(response, PAGE_BYTES + 1, 8)
        if len(data) > PAGE_BYTES:
            raise SourceError('The saved site returned a page that is too large to search.')
        charset = response.headers.get_content_charset() or 'utf-8'
        try:
            html = data.decode(charset, errors='replace')
        except (LookupError, ValueError):
            html = data.decode('utf-8', errors='replace')
        return {'url': final_url, 'html': html}
    finally:
        connection.close()


def read_media_sample(file, policy, byte_range):
    headers = {**file['headers'], 'Range': byte_range, 'Accept-Encoding': 'identity'}
    connection, response, _ = open_source(file['url'], policy, headers, accepted=(200, 206),
                                          timeout=9, attempts=3)
    try:
        if response.status == 200:
            return 0, None, read_bounded(response, METADATA_BYTES, 8)
        bounds = re.fullmatch(r'bytes (\d+)-(\d+)/(\d+)', response.getheader('Content-Range', ''))
        if not bounds:
            raise SourceError('The source did not return a usable video sample.')
        start, end, total = map(int, bounds.groups())
        if not 0 <= start <= end < total <= MAX_BYTES or end - start + 1 > METADATA_BYTES:
            raise SourceError('The source did not return a usable video sample.')
        data = read_bounded(response, end - start + 1, 8)
        if len(data) != end - start + 1:
            raise SourceError('The source returned an incomplete video sample.')
        return start, total, data
    finally:
        connection.close()


def inspect_resolution(file, policy, ffprobe):
    def probe(path):
        result = subprocess.run([ffprobe, '-v', 'error', '-f', 'mov', '-protocol_whitelist', 'file',
                                 '-enable_drefs', '0', '-probesize', str(METADATA_BYTES), '-analyzeduration', '0',
                                 '-select_streams', 'v:0', '-show_entries', 'stream=width,height',
                                 '-of', 'json', str(path)], capture_output=True, timeout=3, check=True)
        data = json.loads(result.stdout)
        video = next(iter(data.get('streams', [])), {})
        width, height = video.get('width'), video.get('height')
        if not (positive_number(width) and positive_number(height)):
            return {}
        return {'width': width, 'height': height}

    video = file.get('video_track', file)
    try:
        start, total, data = read_media_sample(video, policy, f'bytes=0-{METADATA_BYTES - 1}')
        if start or not data:
            return {}
        with tempfile.TemporaryDirectory(prefix='lockinlah-details-') as folder:
            path = Path(folder) / 'sample.mp4'
            path.write_bytes(data)
            try:
                details = probe(path)
            except subprocess.CalledProcessError:
                details = {}
            if details or not total or total <= len(data):
                return details
            offset, end_total, tail = read_media_sample(video, policy, f'bytes=-{METADATA_BYTES}')
            if total != end_total or offset != total - len(tail):
                return {}
            with path.open('r+b') as sample:
                sample.seek(offset)
                sample.write(tail)
            return probe(path)
    except (OSError, ValueError, http.client.HTTPException, subprocess.SubprocessError, SourceError):
        return {}


def prepare_audio(service, file, fmt, folder):
    if fmt not in ('mp3', 'm4a') or not file or file['extension'] not in MP4_TYPES:
        raise SourceError('Check the video again to get a fresh audio track.')
    if not service.ffmpeg:
        raise SourceError('Audio conversion needs FFmpeg on the downloader.')
    source = folder / 'source.mp4'
    output = folder / ('audio.' + fmt)
    stage_track(file.get('audio_track') or file, source, service.policy,
                {'video/mp4', 'audio/mp4', 'audio/x-m4a', 'application/octet-stream'},
                MERGE_BYTES, time.monotonic() + MERGE_SECONDS)
    codec = ['libmp3lame', '-q:a', '2'] if fmt == 'mp3' else ['aac', '-b:a', '192k']
    limit = 128 * 1024 * 1024
    try:
        subprocess.run([service.ffmpeg, '-nostdin', '-v', 'error', '-f', 'mov',
                        '-protocol_whitelist', 'file', '-enable_drefs', '0', '-i', str(source),
                        '-map', '0:a:0', '-vn', '-map_metadata', '-1', '-c:a', *codec,
                        '-fs', str(limit + 65536), str(output)],
                       check=True, timeout=MERGE_SECONDS, stderr=subprocess.DEVNULL)
    except (subprocess.SubprocessError, OSError) as exc:
        raise SourceError('Could not convert this audio track.') from exc
    if not 0 < output.stat().st_size <= limit:
        raise SourceError('Choose a shorter video. Audio files must fit within 128 MB.')
    return output


def stage_track(track, target, policy, allowed_types, limit, deadline):
    connection, response = open_file(track, policy)
    try:
        length = response.getheader('Content-Length', '')
        mime = response.getheader('Content-Type', '').split(';')[0].lower().strip()
        if mime not in allowed_types:
            raise SourceError('The source did not send the requested media track.')
        if length.isdecimal() and int(length) > limit:
            raise SourceError('The tracks exceed the hosted merge limit.')
        size = 0
        with target.open('wb') as output:
            while time.monotonic() < deadline:
                chunk = response.read1(min(65536, limit - size + 1))
                if not chunk:
                    if not size or length.isdecimal() and size != int(length):
                        raise SourceError('The source sent an incomplete media track.')
                    return size
                size += len(chunk)
                if size > limit:
                    raise SourceError('The tracks exceed the hosted merge limit.')
                output.write(chunk)
        raise SourceError('Preparing the tracks took too long.')
    finally:
        connection.close()


def merge_tracks(file, folder, policy, ffmpeg):
    deadline = time.monotonic() + MERGE_SECONDS
    video, audio, output = (folder / name for name in ('video.mp4', 'audio.m4a', 'combined.mp4'))
    video_types = {'video/mp4', 'application/octet-stream'}
    size = stage_track(file['video_track'], video, policy, video_types, MERGE_BYTES, deadline)
    stage_track(file['audio_track'], audio, policy, video_types | {'audio/mp4', 'audio/x-m4a'},
                MERGE_BYTES - size, deadline)
    local_mp4 = ['-f', 'mov', '-protocol_whitelist', 'file', '-enable_drefs', '0']
    remaining = deadline - time.monotonic()
    if remaining <= 0:
        raise SourceError('Preparing the tracks took too long.')
    try:
        subprocess.run([ffmpeg, '-nostdin', '-v', 'error', *local_mp4, '-i', str(video),
                        *local_mp4, '-i', str(audio), '-map', '0:v:0', '-map', '1:a:0',
                        '-c', 'copy', '-movflags', '+faststart', str(output)], check=True,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=remaining)
    except subprocess.TimeoutExpired as exc:
        raise SourceError('Preparing the tracks took too long.') from exc
    except subprocess.CalledProcessError as exc:
        raise SourceError('The video and audio could not be combined.') from exc
    return output


CLIP_MAX_SECONDS = 300
CLIP_INPUT_BYTES = 192 * 1024 ** 2
CLIP_OUTPUT_BYTES = 112 * 1024 ** 2
CLIP_TARGET_HEIGHT = 720
CLIP_PAGE_HOSTS = {'www.eporner.com', 'hentaicity.com', 'www.hentaicity.com'}
CLIP_HLS_HOST = 'hls.hentaicity.com'
CLIP_P1_CDN = re.compile(r'vid-s[0-9]+-[a-z][0-9]+-[a-z]{2}-cdn\.eporner\.com')


def clip_playlist(url, policy):
    connection, response, final = open_source(url, policy, {}, timeout=6)
    try:
        content = read_bounded(response, 1024 ** 2 + 1, 6)
    finally:
        connection.close()
    if (urlsplit(final).hostname != CLIP_HLS_HOST or len(content) > 1024 ** 2
            or not content.startswith(b'#EXTM3U')):
        raise SourceError('The source did not return a usable playlist.')
    return content.decode('utf-8', errors='replace').splitlines(), final


def clip_hls_url(base, path, extension):
    url = urljoin(base, path.strip())
    address = urlsplit(url)
    if address.hostname != CLIP_HLS_HOST or not address.path.endswith(extension):
        raise SourceError('The source uses an unsupported clip format.')
    return url


def clip_quality_rank(height):
    if not positive_number(height):
        return 3000
    return CLIP_TARGET_HEIGHT - height if height <= CLIP_TARGET_HEIGHT else 1000 + height


def stage_hls_clip(url, policy, output, seconds, deadline):
    page = read_site_page(url, policy)
    match = re.search(r'\bfile:\s*("(?:[^"\\]|\\.)*")', page['html'])
    if not match:
        raise SourceError('The saved page does not publish a video playlist.')
    playlist, base = clip_playlist(clip_hls_url(page['url'], json.loads(match[1]), '.m3u8'), policy)
    variants = []
    for index, line in enumerate(playlist[:-1]):
        if line.startswith('#EXT-X-STREAM-INF:') and not re.search(r'[,\s]AUDIO=', line):
            rate = re.search(r'\bBANDWIDTH=(\d+)', line)
            if rate:
                resolution = re.search(r'\bRESOLUTION=\d+x(\d+)', line, re.I)
                height = int(resolution[1]) if resolution else 0
                variants.append((clip_quality_rank(height), int(rate[1]), playlist[index + 1]))
    if variants:
        playlist, base = clip_playlist(clip_hls_url(base, min(variants)[2], '.m3u8'), policy)
    if '#EXT-X-ENDLIST' not in playlist or any(
            re.match(r'#EXT-X-(KEY|MAP|BYTERANGE|DISCONTINUITY)(:|$)', line) for line in playlist):
        raise SourceError('The source uses an unsupported or protected playlist.')
    segments = []
    length = total = 0
    for line in map(str.strip, playlist):
        if line.startswith('#EXTINF:'):
            length = float(line[8:].split(',')[0])
        elif line and not line.startswith('#'):
            if not positive_number(length):
                raise SourceError('The playlist is missing clip durations.')
            segments.append((total, length, clip_hls_url(base, line, '.ts')))
            total += length
            length = 0
    if not segments:
        raise SourceError('The source did not publish any media segments.')
    start = secrets.randbelow(max(1, int((total - seconds) * 1000))) / 1000
    first = None
    remaining = CLIP_INPUT_BYTES
    with output.open('wb') as target:
        for offset, duration, source in segments:
            if offset + duration <= start:
                continue
            if offset >= start + seconds + 1:
                break
            timeout = min(6, deadline - time.monotonic())
            if timeout <= 0:
                raise TimeoutError('Preparing the clip took too long.')
            if first is None:
                first = offset
            connection, response, _ = open_source(source, policy, {}, timeout=timeout)
            try:
                part = read_bounded(response, remaining + 1, timeout)
            finally:
                connection.close()
            if not part or len(part) > remaining:
                raise SourceError('The hosted clip exceeded its media limit.')
            target.write(part)
            remaining -= len(part)
    return start - first


class ClipRange(QuietHandler):
    """A loopback-only FFmpeg input for a single validated, byte-seekable MP4."""

    def do_GET(self):
        if self.path != '/source':
            self.send_error(404)
            return
        server = self.server
        match = re.fullmatch(r'bytes=(\d+)-(\d*)', self.headers.get('Range', 'bytes=0-'))
        if not match:
            self.send_error(416)
            return
        start = int(match[1])
        end = min(start + CLIP_INPUT_BYTES - 1, int(match[2])) if match[2] else start + CLIP_INPUT_BYTES - 1
        if end < start or end >= MAX_BYTES + CLIP_INPUT_BYTES:
            self.send_error(416)
            return
        headers = {**server.file['headers'], 'Range': f'bytes={start}-{end}', 'Accept-Encoding': 'identity'}
        try:
            connection, response, _ = open_source(server.file['url'], server.policy, headers,
                                                  accepted=(206,), timeout=6, attempts=3)
        except (SourceError, OSError, http.client.HTTPException):
            self.send_error(502)
            return
        try:
            bounds = re.fullmatch(r'bytes (\d+)-(\d+)/(\d+)', response.getheader('Content-Range', ''))
            if not bounds:
                self.send_error(502)
                return
            actual, last, total = map(int, bounds.groups())
            if actual != start or not actual <= last <= end or not last < total <= MAX_BYTES:
                self.send_error(502)
                return
            count = last - start + 1
            self.send_response(206)
            self.send_header('Content-Type', 'video/mp4')
            self.send_header('Content-Length', str(count))
            self.send_header('Content-Range', f'bytes {start}-{last}/{total}')
            self.end_headers()
            while count and time.monotonic() < server.deadline:
                with server.budget_lock:
                    chunk_limit = min(count, server.remaining, 65536)
                    server.remaining -= chunk_limit
                if not chunk_limit:
                    break
                chunk = response.read1(chunk_limit)
                with server.budget_lock:
                    server.remaining += chunk_limit - len(chunk)
                if not chunk:
                    break
                count -= len(chunk)
                self.wfile.write(chunk)
        except (OSError, http.client.HTTPException):
            pass
        finally:
            connection.close()


def render_clip(ffmpeg, args, seconds, output, deadline):
    budget = deadline - time.monotonic()
    if budget <= 0:
        raise TimeoutError('Preparing the clip took too long.')
    try:
        subprocess.run(
            [ffmpeg, '-nostdin', '-v', 'error', *args, '-t', str(seconds),
             '-map', '0:v:0', '-map', '0:a:0?', '-filter_threads', '1', '-vf',
             "scale='min(1280,iw)':'min(720,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
             '-threads', '1', '-c:v', 'libx264', '-preset', 'superfast', '-crf', '20',
             '-maxrate', '2600k', '-bufsize', '5200k', '-pix_fmt', 'yuv420p',
             '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart',
             '-fs', str(CLIP_OUTPUT_BYTES), str(output)],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=budget)
    except subprocess.TimeoutExpired as exc:
        raise TimeoutError('Preparing the clip took too long.') from exc
    except subprocess.CalledProcessError as exc:
        raise SourceError('The source did not supply playable footage for the clip.') from exc


def clip_mp4_policy(info, policy):
    # Only media URLs returned by the trusted provider extractor can receive
    # an exact, per-request CDN allowance. It never applies to pages or probes.
    media_hosts = set()
    for source in info.get('formats') or [info]:
        url = source.get('url')
        if (source.get('protocol') != 'https' or source.get('ext') != 'mp4'
                or source.get('has_drm') or not isinstance(url, str)):
            continue
        try:
            host = urlsplit(url).hostname
        except ValueError:
            continue
        if host and CLIP_P1_CDN.fullmatch(host):
            media_hosts.add(host)
    missing_hosts = media_hosts - policy.hosts
    if policy.clip_cdn_enabled and missing_hosts:
        return SourcePolicy(policy.hosts | missing_hosts), set()
    return policy, missing_hosts


def prepare_library_clip(service, url, seconds, folder):
    host = service.policy.address(url).hostname
    if host not in CLIP_PAGE_HOSTS or not service.ffmpeg:
        raise SourceError('This source is unavailable for hosted clips.')
    if type(seconds) is not int or not 5 <= seconds <= CLIP_MAX_SECONDS:
        raise ValueError
    output = folder / 'clip.mp4'
    deadline = time.monotonic() + (150 if seconds > 30 else 50)
    if host != 'www.eporner.com':
        stream = folder / 'source.ts'
        start = stage_hls_clip(url, service.policy, stream, seconds, deadline)
        render_clip(service.ffmpeg, ['-protocol_whitelist', 'file', '-f', 'mpegts', '-i', str(stream),
                                     '-ss', str(start)], seconds, output, deadline)
    else:
        info = inspect_video(url, service.proxy_port)
        policy, missing_hosts = clip_mp4_policy(info, service.policy)
        files = [file for file in direct_files(info, policy) if file['extension'] == 'mp4']
        if not files:
            if missing_hosts:
                raise SourceHostError(min(missing_hosts))
            raise SourceError('The source did not offer a downloadable MP4.')
        file = min(files, key=lambda option: clip_quality_rank(option.get('height')))
        duration = info.get('duration')
        start = secrets.randbelow(max(1, int((duration - seconds) * 1000))) / 1000 if positive_number(duration) else 0
        with ThreadingHTTPServer(('127.0.0.1', 0), ClipRange) as source:
            source.file, source.policy = file, policy
            source.remaining, source.deadline = CLIP_INPUT_BYTES, deadline
            source.budget_lock = threading.Lock()
            threading.Thread(target=source.serve_forever, daemon=True).start()
            try:
                render_clip(service.ffmpeg, ['-ss', str(start), '-f', 'mov', '-enable_drefs', '0',
                                             '-protocol_whitelist', 'http,tcp', '-http_proxy', '',
                                             '-i', f'http://127.0.0.1:{source.server_port}/source'],
                            seconds, output, deadline)
            finally:
                source.shutdown()
    if not output.exists() or not 0 < output.stat().st_size <= CLIP_OUTPUT_BYTES:
        raise SourceError('The hosted service could not produce a clip within the size limit.')
    return output


class DownloadApi(QuietHandler):
    protocol_version = 'HTTP/1.1'

    def cors(self):
        if self.headers.get('Origin') == self.server.origin:
            self.send_header('Access-Control-Allow-Origin', self.server.origin)
            self.send_header('Vary', 'Origin')

    def send_json(self, code, data):
        content = json.dumps(data, ensure_ascii=True).encode()
        self.send_response(code)
        self.cors()
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(content)))
        self.send_header('Connection', 'close')
        self.close_connection = True
        self.end_headers()
        self.wfile.write(content)

    def do_OPTIONS(self):
        is_stream = stream_route(self.path.partition('?')[0])
        if (not is_stream and self.path not in LOOKUP_ENDPOINTS and self.path not in ('/live-watch', '/phone-audio')) or self.headers.get('Origin') != self.server.origin:
            self.send_json(403, {'error': 'This site is not configured to use the downloader.'})
            return
        self.send_response(204)
        self.cors()
        self.send_header('Access-Control-Allow-Methods', 'GET' if is_stream else 'POST')
        self.send_header('Access-Control-Allow-Headers', 'Authorization, Content-Type')
        self.end_headers()

    def do_POST(self):
        if self.path == '/phone-audio':
            self.do_phone_audio()
            return
        if self.path == '/live-watch':
            self.do_live_watch()
            return
        if self.path not in LOOKUP_ENDPOINTS:
            self.send_json(404, {'error': 'Unknown downloader endpoint.'})
            return
        authorization = self.headers.get('Authorization', '').encode()
        if (self.headers.get('Origin') != self.server.origin
                or not hmac.compare_digest(authorization, self.server.authorization)):
            self.send_json(403, {'error': 'Check the hosted downloader access key.'})
            return
        slots = self.server.clip_slots if self.path in ('/library-clip', '/convert-audio') else self.server.probes
        if not slots.acquire(blocking=False):
            self.send_json(429, {'error': 'The downloader is busy. Try again shortly.'})
            return
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 8192:
                raise ValueError
            payload = json.loads(self.rfile.read(size))
            if self.path in ('/library-clip', '/convert-audio'):
                with tempfile.TemporaryDirectory() as folder:
                    mime = 'video/mp4'
                    if self.path == '/convert-audio':
                        ticket = payload['ticket']
                        if not isinstance(ticket, str):
                            raise ValueError
                        output = prepare_audio(self.server, self.server.redeem(ticket), payload['format'], Path(folder))
                        mime = 'audio/mpeg' if output.suffix == '.mp3' else 'audio/mp4'
                    else:
                        output = prepare_library_clip(self.server, payload['url'], payload['seconds'], Path(folder))
                    self.send_response(200)
                    self.cors()
                    self.send_header('Content-Type', mime)
                    self.send_header('X-Content-Type-Options', 'nosniff')
                    self.send_header('Cache-Control', 'no-store')
                    self.send_header('Content-Length', str(output.stat().st_size))
                    self.send_header('Connection', 'close')
                    self.close_connection = True
                    self.end_headers()
                    with output.open('rb') as stream:
                        shutil.copyfileobj(stream, self.wfile)
                return
            if self.path == '/site-page':
                self.send_json(200, read_site_page(payload['url'], self.server.policy))
                return
            if self.path == '/details':
                file = self.server.ticket_file(payload['ticket'])
                if not file or not self.server.ffprobe or file['extension'] not in MP4_TYPES:
                    self.send_json(200, {})
                    return
                self.send_json(200, inspect_resolution(file, self.server.policy, self.server.ffprobe))
                return
            url = payload['url']
            self.server.policy.address(url)
            info = inspect_video(url, self.server.proxy_port)
            files = direct_files(info, self.server.policy, can_merge=bool(self.server.ffmpeg))
            if not files:
                raise SourceError('The source did not return a directly downloadable video file.')
            title = str(info.get('title') or 'Video')[:300]
            duration = info.get('duration')
            output = self.server.issue(files, title)
            self.send_json(200, {'title': title, 'duration': duration if positive_number(duration) else None,
                                 'files': output})
        except (ValueError, TypeError, KeyError):
            self.send_json(400, {'error': 'Enter a valid video link.'})
        except SourceError as exc:
            result = {'error': str(exc)}
            if self.path == '/library-clip' and isinstance(exc, SourceHostError) and HOST_PATTERN.fullmatch(exc.host or ''):
                result['blockedHost'] = exc.host
            self.send_json(422, result)
        except (TimeoutError, http.client.HTTPException):
            self.send_json(502, {'error': 'The source could not be read in time.'})
        except OSError:
            pass
        finally:
            slots.release()

    def do_live_watch(self):
        header = self.headers.get('Authorization', '').encode()
        if self.headers.get('Origin') != self.server.origin or not header.startswith(b'Bearer '):
            self.send_json(403, {'error': 'This site cannot use the relay.'})
            return
        if not self.server.live_slots.acquire(blocking=False):
            self.send_json(429, {'error': 'The relay is busy. Try again shortly.'})
            return
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= LIVE_WATCH_MAX_REQUEST:
                raise ValueError
            self.connection.settimeout(12)
            payload = json.loads(self.rfile.read(size))
            if not isinstance(payload, dict):
                raise ValueError
            self.send_json(*self.server.live_watch.handle(
                payload, header[7:], hmac.compare_digest(header, self.server.authorization)))
        except (ValueError, TypeError):
            self.send_json(400, {'error': 'Invalid relay request.'})
        except OSError:
            pass
        finally:
            self.server.live_slots.release()

    def do_phone_audio(self):
        header = self.headers.get('Authorization', '').encode()
        if self.headers.get('Origin') != self.server.origin or not header.startswith(b'Bearer '):
            self.send_json(403, {'error': 'This site cannot use the Phone Mic relay.'})
            return
        if not self.server.phone_audio_slots.acquire(blocking=False):
            self.send_json(429, {'error': 'The Phone Mic relay is busy.'})
            return
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= PHONE_AUDIO_MAX_REQUEST:
                raise ValueError
            self.connection.settimeout(6)
            payload = json.loads(self.rfile.read(size))
            if not isinstance(payload, dict):
                raise ValueError
            self.send_json(*self.server.phone_audio.handle(
                payload, header[7:], hmac.compare_digest(header, self.server.phone_audio_authorization)))
        except (ValueError, TypeError):
            self.send_json(400, {'error': 'Invalid Phone Mic request.'})
        except OSError:
            pass
        finally:
            self.server.phone_audio_slots.release()

    def do_GET(self):
        if self.path == '/health':
            self.send_json(200, {'ready': True, 'liveWatchRelay': True, 'phoneAudioRelay': True, 'libraryClips': bool(self.server.ffmpeg),
                                 'libraryClipCdn': True, 'p1HttpsLookup': True,
                                 'libraryClipMaxSeconds': CLIP_MAX_SECONDS, 'libraryClipMaxHeight': CLIP_TARGET_HEIGHT})
            return
        path, _, query = self.path.partition('?')
        if stream_route(path):
            authorization = self.headers.get('Authorization', '').encode()
            if (self.headers.get('Origin') != self.server.origin
                    or not hmac.compare_digest(authorization, self.server.authorization)):
                self.send_json(403, {'error': 'Check the private stream access key.'})
                return
            self.send_json(*self.server.anime.response(path, query))
            return
        match = TICKET_PATTERN.fullmatch(self.path)
        if not match:
            self.send_json(404, {'error': 'Unknown downloader endpoint.'})
            return
        if not self.server.downloads.acquire(blocking=False):
            self.send_json(429, {'error': 'The downloader is busy. Try again shortly.'})
            return
        try:
            file = self.server.redeem(match[1])
            if file is None:
                self.send_json(404, {'error': 'This download expired. Find the video again.'})
                return
            if file.get('audio_track'):
                self.stream_merged(file)
            else:
                self.stream_file(file)
        finally:
            self.server.downloads.release()

    def stream_file(self, file):
        try:
            connection, response = open_file(file, self.server.policy)
        except (OSError, http.client.HTTPException, SourceError, ValueError):
            self.send_json(502, {'error': 'The source could not deliver this video file.'})
            return
        try:
            size = response.getheader('Content-Length', '')
            content_type = response.getheader('Content-Type', '').split(';')[0].lower().strip()
            if content_type not in {'application/octet-stream', *VIDEO_TYPES.values()}:
                self.send_json(502, {'error': 'The source did not send a video file.'})
                return
            if size.isdecimal() and int(size) > MAX_BYTES:
                self.send_json(413, {'error': 'This video exceeds the hosted download limit.'})
                return
            self.send_attachment(file, response, int(size) if size.isdecimal() else None)
        finally:
            connection.close()

    def stream_merged(self, file):
        with tempfile.TemporaryDirectory(prefix='lockinlah-merge-') as folder:
            try:
                output = merge_tracks(file, Path(folder), self.server.policy, self.server.ffmpeg)
                size = output.stat().st_size
                stream = output.open('rb')
            except SourceError as exc:
                self.send_json(502, {'error': str(exc)})
                return
            except (OSError, http.client.HTTPException, ValueError):
                self.send_json(502, {'error': 'The source could not deliver the video and audio tracks.'})
                return
            with stream:
                self.send_attachment(file, stream, size)

    def send_attachment(self, file, stream, size):
        try:
            self.send_response(200)
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Referrer-Policy', 'no-referrer')
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.send_header('Content-Type', VIDEO_TYPES[file['extension']])
            self.send_header('Content-Disposition',
                             f"attachment; filename=video.{file['extension']}; filename*=UTF-8''{quote(file['filename'])}")
            chunked = size is None
            if chunked:
                self.send_header('Transfer-Encoding', 'chunked')
            else:
                self.send_header('Content-Length', str(size))
            self.send_header('Connection', 'close')
            self.close_connection = True
            self.end_headers()
            remaining = MAX_BYTES
            deadline = time.monotonic() + TICKET_SECONDS
            while time.monotonic() < deadline:
                chunk = stream.read(min(65536, remaining + 1))
                if not chunk:
                    if chunked:
                        self.wfile.write(b'0\r\n\r\n')
                    break
                if len(chunk) > remaining:
                    break
                if chunked:
                    self.wfile.write(f'{len(chunk):x}\r\n'.encode())
                self.wfile.write(chunk)
                if chunked:
                    self.wfile.write(b'\r\n')
                remaining -= len(chunk)
        except (OSError, http.client.HTTPException):
            pass


class Downloader(ThreadingHTTPServer):
    def __init__(self, address, origin, token, policy, proxy_port, anime=None):
        super().__init__(address, DownloadApi)
        self.origin = origin
        self.authorization = f'Bearer {token}'.encode()
        self.anime = anime if anime is not None else AnimeStreams([])
        self.policy = policy
        self.proxy_port = proxy_port
        self.ffmpeg = shutil.which('ffmpeg')
        self.ffprobe = shutil.which('ffprobe')
        self.probes = threading.BoundedSemaphore(2)
        self.clip_slots = threading.BoundedSemaphore(2)
        self.downloads = threading.BoundedSemaphore(2)
        self.tickets = {}
        self.ticket_lock = threading.Lock()
        phone_audio_token = os.environ.get('LOCKINLAH_PHONE_AUDIO_TOKEN') or token
        self.phone_audio_authorization = (f'Bearer {phone_audio_token}'.encode()
                                          if ACCESS_KEY_PATTERN.fullmatch(phone_audio_token) else b'')
        self.phone_audio = PhoneAudioRelay()
        self.phone_audio_slots = threading.BoundedSemaphore(32)
        self.live_watch = LiveWatchRelay()
        self.live_slots = threading.BoundedSemaphore(32)

    def issue(self, files, title):
        issued = []
        with self.ticket_lock:
            expires = time.monotonic() + TICKET_SECONDS
            self.tickets = {key: value for key, value in self.tickets.items()
                            if value[0] > time.monotonic()}
            for file in files:
                if len(self.tickets) >= MAX_TICKETS:
                    del self.tickets[next(iter(self.tickets))]
                ticket = secrets.token_urlsafe(32)
                name = f"{attachment_title(title)}.{file['extension']}"
                self.tickets[ticket] = (expires, {**file, 'filename': name})
                public = {key: file[key] for key in ('width', 'height', 'size') if key in file}
                issued.append({**public, 'filename': name, 'ticket': ticket, 'merged': bool(file.get('audio_track')),
                               'detailsAvailable': bool(self.ffprobe and file['extension'] in MP4_TYPES and not file.get('height'))})
        return issued

    def ticket_file(self, ticket):
        if not isinstance(ticket, str):
            return None
        with self.ticket_lock:
            entry = self.tickets.get(ticket)
        return entry[1] if entry and entry[0] > time.monotonic() else None

    def redeem(self, ticket):
        with self.ticket_lock:
            entry = self.tickets.pop(ticket, None)
        return entry[1] if entry and entry[0] > time.monotonic() else None


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--bind', default='127.0.0.1')
    args.add_argument('--port', type=int, default=int(os.environ.get('PORT', '8000')))
    options = args.parse_args()
    token = os.environ.get('LOCKINLAH_VIDEO_TOKEN', '')
    origin = os.environ.get('LOCKINLAH_VIDEO_ORIGIN', 'https://hub234jq.github.io')
    hosts = os.environ.get('LOCKINLAH_VIDEO_HOSTS', '').lower().split()
    parsed = urlsplit(origin)
    policy = SourcePolicy(hosts)
    if (not ACCESS_KEY_PATTERN.fullmatch(token)
            or not policy.hosts or not all(HOST_PATTERN.fullmatch(host) for host in policy.hosts)
            or not parsed.hostname or origin != f'{parsed.scheme}://{parsed.netloc}'
            or parsed.username is not None
            or not (parsed.scheme == 'https' or parsed.scheme == 'http' and parsed.hostname == 'localhost')):
        args.error('Set a private access key of at least 32 token characters, an app origin, and a list of source hosts.')

    try:
        anime = AnimeStreams.from_environment()
    except (ValueError, TypeError, KeyError, AttributeError, OSError):
        print('Private anime catalog configuration is invalid. Download features remain available.', file=sys.stderr)
        anime = AnimeStreams([])
    with ThreadingHTTPServer(('127.0.0.1', 0), ExtractorProxy) as proxy:
        proxy.policy = policy
        threading.Thread(target=proxy.serve_forever, daemon=True).start()
        try:
            with Downloader((options.bind, options.port), origin, token, policy, proxy.server_port, anime) as api:
                print(f'LockInLah downloader listening on port {api.server_port}.', flush=True)
                api.serve_forever()
        finally:
            proxy.shutdown()


if __name__ == '__main__':
    main()
