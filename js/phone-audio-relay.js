const relayId = value => /^[A-Za-z0-9_-]{43}$/.test(value || '');
const toBase64 = bytes => btoa(String.fromCharCode(...bytes));
const fromBase64 = value => Uint8Array.from(atob(value), char => char.charCodeAt(0));
const encoder = new TextEncoder();
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function normalizedEndpoint(value) {
  const address = new URL(value);
  const local = location.hostname === 'localhost' && address.hostname === 'localhost';
  if (!(address.protocol === 'https:' || local && address.protocol === 'http:') ||
      address.username || address.password || address.search || address.hash || address.href.length > 200) {
    throw new Error('Enter the Phone Mic relay’s HTTPS address.');
  }
  return address.href.replace(/\/+$/, '');
}

export function phoneAudioSettings(config) {
  let endpoint;
  try { endpoint = normalizedEndpoint(config?.endpoint); }
  catch { throw new Error('Enter the Phone Mic relay’s HTTPS address.'); }
  if (!/^[A-Za-z0-9._~+\/-]{32,}={0,2}$/.test(config?.token || '')) {
    throw new Error('Enter the relay’s private access key.');
  }
  return {endpoint, token: config.token};
}

function validPhoneAudioConfig(config) {
  if (!config || !relayId(config.room) || !relayId(config.phone) ||
      !/^[A-Za-z0-9+/]{43}=$/.test(config.key || '')) return false;
  try { return config.endpoint === normalizedEndpoint(config.endpoint); }
  catch { return false; }
}

async function request(endpoint, token, body, lifetime, timeout = 6000) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (lifetime?.aborted) cancel();
  lifetime?.addEventListener('abort', cancel, {once: true});
  const timer = setTimeout(cancel, timeout);
  try {
    const response = await fetch(endpoint + '/phone-audio', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + token},
      body: JSON.stringify(body), signal: controller.signal, redirect: 'error',
      credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: body.action === 'close' || body.action === 'stop'
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result) {
      const error = new Error(result?.error || 'The Phone Mic relay is unavailable.');
      error.status = response.status;
      throw error;
    }
    return result;
  } finally {
    clearTimeout(timer);
    lifetime?.removeEventListener('abort', cancel);
  }
}

export async function createPhoneAudio(config) {
  const {endpoint, token} = phoneAudioSettings(config);
  const health = await fetch(endpoint + '/health', {
    credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(35000)
  });
  if (!health.ok || (await health.json()).phoneAudioRelay !== true) {
    const error = new Error('The hosted service does not have the Phone Mic relay yet.');
    error.code = 'phone-audio-unavailable';
    throw error;
  }
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const created = await request(endpoint, token, {action: 'create'}, null, 40000);
  const connection = {endpoint, room: created.room, phone: created.phone, key: toBase64(bytes)};
  if (!relayId(created.host) || !validPhoneAudioConfig(connection)) throw new Error('The hosted service returned an invalid Phone Mic room.');
  return {connection, host: created.host};
}

export function closePhoneAudio({connection, host}) {
  const {endpoint, room} = connection;
  return request(endpoint, host, {action: 'close', room}).catch(() => {});
}

async function channel(connection, token, stopAction) {
  if (!validPhoneAudioConfig(connection)) throw new Error('The Phone Mic pairing details are invalid.');
  const {endpoint, room} = connection;
  const key = await crypto.subtle.importKey('raw', fromBase64(connection.key), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const controller = new AbortController();
  const parameters = (sequence, iv) => ({name: 'AES-GCM', iv, additionalData: encoder.encode(room + ':' + sequence)});
  return {
    signal: controller.signal,
    send: (action, fields) => request(endpoint, token, {action, room, ...fields}, controller.signal),
    async encrypt(sequence, audio) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const cipher = new Uint8Array(await crypto.subtle.encrypt(parameters(sequence, iv), key, audio));
      const packet = new Uint8Array(iv.byteLength + cipher.byteLength);
      packet.set(iv);
      packet.set(cipher, iv.byteLength);
      return toBase64(packet);
    },
    async decrypt({sequence, packet}) {
      const bytes = fromBase64(packet);
      return crypto.subtle.decrypt(parameters(sequence, bytes.subarray(0, 12)), key, bytes.subarray(12));
    },
    close() {
      if (controller.signal.aborted) return;
      controller.abort();
      return request(endpoint, token, {action: stopAction, room}).catch(() => {});
    }
  };
}

export async function receivePhoneAudio(room, context, onState) {
  const relay = await channel(room.connection, room.host, 'close');
  const destination = context.createMediaStreamDestination();
  const players = new Set();
  let playAt = 0;
  let lastSequence = -1;
  let lastAudio = 0;
  let failedSince = 0;
  let connected = false;
  let queued = 0.15;

  function setConnected(value) {
    if (connected === value || relay.signal.aborted) return;
    connected = value;
    onState(value ? 'connected' : 'reconnecting');
  }

  function schedule(audio) {
    const samples = new Int16Array(audio);
    if (samples.length !== 1600) return;
    const now = context.currentTime;
    if (playAt > now + 0.45 || context.state !== 'running') return;
    const buffer = context.createBuffer(1, samples.length, 16000);
    const values = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) values[i] = samples[i] / 32768;
    const player = context.createBufferSource();
    player.buffer = buffer;
    player.connect(destination);
    players.add(player);
    player.onended = () => { players.delete(player); player.disconnect(); };
    playAt = playAt < now ? now + 0.15 : playAt;
    queued += (playAt - now - queued) * 0.1;
    player.start(playAt);
    playAt += buffer.duration;
  }

  async function poll() {
    while (!relay.signal.aborted) {
      try {
        const result = await relay.send('poll');
        if (relay.signal.aborted) return;
        failedSince = 0;
        for (const item of result.packets) {
          if (!Number.isSafeInteger(item.sequence) || item.sequence <= lastSequence) continue;
          const audio = await relay.decrypt(item).catch(() => null);
          if (relay.signal.aborted) return;
          if (audio?.byteLength !== 3200) continue;
          lastSequence = item.sequence;
          lastAudio = Date.now();
          schedule(audio);
          setConnected(true);
        }
        if (Date.now() - lastAudio > 4200) setConnected(false);
      } catch (error) {
        if (relay.signal.aborted) return;
        failedSince ||= Date.now();
        if ([403, 404, 410].includes(error.status) || Date.now() - failedSince > 60000) {
          onState('ended');
          return;
        }
        setConnected(false);
        await wait(400);
      }
    }
  }

  return {
    stream: destination.stream,
    start: poll,
    resume: () => context.resume(),
    // Seconds from voice to pitch reading: packet, network and analysis (about 0.33 s, measured), then the current queue.
    delay: () => 0.33 + queued,
    close() {
      for (const player of players) player.stop();
      destination.stream.getTracks().forEach(track => track.stop());
      return relay.close();
    }
  };
}

export async function sendPhoneAudio(connection, context, stream, onState, active) {
  const relay = await channel(connection, connection.phone, 'stop');
  if (!context.audioWorklet) throw new Error('Open this code in a browser that supports microphone audio over HTTPS.');
  await context.audioWorklet.addModule(new URL('phone-audio-capture.js?v=1', import.meta.url));
  if (!active()) return;
  let input = context.createMediaStreamSource(stream);
  const processor = new AudioWorkletNode(context, 'phone-audio-capture', {outputChannelCount: [1]});
  const silent = context.createGain();
  silent.gain.value = 0;
  input.connect(processor).connect(silent).connect(context.destination);
  let latest;
  let busy = false;
  let sequence = 0;
  let reported;
  let failedSince = 0;

  function report(state) {
    if (reported === state || relay.signal.aborted) return;
    reported = state;
    onState(state);
  }

  async function send() {
    if (busy) return;
    busy = true;
    while (latest && !relay.signal.aborted && active()) {
      const audio = latest;
      latest = null;
      const currentSequence = sequence++;
      try {
        const packet = await relay.encrypt(currentSequence, audio);
        if (relay.signal.aborted || !active()) break;
        await relay.send('push', {sequence: currentSequence, packet});
        failedSince = 0;
        report('connected');
      } catch (error) {
        failedSince ||= Date.now();
        if ([403, 404, 410].includes(error.status) || Date.now() - failedSince > 60000) {
          report('ended');
          break;
        }
        report('reconnecting');
        await wait(350);
      }
    }
    busy = false;
  }

  processor.port.onmessage = event => {
    latest = event.data;
    void send();
  };
  return {
    // A new microphone stream after a phone call or another app took the old one.
    swap(next) { input.disconnect(); input = context.createMediaStreamSource(next); input.connect(processor); },
    close() {
      processor.port.onmessage = null;
      input.disconnect();
      processor.disconnect();
      silent.disconnect();
      return relay.close();
    }
  };
}
