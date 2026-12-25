"""Bounded, in-memory transport for end-to-end encrypted microphone audio."""

import hmac
import re
import secrets
import threading
import time
from collections import deque
from dataclasses import dataclass, field

MAX_REQUEST = 16384
MAX_ROOMS = 16
# A quiet phone (screen off, another tab) keeps its room this long; so does a laptop that is briefly asleep or offline.
PHONE_AWAY = 2 * 60 * 60
HOST_AWAY = 10 * 60
ROOM_ID = re.compile(r'[A-Za-z0-9_-]{43}')
PACKET = re.compile(r'[A-Za-z0-9+/]{1,12000}={0,2}')


@dataclass
class AudioRoom:
    host: str
    phone: str
    expires: float
    packets: deque = field(default_factory=lambda: deque(maxlen=4))
    last_sequence: int = -1
    host_seen: float = 0


class PhoneAudioRelay:
    def __init__(self):
        self.rooms = {}
        self.changed = threading.Condition()

    def handle(self, payload, token, can_create):
        action = payload.get('action')
        now = time.monotonic()
        with self.changed:
            expired = [key for key, room in self.rooms.items()
                       if room.expires <= now or (room.last_sequence >= 0 and now - room.host_seen > HOST_AWAY)]
            for key in expired:
                del self.rooms[key]
            if action == 'create':
                if not can_create:
                    return 403, {'error': 'Phone Mic needs the private hosted access key.'}
                if len(self.rooms) >= MAX_ROOMS:
                    return 429, {'error': 'All Phone Mic relay rooms are in use.'}
                room_id, host, phone = (secrets.token_urlsafe(32) for _ in range(3))
                self.rooms[room_id] = AudioRoom(host, phone, now + 15 * 60, host_seen=now)
                return 200, {'room': room_id, 'host': host, 'phone': phone}

            if action not in ('push', 'poll', 'stop', 'close'):
                raise ValueError
            room_id = payload.get('room')
            if not isinstance(room_id, str) or not ROOM_ID.fullmatch(room_id):
                raise ValueError
            room = self.rooms.get(room_id)
            if not room:
                return 410, {'error': 'The Phone Mic room ended.'}
            expected = room.phone if action in ('push', 'stop') else room.host
            if not hmac.compare_digest(token, expected.encode('ascii')):
                return 403, {'error': 'The Phone Mic access key is invalid.'}
            if action in ('close', 'stop'):
                del self.rooms[room_id]
                self.changed.notify_all()
                return 200, {}
            if action == 'push':
                sequence, packet = payload.get('sequence'), payload.get('packet')
                if (type(sequence) is not int or not 0 <= sequence <= 2**32 - 1
                        or not isinstance(packet, str) or not PACKET.fullmatch(packet)):
                    raise ValueError
                if sequence > room.last_sequence:
                    room.last_sequence = sequence
                    room.packets.append({'sequence': sequence, 'packet': packet})
                    room.expires = now + PHONE_AWAY
                    self.changed.notify_all()
                return 200, {}

            room.host_seen = now
            self.changed.wait_for(lambda: room_id not in self.rooms or room.packets, timeout=3)
            if room_id not in self.rooms or room.expires <= time.monotonic():
                return 410, {'error': 'The Phone Mic room ended.'}
            packets = list(room.packets)
            room.packets.clear()
            return 200, {'packets': packets}
