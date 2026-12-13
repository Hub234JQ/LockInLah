"""An authenticated catalog for operator-supplied episode URLs."""

import json
import os
import re
from urllib.parse import parse_qs, urlsplit


CATALOG_PATH = '/anime/catalog'
INFO_PATH = re.compile(r'/anime/meta/anilist/info/([1-9]\d{0,8})')
WATCH_PATH = re.compile(r'/anime/meta/anilist/watch/([1-9]\d{0,8}-(?:sub|dub)-[1-9]\d{0,3}(?:\.\d{1,2})?)')
EPISODE_NUMBER = re.compile(r'[1-9]\d{0,3}(?:\.\d{1,2})?')
MAX_CATALOG_BYTES = 2 * 1024 * 1024


def stream_route(path):
    return path == CATALOG_PATH or INFO_PATH.fullmatch(path) or WATCH_PATH.fullmatch(path)


def media_url(value):
    if not isinstance(value, str) or len(value) > 4096 or re.search(r'[\s\x00-\x1f\\]', value):
        raise ValueError('Invalid media URL.')
    parsed = urlsplit(value)
    if (parsed.scheme != 'https' or not parsed.hostname or parsed.port not in (None, 443)
            or parsed.username is not None or parsed.password is not None or parsed.fragment):
        raise ValueError('Media URLs must use HTTPS.')
    return parsed


class AnimeStreams:
    def __init__(self, rows):
        if not isinstance(rows, list) or len(rows) > 250:
            raise ValueError('The anime catalog must be a list of up to 250 series.')
        self.series = {}
        self.sources = {}
        for row in rows:
            anime_id = str(row['anilistId'])
            if not re.fullmatch(r'[1-9]\d{0,8}', anime_id) or anime_id in self.series:
                raise ValueError('Use a unique AniList ID for each series.')
            title = row['title'].strip()[:160]
            cover = row.get('cover', '')
            if cover:
                media_url(cover)
            episodes = row['episodes']
            if not title or not isinstance(episodes, list) or not 0 < len(episodes) <= 500:
                raise ValueError('Each series needs a title and one to 500 episodes.')
            info = {'id': anime_id, 'title': title, 'cover': cover, 'sub': [], 'dub': []}
            for episode in episodes:
                number = str(episode['number'])
                audio = episode.get('audio', 'sub')
                if not EPISODE_NUMBER.fullmatch(number) or audio not in ('sub', 'dub'):
                    raise ValueError('Use a valid episode number and sub or dub audio.')
                episode_id = f'{anime_id}-{audio}-{number}'
                if episode_id in self.sources:
                    raise ValueError('Duplicate episode number for this audio track.')
                url = episode['url']
                parsed = media_url(url)
                hls = episode.get('hls', parsed.path.lower().endswith('.m3u8'))
                if not isinstance(hls, bool):
                    raise ValueError('The HLS flag must be true or false.')
                self.sources[episode_id] = {'url': url, 'isM3U8': hls}
                info[audio].append({'id': episode_id, 'number': float(number),
                                    'title': str(episode.get('title', ''))[:160]})
            for audio in ('sub', 'dub'):
                info[audio].sort(key=lambda episode: episode['number'])
            self.series[anime_id] = info

    @classmethod
    def from_environment(cls):
        location = os.environ.get('LOCKINLAH_ANIME_CATALOG_FILE')
        if location:
            with open(location, 'rb') as stream:
                raw = stream.read(MAX_CATALOG_BYTES + 1)
        else:
            raw = os.environ.get('LOCKINLAH_ANIME_CATALOG', '[]').encode()
        if len(raw) > MAX_CATALOG_BYTES:
            raise ValueError('The anime catalog exceeds 2 MB.')
        return cls(json.loads(raw))

    def response(self, path, query):
        if path == CATALOG_PATH:
            items = []
            for item in self.series.values():
                items.append({key: item[key] for key in ('id', 'title', 'cover')} | {
                    'episodes': max(len(item['sub']), len(item['dub'])),
                    'dubOnly': bool(item['dub'] and not item['sub']),
                })
            return 200, {'titles': items}
        info = INFO_PATH.fullmatch(path)
        if info:
            item = self.series.get(info[1])
            audio = 'dub' if parse_qs(query).get('dub') == ['true'] else 'sub'
            return 200, {'episodes': item[audio] if item else []}
        match = WATCH_PATH.fullmatch(path)
        source = self.sources.get(match[1]) if match else None
        return (200, {'sources': [source]}) if source else (404, {'error': 'Episode unavailable.'})
