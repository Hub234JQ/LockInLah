/**
 * LockInLah Web Push Worker (Cloudflare Workers Free Tier + KV + Cron)
 * Pure Web Crypto RFC 8291 (aes128gcm) + RFC 8292 (VAPID) — zero dependencies.
 *
 * Required Secrets (set via `wrangler secret put` or Cloudflare Dashboard):
 *   VAPID_PUBLIC_KEY   (base64url uncompressed 65-byte P-256 public key)
 *   VAPID_PRIVATE_D    (base64url JWK `d` scalar)
 *   VAPID_SUBJECT      (e.g. "mailto:lockinlah@example.com")
 *
 * Required KV Namespace binding:
 *   PUSH_KV
 */

const ALLOWED_ORIGIN = 'https://hub234jq.github.io';
const FIREBASE_PROJECT_ID = 'revision-quiz-aab03';
const FIREBASE_JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

function corsHeaders(req) {
  const origin = req.headers.get('Origin') || '';
  let local = false; try { const u = new URL(origin); local = u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1'); } catch {}
  const allow = (origin === ALLOWED_ORIGIN || local) ? origin : ALLOWED_ORIGIN;
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  };
}

function isAllowedPushEndpoint(endpoint) {
  try {
    const u = new URL(String(endpoint || ''));
    if (u.protocol !== 'https:') return false;
    const h = u.hostname.toLowerCase();
    return (
      h === 'fcm.googleapis.com' ||
      h === 'android.googleapis.com' ||
      h === 'updates.push.services.mozilla.com' ||
      h.endsWith('.push.apple.com') ||
      h.endsWith('.notify.windows.com') ||
      h.endsWith('.push.services.mozilla.com')
    );
  } catch {
    return false;
  }
}

let cachedJwks = null, cachedJwksAt = 0;
async function getFirebaseJwks() {
  if (cachedJwks && Date.now() - cachedJwksAt < 3600000) return cachedJwks;
  const res = await fetch(FIREBASE_JWKS_URL);
  if (!res.ok) throw new Error('jwks-fetch-failed');
  const data = await res.json();
  cachedJwks = data.keys || [];
  cachedJwksAt = Date.now();
  return cachedJwks;
}

async function verifyFirebaseToken(req) {
  const auth = req.headers.get('Authorization') || '';
  const m = /^Bearer\s+([A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+)$/.exec(auth);
  if (!m) return null;
  try {
    const [hB64, pB64, sB64] = m[1].split('.');
    const header = JSON.parse(new TextDecoder().decode(b64uDecode(hB64)));
    const payload = JSON.parse(new TextDecoder().decode(b64uDecode(pB64)));
    const now = Math.floor(Date.now() / 1000);
    if (header.alg !== 'RS256' || !header.kid) return null;
    if (payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
    if (!payload.sub || typeof payload.sub !== 'string' || (payload.exp || 0) <= now) return null;
    const keys = await getFirebaseJwks();
    const jwk = keys.find(k => k.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      b64uDecode(sB64),
      new TextEncoder().encode(`${hB64}.${pB64}`)
    );
    return ok ? payload.sub : null;
  } catch {
    return null;
  }
}

function jsonResp(req, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(req) },
  });
}

function b64uEncode(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = '';
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64uDecode(str) {
  const s = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const pad = s + '='.repeat((4 - (s.length % 4)) % 4);
  const bin = atob(pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function concatBytes(...arrays) {
  const total = arrays.reduce((sum, a) => sum + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

async function hkdf(salt, ikm, info, length) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info },
    key,
    length * 8
  );
  return new Uint8Array(bits);
}

/** Build RFC 8292 VAPID Authorization header */
async function buildVapidHeader(endpoint, env) {
  const url = new URL(endpoint);
  const aud = `${url.protocol}//${url.host}`;
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const pubBytes = b64uDecode(env.VAPID_PUBLIC_KEY);
  const x = b64uEncode(pubBytes.slice(1, 33));
  const y = b64uEncode(pubBytes.slice(33, 65));
  const privKey = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x, y, d: env.VAPID_PRIVATE_D },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );
  const enc = new TextEncoder();
  const headerB64 = b64uEncode(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claimB64 = b64uEncode(enc.encode(JSON.stringify({ aud, exp, sub: env.VAPID_SUBJECT || 'mailto:lockinlah@example.com' })));
  const unsigned = `${headerB64}.${claimB64}`;
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, privKey, enc.encode(unsigned));
  const jwt = `${unsigned}.${b64uEncode(new Uint8Array(sig))}`;
  return `vapid t=${jwt}, k=${env.VAPID_PUBLIC_KEY}`;
}

/** Encrypt payload using RFC 8291 (aes128gcm) */
async function encryptWebPushPayload(subscription, payloadObj) {
  const enc = new TextEncoder();
  const plaintext = enc.encode(JSON.stringify(payloadObj));
  const uaPublicBytes = b64uDecode(subscription.keys.p256dh);
  const authSecret = b64uDecode(subscription.keys.auth);

  const asKeyPair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPublicBytes = new Uint8Array(await crypto.subtle.exportKey('raw', asKeyPair.publicKey));
  const uaPublicKey = await crypto.subtle.importKey('raw', uaPublicBytes, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const sharedSecret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaPublicKey }, asKeyPair.privateKey, 256));

  const keyInfo = concatBytes(enc.encode('WebPush: info\0'), uaPublicBytes, asPublicBytes);
  const ikm = await hkdf(authSecret, sharedSecret, keyInfo, 32);

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);

  const aesKey = await crypto.subtle.importKey('raw', cek, { name: 'AES-GCM' }, false, ['encrypt']);
  const padded = concatBytes(plaintext, new Uint8Array([2])); // delimiter 0x02
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, padded));

  const rs = new Uint8Array(4);
  new DataView(rs.buffer).setUint32(0, 4096, false);
  const idlen = new Uint8Array([asPublicBytes.length]);
  return concatBytes(salt, rs, idlen, asPublicBytes, ciphertext);
}

async function sendWebPush(subscription, payloadObj, env) {
  if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
    return { ok: false, status: 400 };
  }
  const body = await encryptWebPushPayload(subscription, payloadObj);
  const authHeader = await buildVapidHeader(subscription.endpoint, env);
  const res = await fetch(subscription.endpoint, {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: '86400',
      Urgency: 'high',
    },
    body,
  });
  return { ok: res.ok, status: res.status };
}

function sanitizeItems(items) {
  if (!Array.isArray(items)) return [];
  return items.slice(0, 120).map(it => ({
    key: String(it.key || '').slice(0, 140),
    fireAt: Number(it.fireAt) || 0,
    title: String(it.title || 'LockInLah').slice(0, 120),
    body: String(it.body || '').slice(0, 240),
    open: String(it.open || 'notifs').slice(0, 32),
  })).filter(it => it.key && it.fireAt > 0);
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(req) });
    const url = new URL(req.url);

    if (req.method === 'GET' && url.pathname === '/health') {
      return jsonResp(req, { ok: true, configured: !!(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_D && env.PUSH_KV) });
    }

    if (req.method !== 'POST') return jsonResp(req, { error: 'Method not allowed' }, 405);
    if (!env.PUSH_KV || !env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_D) {
      return jsonResp(req, { error: 'Worker secrets or KV not configured yet' }, 500);
    }

    const uid = await verifyFirebaseToken(req);
    if (!uid) return jsonResp(req, { error: 'Unauthorized' }, 401);

    let data;
    try { data = await req.json(); } catch { return jsonResp(req, { error: 'Invalid JSON' }, 400); }

    const sub = data?.subscription;
    if (!sub?.endpoint || !isAllowedPushEndpoint(sub.endpoint)) {
      return jsonResp(req, { error: 'Invalid or unsupported push endpoint' }, 400);
    }
    const kvKey = 'sub:' + await sha256Hex(uid + ':' + sub.endpoint);

    if (url.pathname === '/unsubscribe') {
      await env.PUSH_KV.delete(kvKey);
      return jsonResp(req, { ok: true });
    }

    if (url.pathname === '/test') {
      const r = await sendWebPush(sub, {
        title: String(data.title || 'LockInLah · Background Push'),
        body: String(data.body || 'Background push notifications are active — works even when the app is closed!'),
        tag: 'lockinlah-push-test-' + Date.now(),
        open: String(data.open || 'notifs'),
      }, env);
      return jsonResp(req, { ok: r.ok, status: r.status }, r.ok ? 200 : 502);
    }

    if (url.pathname === '/subscribe' || url.pathname === '/sync') {
      const existing = await env.PUSH_KV.get(kvKey, 'json');
      const sent = (existing && typeof existing.sent === 'object') ? existing.sent : {};
      const now = Date.now();
      for (const k of Object.keys(sent)) {
        if ((sent[k] || 0) < now - 14 * 86400000) delete sent[k];
      }
      const record = {
        subscription: sub,
        items: sanitizeItems(data.items),
        sent,
        updatedAt: now,
      };
      await env.PUSH_KV.put(kvKey, JSON.stringify(record));
      return jsonResp(req, { ok: true, count: record.items.length });
    }

    return jsonResp(req, { error: 'Not found' }, 404);
  },

  async scheduled(_event, env) {
    if (!env.PUSH_KV || !env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_D) return;
    const now = Date.now();
    let cursor;
    do {
      const list = await env.PUSH_KV.list({ prefix: 'sub:', cursor, limit: 100 });
      cursor = list.list_complete ? undefined : list.cursor;
      for (const entry of list.keys) {
        const rec = await env.PUSH_KV.get(entry.name, 'json');
        if (!rec?.subscription?.endpoint || !Array.isArray(rec.items)) continue;
        const sent = rec.sent || {};
        let dirty = false, dead = false;
        for (const it of rec.items) {
          if (sent[it.key]) continue;
          if (now >= it.fireAt && now <= it.fireAt + 12 * 3600000) {
            const res = await sendWebPush(rec.subscription, {
              title: it.title,
              body: it.body,
              tag: 'rem-' + it.key,
              open: it.open || 'notifs',
            }, env);
            if (res.status === 404 || res.status === 410) {
              dead = true;
              break;
            }
            if (res.ok) {
              sent[it.key] = now;
              dirty = true;
            }
          }
        }
        if (dead) {
          await env.PUSH_KV.delete(entry.name);
        } else if (dirty) {
          rec.sent = sent;
          rec.updatedAt = now;
          await env.PUSH_KV.put(entry.name, JSON.stringify(rec));
        }
      }
    } while (cursor);
  },
};
