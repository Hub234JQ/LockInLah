/* LockInLah — Clean Local Storage & File Checker (Safe-to-Clean Guides, Nested Folders & 1-Click Explorer Open) */
(function () {
  const CATS = [
    { id: 'vm',      label: 'VMs & AI',     color: '#c084fc', exts: new Set(['vhdx','vhd','vmdk','vdi','iso','img','gguf','safetensors','ckpt','onnx','pt','pth']) },
    { id: 'game',    label: 'Games & Apps', color: '#fb923c', exts: new Set(['pak','uasset','ucas','utoc','unity3d','assets','bundle','dll','exe','msi','pck','vpk','bsa','ba2','rpf','cas','bin','dat','so','pdb','lib','jar','block','usm','chk','rpa']) },
    { id: 'video',   label: 'Videos',       color: '#f472b6', exts: new Set(['mp4','mkv','mov','avi','webm','flv','wmv','m4v','ts','3gp','mpeg','mpg']) },
    { id: 'image',   label: 'Images',       color: '#38bdf8', exts: new Set(['jpg','jpeg','png','webp','gif','heic','heif','bmp','svg','avif','raw','cr2','nef','dng','psd','tif','tiff']) },
    { id: 'archive', label: 'Archives',     color: '#fbbf24', exts: new Set(['zip','rar','7z','tar','gz','bz2','xz','dmg','pkg','apk','xapk','deb','appimage','cab','nupkg','whl']) },
    { id: 'audio',   label: 'Audio',        color: '#a78bfa', exts: new Set(['mp3','wav','flac','m4a','aac','ogg','opus','wma','aiff']) },
    { id: 'doc',     label: 'Docs & Code',  color: '#4ade80', exts: new Set(['pdf','doc','docx','xls','xlsx','ppt','pptx','txt','md','csv','json','xml','html','css','js','ts','py','java','c','cpp','cs','go','rs','sql','log']) },
    { id: 'other',   label: 'Other',        color: '#94a3b8', exts: new Set() }
  ];

  const EXT_HINT = {
    '.img': 'Virtual disk / Emulator', '.vhdx': 'Docker / WSL virtual disk', '.vmdk': 'Virtual machine disk', '.iso': 'Disc image',
    '.gguf': 'Local AI model', '.safetensors': 'AI model weights',
    '.block': 'Game data (HoYoverse)', '.usm': 'Game cutscene video', '.chk': 'Game / update chunk', '.pak': 'Game asset pack', '.rpa': 'Visual novel archive',
    '.dll': 'App / game library', '.exe': 'Windows app / installer', '.msi': 'Installer',
    '.mp4': 'Video', '.mkv': 'HD Video', '.mov': 'Video', '.zip': 'ZIP archive', '.7z': '7-Zip archive', '.rar': 'RAR archive',
    '.pdf': 'PDF', '.png': 'Image', '.jpg': 'Photo', '.jpeg': 'Photo', '.mp3': 'Audio', '.wav': 'Audio', '.log': 'Log file', '.tmp': 'Temp file'
  };

  /* Classify cleanup safety so user knows what is safe vs risky vs system */
  function classifySafety(path, name = '') {
    const p = String(path || '').replace(/\//g, '\\').toLowerCase();
    const n = String(name || '').toLowerCase();
    const ext = n.includes('.') ? n.slice(n.lastIndexOf('.')) : '';

    // 1. SAFE TO CLEAN (caches, browser download blobs, temp files, installers in Downloads, package caches)
    if (p.includes('\\chrome\\user data\\') && (p.includes('\\file system\\') || p.includes('\\cache\\') || p.includes('\\code cache\\') || p.includes('\\service worker\\'))) {
      return { level: 'safe', label: 'Safe to clean', color: '#4ade80', tip: 'Old Chrome web download/cache blob — close Chrome & delete safely.' };
    }
    if (/\\(temp|tmp|cache|caches|crashdumps|dxcache|glcache|shadercache|pip\\cache|npm-cache|\.cache|\.nuget|\.gradle\\caches)\\/i.test(p + '\\')) {
      return { level: 'safe', label: 'Safe to clean', color: '#4ade80', tip: 'Temporary cache — apps rebuild this automatically if needed.' };
    }
    if (ext === '.tmp' || ext === '.log' || ext === '.dmp' || ext === '.bak' || ext === '.old' || ext === '.nupkg' || ext === '.whl') {
      return { level: 'safe', label: 'Safe to clean', color: '#4ade80', tip: 'Temp, log, or installer cache file — safe to delete.' };
    }
    if (p.includes('\\downloads\\') && /\.(exe|msi|zip|rar|7z|iso|dmg|apk|msix)$/i.test(n)) {
      return { level: 'safe', label: 'Safe to clean', color: '#4ade80', tip: 'Old installer/archive in Downloads — safe to delete if already installed.' };
    }

    // 2. SYSTEM / INSTALLED APP FILES (don't delete manually!)
    if (/^[a-z]:\\(windows|program files|program files \(x86\)|programdata|drivers|sql\d+|boot|lenovo|inetpub)(\\|$)/i.test(p)) {
      return { level: 'system', label: 'System / App', color: '#f87171', tip: 'Installed program/system file — uninstall via Windows Settings instead.' };
    }
    if (/\\(microsoft\\edge|edgewebview|edgecore|copilot|windowsapps|packages\\microsoft|claude\\vm_bundles|anaconda3|\.vscode|\.claude|\.codex|\.kiro|\.gemini|\.android)\\/i.test(p + '\\')) {
      return { level: 'system', label: 'App data', color: '#f87171', tip: 'Required by an installed desktop app or dev tool — do not delete manually.' };
    }
    if (ext === '.dll' || ext === '.sys' || ext === '.mui' || ext === '.ocx') {
      return { level: 'system', label: 'System / App', color: '#f87171', tip: 'App/system library file — do not delete manually.' };
    }

    // 3. REVIEW FIRST (user data, games, VMs, AI models — give specific safe-cleanup advice)
    if (p.includes('\\play games\\')) {
      return { level: 'review', label: 'Review first', color: '#fbbf24', tip: 'Google Play Games virtual disk — uninstall games inside Play Games instead of deleting raw .img.' };
    }
    if (p.includes('\\docker\\wsl\\')) {
      return { level: 'review', label: 'Review first', color: '#fbbf24', tip: 'Docker virtual disk — run "docker system prune -a" to reclaim space safely.' };
    }
    if (p.includes('\\.ollama\\models')) {
      return { level: 'review', label: 'Review first', color: '#fbbf24', tip: 'Local Ollama AI model — remove unused models with "ollama rm <model>".' };
    }
    if (p.includes('\\videos\\captures')) {
      return { level: 'review', label: 'Review first', color: '#fbbf24', tip: 'Screen recording — safe to delete if you no longer need the clip.' };
    }
    if (p.includes('\\downloads\\') || p.includes('\\videos\\') || p.includes('\\pictures\\')) {
      return { level: 'review', label: 'Review first', color: '#fbbf24', tip: 'Personal file/media — check before deleting.' };
    }
    return { level: 'review', label: 'Review first', color: '#fbbf24', tip: 'App or user data — inspect folder before deleting.' };
  }

  /* Nest child folders inside their parent folder so e.g. Local\Google isn't listed twice */
  function buildFolderTree(folders) {
    const normP = p => String(p || '').replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase();
    const sorted = [...folders].sort((a, b) => normP(a.path).length - normP(b.path).length);
    const roots = [];
    const byNorm = new Map();

    for (const fd of sorted) {
      const np = normP(fd.path);
      const node = { ...fd, normPath: np, children: [] };
      byNorm.set(np, node);
      // Find closest existing ancestor in scanned list
      let parent = null;
      let cur = np;
      while (cur.includes('\\')) {
        cur = cur.slice(0, cur.lastIndexOf('\\'));
        if (byNorm.has(cur)) { parent = byNorm.get(cur); break; }
      }
      if (parent) parent.children.push(node);
      else roots.push(node);
    }
    const sortDesc = arr => {
      arr.sort((a, b) => b.size - a.size);
      arr.forEach(x => sortDesc(x.children));
    };
    sortDesc(roots);
    return roots;
  }

  /* Persist linked storage-scan.json handle in IndexedDB */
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
    try { const db = await openHandleDB(); await new Promise((res, rej) => { const tx = db.transaction(IDB_STORE, 'readwrite'); tx.objectStore(IDB_STORE).put(handle, 'scanJson'); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); } catch {}
  }
  async function loadLinkedHandle() {
    try { const db = await openHandleDB(); return await new Promise((res, rej) => { const tx = db.transaction(IDB_STORE, 'readonly'); const r = tx.objectStore(IDB_STORE).get('scanJson'); r.onsuccess = () => res(r.result || null); r.onerror = () => rej(r.error); }); } catch { return null; }
  }
  async function clearLinkedHandle() {
    try { const db = await openHandleDB(); await new Promise((res, rej) => { const tx = db.transaction(IDB_STORE, 'readwrite'); tx.objectStore(IDB_STORE).delete('scanJson'); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); } catch {}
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
    files: [],
    folders: [],
    dupes: [],
    catTotals: {},
    extTotals: [],
    tab: 'folders',
    chartType: 'pie',
    catFlt: 'all',
    hideSystem: true,    // Hide system/installed app files by default so you focus on cleanable items!
    safeOnly: false,     // 1-click "Safe to Clean" filter
    dirFlt: '',
    q: '',
    sort: 'size',
    shown: 12,
    openFolders: new Set(),
    err: '',
    est: null,
    linkedHandle: null,
    linkedName: '',
    linkedNeedsPerm: false,
    autoChecked: false,
    rescanning: false
  };

  let MOUNT_EL = null;
  let RESCAN_POLL = 0;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const isWinPath = p => /^[A-Za-z]:\\/.test(String(p || ''));
  const explorerHref = p => 'lockinlah-open://' + encodeURIComponent(String(p || '').replace(/\\/g, '/'));

  function fmtBytes(b) {
    const n = Number(b) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1024 ** 2) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1024 ** 3) return (n / (1024 ** 2)).toFixed(1) + ' MB';
    return (n / (1024 ** 3)).toFixed(2) + ' GB';
  }
  function fmtDate(ms) {
    if (!ms) return '';
    try { return new Date(ms).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' }); }
    catch { return ''; }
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
      ct.bytes += f.size; ct.count++;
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
    const dupes = Array.from(dupeMap.values()).filter(g => g.paths.length > 1)
      .map(g => ({ ...g, count: g.paths.length, wasted: g.size * (g.paths.length - 1), safety: classifySafety(g.paths[0], g.name) }))
      .sort((a, b) => b.wasted - a.wasted);
    files.sort((a, b) => b.size - a.size);

    STATE.rootName = rootName;
    STATE.scannedAt = Date.now();
    STATE.driveUsed = STATE.driveFree = STATE.driveTotal = 0;
    STATE.files = files.map(f => ({ ...f, safety: classifySafety(f.path, f.name) }));
    STATE.folders = folders;
    STATE.dupes = dupes;
    STATE.catTotals = catTotals;
    STATE.extTotals = Array.from(extMap.values()).sort((a, b) => b.size - a.size).slice(0, 40);
    STATE.scannedFiles = files.length;
    STATE.scannedBytes = totalBytes;
    STATE.dirFlt = ''; STATE.catFlt = 'all'; STATE.q = ''; STATE.shown = 12;
    STATE.tab = folders.length > 1 ? 'folders' : 'files';
  }

  async function scanDirectoryHandle(dirHandle) {
    STATE.scanning = true; STATE.abort = false; STATE.err = '';
    STATE.scannedFiles = 0; STATE.scannedBytes = 0;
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
          if (entry.kind === 'directory') await walk(entry, rel);
          else if (entry.kind === 'file') {
            try {
              const f = await entry.getFile();
              const size = Number(f.size) || 0;
              files.push({ name, path: rel, dir: prefix || '(root)', size, mtime: Number(f.lastModified) || 0, cat: classify(name) });
              STATE.scannedFiles++; STATE.scannedBytes += size;
            } catch {}
          }
          if (performance.now() - lastPaint > 160) {
            lastPaint = performance.now();
            const el = MOUNT_EL?.querySelector('#st-progress');
            if (el) el.textContent = `Scanning "${STATE.rootName}"… ${STATE.scannedFiles.toLocaleString()} files · ${fmtBytes(STATE.scannedBytes)}`;
            await new Promise(r => setTimeout(r, 0));
          }
        }
      } catch {}
    }
    try { await walk(dirHandle, ''); finalizeAnalysis(files, dirHandle.name || 'Selected Folder'); }
    catch (e) { STATE.err = e?.message || 'Could not scan folder.'; }
    finally { STATE.scanning = false; window.__analyticsScanning = false; rerender(); }
  }

  function scanFileList(fileList, fallbackName) {
    const arr = Array.from(fileList || []);
    if (!arr.length) return;
    STATE.err = '';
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
      const data = JSON.parse(String(text || '').replace(/^\uFEFF/, ''));
      const files = Array.isArray(data.files) ? data.files.map(f => {
        const name = String(f.name || '');
        const path = String(f.path || name);
        return {
          name, path, dir: String(f.dir || '(root)'),
          size: Number(f.size) || 0, mtime: Number(f.mtime) || 0,
          cat: classify(name), safety: classifySafety(path, name)
        };
      }).sort((a, b) => b.size - a.size) : [];
      const folders = Array.isArray(data.folders) ? data.folders.map(fd => ({
        path: String(fd.path || ''), size: Number(fd.size) || 0, count: Number(fd.count) || 0,
        safety: classifySafety(String(fd.path || ''), '')
      })).sort((a, b) => b.size - a.size) : [];
      const extTotals = Array.isArray(data.extTotals)
        ? data.extTotals.map(e => ({ ext: String(e.ext || '(no ext)'), size: Number(e.size) || 0, count: Number(e.count) || 0 })).sort((a, b) => b.size - a.size)
        : [];
      const catTotals = {};
      CATS.forEach(c => { catTotals[c.id] = { bytes: 0, count: 0 }; });
      if (extTotals.length) {
        for (const e of extTotals) { const ct = catTotals[classifyExt(e.ext)] || catTotals.other; ct.bytes += e.size; ct.count += e.count; }
      } else {
        for (const f of files) { const ct = catTotals[f.cat] || catTotals.other; ct.bytes += f.size; ct.count++; }
      }
      const dupeMap = new Map();
      for (const f of files) {
        if (f.size < 1024) continue;
        const dk = f.name.toLowerCase() + '|' + f.size;
        let g = dupeMap.get(dk);
        if (!g) { g = { key: dk, name: f.name, size: f.size, paths: [] }; dupeMap.set(dk, g); }
        g.paths.push(f.path);
      }
      const dupes = Array.from(dupeMap.values()).filter(g => g.paths.length > 1)
        .map(g => ({ ...g, count: g.paths.length, wasted: g.size * (g.paths.length - 1), safety: classifySafety(g.paths[0], g.name) }))
        .sort((a, b) => b.wasted - a.wasted);

      STATE.rootName = String(data.rootName || 'Windows C: Scan');
      STATE.scannedAt = Number(data.scannedAt) || Date.now();
      STATE.driveUsed = Number(data.driveUsed) || 0;
      STATE.driveFree = Number(data.driveFree) || 0;
      STATE.driveTotal = Number(data.driveTotal) || 0;
      STATE.files = files; STATE.folders = folders; STATE.dupes = dupes;
      STATE.catTotals = catTotals; STATE.extTotals = extTotals;
      STATE.scannedFiles = Number(data.totalFiles) || files.length;
      STATE.scannedBytes = Number(data.totalBytes) || files.reduce((a, b) => a + b.size, 0);
      STATE.dirFlt = ''; STATE.catFlt = 'all'; STATE.q = ''; STATE.shown = 12;
      STATE.tab = folders.length ? 'folders' : 'files';
      STATE.err = '';
    } catch (e) {
      STATE.err = 'Could not read scan JSON: ' + (e?.message || 'invalid file');
    }
    rerender();
  }

  async function readLinkedScan(requestPerm = false) {
    const h = STATE.linkedHandle;
    if (!h) return;
    try {
      let perm = await h.queryPermission?.({ mode: 'read' });
      if (perm !== 'granted' && requestPerm) perm = await h.requestPermission?.({ mode: 'read' });
      if (perm !== 'granted') { STATE.linkedNeedsPerm = true; rerender(); return; }
      STATE.linkedNeedsPerm = false;
      const f = await h.getFile();
      importScanJson(await f.text());
    } catch (e) {
      STATE.err = 'Could not read linked scan file: ' + (e?.message || 'permission needed');
      rerender();
    }
  }

  async function triggerPcRescan() {
    if (STATE.rescanning) return;
    let baseMtime = 0;
    if (STATE.linkedHandle) {
      try {
        let perm = await STATE.linkedHandle.queryPermission?.({ mode: 'read' });
        if (perm !== 'granted') perm = await STATE.linkedHandle.requestPermission?.({ mode: 'read' });
        if (perm === 'granted') {
          const f0 = await STATE.linkedHandle.getFile();
          baseMtime = f0.lastModified || 0;
          importScanJson(await f0.text());
        }
      } catch {}
    }
    STATE.rescanning = true;
    rerender();
    // Trigger background Windows scan via our registered lockinlah-open://rescan protocol
    const a = document.createElement('a');
    a.href = 'lockinlah-open://rescan';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();

    clearInterval(RESCAN_POLL);
    let tries = 0;
    RESCAN_POLL = setInterval(async () => {
      tries++;
      if (!STATE.rescanning || !STATE.linkedHandle || tries > 90) {
        clearInterval(RESCAN_POLL);
        STATE.rescanning = false;
        if (MOUNT_EL) rerender();
        return;
      }
      try {
        const f = await STATE.linkedHandle.getFile();
        if (f.lastModified && f.lastModified !== baseMtime) {
          clearInterval(RESCAN_POLL);
          STATE.rescanning = false;
          importScanJson(await f.text());
        }
      } catch {}
    }, 3000);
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

  async function refreshEstimate() {
    try {
      if (navigator.storage?.estimate) {
        const est = await navigator.storage.estimate();
        STATE.est = { usage: Number(est.usage) || 0, quota: Number(est.quota) || 0 };
      }
    } catch {}
  }

  function rerender() { if (MOUNT_EL) window.storageAnalyzerMount(MOUNT_EL); }

  window.storageAnalyzerMount = function storageAnalyzerMount(el) {
    MOUNT_EL = el;
    if (!el) return;
    if (!STATE.est && navigator.storage?.estimate) void refreshEstimate();
    if (!STATE.autoChecked) void initAutoLinked();

    const canDirPicker = typeof window.showDirectoryPicker === 'function';
    const canFilePicker = typeof window.showOpenFilePicker === 'function';
    const hasData = STATE.files.length > 0 || STATE.folders.length > 0;
    const barDenom = Object.values(STATE.catTotals).reduce((a, c) => a + (c?.bytes || 0), 0) || STATE.scannedBytes || 1;
    const folderDenom = STATE.driveUsed || STATE.scannedBytes || 1;
    const drivePct = STATE.driveTotal > 0 ? Math.min(100, Math.round((STATE.driveUsed / STATE.driveTotal) * 100)) : 0;

    // Apply Hide System/App & Safe-to-Clean filters cleanly across all views
    const folderTreeAll = buildFolderTree(STATE.folders);
    const filteredFolders = folderTreeAll.filter(fd => {
      const s = fd.safety || classifySafety(fd.path, '');
      if (STATE.hideSystem && s.level === 'system') return false;
      if (STATE.safeOnly && s.level !== 'safe') return false;
      return true;
    });

    let filteredFiles = STATE.files.filter(f => {
      const s = f.safety || classifySafety(f.path, f.name);
      if (STATE.hideSystem && s.level === 'system') return false;
      if (STATE.safeOnly && s.level !== 'safe') return false;
      return true;
    });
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

    const filteredDupes = STATE.dupes.filter(d => {
      const s = d.safety || classifySafety(d.paths[0], d.name);
      if (STATE.hideSystem && s.level === 'system') return false;
      if (STATE.safeOnly && s.level !== 'safe') return false;
      return true;
    });

    const safeFilesCount = STATE.files.filter(f => (f.safety || classifySafety(f.path, f.name)).level === 'safe').length;
    const safeBytesTotal = STATE.files.filter(f => (f.safety || classifySafety(f.path, f.name)).level === 'safe').reduce((a, b) => a + b.size, 0);

    const visFolders = filteredFolders.slice(0, STATE.shown);
    const visFiles = filteredFiles.slice(0, STATE.shown);
    const visTypes = STATE.extTotals.slice(0, STATE.shown);
    const visDupes = filteredDupes.slice(0, STATE.shown);

    const scanAgeDays = STATE.scannedAt ? (Date.now() - STATE.scannedAt) / 86400000 : 999;
    const isStale = scanAgeDays >= 10;
    const activeCats = CATS.map(c => ({
      ...c,
      bytes: STATE.catTotals[c.id]?.bytes || 0,
      count: STATE.catTotals[c.id]?.count || 0
    })).filter(c => c.bytes > 0).sort((a, b) => b.bytes - a.bytes);

    const barSegs = hasData && barDenom > 0
      ? activeCats.map(c => {
          const pct = (c.bytes / barDenom) * 100;
          return pct > 0.4 ? `<button type="button" data-st-cat="${c.id}" title="${c.label}: ${fmtBytes(c.bytes)} (${pct.toFixed(1)}%)" style="width:${pct.toFixed(2)}%;background:${c.color};height:100%;border:0;padding:0;cursor:pointer;opacity:${STATE.catFlt === 'all' || STATE.catFlt === c.id ? '1' : '.35'};transition:opacity .15s"></button>` : '';
        }).join('')
      : '';

    const buildPieSVG = () => {
      const r = 64, cx = 82, cy = 82, circ = 2 * Math.PI * r;
      let offset = 0;
      const slices = activeCats.map(c => {
        const frac = c.bytes / barDenom;
        const len = Math.max(1.5, frac * circ);
        const sel = STATE.catFlt === c.id;
        const dim = STATE.catFlt !== 'all' && !sel;
        const dash = `${len.toFixed(2)} ${(circ - len).toFixed(2)}`;
        const el = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${c.color}" stroke-width="${sel ? 24 : 20}" stroke-dasharray="${dash}" stroke-dashoffset="${(-offset).toFixed(2)}" data-st-cat="${c.id}" data-st-pie-lbl="${esc(c.label)}" data-st-pie-val="${esc(fmtBytes(c.bytes))}" data-st-pie-pct="${(frac * 100).toFixed(1)}%" style="cursor:pointer;opacity:${dim ? '.3' : '1'};transition:stroke-width .15s,opacity .15s"><title>${esc(c.label)}: ${fmtBytes(c.bytes)} (${(frac * 100).toFixed(1)}%)</title></circle>`;
        offset += frac * circ;
        return el;
      }).join('');
      const selCat = activeCats.find(c => c.id === STATE.catFlt);
      const centerTop = selCat ? selCat.label : 'Scanned';
      const centerVal = selCat ? fmtBytes(selCat.bytes) : fmtBytes(barDenom);
      const centerPct = selCat ? ((selCat.bytes / barDenom) * 100).toFixed(1) + '%' : activeCats.length + ' types';
      return `<div style="display:grid;grid-template-columns:168px minmax(0,1fr);gap:14px;align-items:center" class="st-pie-wrap">
        <div style="position:relative;width:164px;height:164px;margin:0 auto">
          <svg viewBox="0 0 164 164" width="164" height="164" style="transform:rotate(-90deg);overflow:visible">
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--bg)" stroke-width="20"/>
            ${slices}
          </svg>
          <div style="position:absolute;inset:0;display:grid;place-content:center;text-align:center;pointer-events:none;padding:18px">
            <span id="st-pie-lbl" class="mut" style="font-size:11px;line-height:1.1">${esc(centerTop)}</span>
            <b id="st-pie-val" style="font-size:15px;line-height:1.25">${esc(centerVal)}</b>
            <span id="st-pie-pct" class="mut" style="font-size:10.5px">${esc(centerPct)}</span>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:8px">
          <button type="button" data-st-cat="all" style="text-align:left;padding:8px 11px;border-radius:10px;border:1px solid ${STATE.catFlt === 'all' ? 'var(--co)' : 'var(--line)'};background:${STATE.catFlt === 'all' ? 'color-mix(in srgb,var(--co) 16%,var(--bg))' : 'var(--bg)'};color:var(--ink);cursor:pointer;display:grid;gap:2px">
            <span style="font-size:12px;font-weight:700;display:inline-flex;align-items:center;gap:6px"><span style="width:8px;height:8px;border-radius:999px;background:var(--co);flex:none"></span>All Categories</span>
            <span class="mut" style="font-size:11px">${fmtBytes(barDenom)} · 100%</span>
          </button>
          ${activeCats.map(c => {
            const pct = ((c.bytes / barDenom) * 100).toFixed(1);
            const sel = STATE.catFlt === c.id;
            return `<button type="button" data-st-cat="${c.id}" style="text-align:left;padding:8px 11px;border-radius:10px;border:1px solid ${sel ? c.color : 'var(--line)'};background:${sel ? 'color-mix(in srgb,' + c.color + ' 16%,var(--bg))' : 'var(--bg)'};color:var(--ink);cursor:pointer;display:grid;gap:2px">
              <span style="font-size:12px;font-weight:700;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><span style="width:8px;height:8px;border-radius:999px;background:${c.color};flex:none"></span>${c.label}</span>
              <span class="mut" style="font-size:11px;white-space:nowrap">${fmtBytes(c.bytes)} · ${pct}%</span>
            </button>`;
          }).join('')}
        </div>
      </div>`;
    };

    const buildBarChart = () => {
      const maxB = activeCats[0]?.bytes || 1;
      return `<div style="display:grid;gap:6px">
        ${activeCats.map(c => {
          const wPct = Math.max(2, Math.round((c.bytes / maxB) * 100));
          const share = ((c.bytes / barDenom) * 100).toFixed(1);
          const sel = STATE.catFlt === c.id;
          return `<button type="button" data-st-cat="${c.id}" style="text-align:left;padding:6px 9px;border-radius:9px;border:1px solid ${sel ? c.color : 'var(--line)'};background:${sel ? 'color-mix(in srgb,' + c.color + ' 14%,var(--bg))' : 'var(--bg)'};color:var(--ink);cursor:pointer;display:grid;gap:4px">
            <div class="row" style="justify-content:space-between;align-items:center;gap:8px;font-size:12px">
              <span style="display:inline-flex;align-items:center;gap:6px;font-weight:700"><span style="width:8px;height:8px;border-radius:999px;background:${c.color}"></span>${c.label} <span class="mut" style="font-weight:400;font-size:11px">(${c.count.toLocaleString()} files)</span></span>
              <span style="font-weight:700;white-space:nowrap">${fmtBytes(c.bytes)} <span class="mut" style="font-weight:400">(${share}%)</span></span>
            </div>
            <div style="height:7px;border-radius:999px;background:var(--zone);overflow:hidden"><div style="width:${wPct}%;height:100%;background:${c.color};border-radius:999px;transition:width .25s"></div></div>
          </button>`;
        }).join('')}
      </div>`;
    };

    const openBtn = path => isWinPath(path)
      ? `<a href="${explorerHref(path)}" class="chip" style="min-height:28px;padding:2px 10px;font-size:11.5px;text-decoration:none;display:inline-flex;align-items:center;gap:4px" title="Open in Windows File Explorer">📂 Open</a>`
      : '';

    const safetyBadge = s => `<span class="tag" style="font-size:10.5px;border-color:${s.color};color:${s.color}">${esc(s.label)}</span>`;

    el.innerHTML = `<div style="display:grid;gap:12px">
      <div class="card" style="padding:14px;display:grid;gap:12px;position:relative;z-index:5">
        <div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div style="min-width:0">
            <h3 style="margin:0 0 2px">Storage Overview</h3>
            <p class="mut" style="margin:0;font-size:12px">${STATE.scannedAt ? `Updated ${esc(fmtDateTime(STATE.scannedAt))} · ${STATE.scannedFiles.toLocaleString()} files scanned` : 'Link your auto-scan file to see what is using your storage.'}</p>
          </div>
          <div class="row" style="gap:6px;align-items:center;flex-wrap:nowrap">
            ${STATE.scanning
              ? `<button type="button" class="btn alt" id="st-stop" style="min-height:34px;padding:4px 12px;font-size:12.5px">⏹ Stop</button>`
              : `<button type="button" class="btn" id="st-link-json" style="min-height:34px;padding:4px 14px;font-size:12.5px"${STATE.rescanning ? ' disabled' : ''}>${STATE.rescanning ? '⏳ Rescanning PC…' : !STATE.linkedHandle ? '🔗 Link Scan' : STATE.linkedNeedsPerm ? '↻ Load Latest' : isStale ? '↻ Rescan PC' : '↻ Reload'}</button>
                 <details class="xio"><summary class="chip ov-ic" title="More options" aria-label="More options" style="min-height:34px">⋯</summary><div class="pf-menu" role="menu">
                   ${STATE.linkedHandle ? `${!isStale ? '<button role="menuitem" id="st-force-rescan">Rescan PC Now</button>' : '<button role="menuitem" id="st-reload-only">Reload Saved JSON</button>'}<button role="menuitem" id="st-change-link">Change Linked File…</button>` : ''}
                   <button role="menuitem" id="st-pick-dir">Scan a Folder</button>
                   <button role="menuitem" id="st-pick-files">Pick Files (Mobile)</button>
                   <button role="menuitem" id="st-hide-sys">${STATE.hideSystem ? 'Show System / App Files' : 'Hide System / App Files'}</button>
                   ${STATE.linkedHandle ? `<button role="menuitem" id="st-unlink" style="color:#f87171">Unlink Auto-Scan</button>` : ''}
                   ${STATE.est ? `<div style="padding:6px 10px;font-size:11px;color:var(--mut);border-top:1px solid var(--line);margin-top:4px">Site cache: ${fmtBytes(STATE.est.usage)}</div>` : ''}
                 </div></details>`}
            <input type="file" id="st-dir-fallback" webkitdirectory directory multiple style="display:none">
            <input type="file" id="st-files-in" multiple style="display:none">
            <input type="file" id="st-json-in" accept=".json,application/json" style="display:none">
          </div>
        </div>

        ${STATE.scanning ? `<div style="padding:9px 11px;border-radius:10px;background:var(--bg);border:1px solid var(--line);font-size:12.5px;color:var(--ac);font-weight:600" id="st-progress">Scanning "${esc(STATE.rootName)}"… ${STATE.scannedFiles.toLocaleString()} files · ${fmtBytes(STATE.scannedBytes)}</div>` : ''}
        ${STATE.rescanning ? `<div style="padding:9px 11px;border-radius:10px;background:var(--bg);border:1px solid var(--line);font-size:12.5px;color:var(--ac);font-weight:600">⏳ Rescanning your C: drive in the background (~1–2 min) — this page will auto-update as soon as it finishes!</div>` : ''}
        ${STATE.err ? `<div style="padding:9px 11px;border-radius:10px;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.4);color:#f87171;font-size:12.5px">${esc(STATE.err)}</div>` : ''}

        ${STATE.driveTotal > 0 ? `<div style="display:grid;gap:6px">
          <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12.5px">
            <span><b>C: Drive</b> · ${fmtBytes(STATE.driveUsed)} used of ${fmtBytes(STATE.driveTotal)} (${drivePct}%)</span>
            <b style="color:${drivePct >= 88 ? '#f87171' : drivePct >= 75 ? '#fbbf24' : 'var(--ok)'}">${fmtBytes(STATE.driveFree)} free</b>
          </div>
          <div style="height:9px;border-radius:999px;background:var(--bg);border:1px solid var(--line);overflow:hidden">
            <div style="width:${drivePct}%;height:100%;background:${drivePct >= 88 ? '#ef4444' : drivePct >= 75 ? '#f59e0b' : 'var(--ac)'}"></div>
          </div>
        </div>` : ''}

        ${activeCats.length ? `<div style="display:grid;gap:10px;padding-top:6px;border-top:1px solid var(--line)">
          <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <span class="mut" style="font-size:11.5px;font-weight:600">Storage Breakdown · click any category to filter files</span>
            <div class="project-strip" role="group" aria-label="Chart view" style="width:fit-content">
              <button type="button" class="chip${STATE.chartType === 'pie' ? ' on' : ''}" data-st-chart="pie" style="min-height:24px;padding:1px 9px;font-size:11px">Pie</button>
              <button type="button" class="chip${STATE.chartType === 'bar' ? ' on' : ''}" data-st-chart="bar" style="min-height:24px;padding:1px 9px;font-size:11px">Bar</button>
              <button type="button" class="chip${STATE.chartType === 'strip' ? ' on' : ''}" data-st-chart="strip" style="min-height:24px;padding:1px 9px;font-size:11px">Strip</button>
            </div>
          </div>
          ${STATE.chartType === 'pie' ? buildPieSVG() : STATE.chartType === 'bar' ? buildBarChart() : `<div style="display:grid;gap:8px">
            <div style="height:11px;border-radius:999px;overflow:hidden;display:flex;background:var(--bg);border:1px solid var(--line)">${barSegs}</div>
            <div class="row" style="gap:5px;flex-wrap:wrap;align-items:center">
              <button type="button" class="chip${STATE.catFlt === 'all' ? ' on' : ''}" data-st-cat="all" style="min-height:26px;padding:1px 9px;font-size:11.5px">All</button>
              ${activeCats.map(c => `<button type="button" class="chip${STATE.catFlt === c.id ? ' on' : ''}" data-st-cat="${c.id}" style="min-height:26px;padding:1px 9px;font-size:11.5px;display:inline-flex;align-items:center;gap:5px"><span style="width:7px;height:7px;border-radius:999px;background:${c.color};display:inline-block"></span>${c.label} <span style="opacity:.78">${fmtBytes(c.bytes)}</span></button>`).join('')}
            </div>
          </div>`}
        </div>` : ''}
      </div>

      ${hasData ? `
        <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div class="project-strip" role="tablist" aria-label="Storage views" style="width:fit-content">
            <button type="button" class="chip${STATE.tab === 'folders' ? ' on' : ''}" data-st-tab="folders">Folders <span class="project-count">${filteredFolders.length}</span></button>
            <button type="button" class="chip${STATE.tab === 'files' ? ' on' : ''}" data-st-tab="files">Files <span class="project-count">${filteredFiles.length}</span></button>
            <button type="button" class="chip${STATE.tab === 'types' ? ' on' : ''}" data-st-tab="types">Types <span class="project-count">${STATE.extTotals.length}</span></button>
            <button type="button" class="chip${STATE.tab === 'dupes' ? ' on' : ''}" data-st-tab="dupes">Duplicates <span class="project-count">${filteredDupes.length}</span></button>
          </div>
          <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
            <button type="button" class="chip${STATE.safeOnly ? ' on' : ''}" id="st-safe-only" style="min-height:30px;padding:2px 10px;font-size:12px" title="Show only caches, temp files & old installers">🧹 Safe to Clean${safeFilesCount ? ` (${fmtBytes(safeBytesTotal)})` : ''}</button>
            ${STATE.tab === 'files' ? `<input id="st-q" type="search" value="${esc(STATE.q)}" placeholder="Search…" style="min-height:30px;padding:3px 9px;border-radius:9px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font-size:12px;width:140px">
            <select id="st-sort" aria-label="Sort files" style="min-height:30px;padding:3px 8px;border-radius:9px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font-size:12px">
              <option value="size"${STATE.sort === 'size' ? ' selected' : ''}>Largest</option>
              <option value="oldest"${STATE.sort === 'oldest' ? ' selected' : ''}>Oldest</option>
              <option value="newest"${STATE.sort === 'newest' ? ' selected' : ''}>Newest</option>
            </select>` : ''}
          </div>
        </div>

        ${STATE.dirFlt && STATE.tab === 'files' ? `<div class="row" style="gap:8px;align-items:center;font-size:12px;flex-wrap:wrap">
          <span class="mut">Inside:</span>
          <span class="tag" style="font-size:11.5px">📁 ${esc(STATE.dirFlt)}</span>
          ${openBtn(STATE.dirFlt)}
          <button type="button" class="chip" id="st-clear-dir" style="min-height:26px;padding:1px 9px;font-size:11.5px">Clear</button>
        </div>` : ''}

        <div style="display:grid;gap:6px">
          ${STATE.tab === 'folders' ? (
            visFolders.map(fd => {
              const pct = Math.min(100, Math.max(1, Math.round((fd.size / folderDenom) * 100)));
              const shortName = fd.path.split(/[\\/]/).filter(Boolean).pop() || fd.path;
              const kids = (fd.children || []).filter(ch => !STATE.hideSystem || (ch.safety || classifySafety(ch.path, '')).level !== 'system');
              const isOpen = STATE.openFolders.has(fd.normPath);
              const sf = fd.safety || classifySafety(fd.path, '');
              return `<div class="card" style="padding:10px 12px;display:grid;gap:6px">
                <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                  <div style="min-width:0;flex:1 1 220px">
                    <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
                      <b style="font-size:13.5px;word-break:break-word">${esc(shortName)}</b>
                      ${safetyBadge(sf)}
                    </div>
                    <div class="mut" style="font-size:11.5px;margin-top:2px;word-break:break-word">${esc(fd.path)} · ${fd.count.toLocaleString()} files</div>
                  </div>
                  <div class="row" style="gap:6px;align-items:center;flex-wrap:nowrap">
                    <b style="font-size:13.5px;color:var(--ac);white-space:nowrap">${fmtBytes(fd.size)}</b>
                    ${openBtn(fd.path)}
                    <button type="button" class="chip" data-st-open-dir="${esc(fd.path)}" style="min-height:28px;padding:2px 10px;font-size:11.5px">Files</button>
                  </div>
                </div>
                <div style="height:4px;border-radius:999px;background:var(--bg);overflow:hidden"><div style="width:${pct}%;height:100%;background:var(--ac)"></div></div>
                ${kids.length ? `<div>
                  <button type="button" class="chip" data-st-tog-sub="${esc(fd.normPath)}" style="min-height:24px;padding:1px 9px;font-size:11px">${isOpen ? '▾' : '▸'} ${kids.length} subfolder${kids.length === 1 ? '' : 's'} inside</button>
                  ${isOpen ? `<div style="display:grid;gap:5px;margin-top:7px;padding-left:10px;border-left:2px solid var(--line)">
                    ${kids.map(ch => {
                      const cName = ch.path.split(/[\\/]/).filter(Boolean).pop() || ch.path;
                      return `<div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 8px;border-radius:8px;background:var(--bg);border:1px solid var(--line)">
                        <div style="min-width:0;flex:1 1 180px">
                          <div style="font-size:12.5px;font-weight:700">${esc(cName)}</div>
                          <div class="mut" style="font-size:11px;word-break:break-word">${esc(ch.path)} · ${ch.count.toLocaleString()} files</div>
                        </div>
                        <div class="row" style="gap:5px;align-items:center;flex-wrap:nowrap">
                          <b style="font-size:12.5px;white-space:nowrap">${fmtBytes(ch.size)}</b>
                          ${openBtn(ch.path)}
                          <button type="button" class="chip" data-st-open-dir="${esc(ch.path)}" style="min-height:26px;padding:1px 8px;font-size:11px">Files</button>
                        </div>
                      </div>`;
                    }).join('')}
                  </div>` : ''}
                </div>` : ''}
              </div>`;
            }).join('') || '<p class="mut" style="text-align:center;padding:16px">No folders match this filter. Try turning off "Safe to Clean" or "Hide System/App".</p>'
          ) : STATE.tab === 'files' ? (
            visFiles.map(f => {
              const pct = Math.min(100, Math.max(1, Math.round((f.size / (filteredFiles[0]?.size || 1)) * 100)));
              const catObj = CATS.find(c => c.id === f.cat) || CATS[CATS.length - 1];
              const sf = f.safety || classifySafety(f.path, f.name);
              return `<div class="card" style="padding:10px 12px;display:grid;gap:5px">
                <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                  <div style="min-width:0;flex:1 1 240px">
                    <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
                      <b style="font-size:13px;word-break:break-word">${esc(f.name)}</b>
                      ${safetyBadge(sf)}
                    </div>
                    <div class="mut" style="font-size:11.5px;margin-top:2px;word-break:break-word">${esc(sf.tip)}</div>
                    <div class="mut" style="font-size:11px;opacity:.8;word-break:break-word">${esc(f.dir)}${f.mtime ? ' · ' + fmtDate(f.mtime) : ''}</div>
                  </div>
                  <div class="row" style="gap:6px;align-items:center;flex-wrap:nowrap">
                    <b style="font-size:13.5px;white-space:nowrap">${fmtBytes(f.size)}</b>
                    ${openBtn(f.path)}
                  </div>
                </div>
                <div style="height:4px;border-radius:999px;background:var(--bg);overflow:hidden"><div style="width:${pct}%;height:100%;background:${sf.color || catObj.color}"></div></div>
              </div>`;
            }).join('') || '<p class="mut" style="text-align:center;padding:16px">No files match this filter.</p>'
          ) : STATE.tab === 'types' ? (
            visTypes.map(t => {
              const catObj = CATS.find(c => c.id === classifyExt(t.ext)) || CATS[CATS.length - 1];
              const pct = Math.min(100, Math.max(1, Math.round((t.size / barDenom) * 100)));
              const hint = EXT_HINT[t.ext] || catObj.label;
              return `<div class="card" style="padding:10px 12px;display:grid;gap:5px">
                <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                  <div style="min-width:0;flex:1 1 200px">
                    <div class="row" style="gap:7px;align-items:center;flex-wrap:wrap">
                      <b style="font-size:13.5px;font-family:monospace">${esc(t.ext)}</b>
                      <span class="tag" style="font-size:10.5px;border-color:${catObj.color};color:${catObj.color}">${esc(hint)}</span>
                    </div>
                    <div class="mut" style="font-size:11.5px;margin-top:2px">${t.count.toLocaleString()} files · ${pct}%</div>
                  </div>
                  <div class="row" style="gap:8px;align-items:center;flex-wrap:nowrap">
                    <b style="font-size:13.5px;color:${catObj.color};white-space:nowrap">${fmtBytes(t.size)}</b>
                    ${t.ext !== '(no ext)' ? `<button type="button" class="chip" data-st-open-ext="${esc(t.ext)}" style="min-height:28px;padding:2px 10px;font-size:11.5px">View</button>` : ''}
                  </div>
                </div>
                <div style="height:4px;border-radius:999px;background:var(--bg);overflow:hidden"><div style="width:${pct}%;height:100%;background:${catObj.color}"></div></div>
              </div>`;
            }).join('') || '<p class="mut" style="text-align:center;padding:16px">No file types found.</p>'
          ) : (
            visDupes.map(d => {
              const sf = d.safety || classifySafety(d.paths[0], d.name);
              return `<div class="card" style="padding:10px 12px;display:grid;gap:6px">
                <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                  <div style="min-width:0">
                    <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
                      <b style="font-size:13px;word-break:break-word">${esc(d.name)}</b>
                      ${safetyBadge(sf)}
                    </div>
                    <div class="mut" style="font-size:11.5px">${d.count} copies · ${fmtBytes(d.size)} each</div>
                  </div>
                  <span class="tag" style="font-size:11.5px;border-color:#fbbf24;color:#fbbf24;font-weight:700">Save ${fmtBytes(d.wasted)}</span>
                </div>
                <div style="display:grid;gap:4px;font-size:11.5px;color:var(--mut);padding:6px 8px;border-radius:8px;background:var(--bg);border:1px solid var(--line)">
                  ${d.paths.slice(0, 5).map(p => `<div class="row" style="justify-content:space-between;align-items:center;gap:6px;flex-wrap:nowrap"><span style="word-break:break-word;min-width:0">${esc(p)}</span>${isWinPath(p) ? `<a href="${explorerHref(p)}" class="chip" style="min-height:24px;padding:0 7px;font-size:11px;text-decoration:none;flex-shrink:0" title="Open in File Explorer">📂</a>` : ''}</div>`).join('')}
                  ${d.paths.length > 5 ? `<div>… and ${d.paths.length - 5} more</div>` : ''}
                </div>
              </div>`;
            }).join('') || '<p class="mut" style="text-align:center;padding:16px">No cleanable duplicate files found!</p>'
          )}

          ${(() => {
            const totalLen = STATE.tab === 'types' ? STATE.extTotals.length : STATE.tab === 'folders' ? filteredFolders.length : STATE.tab === 'files' ? filteredFiles.length : filteredDupes.length;
            return totalLen > STATE.shown ? `<div style="text-align:center;margin-top:4px"><button type="button" class="chip" id="st-more" style="min-height:32px;padding:4px 16px;font-size:12.5px">Show more (${totalLen - STATE.shown} hidden)</button></div>` : '';
          })()}
        </div>
      ` : `
        <div class="card" style="padding:16px;text-align:center;display:grid;gap:8px;justify-items:center">
          <div style="font-size:14px;font-weight:700">No storage scan loaded yet</div>
          <p class="mut" style="margin:0;font-size:12.5px;max-width:440px">Click <b>🔗 Link Scan</b> above and select <code>Website\\lockinlah-feature\\StorageScanner\\storage-scan.json</code> (auto-refreshed daily on your laptop), or use <b>⋯ → Pick Files</b> on mobile.</p>
        </div>
      `}
    </div>`;

    const pickAndLinkJson = async () => {
      if (canFilePicker) {
        try {
          const [handle] = await window.showOpenFilePicker({
            multiple: false,
            types: [{ description: 'Storage Scan JSON', accept: { 'application/json': ['.json'] } }]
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
      if (!STATE.linkedHandle) void pickAndLinkJson();
      else if (STATE.linkedNeedsPerm || !isStale) void readLinkedScan(true);
      else void triggerPcRescan();
    });
    el.querySelector('#st-reload-only')?.addEventListener('click', () => void readLinkedScan(true));
    el.querySelector('#st-force-rescan')?.addEventListener('click', () => void triggerPcRescan());
    el.querySelectorAll('[data-st-chart]').forEach(b => b.addEventListener('click', () => { STATE.chartType = b.dataset.stChart; rerender(); }));
    el.querySelectorAll('[data-st-pie-lbl]').forEach(sl => {
      sl.addEventListener('mouseenter', () => {
        const l = el.querySelector('#st-pie-lbl'), v = el.querySelector('#st-pie-val'), p = el.querySelector('#st-pie-pct');
        if (l) l.textContent = sl.dataset.stPieLbl;
        if (v) v.textContent = sl.dataset.stPieVal;
        if (p) p.textContent = sl.dataset.stPiePct;
      });
    });
    el.querySelector('#st-change-link')?.addEventListener('click', () => void pickAndLinkJson());
    el.querySelector('#st-unlink')?.addEventListener('click', async () => {
      STATE.linkedHandle = null; STATE.linkedName = ''; STATE.linkedNeedsPerm = false;
      await clearLinkedHandle();
      rerender();
    });
    el.querySelector('#st-pick-dir')?.addEventListener('click', async () => {
      if (canDirPicker) {
        try { const handle = await window.showDirectoryPicker({ mode: 'read' }); void scanDirectoryHandle(handle); }
        catch (e) { if (e?.name !== 'AbortError') el.querySelector('#st-dir-fallback')?.click(); }
      } else el.querySelector('#st-dir-fallback')?.click();
    });
    el.querySelector('#st-pick-files')?.addEventListener('click', () => el.querySelector('#st-files-in')?.click());
    el.querySelector('#st-dir-fallback')?.addEventListener('change', e => scanFileList(e.target.files, 'Selected Folder'));
    el.querySelector('#st-files-in')?.addEventListener('change', e => scanFileList(e.target.files, 'Selected Files'));
    el.querySelector('#st-json-in')?.addEventListener('change', async e => {
      const f = e.target.files?.[0];
      if (f) importScanJson(await f.text());
      e.target.value = '';
    });

    el.querySelector('#st-hide-sys')?.addEventListener('click', () => { STATE.hideSystem = !STATE.hideSystem; STATE.shown = 12; rerender(); });
    el.querySelector('#st-safe-only')?.addEventListener('click', () => {
      STATE.safeOnly = !STATE.safeOnly;
      if (STATE.safeOnly && STATE.tab === 'types') STATE.tab = 'files';
      STATE.shown = 12;
      rerender();
    });
    el.querySelectorAll('[data-st-tog-sub]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.stTogSub;
      if (STATE.openFolders.has(k)) STATE.openFolders.delete(k);
      else STATE.openFolders.add(k);
      rerender();
    }));
    el.querySelectorAll('[data-st-tab]').forEach(b => b.addEventListener('click', () => { STATE.tab = b.dataset.stTab; STATE.shown = 12; rerender(); }));
    el.querySelectorAll('[data-st-cat]').forEach(b => b.addEventListener('click', () => {
      STATE.catFlt = b.dataset.stCat;
      if (STATE.catFlt !== 'all') STATE.tab = 'files';
      STATE.shown = 12;
      rerender();
    }));
    el.querySelectorAll('[data-st-open-dir]').forEach(b => b.addEventListener('click', () => { STATE.dirFlt = b.dataset.stOpenDir; STATE.tab = 'files'; STATE.shown = 12; rerender(); }));
    el.querySelectorAll('[data-st-open-ext]').forEach(b => b.addEventListener('click', () => { STATE.q = b.dataset.stOpenExt; STATE.dirFlt = ''; STATE.catFlt = 'all'; STATE.tab = 'files'; STATE.shown = 12; rerender(); }));
    el.querySelector('#st-clear-dir')?.addEventListener('click', () => { STATE.dirFlt = ''; rerender(); });
    el.querySelector('#st-q')?.addEventListener('input', e => {
      STATE.q = e.target.value; STATE.shown = 12; rerender();
      const inp = document.getElementById('st-q');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
    el.querySelector('#st-sort')?.addEventListener('change', e => { STATE.sort = e.target.value; rerender(); });
    el.querySelector('#st-more')?.addEventListener('click', () => { STATE.shown += 25; rerender(); });
  };
})();
