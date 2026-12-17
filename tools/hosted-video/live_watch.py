"""Bounded, in-memory transport for encrypted Live Watch packets."""
import hmac
import re
import secrets
import threading
import time


ID = re.compile(r'[A-Za-z0-9_-]{32,64}')
PACKET = re.compile(r'[A-Za-z0-9+/]+={0,2}')
MAX_PACKET = 176_000
MAX_REQUEST = 1_500_000
MAX_QUEUE = 12
IDLE_SECONDS = 90
PHONE_IDLE_SECONDS = 45


class PacketQueue:
    def __init__(self):
        self.delivered = 0
        self.sequence = 0
        self.packets = []


class Room:
    def __init__(self):
        self.tokens = {side: secrets.token_urlsafe(32) for side in ('host', 'phone')}
        self.queues = {side: PacketQueue() for side in self.tokens}
        self.phone = None
        self.phone_active = None
        self.active = time.monotonic()


class LiveWatchRelay:
    def __init__(self):
        self.changed = threading.Condition()
        self.rooms = {}

    def handle(self, payload, token, admin=False):
        action = payload.get('action')
        with self.changed:
            now = time.monotonic()
            for room_id, room in list(self.rooms.items()):
                if now - room.active > IDLE_SECONDS:
                    del self.rooms[room_id]
            if action == 'create':
                if not admin:
                    return 403, {'error': 'Check the hosted connection in Settings.'}
                if len(self.rooms) >= 8:
                    return 429, {'error': 'The relay is busy. Try again shortly.'}
                room_id, room = secrets.token_urlsafe(24), Room()
                self.rooms[room_id] = room
                return 200, {'room': room_id, **room.tokens}
            room_id, side = payload.get('room'), payload.get('side')
            if not isinstance(room_id, str) or not ID.fullmatch(room_id) or side not in ('host', 'phone'):
                return 400, {'error': 'Invalid relay request.'}
            room = self.rooms.get(room_id)
            if not room:
                return 410, {'error': 'This room has ended. Start a new room on the laptop.'}
            if not hmac.compare_digest(token, room.tokens[side].encode()):
                return 403, {'error': 'This device cannot use the room.'}
            if action == 'close' and side == 'host':
                del self.rooms[room_id]
                self.changed.notify_all()
                return 200, {}
            if action != 'exchange':
                return 400, {'error': 'Invalid relay request.'}
            viewer = payload.get('viewer')
            incoming = room.queues[side]
            outgoing = room.queues['phone' if side == 'host' else 'host']
            seq, ack, packets = payload.get('seq'), payload.get('ack'), payload.get('packets')
            if (type(seq) is not int or type(ack) is not int or not isinstance(packets, list) or len(packets) > 8
                    or not 0 <= seq <= outgoing.sequence or not 0 <= ack <= incoming.sequence
                    or any(not isinstance(item, str) or not 1 <= len(item) <= MAX_PACKET
                           or not PACKET.fullmatch(item) for item in packets)):
                return 400, {'error': 'Invalid relay packet.'}
            if side == 'phone':
                if not isinstance(viewer, str) or not ID.fullmatch(viewer):
                    return 400, {'error': 'Invalid viewer.'}
                if room.phone and room.phone != viewer:
                    return 409, {'error': 'This laptop is already sharing with a phone.'}
                room.phone = viewer
                room.phone_active = now
            elif room.phone_active is not None and now - room.phone_active > PHONE_IDLE_SECONDS:
                del self.rooms[room_id]
                self.changed.notify_all()
                return 410, {'error': 'The phone stopped responding.'}
            room.active = now
            if ack > incoming.delivered:
                del incoming.packets[:ack - incoming.delivered]
                incoming.delivered = ack
            new = packets[outgoing.sequence - seq:]
            if len(outgoing.packets) + len(new) > MAX_QUEUE:
                return 429, {'error': 'Waiting for the other device.'}
            outgoing.packets.extend(new)
            outgoing.sequence += len(new)
            self.changed.notify_all()
            # The host must hear about the first viewer even before there are packets.
            if payload.get('wait') is True and not packets and not incoming.packets:
                known_phone = bool(payload.get('connected'))
                self.changed.wait_for(lambda: room_id not in self.rooms or incoming.packets
                                      or (side == 'host' and bool(room.phone) != known_phone), timeout=8)
            if room_id not in self.rooms:
                return 410, {'error': 'This room has ended.'}
            return 200, {'connected': room.phone is not None, 'sent': outgoing.sequence,
                         'first': incoming.delivered, 'packets': incoming.packets[:8]}
