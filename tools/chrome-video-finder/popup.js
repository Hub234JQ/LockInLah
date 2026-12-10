function collectMediaLinks() {
  const videos = [...document.querySelectorAll('video')];
  if (videos.some(video => video.mediaKeys)) return { protected: true, links: [] };

  const mediaPattern = /\.(m3u8|mpd|mp4|webm|mov|m4v)$/i;
  const privateQuery = /^(?:x-amz-.*|token|auth|authorization|sig|signature|key-pair-id|policy|hdnea|jwt|expires)$/i;
  const links = new Map();

  function add(raw, directVideo = false) {
    if (!raw || raw.length > 4096) return;
    let url;
    try { url = new URL(raw, document.baseURI); } catch { return; }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return;
    if ([...url.searchParams.keys()].some(key => privateQuery.test(key))) return;
    const suffix = url.pathname.match(mediaPattern)?.[1]?.toLowerCase();
    if (!suffix && !directVideo) return;
    url.hash = '';
    const kind = suffix === 'm3u8' ? 'HLS stream' : suffix === 'mpd' ? 'DASH stream' : 'Video file';
    links.set(url.href, {url: url.href, kind, host: url.host});
  }

  for (const video of videos) {
    add(video.currentSrc || video.getAttribute('src'), true);
    for (const source of video.querySelectorAll('source[src]')) add(source.getAttribute('src'), true);
  }
  for (const entry of performance.getEntriesByType('resource').slice(-300).reverse()) {
    add(entry.name);
  }
  return { protected: false, links: [...links.values()].slice(0, 12) };
}

const status = document.getElementById('status');
const results = document.getElementById('streams');
const retry = document.getElementById('retry');

async function scan() {
  retry.disabled = true;
  results.replaceChildren();
  status.textContent = 'Looking for media links…';
  try {
    const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
    const target = {tabId: tab.id, allFrames: true};
    let frames;
    try {
      frames = await chrome.scripting.executeScript({target, func: collectMediaLinks});
    } catch {
      frames = await chrome.scripting.executeScript({target: {tabId: tab.id}, func: collectMediaLinks});
    }
    const links = new Map(frames.flatMap(frame => frame.result?.links || []).map(link => [link.url, link]));
    if (!links.size) {
      status.textContent = frames.some(frame => frame.result?.protected)
        ? 'This player is using protected media.'
        : 'No usable media link found. Start playback and scan again. Some embedded players keep their media links private.';
      return;
    }
    status.textContent = 'Choose a link to check its available qualities in the local downloader.';
    for (const link of [...links.values()].slice(0, 12)) {
      const button = document.createElement('button');
      button.type = 'button';
      const file = new URL(link.url).pathname.split('/').pop();
      button.textContent = [link.kind, link.host, file?.slice(0, 60)].filter(Boolean).join(' · ');
      button.addEventListener('click', () => chrome.tabs.create({
        url: 'http://127.0.0.1:8766/#url=' + encodeURIComponent(link.url),
      }));
      results.append(button);
    }
  } catch {
    status.textContent = 'Open an HTTP or HTTPS video page, then click the extension again.';
  } finally {
    retry.disabled = false;
  }
}

retry.addEventListener('click', scan);
scan();
