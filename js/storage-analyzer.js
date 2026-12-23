/* LockInLah — Local Storage & File Size Checker (Laptop Auto-Sync + Mobile, 100% private in-browser) */
(function () {
  const CATS = [
    { id: 'game', label: 'Games & Apps', color: '#fb923c', exts: new Set(['pak','uasset','ucas','utoc','unity3d','assets','bundle','dll','exe','msi','pck','vpk','bsa','ba2','rpf','cas','bin','dat','so','pdb','lib','jar']) },
    { id: 'vm', label: 'VMs & AI Models', color: '#c084fc', exts: new Set(['vhdx','vhd','vmdk','vdi','iso','img','gguf','safetensors','ckpt','onnx','pt','pth','ollama']) },
    { id: 'video', label: 'Videos', color: '#f472b6', exts: new Set(['mp4','mkv','mov','avi','webm','flv','wmv','m4v','ts','3gp','mpeg','mpg']) },
    { id: 'image', label: 'Images', color: '#38bdf8', exts: new Set(['jpg','jpeg','png','webp','gif','heic','heif','bmp','svg','avif','raw','cr2','nef','dng','psd','tif','tiff']) },
    { id: 'archive', label: 'Archives', color: '#fbbf24', exts: new Set(['zip','rar','7z','tar','gz','bz2','xz','dmg','pkg','apk','xapk','deb','appimage','cab','nupkg','whl']) },
    { id: 'audio', label: 'Audio', color: '#a78bfa', exts: new Set(['mp3','wav','flac','m4a','aac','ogg','opus','wma','aiff']) },
    { id: 'doc', label: 'Docs & Code', color: '#4ade80', exts: new Set(['pdf','doc','docx','xls','xlsx','ppt','pptx','txt','md','csv','json','xml','html','css','js','ts','py','java','c','cpp','cs','go','rs','sql','log']) },
    { id: 'other', label: 'Other', color: '#94a3b8', exts: new Set() }
  ];

  const EXT_HINT = {
    '.pak': 'Game asset archive', '.ucas': 'Unreal Engine game data', '.utoc': 'Unreal Engine index',
    '.pck': 'Game resource pack', '.bundle': 'Unity/Game asset bundle', '.assets': 'Game assets',
    '.vhdx': 'Docker / WSL virtual disk', '.vmdk': 'Virtual machine disk', '.iso': 'OS / disc image',
    '.gguf': 'Local LLM / Ollama model', '.safetensors': 'AI model weights',
    '.mp4': 'Video file', '.mkv': 'HD Video', '.mov': 'QuickTime Video', '.avi': 'Video',
    '.zip': 'Compressed archive', '.7z': '7-Zip archive', '.rar': 'RAR archive',
    '.exe': 'Windows app / installer', '.msi': 'Windows installer', '.dll': 'App library',
    '.pdf': 'PDF document', '.png': 'Image', '.jpg': 'Photo', '.jpeg': 'Photo', '.psd': 'Photoshop file',
    '.mp3': 'Audio', '.wav': 'Uncompressed audio', '.flac': 'Lossless audio',
    '.log': 'Log file (usually safe to clean)', '.tmp': 'Temporary file (safe to clean)', '.nupkg': 'NuGet package cache', '.whl': 'Python wheel cache'
  };

  /* Tiny IndexedDB helper to persist the linked storage-scan.json FileSystemFileHandle */
  const IDB_NAME = 'amlq-storage-scan-db';
  const IDB_STORE = 'handles';
  function openHandleDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(IDB_STORE)) req.result.createObjectStore(IDB_STORE); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function saveLinkedHandle(handle) {
    try {
      const db = await openHandleDB();
      await new Promise((res, rej) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(handle, 'scanJson');
        tx.oncomplete = res; tx.onerror = () => rej(tx.error);
      });
    } catch {}
  }
  async function loadLinkedHandle() {
    try {
      const db = await openHandleDB();
      return await new Promise((res, rej) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const r = tx.objectStore(IDB_STORE).get('scanJson');
        r.onsuccess = () => res(r.result || null);
        r.onerror = () => rej(r.error);
      });
    } catch { return null; }
  }
  async function clearLinkedHandle() {
    try {
      const db = await openHandleDB();
      await new Promise((res, rej) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete('scanJson');
        tx.oncomplete = res; tx.onerror = () => rej(tx.error);
      });
    } catch {}
  }

  const STATE = {
    scanning: false,
    abort: false,
    rootName: '',
    scannedAt: 0,
    driveUsed: 0,
    driveFree: 0,
    driveTotal: 0,
    scannedFiles: 0,
    scannedBytes: 0,
    skippedErrors: 0,
    files: [],
    folders: [],
    dupes: [],
    catTotals: {},
    extTotals: [],
    tab: 'types',
    catFlt: 'all',
    dirFlt: '',
    q: '',
    sort: 'size',
    shown: 25,
    err: '',
    est: null,
    copiedCmd: false,
    linkedHandle: null,
    linkedName: '',
    linkedNeedsPerm: false,
    autoChecked: false
  };

  let MOUNT_EL = null;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  function fmtBytes(b) {
    const n = Number(b) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1024 ** 2) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1024 ** 3) return (n / (1024 ** 2)).toFixed(1) + ' MB';
    return (n / (1024 ** 3)).toFixed(2) + ' GB';
  }

  function fmtDate(ms) {
    if (!ms) return '—';
    try { return new Date(ms).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' }); }
    catch { return '—'; }
  }

  function fmtDateTime(ms) {
    if (!ms) return '';
    try { return new Date(ms).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch { return ''; }
  }

  function classifyExt(extRaw) {
    const ext = String(extRaw || '').replace(/^\./, '').toLowerCase();
    for (const c of CATS) { if (c.exts.has(ext)) return c.id; }
    return 'other';
  }
  function classify(name) {
    const dot = String(name || '').lastIndexOf('.');
    return classifyExt(dot >= 0 ? name.slice(dot + 1) : '');
  }

  function finalizeAnalysis(files, rootName) {
    const folderMap = new Map();
    const catTotals = {};
    CATS.forEach(c => { catTotals[c.id] = { bytes: 0, count: 0 }; });
    const dupeMap = new Map();
    const extMap = new Map();

    let totalBytes = 0;
    for (const f of files) {
      totalBytes += f.size;
      const ct = catTotals[f.cat] || catTotals.other;
      ct.bytes += f.size;
      ct.count++;
      const dot = f.name.lastIndexOf('.');
      const ext = dot >= 0 ? f.name.slice(dot).toLowerCase() : '(no ext)';
      const ex = extMap.get(ext) || { ext, size: 0, count: 0 };
      ex.size += f.size; ex.count++;
      extMap.set(ext, ex);

      const parts = f.path.split('/');
      parts.pop();
      let acc = '';
      if (!parts.length) {
        const cur = folderMap.get('(root)') || { path: '(root)', size: 0, count: 0 };
        cur.size += f.size; cur.count++;
        folderMap.set('(root)', cur);
      } else {
        for (let i = 0; i < parts.length; i++) {
          acc = acc ? acc + '/' + parts[i] : parts[i];
          const cur = folderMap.get(acc) || { path: acc, size: 0, count: 0 };
          cur.size += f.size; cur.count++;
          folderMap.set(acc, cur);
        }
      }

      if (f.size >= 1024) {
        const dk = f.name.toLowerCase() + '|' + f.size;
        let g = dupeMap.get(dk);
        if (!g) { g = { key: dk, name: f.name, size: f.size, paths: [] }; dupeMap.set(dk, g); }
        g.paths.push(f.path);
      }
    }

    const folders = Array.from(folderMap.values()).sort((a, b) => b.size - a.size);
    const dupes = [];
    for (const g of dupeMap.values()) {
      if (g.paths.length > 1) {
        dupes.push({ key: g.key, name: g.name, size: g.size, count: g.paths.length, wasted: g.size * (g.paths.length - 1), paths: g.paths });
      }
    }
    dupes.sort((a, b) => b.wasted - a.wasted);
    files.sort((a, b) => b.size - a.size);

    STATE.rootName = rootName;
    STATE.scannedAt = Date.now();
    STATE.driveUsed = 0;
    STATE.driveFree = 0;
    STATE.driveTotal = 0;
    STATE.files = files;
    STATE.folders = folders;
    STATE.dupes = dupes;
    STATE.catTotals = catTotals;
    STATE.extTotals = Array.from(extMap.values()).sort((a, b) => b.size - a.size).slice(0, 40);
    STATE.scannedFiles = files.length;
    STATE.scannedBytes = totalBytes;
    STATE.dirFlt = '';
    STATE.catFlt = 'all';
    STATE.q = '';
    STATE.shown = 25;
    STATE.tab = folders.length > 1 ? 'folders' : 'files';
  }

  async function scanDirectoryHandle(dirHandle) {
    STATE.scanning = true;
    STATE.abort = false;
    STATE.err = '';
    STATE.scannedFiles = 0;
    STATE.scannedBytes = 0;
    STATE.skippedErrors = 0;
    STATE.rootName = dirHandle.name || 'Selected Folder';
    window.__analyticsScanning = true;
    rerender();

    const files = [];
    let lastPaint = performance.now();

    async function walk(handle, prefix) {
      if (STATE.abort) return;
      try {
        for await (const [name, entry] of handle.entries()) {
          if (STATE.abort) return;
          const rel = prefix ? prefix + '/' + name : name;
          if (entry.kind === 'directory') {
            await walk(entry, rel);
          } else if (entry.kind === 'file') {
            try {
              const f = await entry.getFile();
              const size = Number(f.size) || 0;
              files.push({ name, path: rel, dir: prefix || '(root)', size, mtime: Number(f.lastModified) || 0, cat: classify(name) });
              STATE.scannedFiles++;
              STATE.scannedBytes += size;
            } catch { STATE.skippedErrors++; }
          }
          if (performance.now() - lastPaint > 160) {
            lastPaint = performance.now();
            updateProgress();
            await new Promise(r => setTimeout(r, 0));
          }
        }
      } catch { STATE.skippedErrors++; }
    }

    try {
      await walk(dirHandle, '');
      finalizeAnalysis(files, dirHandle.name || 'Selected Folder');
    } catch (e) {
      STATE.err = e?.message || 'Could not scan folder.';
    } finally {
      STATE.scanning = false;
      window.__analyticsScanning = false;
      rerender();
    }
  }

  function scanFileList(fileList, fallbackName) {
    const arr = Array.from(fileList || []);
    if (!arr.length) return;
    STATE.err = '';
    STATE.skippedErrors = 0;
    const firstRel = arr[0]?.webkitRelativePath || '';
    const rootName = firstRel && firstRel.includes('/') ? firstRel.split('/')[0] : (fallbackName || `${arr.length} Selected Files`);
    const files = arr.map(f => {
      const rawPath = f.webkitRelativePath || f.name;
      const rel = rawPath.startsWith(rootName + '/') ? rawPath.slice(rootName.length + 1) : rawPath;
      const slash = rel.lastIndexOf('/');
      return { name: f.name, path: rel, dir: slash >= 0 ? rel.slice(0, slash) : '(root)', size: Number(f.size) || 0, mtime: Number(f.lastModified) || 0, cat: classify(f.name) };
    });
    finalizeAnalysis(files, rootName);
    rerender();
  }

  function importScanJson(text) {
    try {
      const data = JSON.parse(String(text || "").replace(/^\uFEFF/, ""));
      const files = Array.isArray(data.files) ? data.files.map(f => ({
        name: String(f.name || ''),
        path: String(f.path || f.name || ''),
        dir: String(f.dir || '(root)'),
        size: Number(f.size) || 0,
        mtime: Number(f.mtime) || 0,
        cat: classify(f.name || '')
      })).sort((a, b) => b.size - a.size) : [];
      const folders = Array.isArray(data.folders) ? data.folders.map(fd => ({
        path: String(fd.path || ''),
        size: Number(fd.size) || 0,
        count: Number(fd.count) || 0
      })).sort((a, b) => b.size - a.size) : [];
      const extTotals = Array.isArray(data.extTotals)
        ? data.extTotals.map(e => ({ ext: String(e.ext || '(no ext)'), size: Number(e.size) || 0, count: Number(e.count) || 0 })).sort((a, b) => b.size - a.size)
        : (() => {
            const m = new Map();
            for (const f of files) {
              const dot = f.name.lastIndexOf('.');
              const ext = dot >= 0 ? f.name.slice(dot).toLowerCase() : '(no ext)';
              const ex = m.get(ext) || { ext, size: 0, count: 0 };
              ex.size += f.size; ex.count++; m.set(ext, ex);
            }
            return Array.from(m.values()).sort((a, b) => b.size - a.size);
          })();
      const catTotals = {};
      CATS.forEach(c => { catTotals[c.id] = { bytes: 0, count: 0 }; });
      if (Array.isArray(data.extTotals) && data.extTotals.length) {
        for (const e of extTotals) {
          const cid = classifyExt(e.ext);
          const ct = catTotals[cid] || catTotals.other;
          ct.bytes += e.size;
          ct.count += e.count;
        }
      } else {
        for (const f of files) {
          const ct = catTotals[f.cat] || catTotals.other;
          ct.bytes += f.size;
          ct.count++;
        }
      }
      const dupeMap = new Map();
      for (const f of files) {
        if (f.size < 1024) continue;
        const dk = f.name.toLowerCase() + '|' + f.size;
        let g = dupeMap.get(dk);
        if (!g) { g = { key: dk, name: f.name, size: f.size, paths: [] }; dupeMap.set(dk, g); }
        g.paths.push(f.path);
      }
      const dupes = [];
      for (const g of dupeMap.values()) {
        if (g.paths.length > 1) dupes.push({ key: g.key, name: g.name, size: g.size, count: g.paths.length, wasted: g.size * (g.paths.length - 1), paths: g.paths });
      }
      dupes.sort((a, b) => b.wasted - a.wasted);
      STATE.rootName = String(data.rootName || 'Imported Drive Scan');
      STATE.scannedAt = Number(data.scannedAt) || Date.now();
      STATE.driveUsed = Number(data.driveUsed) || 0;
      STATE.driveFree = Number(data.driveFree) || 0;
      STATE.driveTotal = Number(data.driveTotal) || 0;
      STATE.files = files;
      STATE.folders = folders;
      STATE.dupes = dupes;
      STATE.catTotals = catTotals;
      STATE.extTotals = extTotals;
      STATE.scannedFiles = Number(data.totalFiles) || files.length;
      STATE.scannedBytes = Number(data.totalBytes) || files.reduce((a, b) => a + b.size, 0);
      STATE.dirFlt = '';
      STATE.catFlt = 'all';
      STATE.q = '';
      STATE.shown = 25;
      STATE.tab = extTotals.length ? 'types' : (folders.length ? 'folders' : 'files');
      STATE.err = '';
    } catch (e) {
      STATE.err = 'Invalid scan JSON file: ' + (e?.message || 'parse error');
    }
    rerender();
  }

  async function readLinkedScan(requestPerm = false) {
    const h = STATE.linkedHandle;
    if (!h) return;
    try {
      let perm = await h.queryPermission?.({ mode: 'read' });
      if (perm !== 'granted' && requestPerm) {
        perm = await h.requestPermission?.({ mode: 'read' });
      }
      if (perm !== 'granted') {
        STATE.linkedNeedsPerm = true;
        rerender();
        return;
      }
      STATE.linkedNeedsPerm = false;
      const f = await h.getFile();
      importScanJson(await f.text());
    } catch (e) {
      STATE.err = 'Could not read linked scan file: ' + (e?.message || 'permission needed');
      rerender();
    }
  }

  async function initAutoLinked() {
    if (STATE.autoChecked) return;
    STATE.autoChecked = true;
    const h = await loadLinkedHandle();
    if (!h) return;
    STATE.linkedHandle = h;
    STATE.linkedName = h.name || 'storage-scan.json';
    await readLinkedScan(false);
  }

  function updateProgress() {
    if (!MOUNT_EL) return;
    const el = MOUNT_EL.querySelector('#st-progress');
    if (el) el.textContent = `Scanning "${STATE.rootName}"… ${STATE.scannedFiles.toLocaleString()} files · ${fmtBytes(STATE.scannedBytes)}`;
  }

  async function refreshEstimate() {
    try {
      if (navigator.storage?.estimate) {
        const est = await navigator.storage.estimate();
        STATE.est = { usage: Number(est.usage) || 0, quota: Number(est.quota) || 0 };
        if (MOUNT_EL && !STATE.scanning) rerender();
      }
    } catch {}
  }

  const WIN_PS_CMD = `powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\\OneDrive\\Desktop\\My Work\\Personal Project\\Website\\StorageScanner\\scan-storage.ps1"`;

  function rerender() {
    if (MOUNT_EL) window.storageAnalyzerMount(MOUNT_EL);
  }

  window.storageAnalyzerMount = function storageAnalyzerMount(el) {
    MOUNT_EL = el;
    if (!el) return;
    if (!STATE.est && navigator.storage?.estimate) void refreshEstimate();
    if (!STATE.autoChecked) void initAutoLinked();

    const canDirPicker = typeof window.showDirectoryPicker === 'function';
    const canFilePicker = typeof window.showOpenFilePicker === 'function';
    const hasData = STATE.files.length > 0 || STATE.folders.length > 0;
    const totalWasted = STATE.dupes.reduce((a, d) => a + d.wasted, 0);
    const barDenom = Object.values(STATE.catTotals).reduce((a, c) => a + (c?.bytes || 0), 0) || STATE.scannedBytes || 1;
    const folderDenom = STATE.driveUsed || STATE.scannedBytes || 1;

    let filteredFiles = STATE.files;
    if (STATE.catFlt !== 'all') filteredFiles = filteredFiles.filter(f => f.cat === STATE.catFlt);
    if (STATE.dirFlt) {
      const dfNorm = STATE.dirFlt.replace(/\\/g, '/').toLowerCase();
      filteredFiles = filteredFiles.filter(f => {
        const dNorm = String(f.dir || '').replace(/\\/g, '/').toLowerCase();
        return dfNorm === '(root)' ? dNorm === '(root)' : (dNorm === dfNorm || dNorm.startsWith(dfNorm + '/'));
      });
    }
    if (STATE.q.trim()) {
      const q = STATE.q.trim().toLowerCase();
      filteredFiles = filteredFiles.filter(f => f.path.toLowerCase().includes(q));
    }
    if (STATE.sort === 'oldest') filteredFiles = [...filteredFiles].sort((a, b) => (a.mtime || 0) - (b.mtime || 0));
    else if (STATE.sort === 'newest') filteredFiles = [...filteredFiles].sort((a, b) => (b.mtime || 0) - (a.mtime || 0));

    const visFiles = filteredFiles.slice(0, STATE.shown);
    const visFolders = STATE.folders.slice(0, STATE.shown);
    const visDupes = STATE.dupes.slice(0, STATE.shown);
    const visTypes = STATE.extTotals.slice(0, STATE.shown);

    const barSegs = hasData && barDenom > 0
      ? CATS.map(c => {
          const b = STATE.catTotals[c.id]?.bytes || 0;
          const pct = (b / barDenom) * 100;
          return pct > 0.3 ? `<div title="${c.label}: ${fmtBytes(b)} (${pct.toFixed(1)}%)" style="width:${pct.toFixed(2)}%;background:${c.color};height:100%"></div>` : '';
        }).join('')
      : '';

    const drivePct = STATE.driveTotal > 0 ? Math.min(100, Math.round((STATE.driveUsed / STATE.driveTotal) * 100)) : 0;

    el.innerHTML = `<div style="display:grid;gap:12px">
      <div class="card" style="padding:14px;display:grid;gap:10px">
        <div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div style="min-width:0">
            <h3 style="margin:0 0 2px">Storage &amp; File Checker</h3>
            <p class="mut" style="margin:0;font-size:12.5px">Find the biggest folders, heavy files, and duplicates. 100% local — nothing is uploaded.</p>
          </div>
          <div class="row" style="gap:7px;flex-wrap:wrap;align-items:center">
            ${STATE.scanning
              ? `<button type="button" class="btn alt" id="st-stop" style="min-height:36px;padding:5px 14px;font-size:12.5px">⏹ Stop Scan</button>`
              : `<button type="button" class="btn" id="st-link-json" style="min-height:36px;padding:5px 13px;font-size:12.5px">${STATE.linkedHandle ? '↻ Refresh Linked Scan' : '🔗 Link Auto-Scan JSON'}</button>
                 <button type="button" class="btn alt" id="st-pick-dir" style="min-height:36px;padding:5px 13px;font-size:12.5px">📁 Scan Folder</button>
                 <button type="button" class="btn alt" id="st-pick-files" style="min-height:36px;padding:5px 12px;font-size:12.5px">📄 Pick Files</button>`}
            <input type="file" id="st-dir-fallback" webkitdirectory directory multiple style="display:none">
            <input type="file" id="st-files-in" multiple style="display:none">
            <input type="file" id="st-json-in" accept=".json,application/json" style="display:none">
          </div>
        </div>
        ${STATE.linkedHandle ? `<div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 11px;border-radius:10px;background:var(--bg);border:1px solid var(--line);font-size:12px">
          <span class="mut">🔗 Auto-sync linked: <b style="color:var(--ink)">${esc(STATE.linkedName)}</b>${STATE.scannedAt ? ` · Last scan: ${esc(fmtDateTime(STATE.scannedAt))}` : ''}</span>
          <div class="row" style="gap:6px;align-items:center">
            ${STATE.linkedNeedsPerm ? `<button type="button" class="btn" id="st-reload-linked" style="min-height:28px;padding:2px 11px;font-size:11.5px">↻ Load Latest Scan</button>` : ''}
            <button type="button" class="chip" id="st-change-link" style="min-height:28px;padding:2px 10px;font-size:11.5px">Change</button>
            <button type="button" class="chip" id="st-unlink" style="min-height:28px;padding:2px 9px;font-size:11.5px" title="Unlink">✕</button>
          </div>
        </div>` : ''}
        ${STATE.scanning ? `<div style="padding:10px 12px;border-radius:10px;background:var(--bg);border:1px solid var(--line);font-size:12.5px;color:var(--ac);font-weight:600" id="st-progress">Scanning "${esc(STATE.rootName)}"… ${STATE.scannedFiles.toLocaleString()} files · ${fmtBytes(STATE.scannedBytes)}</div>` : ''}
        ${STATE.err ? `<div style="padding:9px 12px;border-radius:10px;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.4);color:#f87171;font-size:12.5px">${esc(STATE.err)}</div>` : ''}
      </div>

      ${STATE.driveTotal > 0 ? `<div class="card" style="padding:12px 14px;display:grid;gap:7px">
        <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12.5px">
          <b>💻 Windows C: Drive — ${fmtBytes(STATE.driveUsed)} used of ${fmtBytes(STATE.driveTotal)} (${drivePct}% full)</b>
          <span style="font-weight:700;color:${drivePct >= 88 ? '#f87171' : drivePct >= 75 ? '#fbbf24' : 'var(--ok)'}">${fmtBytes(STATE.driveFree)} free</span>
        </div>
        <div style="height:10px;border-radius:999px;background:var(--bg);border:1px solid var(--line);overflow:hidden">
          <div style="width:${drivePct}%;height:100%;background:${drivePct >= 88 ? '#ef4444' : drivePct >= 75 ? '#f59e0b' : 'var(--ac)'}"></div>
        </div>
      </div>` : ''}

      ${hasData ? `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px">
          <div class="card" style="padding:10px 12px"><div class="mut" style="font-size:11px">Scanned (${esc(STATE.rootName)})</div><b style="font-size:18px;color:var(--ac)">${fmtBytes(STATE.scannedBytes)}</b></div>
          <div class="card" style="padding:10px 12px"><div class="mut" style="font-size:11px">Files</div><b style="font-size:18px">${STATE.scannedFiles.toLocaleString()}</b></div>
          <div class="card" style="padding:10px 12px"><div class="mut" style="font-size:11px">Folders Tracked</div><b style="font-size:18px">${STATE.folders.length.toLocaleString()}</b></div>
          <div class="card" style="padding:10px 12px;border-color:${totalWasted > 0 ? 'color-mix(in srgb,#fbbf24 45%,var(--line))' : 'var(--line)'}"><div class="mut" style="font-size:11px">Duplicate Waste</div><b style="font-size:18px;color:${totalWasted > 0 ? '#fbbf24' : 'var(--ok)'}">${fmtBytes(totalWasted)}</b></div>
        </div>

        ${barSegs ? `<div class="card" style="padding:12px;display:grid;gap:9px">
          <div style="height:12px;border-radius:999px;overflow:hidden;display:flex;background:var(--bg);border:1px solid var(--line)">${barSegs}</div>
          <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
            <button type="button" class="chip${STATE.catFlt === 'all' ? ' on' : ''}" data-st-cat="all" style="min-height:28px;padding:2px 10px;font-size:12px">All Files</button>
            ${CATS.map(c => {
              const ct = STATE.catTotals[c.id] || { bytes: 0, count: 0 };
              if (!ct.count) return '';
              return `<button type="button" class="chip${STATE.catFlt === c.id ? ' on' : ''}" data-st-cat="${c.id}" style="min-height:28px;padding:2px 10px;font-size:12px;display:inline-flex;align-items:center;gap:6px"><span style="width:8px;height:8px;border-radius:999px;background:${c.color};display:inline-block"></span>${c.label} · ${fmtBytes(ct.bytes)}</button>`;
            }).join('')}
          </div>
        </div>` : ''}

        <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div class="project-strip" role="tablist" aria-label="Storage views" style="width:fit-content">
            <button type="button" class="chip${STATE.tab === 'types' ? ' on' : ''}" data-st-tab="types">File Types <span class="project-count">${STATE.extTotals.length}</span></button>
            <button type="button" class="chip${STATE.tab === 'folders' ? ' on' : ''}" data-st-tab="folders">Biggest Folders <span class="project-count">${STATE.folders.length}</span></button>
            <button type="button" class="chip${STATE.tab === 'files' ? ' on' : ''}" data-st-tab="files">Biggest Files <span class="project-count">${filteredFiles.length}</span></button>
            <button type="button" class="chip${STATE.tab === 'dupes' ? ' on' : ''}" data-st-tab="dupes">Duplicates <span class="project-count">${STATE.dupes.length}</span></button>
          </div>
          ${STATE.tab === 'files' ? `<div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
            <input id="st-q" type="search" value="${esc(STATE.q)}" placeholder="Filter path or filename…" style="min-height:32px;padding:4px 10px;border-radius:9px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font-size:12.5px;width:190px">
            <select id="st-sort" aria-label="Sort files" style="min-height:32px;padding:4px 9px;border-radius:9px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font-size:12px">
              <option value="size"${STATE.sort === 'size' ? ' selected' : ''}>Largest first</option>
              <option value="oldest"${STATE.sort === 'oldest' ? ' selected' : ''}>Oldest first</option>
              <option value="newest"${STATE.sort === 'newest' ? ' selected' : ''}>Newest first</option>
            </select>
          </div>` : ''}
        </div>

        ${STATE.dirFlt && STATE.tab === 'files' ? `<div class="row" style="gap:8px;align-items:center;font-size:12px">
          <span class="mut">Folder filter:</span>
          <span class="tag" style="font-size:12px">📁 ${esc(STATE.dirFlt)}</span>
          <button type="button" class="chip" id="st-clear-dir" style="min-height:26px;padding:1px 9px;font-size:11.5px">Clear</button>
        </div>` : ''}

        <div style="display:grid;gap:7px">
          ${STATE.tab === 'types' ? (
            visTypes.map(t => {
              const cid = classifyExt(t.ext);
              const catObj = CATS.find(c => c.id === cid) || CATS[CATS.length - 1];
              const pct = Math.min(100, Math.max(1, Math.round((t.size / barDenom) * 100)));
              const hint = EXT_HINT[t.ext] || catObj.label;
              return `<div class="card" style="padding:10px 12px;display:grid;gap:6px">
                <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                  <div style="min-width:0;flex:1 1 200px">
                    <div class="row" style="gap:7px;align-items:center;flex-wrap:wrap">
                      <b style="font-size:13.5px;font-family:monospace">${esc(t.ext)}</b>
                      <span class="tag" style="font-size:10.5px;border-color:${catObj.color};color:${catObj.color}">${esc(hint)}</span>
                    </div>
                    <div class="mut" style="font-size:11.5px;margin-top:2px">${t.count.toLocaleString()} file${t.count === 1 ? '' : 's'} · ${pct}% of tracked types</div>
                  </div>
                  <div class="row" style="gap:8px;align-items:center;flex-wrap:nowrap">
                    <b style="font-size:13.5px;color:${catObj.color};white-space:nowrap">${fmtBytes(t.size)}</b>
                    ${t.ext !== '(no ext)' ? `<button type="button" class="chip" data-st-open-ext="${esc(t.ext)}" style="min-height:28px;padding:2px 10px;font-size:11.5px">View</button>` : ''}
                  </div>
                </div>
                <div style="height:5px;border-radius:999px;background:var(--bg);overflow:hidden"><div style="width:${pct}%;height:100%;background:${catObj.color}"></div></div>
              </div>`;
            }).join('') || '<p class="mut" style="text-align:center;padding:16px">No file types found.</p>'
          ) : STATE.tab === 'folders' ? (
            visFolders.map(fd => {
              const pct = Math.min(100, Math.max(1, Math.round((fd.size / folderDenom) * 100)));
              return `<div class="card" style="padding:10px 12px;display:grid;gap:6px">
                <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                  <div style="min-width:0;flex:1 1 220px">
                    <div style="font-size:13px;font-weight:700;word-break:break-word">📁 ${esc(fd.path)}</div>
                    <div class="mut" style="font-size:11.5px">${fd.count.toLocaleString()} file${fd.count === 1 ? '' : 's'} · ${pct}%</div>
                  </div>
                  <div class="row" style="gap:8px;align-items:center;flex-wrap:nowrap">
                    <b style="font-size:13.5px;color:var(--ac);white-space:nowrap">${fmtBytes(fd.size)}</b>
                    <button type="button" class="chip" data-st-open-dir="${esc(fd.path)}" style="min-height:28px;padding:2px 10px;font-size:11.5px">Inspect</button>
                  </div>
                </div>
                <div style="height:5px;border-radius:999px;background:var(--bg);overflow:hidden"><div style="width:${pct}%;height:100%;background:var(--ac)"></div></div>
              </div>`;
            }).join('') || '<p class="mut" style="text-align:center;padding:16px">No folders found.</p>'
          ) : STATE.tab === 'files' ? (
            visFiles.map(f => {
              const pct = Math.min(100, Math.max(1, Math.round((f.size / (filteredFiles[0]?.size || 1)) * 100)));
              const catObj = CATS.find(c => c.id === f.cat) || CATS[CATS.length - 1];
              return `<div class="card" style="padding:10px 12px;display:grid;gap:5px">
                <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                  <div style="min-width:0;flex:1 1 240px">
                    <div style="font-size:13px;font-weight:700;word-break:break-word">${esc(f.name)}</div>
                    <div class="mut" style="font-size:11.5px;word-break:break-word">${esc(f.dir)} · ${fmtDate(f.mtime)}</div>
                  </div>
                  <div class="row" style="gap:6px;align-items:center;flex-wrap:nowrap">
                    <span class="tag" style="font-size:10.5px;border-color:${catObj.color};color:${catObj.color}">${catObj.label}</span>
                    <b style="font-size:13.5px;white-space:nowrap">${fmtBytes(f.size)}</b>
                  </div>
                </div>
                <div style="height:4px;border-radius:999px;background:var(--bg);overflow:hidden"><div style="width:${pct}%;height:100%;background:${catObj.color}"></div></div>
              </div>`;
            }).join('') || '<p class="mut" style="text-align:center;padding:16px">No files match this filter.</p>'
          ) : (
            visDupes.map(d => `<div class="card" style="padding:10px 12px;display:grid;gap:6px">
              <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <div style="min-width:0">
                  <div style="font-size:13px;font-weight:700;word-break:break-word">${esc(d.name)}</div>
                  <div class="mut" style="font-size:11.5px">${d.count} identical-size copies · ${fmtBytes(d.size)} each</div>
                </div>
                <span class="tag" style="font-size:11.5px;border-color:#fbbf24;color:#fbbf24;font-weight:700">Save ${fmtBytes(d.wasted)}</span>
              </div>
              <div style="display:grid;gap:3px;font-size:11.5px;color:var(--mut);padding:6px 8px;border-radius:8px;background:var(--bg);border:1px solid var(--line)">
                ${d.paths.slice(0, 6).map(p => `<div style="word-break:break-word">• ${esc(p)}</div>`).join('')}
                ${d.paths.length > 6 ? `<div>… and ${d.paths.length - 6} more</div>` : ''}
              </div>
            </div>`).join('') || '<p class="mut" style="text-align:center;padding:16px">No duplicate files detected in this scan!</p>'
          )}

          ${(() => {
            const totalLen = STATE.tab === 'types' ? STATE.extTotals.length : STATE.tab === 'folders' ? STATE.folders.length : STATE.tab === 'files' ? filteredFiles.length : STATE.dupes.length;
            return totalLen > STATE.shown ? `<div style="text-align:center;margin-top:4px"><button type="button" class="chip" id="st-more" style="min-height:32px;padding:4px 16px;font-size:12.5px">Show more (${totalLen - STATE.shown} hidden)</button></div>` : '';
          })()}
        </div>
      ` : `
        <div class="card" style="padding:16px;display:grid;gap:10px">
          <div style="font-size:13.5px;font-weight:700">Auto-Sync Your Laptop Storage</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;font-size:12.5px">
            <div style="padding:10px 12px;border-radius:10px;background:var(--bg);border:1px solid var(--line)">
              <b>💻 On Laptop (Auto-Updated Daily)</b>
              <p class="mut" style="margin:4px 0 0">Click <b>🔗 Link Auto-Scan JSON</b> once and select <code>Website\\StorageScanner\\storage-scan.json</code>. Windows refreshes it daily in the background, and this page loads the latest report automatically.</p>
            </div>
            <div style="padding:10px 12px;border-radius:10px;background:var(--bg);border:1px solid var(--line)">
              <b>📱 On Mobile (Android / iPhone)</b>
              <p class="mut" style="margin:4px 0 0">Mobile browsers block full-phone scans for privacy, so use <b>📄 Pick Files</b> to sort large photos/videos/downloads — or check <i>Settings → Storage</i> for app caches.</p>
            </div>
          </div>
        </div>
      `}

      <div class="card" style="padding:12px 14px;display:grid;gap:8px">
        <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div style="font-size:12.5px">
            <b>Browser Storage (this site):</b>
            <span class="mut" style="margin-left:6px">${STATE.est ? `${fmtBytes(STATE.est.usage)} used of ${fmtBytes(STATE.est.quota)} quota` : 'Checking…'}</span>
          </div>
          <button type="button" class="chip" id="st-copy-ps" style="min-height:30px;padding:3px 11px;font-size:12px">${STATE.copiedCmd ? '✓ Copied Manual Refresh Command' : '💻 Copy Manual Refresh Command'}</button>
        </div>
        <div class="mut" style="font-size:11.5px">Scheduled daily scan saves to <code>OneDrive\\Desktop\\My Work\\Personal Project\\Website\\StorageScanner\\storage-scan.json</code>. You can also double-click <code>Run-Storage-Scan.bat</code> in that folder anytime to refresh immediately.</div>
      </div>
    </div>`;

    const pickAndLinkJson = async () => {
      if (canFilePicker) {
        try {
          const [handle] = await window.showOpenFilePicker({
            multiple: false,
            types: [{ description: 'LockInLah Storage Scan JSON', accept: { 'application/json': ['.json'] } }]
          });
          if (!handle) return;
          STATE.linkedHandle = handle;
          STATE.linkedName = handle.name || 'storage-scan.json';
          STATE.linkedNeedsPerm = false;
          await saveLinkedHandle(handle);
          await readLinkedScan(true);
        } catch (e) {
          if (e?.name !== 'AbortError') el.querySelector('#st-json-in')?.click();
        }
      } else {
        el.querySelector('#st-json-in')?.click();
      }
    };

    el.querySelector('#st-stop')?.addEventListener('click', () => { STATE.abort = true; });
    el.querySelector('#st-link-json')?.addEventListener('click', () => {
      if (STATE.linkedHandle) void readLinkedScan(true);
      else void pickAndLinkJson();
    });
    el.querySelector('#st-reload-linked')?.addEventListener('click', () => void readLinkedScan(true));
    el.querySelector('#st-change-link')?.addEventListener('click', () => void pickAndLinkJson());
    el.querySelector('#st-unlink')?.addEventListener('click', async () => {
      STATE.linkedHandle = null;
      STATE.linkedName = '';
      STATE.linkedNeedsPerm = false;
      await clearLinkedHandle();
      rerender();
    });
    el.querySelector('#st-pick-dir')?.addEventListener('click', async () => {
      if (canDirPicker) {
        try {
          const handle = await window.showDirectoryPicker({ mode: 'read' });
          void scanDirectoryHandle(handle);
        } catch (e) {
          if (e?.name !== 'AbortError') el.querySelector('#st-dir-fallback')?.click();
        }
      } else {
        el.querySelector('#st-dir-fallback')?.click();
      }
    });
    el.querySelector('#st-pick-files')?.addEventListener('click', () => el.querySelector('#st-files-in')?.click());
    el.querySelector('#st-dir-fallback')?.addEventListener('change', e => scanFileList(e.target.files, 'Selected Folder'));
    el.querySelector('#st-files-in')?.addEventListener('change', e => scanFileList(e.target.files, 'Selected Files'));
    el.querySelector('#st-json-in')?.addEventListener('change', async e => {
      const f = e.target.files?.[0];
      if (f) importScanJson(await f.text());
      e.target.value = '';
    });

    el.querySelectorAll('[data-st-tab]').forEach(b => b.addEventListener('click', () => { STATE.tab = b.dataset.stTab; STATE.shown = 25; rerender(); }));
    el.querySelectorAll('[data-st-cat]').forEach(b => b.addEventListener('click', () => {
      STATE.catFlt = b.dataset.stCat;
      if (STATE.catFlt !== 'all') STATE.tab = 'files';
      STATE.shown = 25;
      rerender();
    }));
    el.querySelectorAll('[data-st-open-dir]').forEach(b => b.addEventListener('click', () => { STATE.dirFlt = b.dataset.stOpenDir; STATE.tab = 'files'; STATE.shown = 25; rerender(); }));
    el.querySelectorAll('[data-st-open-ext]').forEach(b => b.addEventListener('click', () => { STATE.q = b.dataset.stOpenExt; STATE.dirFlt = ''; STATE.catFlt = 'all'; STATE.tab = 'files'; STATE.shown = 25; rerender(); }));
    el.querySelector('#st-clear-dir')?.addEventListener('click', () => { STATE.dirFlt = ''; rerender(); });
    el.querySelector('#st-q')?.addEventListener('input', e => {
      STATE.q = e.target.value;
      STATE.shown = 25;
      rerender();
      const inp = document.getElementById('st-q');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
    el.querySelector('#st-sort')?.addEventListener('change', e => { STATE.sort = e.target.value; rerender(); });
    el.querySelector('#st-more')?.addEventListener('click', () => { STATE.shown += 40; rerender(); });
    el.querySelector('#st-copy-ps')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(WIN_PS_CMD);
        STATE.copiedCmd = true;
        rerender();
        setTimeout(() => { STATE.copiedCmd = false; if (MOUNT_EL) rerender(); }, 2500);
      } catch {
        prompt('Copy this read-only PowerShell command:', WIN_PS_CMD);
      }
    });
  };
})();
