export function privateMangaOrigin(value) {
  try {
    const url = new URL(String(value).trim());
    if (url.protocol === 'https:' && url.pathname === '/' && !url.username && !url.password &&
        !url.port && !url.search && !url.hash && /^[a-z\d-]+(?:\.[a-z\d-]+)+$/i.test(url.hostname)) return url.origin;
  } catch {}
  return '';
}

export function privateMangaWorkerCode(provider, token, site, additional = '', reader = '', fc = false) {
  if ((!provider && !reader && !fc) || (provider && !privateMangaOrigin(provider)) || (additional && !privateMangaOrigin(additional)) ||
      (reader && !privateMangaOrigin(reader)) || !/^[a-f0-9]{64}$/.test(token)) {
    throw new Error('Enter valid HTTPS provider homepages.');
  }
  return 'export default (' + privateMangaWorker.toString() + ')(' +
    [provider, token, site, additional, reader, fc === true].map(value => JSON.stringify(value)).join(', ') + ');\n';
}

function privateMangaWorker(provider, token, site, additional, reader, fc) {
  const slug = /^(?:[a-z0-9-]|%[89a-f][0-9a-f]){1,300}$/i;
  return {
    async fetch(request) {
      const cors = {
        'Access-Control-Allow-Origin': site,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'authorization, content-type',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Vary': 'Origin'
      };
      const reply = (body, status) => new Response(body, {
        status, headers: { ...cors, 'Content-Type': 'text/plain; charset=utf-8' }
      });
      if (request.headers.get('Origin') !== site) return new Response(null, { status: 403 });
      if (request.method === 'OPTIONS') return reply(null, 204);
      if (request.method !== 'POST') return reply('Method not allowed.', 405);
      if (request.headers.get('Authorization') !== 'Bearer ' + token) return reply('Access denied.', 401);
      let params;
      try {
        const body = await request.text();
        if (body.length > 2048) return reply('Request too large.', 413);
        params = JSON.parse(body);
      } catch { return reply('Invalid request.', 400); }
      if (!params || typeof params !== 'object') return reply('Invalid request.', 400);
      const { op, title, chapter, mode, page, q, format, image } = params;
      const serial = format === 'serial';
      const readerFormat = format === 'reader';
      const fcFormat = format === 'fc';
      const origin = fcFormat ? (fc ? 'https://hentaifc.com' : '') : readerFormat ? reader : serial ? additional : provider;
      if (!origin) return reply('Catalog unavailable.', 404);
      const url = new URL(origin);
      const galleryReader = readerFormat && /^(?:www\.)?9hentai\.so$/i.test(url.hostname);
      if (op === 'catalog' && typeof q === 'string' && q.length <= 180 &&
          Number.isInteger(page) && page >= 1 && page <= 200) {
        const suffix = page > 1 ? 'page/' + page + '/' : '';
        if (fcFormat) {
          if (page > 1) url.pathname = '/page/' + page;
          if (q) {
            url.searchParams.set('search', q);
            url.searchParams.set('search_by', 'title');
          }
        } else if (galleryReader) {
          if (page > 1) url.searchParams.set('page', page);
        } else if (readerFormat) {
          url.pathname = q ? '/search' : mode === 'latest' ? '/browse' : '/browse/most-viewed';
          if (q) url.searchParams.set('q', q.slice(0, 100));
          if (page > 1) url.searchParams.set('page', page);
        } else if (serial) {
          url.pathname = '/browse';
          if (page > 1) url.searchParams.set('page', page);
          if (q) url.searchParams.set('q', q);
          else url.searchParams.set('sort', mode === 'latest' ? 'latest' : 'popular');
        } else if (q) {
          url.pathname = '/' + suffix;
          url.searchParams.set('s', q);
          url.searchParams.set('post_type', 'wp-manga');
        } else {
          url.pathname = '/manga/' + suffix;
          url.searchParams.set('m_orderby', mode === 'latest' ? 'latest' : 'views');
        }
      } else if (fcFormat) {
        if (typeof title !== 'string' || !/^[a-z0-9][a-z0-9-]{0,249}$/i.test(title) ||
            (op !== 'detail' && (op !== 'chapter' || typeof chapter !== 'string' || !/^c\d+(?:[.-]\d+)*$/i.test(chapter)))) {
          return reply('Invalid catalog title or chapter.', 400);
        }
        url.pathname = '/e/' + title + (op === 'chapter' ? '/' + chapter : '');
      } else if (galleryReader) {
        if (typeof title !== 'string' || !/^\d{1,12}$/.test(title) ||
            (op !== 'detail' && (op !== 'chapter' || chapter !== '1'))) {
          return reply('Invalid gallery or chapter.', 400);
        }
        url.pathname = '/g/' + title + '/' + (op === 'chapter' ? '1/' : '');
      } else if (readerFormat) {
        const book = typeof title === 'string' && /^([a-z-]{1,32})\/(\d+-[a-z0-9-]{1,280})$/i.exec(title);
        if (!book || (op !== 'detail' && (op !== 'chapter' || typeof chapter !== 'string' || !/^\d{1,15}$/.test(chapter)))) {
          return reply('Invalid reader title or chapter.', 400);
        }
        url.pathname = op === 'detail' ? '/' + title : '/reader/' + book[2] + '/' + chapter + '/page-1';
      } else if (['detail', 'chapter', 'image'].includes(op) && typeof title === 'string' && slug.test(title) &&
          (op === 'detail' || (typeof chapter === 'string' && (serial ? /^[a-f0-9]{24}$/.test(chapter) : slug.test(chapter))))) {
        if (serial) url.pathname = '/title-detail/' + title + (op !== 'detail' ? '/chapters/' + chapter : '');
        else {
          url.pathname = '/manga/' + title + '/' + (op !== 'detail' ? chapter + '/' : '');
          if (op !== 'detail') url.searchParams.set('style', 'list');
        }
      } else {
        return reply('Invalid catalog or chapter request.', 400);
      }
      try {
        const upstream = await fetch(url, {
          redirect: 'manual', signal: AbortSignal.timeout(14000),
          headers: { Accept: 'text/html' }
        });
        if (upstream.status === 404 && op === 'catalog' && (q || page > 1)) return reply('', 200);
        if (!upstream.ok || !upstream.headers.get('Content-Type')?.includes('text/html')) {
          return reply('The provider returned HTTP ' + upstream.status + '.', 502);
        }
        if (op === 'image') {
          let target;
          try { target = new URL(image); } catch { return reply('Invalid image URL.', 400); }
          if (target.protocol !== 'https:' || target.username || target.password || target.port ||
              !/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(target.hostname) ||
              /\.(?:local|localhost|internal|test|invalid)$/i.test(target.hostname) ||
              (!serial && target.origin !== url.origin && target.hostname !== 'images.' + url.hostname)) {
            return reply('Image host unavailable.', 403);
          }
          const html = await upstream.text();
          const literal = JSON.stringify(target.href);
          const encoded = JSON.stringify(literal).slice(1, -1);
          const present = html.includes(encoded) || [...html.matchAll(/\b(?:src|data-src)=["']([^"'<>]+)["']/gi)]
            .some(([, value]) => value.trim().replaceAll('&amp;', '&') === target.href);
          if (!present) {
            return reply('Image is missing from this chapter.', 404);
          }
          const response = await fetch(target, {
            redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { Accept: 'image/*' }
          });
          const type = response.headers.get('Content-Type')?.split(';')[0].toLowerCase() || '';
          if (!response.ok || !/^image\/(?:jpeg|png|webp|avif|gif)$/.test(type)) {
            return reply('The image server did not return a readable page.', 502);
          }
          return new Response(response.body, { headers: { ...cors, 'Content-Type': type } });
        }
        return reply(upstream.body, 200);
      } catch { return reply('The provider did not respond.', 502); }
    }
  };
}

const slug = '(?:[a-z0-9-]|%[89a-f][0-9a-f]){1,300}';
const titlePath = new RegExp('^/manga/(' + slug + ')/?$', 'i');
const chapterPath = new RegExp('^/manga/(' + slug + ')/(' + slug + ')/?$', 'i');

function providerUrl(raw, origin, image = false) {
  raw = typeof raw === 'string' ? raw.trim() : '';
  if (!raw || /['"<>\\\s]/.test(raw)) return null;
  try {
    const url = new URL(raw, origin);
    if (url.username || url.password) return null;
    if (url.origin === origin) return url;
    if (image && url.origin === 'https://images.' + new URL(origin).hostname) return url;
  } catch {}
  return null;
}

function imageUrl(img, origin) {
  return providerUrl(img?.getAttribute('data-src') || img?.getAttribute('data-lazy-src') ||
    img?.getAttribute('src'), origin, true)?.href || '';
}

function content(html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content;
}

export function privateMangaDescription(html, title) {
  const doc = content(html);
  const normalize = value => value?.replace(/\s+/g, ' ').trim() || '';
  const elements = doc.querySelectorAll('.summary__content, .manga-summary, .manga-description, [itemprop="description"]');
  const metadata = doc.querySelectorAll('meta[property="og:description"], meta[name="description"]');
  const candidates = [...elements].map(el => el.getAttribute('content') || el.textContent);
  candidates.push(...[...metadata].map(el => el.getAttribute('content')));
  return candidates.map(normalize).find(value =>
    value.length > 20 && value.toLowerCase() !== normalize(title).toLowerCase()
  )?.slice(0, 2400) || '';
}

export function privateMangaCatalog(html, origin, page, serial = false) {
  if (serial) return serialCatalog(html, origin, page);
  const doc = content(html), entries = new Map();
  for (const link of doc.querySelectorAll('.post-title a[href]')) {
    const slug = titlePath.exec(providerUrl(link.getAttribute('href'), origin)?.pathname || '')?.[1];
    const title = link.textContent.trim().slice(0, 220);
    if (!slug || !title || entries.has(slug)) continue;
    const card = link.closest('.page-item-detail, .c-tabs-item__content');
    entries.set(slug, { slug, title, cover: imageUrl(card?.querySelector('.item-thumb img, .tab-thumb img'), origin) });
  }
  const nextPage = [...doc.querySelectorAll('a[href]')].some(link =>
    new RegExp('^/(?:manga/)?page/' + (page + 1) + '/?$').test(providerUrl(link.getAttribute('href'), origin)?.pathname || ''));
  return { entries: [...entries.values()], nextPage };
}

export function privateMangaChapters(html, origin, title, serial = false) {
  if (serial) return serialChapters(html, origin, title);
  const entries = new Map();
  for (const link of content(html).querySelectorAll('.wp-manga-chapter a[href]')) {
    const path = chapterPath.exec(providerUrl(link.getAttribute('href'), origin)?.pathname || '');
    if (path?.[1] !== title || entries.has(path[2])) continue;
    const label = link.textContent.trim().replace(/\s+/g, ' ').slice(0, 120);
    entries.set(path[2], { slug: path[2], label: label || 'Chapter' });
  }
  return [...entries.values()];
}

export function privateMangaPages(html, origin, serial = false) {
  if (serial) return serialPages(html);
  return [...content(html).querySelectorAll('img.wp-manga-chapter-img')].map(img => imageUrl(img, origin)).filter(Boolean);
}

const serialTitle = new RegExp('^/title-detail/(' + slug + ')/?$','i');
const serialChapter = new RegExp('^/title-detail/(' + slug + ')/chapters/([a-f0-9]{24})/?$','i');

function secureImage(raw) {
  raw = typeof raw === 'string' ? raw.trim() : '';
  if (!raw || /['"<>\\\s]/.test(raw)) return null;
  try {
    const url = new URL(raw);
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port) return url;
  } catch {}
  return null;
}

function serialCatalog(html, origin, page) {
  const doc = content(html), entries = new Map();
  let nextPage = false;
  for (const item of doc.querySelectorAll('a[href]')) {
    const url = providerUrl(item.getAttribute('href'), origin);
    if (!url) continue;
    if (url.pathname === '/browse' && url.searchParams.get('page') === String(page + 1)) nextPage = true;
    const slug = serialTitle.exec(url.pathname)?.[1];
    const title = item.querySelector('h3')?.textContent.trim().slice(0, 220);
    if (!slug || !title || entries.has(slug)) continue;
    const cover = secureImage(item.querySelector('img[src]')?.getAttribute('src'))?.href || '';
    entries.set(slug, { slug, title, cover });
  }
  return { entries: [...entries.values()], nextPage };
}

function serialChapters(html, origin, title) {
  const entries = new Map();
  for (const link of content(html).querySelectorAll('a[href]')) {
    const path = serialChapter.exec(providerUrl(link.getAttribute('href'), origin)?.pathname || '');
    if (path?.[1] !== title || entries.has(path[2])) continue;
    const label = [...link.querySelectorAll('span')].map(span => span.textContent.trim()).find(text => /^chapter\b/i.test(text));
    if (label) entries.set(path[2], { slug: path[2], label: label.slice(0, 120) });
  }
  return [...entries.values()].sort((a,b)=>b.label.localeCompare(a.label, 'en', { numeric: true }));
}

function serialPages(html) {
  const doc = content(html);
  const seedImages = [...doc.querySelectorAll('img[alt][src]')].filter(img => /\bPage \d+$/.test(img.alt));
  const hosts = new Set(seedImages.map(img => secureImage(img.getAttribute('src'))?.host).filter(Boolean));
  if (!hosts.size) return [];
  // Decode the structured page list alongside the preview images without running the provider scripts.
  for (const script of doc.querySelectorAll('script:not([src])')) {
    const call = /^self\.__next_f\.push\((.*)\)$/.exec(script.textContent);
    if (!call) continue;
    try {
      const [, data] = JSON.parse(call[1]);
      if (typeof data !== 'string') continue;
      const list = /"pages":\s*(\[\s*"[^\]]+\])/.exec(data)?.[1];
      if (!list) continue;
      const pages = JSON.parse(list).map(raw => secureImage(raw));
      if (pages.length && pages.every(url => url && hosts.has(url.host))) return pages.map(url => url.href);
    } catch {}
  }
  return [];
}

export function privateGalleryCatalog(html, origin) {
  const entries = new Map();
  for (const link of content(html).querySelectorAll('.book-list a[href]')) {
    const path = providerUrl(link.getAttribute('href'), origin)?.pathname || '';
    const slug = /^\/g\/(\d{1,12})\/?$/.exec(path)?.[1];
    const card = link.closest('.book-list');
    const image = card?.querySelector('img[data-src], img[src]');
    const title = (card?.querySelector('.book-description')?.textContent || image?.alt || '').trim().slice(0, 220);
    if (!slug || !title || entries.has(slug)) continue;
    const cover = secureImage(image?.getAttribute('data-src') || image?.getAttribute('src'))?.href || '';
    entries.set(slug, { slug, title, cover });
  }
  return [...entries.values()];
}

export function privateGalleryLatest(json) {
  const rows = JSON.parse(json);
  if (!Array.isArray(rows)) throw new Error('The gallery catalog returned an unexpected list.');
  return rows.flatMap(row => {
    const slug = String(row?.id ?? ''), title = String(row?.title ?? '').trim().slice(0, 220);
    if (!/^\d{1,12}$/.test(slug) || !title) return [];
    return [{ slug, title, cover: secureImage(row.img)?.href || '' }];
  });
}

export function privateGalleryChapters(html, origin) {
  const link = content(html).querySelector('a.btn-hentai[href]');
  const path = providerUrl(link?.getAttribute('href'), origin)?.pathname || '';
  const slug = /^\/read\/(\d{1,12})\/?$/.exec(path)?.[1];
  return slug ? [{ slug, label: 'Full gallery' }] : [];
}

export function privateGalleryPages(html) {
  const doc = content(html);
  const first = secureImage(doc.querySelector('#picReader img.scan-page')?.getAttribute('src'));
  if (!first) return [];
  const folder = first.pathname.slice(0, first.pathname.lastIndexOf('/') + 1);
  for (const script of doc.querySelectorAll('script:not([src])')) {
    const data = /^\s*la\s*=\s*['"]([a-z\d+/=]+)['"]\s*;?\s*$/i.exec(script.textContent)?.[1];
    if (!data) continue;
    try {
      const pages = atob(data).split(',').map(raw => secureImage(raw));
      if (pages[0]?.href === first.href && pages.length <= 1000 && pages.every(url =>
        url && url.origin === first.origin && url.pathname.slice(0, url.pathname.lastIndexOf('/') + 1) === folder &&
        /\.(?:jpe?g|webp|png|gif|avif)$/i.test(url.pathname))) return pages.map(url => url.href);
    } catch {}
  }
  return [];
}

function readerProps(html, ...components) {
  const payload = content(html).querySelector('script[data-page="app"][type="application/json"]');
  try {
    const page = JSON.parse(payload?.textContent);
    if (components.includes(page?.component)) return page.props;
  } catch {}
  return null;
}

export function privateGalleryReaderOrigin(origin) {
  return /^https:\/\/(?:www\.)?9hentai\.so$/i.test(origin || '');
}

function galleryReaderProps(html, component) {
  const payload = content(html).querySelector(`[data-vue="${component}"][data-props]`);
  try { return JSON.parse(payload?.getAttribute('data-props')); }
  catch { return null; }
}

function galleryReaderImages(value) {
  const base = secureImage(value);
  if (base?.hostname === 'i.9hentai.so' && !base.search && !base.hash &&
      /^\/[a-f\d]{2}\/[a-f\d]{2}\/[a-f\d]+\/$/i.test(base.pathname)) return base.href;
  return '';
}

export function privateReaderCatalog(html, origin) {
  if (privateGalleryReaderOrigin(origin)) {
    const list = galleryReaderProps(html, 'Search')?.initial;
    const entries = [];
    for (const book of Array.isArray(list?.items) ? list.items : []) {
      const slug = String(book?.id ?? '');
      if (!/^\d{1,12}$/.test(slug) || typeof book.title !== 'string' || !book.title.trim()) continue;
      const base = galleryReaderImages(book.images);
      entries.push({ slug, title: book.title.trim().slice(0, 220), cover: base ? base + '1.jpg' : '' });
    }
    return { entries, nextPage: Number.isInteger(list?.page) && list.page < list.total };
  }
  const books = readerProps(html, 'Browse/Index', 'Search/Index')?.books;
  const entries = new Map();
  for (const book of Array.isArray(books?.data) ? books.data : []) {
    const slug = /^\/([a-z-]{1,32}\/\d+-[a-z0-9-]{1,280})$/i.exec(providerUrl(book?.url, origin)?.pathname || '')?.[1];
    if (!slug || book.isVideo || typeof book.title !== 'string' || !book.title.trim()) continue;
    entries.set(slug, { slug, title: book.title.trim().slice(0, 220), cover: secureImage(book.cover)?.href || '' });
  }
  return { entries: [...entries.values()], nextPage: books?.page < books?.lastPage };
}

export function privateReaderChapters(html, origin, title) {
  if (privateGalleryReaderOrigin(origin)) {
    const book = galleryReaderProps(html, 'BookView');
    return String(book?.bookId) === title && book.totalPage > 0 ? [{ slug: '1', label: 'Full gallery' }] : [];
  }
  const chapters = readerProps(html, 'Book/Show')?.chapters;
  const entries = new Map();
  for (const chapter of Array.isArray(chapters) ? chapters : []) {
    const parts = /^\/reader\/([^/]+)\/(\d{1,15})\/page-1$/.exec(providerUrl(chapter?.url, origin)?.pathname || '');
    if (!parts || parts[1] !== title.split('/')[1] || chapter.isMembers) continue;
    const label = [chapter.number && 'Chapter ' + chapter.number, chapter.title].filter(Boolean).join(' · ');
    entries.set(parts[2], { slug: parts[2], label: label.slice(0, 120) || 'Read' });
  }
  return [...entries.values()];
}

export function privateReaderPages(html, origin, title) {
  if (privateGalleryReaderOrigin(origin)) {
    const chapter = galleryReaderProps(html, 'BookRead');
    const base = galleryReaderImages(chapter?.images);
    const pages = chapter?.totalPage;
    if (!base || String(chapter.bookId) !== title || !Number.isInteger(pages) || pages < 1 || pages > 1000) return [];
    return Array.from({ length: pages }, (_, index) => base + (index + 1) + '.jpg');
  }
  const images = readerProps(html, 'Reader/Show')?.images;
  if (!Array.isArray(images)) return [];
  const urls = images.map(value => secureImage(value)?.href);
  return urls.every(Boolean) ? urls : [];
}

export function privateFcCatalog(html, origin, page) {
  const doc = content(html), entries = new Map();
  for (const link of doc.querySelectorAll('.wrap_item h3.title a[href]')) {
    const slug = /^\/e\/([a-z0-9][a-z0-9-]{0,249})\/?$/i.exec(providerUrl(link.getAttribute('href'), origin)?.pathname || '')?.[1];
    const title = link.textContent.trim().slice(0, 220);
    if (!slug || !title || entries.has(slug)) continue;
    const cover = secureImage(link.closest('.wrap_item')?.querySelector('.wrap_img img[src]')?.getAttribute('src'));
    entries.set(slug, { slug, title, cover: cover?.hostname.endsWith('.hentaifc.com') ? cover.href : '' });
  }
  const nextPage = [...doc.querySelectorAll('a[href]')].some(link=>
    providerUrl(link.getAttribute('href'), origin)?.pathname.replace(/\/$/, '') === '/page/' + (page + 1));
  return { entries: [...entries.values()], nextPage };
}

export function privateFcChapters(html, origin, title) {
  const entries = new Map();
  for (const link of content(html).querySelectorAll('a[href]')) {
    const match = /^\/e\/([^/]+)\/(c\d+(?:[.-]\d+)*)\/?$/i.exec(providerUrl(link.getAttribute('href'), origin)?.pathname || '');
    if (match?.[1] !== title || entries.has(match[2])) continue;
    entries.set(match[2], { slug: match[2], label: 'Chapter ' + match[2].slice(1) });
  }
  return [...entries.values()].sort((a,b)=>b.slug.localeCompare(a.slug, 'en', { numeric: true }));
}

export function privateFcPages(html) {
  const scripts = [...content(html).querySelectorAll('script:not([src])')];
  const data = scripts.map(script=>/\bvar ytaw\s*=\s*\[([^\]]*)\]/.exec(script.textContent)?.[1]).find(Boolean);
  if (!data) return [];
  const entries = data.match(/'([\d ]+)'/g);
  if (!entries?.length || entries.length > 1000) return [];
  const pages = [];
  for (const entry of entries) {
    const bytes = entry.slice(1, -1).trim().split(/ +/).map(Number);
    if (bytes.length > 1200 || bytes.some(value=>!Number.isInteger(value)||value<33||value>126)) return [];
    const url = secureImage(String.fromCharCode(...bytes));
    if (url?.hostname !== 's2.hentaifc.com' || !url.pathname.startsWith('/token/')) return [];
    pages.push(url.href);
  }
  return pages;
}
