/* ============================================================================
   LockInLah — SG Bus Arrivals Worker (Cloudflare)
   Proxies LTA DataMall "Bus Arrival" so the browser can read live bus times.
   The LTA AccountKey stays a Worker SECRET — it is never sent to the browser.

   SETUP (owner does this once):
   1. Get a free LTA AccountKey:
      https://datamall.lta.gov.sg/content/datamall/en/request-for-api.html
   2. Deploy this Worker (from the backend/api/ folder):
        npx wrangler deploy bus-worker.js --name lockinlah-bus
   3. Store the key as a secret (you'll paste the AccountKey when prompted):
        npx wrangler secret put LTA_KEY --name lockinlah-bus
   4. Your Worker URL will be something like:
        https://lockinlah-bus.<your-subdomain>.workers.dev
      Put that URL in the app (SG Transport → Bus → "Set bus data source").

   USAGE from the app:
     GET  <worker>/arrivals?stop=83139            -> arrivals for one stop
     GET  <worker>/arrivals?stop=83139&svc=15     -> one service only
   ============================================================================ */

const LTA_BASE = 'https://datamall2.mytransport.sg/ltaodataservice';

// Only your own site may call this Worker (CORS allow-list).
const ALLOWED_ORIGINS = [
  'https://hub234jq.github.io',
  'http://localhost:8765',
  'http://127.0.0.1:8765',
];

function corsHeaders(origin) {
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
  };
}

function minutesUntil(iso) {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (isNaN(t)) return null;
  const mins = Math.floor((t - Date.now()) / 60000); // LTA counts whole minutes left: 7 min 50 s is 7, never 8
  return mins < 0 ? 0 : mins;
}
const secondsUntil = iso => { const t = new Date(iso).getTime(); return isNaN(t) ? null : Math.round((t - Date.now()) / 1000); };

const LOAD = { SEA: 'Seats available', SDA: 'Standing available', LSD: 'Limited standing' };
const TYPE = { SD: 'Single', DD: 'Double', BD: 'Bendy' };

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const cors = corsHeaders(origin);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const url = new URL(request.url);

    // ---- /stops : the full list of SG bus stops (code, name, road, lat, lng) ----
    // Cached for a day; used by the app for "near me" (GPS) and search-by-name.
    if (url.pathname.endsWith('/stops')) {
      if (!env.LTA_KEY) {
        return new Response(JSON.stringify({ error: 'Worker is missing the LTA_KEY secret.' }), {
          status: 500, headers: { ...cors, 'Content-Type': 'application/json' },
        });
      }
      const cache = caches.default;
      const cacheKey = new Request(url.origin + '/stops-cache-v1');
      let hit = await cache.match(cacheKey);
      if (hit) {
        const body = await hit.text();
        return new Response(body, { headers: { ...cors, 'Content-Type': 'application/json' } });
      }
      // LTA returns 500 stops per call; page with $skip until a short page.
      const stops = [];
      for (let skip = 0; skip < 6000; skip += 500) {
        let page;
        try {
          const r = await fetch(`${LTA_BASE}/BusStops?$skip=${skip}`, { headers: { AccountKey: env.LTA_KEY, accept: 'application/json' } });
          if (!r.ok) break;
          page = await r.json();
        } catch { break; }
        const rows = page.value || [];
        for (const s of rows) stops.push([s.BusStopCode, s.Description, s.RoadName, s.Latitude, s.Longitude]);
        if (rows.length < 500) break;
      }
      const body = JSON.stringify({ stops, at: Date.now() });
      // Cache for 24h (the stop list changes very rarely).
      const resp = new Response(body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=86400' } });
      await cache.put(cacheKey, resp.clone());
      return new Response(body, { headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    if (!url.pathname.endsWith('/arrivals')) {
      return new Response(JSON.stringify({ error: 'Use /arrivals?stop=<code> or /stops' }), {
        status: 404, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const stop = (url.searchParams.get('stop') || '').trim();
    const svc = (url.searchParams.get('svc') || '').trim();
    if (!/^\d{5}$/.test(stop)) {
      return new Response(JSON.stringify({ error: 'stop must be a 5-digit bus stop code' }), {
        status: 400, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }
    if (!env.LTA_KEY) {
      return new Response(JSON.stringify({ error: 'Worker is missing the LTA_KEY secret. See setup notes.' }), {
        status: 500, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    let ltaUrl = `${LTA_BASE}/v3/BusArrival?BusStopCode=${encodeURIComponent(stop)}`;
    if (svc) ltaUrl += `&ServiceNo=${encodeURIComponent(svc)}`;

    let data;
    try {
      const r = await fetch(ltaUrl, { headers: { AccountKey: env.LTA_KEY, accept: 'application/json' } });
      if (!r.ok) {
        return new Response(JSON.stringify({ error: `LTA responded ${r.status}` }), {
          status: 502, headers: { ...cors, 'Content-Type': 'application/json' },
        });
      }
      data = await r.json();
    } catch (e) {
      return new Response(JSON.stringify({ error: 'Could not reach LTA DataMall' }), {
        status: 502, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    // Flatten to a small, app-friendly shape: next 3 arrivals per service.
    const services = (data.Services || []).map(s => ({
      no: s.ServiceNo,
      operator: s.Operator,
      next: [s.NextBus, s.NextBus2, s.NextBus3]
        .filter(b => b && b.EstimatedArrival)
        .map(b => ({
          mins: minutesUntil(b.EstimatedArrival),
          sec: secondsUntil(b.EstimatedArrival), // seconds left, so the app can count down by itself
          live: Number(b.Monitored) === 1, // false: from the timetable, the bus is not tracked yet
          load: LOAD[b.Load] || b.Load || '',
          type: TYPE[b.Type] || b.Type || '',
          feature: b.Feature === 'WAB' ? 'Wheelchair' : '',
        })),
    })).sort((a, b) => (a.next[0]?.mins ?? 999) - (b.next[0]?.mins ?? 999));

    return new Response(JSON.stringify({ stop, services, at: Date.now() }), {
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  },
};
