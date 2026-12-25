/* LockInLah — Duolingo-style 5-Min Daily Quiz per Module (MCQ, Code, SAQ & Own-Words Feynman Recall) */
(function () {
  'use strict';

  const STORE_KEY = 'amlq-daily-quiz-v1';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function yesterdayIso() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function loadStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      return {
        doneByDate: raw.doneByDate && typeof raw.doneByDate === 'object' ? raw.doneByDate : {},
        streak: Number(raw.streak) || 0,
        lastStreakDay: String(raw.lastStreakDay || ''),
        xp: Number(raw.xp) || 0
      };
    } catch {
      return { doneByDate: {}, streak: 0, lastStreakDay: '', xp: 0 };
    }
  }
  let STORE = loadStore();
  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(STORE)); } catch {}
  }

  function getModules() {
    if (typeof window.getDailyQuizModules === 'function') {
      return window.getDailyQuizModules() || [];
    }
    return [];
  }

  function effectiveStreak() {
    const tod = todayIso(), yest = yesterdayIso();
    if (STORE.lastStreakDay === tod || STORE.lastStreakDay === yest) return STORE.streak;
    return 0;
  }

  function markModuleDone(pid, xpEarned) {
    const tod = todayIso(), yest = yesterdayIso();
    if (!Array.isArray(STORE.doneByDate[tod])) STORE.doneByDate[tod] = [];
    if (!STORE.doneByDate[tod].includes(pid)) STORE.doneByDate[tod].push(pid);
    if (STORE.lastStreakDay !== tod) {
      STORE.streak = STORE.lastStreakDay === yest ? STORE.streak + 1 : 1;
      STORE.lastStreakDay = tod;
    }
    STORE.xp += xpEarned || 50;
    saveStore();
  }

  window.dailyQuizStatus = function dailyQuizStatus() {
    const mods = getModules();
    const tod = todayIso();
    const doneIds = new Set(Array.isArray(STORE.doneByDate[tod]) ? STORE.doneByDate[tod] : []);
    const left = mods.filter(m => !doneIds.has(m.id));
    return {
      total: mods.length,
      done: mods.length - left.length,
      remaining: left.length,
      streak: effectiveStreak(),
      xp: STORE.xp,
      modulesLeft: left.map(m => ({ id: m.id, name: m.name }))
    };
  };

  function hashDay(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  const minutes = () => window.dailyQuizMinutes?.() || 5;

  function pickDailyTopic(mod) {
    const labs = Array.isArray(mod.labs) && mod.labs.length ? mod.labs : [['ALL', mod.name]];
    const idx = hashDay(todayIso() + ':' + mod.id) % labs.length;
    return { code: labs[idx][0], name: labs[idx][1] || mod.name };
  }

  function extractKeywords(qs, topicName) {
    const stop = new Set(['what', 'which', 'when', 'where', 'that', 'this', 'with', 'from', 'have', 'does', 'into', 'used', 'using', 'about', 'their', 'there', 'these', 'those', 'they', 'your', 'only', 'more', 'most', 'between', 'each', 'other', 'such', 'will', 'would', 'should', 'could', 'also', 'than', 'then', 'following', 'correct', 'statement', 'question', 'answer', 'true', 'false']);
    const freq = new Map();
    const addWords = txt => {
      String(txt || '').toLowerCase().replace(/[^a-z0-9\-\s]/g, ' ').split(/\s+/).forEach(w => {
        if (w.length >= 4 && !stop.has(w) && !/^\d+$/.test(w)) {
          freq.set(w, (freq.get(w) || 0) + 1);
        }
      });
    };
    addWords(topicName);
    qs.forEach(q => {
      if (Array.isArray(q.k)) q.k.forEach(k => addWords(k));
      addWords(q.e || '');
      if (q.t === 's') addWords(q.a || '');
    });
    return [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => x[0]);
  }

  /* the choices come in a new order every time, so the place of the right one says nothing; the saved question stays as it is */
  function mixOptions(q) {
    q = window.fairOptions ? window.fairOptions(q) : q;
    const order = q.o.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const at = i => order.indexOf(i);
    return { ...q, o: order.map(i => q.o[i]), a: Array.isArray(q.a) ? q.a.map(at) : at(q.a), ...(Array.isArray(q.w) ? { w: order.map(i => q.w[i]) } : {}) };
  }

  function buildDailySteps(mod) {
    const topic = pickDailyTopic(mod);
    const allQs = Array.isArray(mod.qs) ? mod.qs : [];
    const topicQs = allQs.filter(q => q.l === topic.code);
    const pool = topicQs.length >= 3 ? topicQs : allQs;

    const mcqs = pool.filter(q => q.t !== 's' && Array.isArray(q.o) && q.o.length >= 2);
    const codeQs = pool.filter(q => q.c && String(q.c).trim().length > 8);
    const saqs = pool.filter(q => q.t === 's' && q.a);

    const seed = hashDay(todayIso() + ':steps:' + mod.id);
    const pick = (arr, offset, used) => {
      if (!arr.length) return null;
      for (let i = 0; i < arr.length; i++) {
        const cand = arr[(seed + offset + i) % arr.length];
        if (!used.has(cand.q)) { used.add(cand.q); return cand; }
      }
      return null;
    };

    const used = new Set();
    const steps = [];

    const m1 = pick(mcqs, 0, used);
    if (m1) steps.push({ kind: 'mcq', label: 'Concept Check (MCQ)', q: m1 });

    const codeQ = pick(codeQs, 1, used) || pick(mcqs, 2, used);
    if (codeQ) steps.push({ kind: codeQ.t === 's' ? 'saq' : 'mcq', label: codeQ.c ? 'Code / Practical Check' : 'Topic Application (MCQ)', q: codeQ });

    const saqQ = pick(saqs, 3, used);
    if (saqQ) steps.push({ kind: 'saq', label: 'Short Answer (SAQ)', q: saqQ });
    else {
      const m2 = pick(mcqs, 4, used);
      if (m2) steps.push({ kind: 'mcq', label: 'Quick Recall (MCQ)', q: m2 });
    }

    // the chosen length sets how many questions come before the last step
    const want = { 3: 1, 5: 3, 10: 7, 15: 11 }[minutes()] || 3;
    steps.length = Math.min(steps.length, want);
    for (let n = 5, more; steps.length < want && (more = pick(pool.filter(q => (q.t === 's' ? q.a : Array.isArray(q.o) && q.o.length >= 2)), n, used) || pick(mcqs, n, used)); n++) {
      steps.push(more.t === 's' ? { kind: 'saq', label: 'Short Answer (SAQ)', q: more } : { kind: 'mcq', label: 'Quick Recall (MCQ)', q: more });
    }

    // Final signature step: Feynman "Explain in Your Own Words"
    const keywords = extractKeywords(pool.slice(0, 12), topic.name);
    const recapBits = pool.filter(q => q.e || (q.t === 's' && q.a)).slice(0, 2).map(q => q.t === 's' ? q.a : q.e);
    steps.push({
      kind: 'feynman',
      label: 'Explain in Your Own Words',
      topicName: topic.name,
      keywords,
      recap: recapBits.join(' ') || `Focus on the core principles, how ${topic.name} works in practice, and when to apply it.`
    });

    return { mod, topic, steps: steps.map(s => s.kind === 'mcq' ? { ...s, q: mixOptions(s.q) } : s) };
  }

  let SESSION = null; // { mod, topic, steps, idx, answered, ok, feedback, selected, textAns, xp, secsLeft, timer, done }

  function stopTimer() {
    if (SESSION?.timer) { clearInterval(SESSION.timer); SESSION.timer = null; }
  }

  function ensureStyle() {
    if (document.getElementById('daily-quiz-css')) return;
    const st = document.createElement('style');
    st.id = 'daily-quiz-css';
    st.textContent = `
      .dq-hero{display:grid;gap:12px;padding:18px;border-radius:18px;background:linear-gradient(145deg,color-mix(in srgb,#22c55e 16%,var(--zone)),var(--zone));border:1px solid color-mix(in srgb,#22c55e 38%,var(--line))}
      .dq-pbar{height:11px;border-radius:999px;background:var(--bg);border:1px solid var(--line);overflow:hidden}
      .dq-pbar>i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#22c55e,#4ade80);transition:width .35s cubic-bezier(.2,.9,.3,1)}
      .dq-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
      .dq-mcard{padding:15px;border-radius:16px;background:var(--zone);border:1px solid var(--line);display:flex;flex-direction:column;gap:10px;transition:border-color .15s,transform .14s}
      .dq-mcard:hover{border-color:color-mix(in srgb,var(--co) 45%,var(--line));transform:translateY(-2px)}
      .dq-mcard.done{border-color:color-mix(in srgb,#22c55e 45%,var(--line));background:color-mix(in srgb,#22c55e 6%,var(--zone))}
      .dq-opt{width:100%;text-align:left;padding:13px 14px;border-radius:13px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);font:500 14px/1.4 inherit;cursor:pointer;display:flex;align-items:flex-start;gap:10px;transition:border-color .14s,background .14s,transform .1s}
      .dq-opt:hover:not(:disabled){border-color:color-mix(in srgb,var(--co) 55%,var(--line));background:color-mix(in srgb,var(--co) 6%,var(--bg))}
      .dq-opt.sel{border-color:var(--co);background:color-mix(in srgb,var(--co) 14%,var(--bg))}
      .dq-opt.ok{border-color:#22c55e;background:rgba(34,197,94,.14)}
      .dq-opt.no{border-color:#ef4444;background:rgba(239,68,68,.14)}
      .dq-opt-k{width:24px;height:24px;border-radius:7px;border:1px solid var(--line);display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex:none;color:var(--mut)}
      .dq-code{margin:0;padding:12px 14px;border-radius:12px;background:#0b0f19;border:1px solid var(--line);color:#e2e8f0;font:12.5px/1.55 "JetBrains Mono",ui-monospace,monospace;overflow-x:auto;white-space:pre-wrap}
      .dq-ta{width:100%;min-height:110px;padding:12px 14px;border-radius:13px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);font:inherit;font-size:14px;line-height:1.55;field-sizing:content;max-height:42dvh;resize:none;outline:none}
      .dq-ta:focus{border-color:var(--co)}
      .dq-fb{padding:14px 16px;border-radius:14px;display:grid;gap:6px;animation:dqPop .22s ease}
      .dq-fb.ok{background:rgba(34,197,94,.13);border:1px solid rgba(34,197,94,.4)}
      .dq-fb.no{background:rgba(239,68,68,.13);border:1px solid rgba(239,68,68,.4)}
      @keyframes dqPop{0%{transform:translateY(8px);opacity:0}100%{transform:translateY(0);opacity:1}}
    `;
    document.head.appendChild(st);
  }

  function startModuleSession(mod) {
    stopTimer();
    const built = buildDailySteps(mod);
    SESSION = {
      ...built,
      idx: 0,
      answered: false,
      ok: false,
      feedback: '',
      matchedKws: [],
      missedKws: [],
      selected: new Set(),
      textAns: '',
      xp: 0,
      secsLeft: minutes() * 60,
      done: false,
      timer: setInterval(() => {
        if (!SESSION || SESSION.done) return;
        SESSION.secsLeft = Math.max(0, SESSION.secsLeft - 1);
        const tEl = document.getElementById('dq-timer');
        if (tEl) tEl.textContent = `${Math.floor(SESSION.secsLeft / 60)}:${String(SESSION.secsLeft % 60).padStart(2, '0')}`;
      }, 1000)
    };
    window.dailyQuizPage();
  }

  window.dailyQuizPage = function dailyQuizPage(autoPid) {
    ensureStyle();
    if (typeof setAppView === 'function') setAppView('daily-quiz'); else if (typeof VIEW !== 'undefined') VIEW = 'daily-quiz';
    const root = document.getElementById('app');
    if (!root) return;

    const mods = getModules();
    if (autoPid && !SESSION) {
      const target = mods.find(m => m.id === autoPid);
      if (target) { startModuleSession(target); return; }
    }

    // Active Duolingo-style 5-Min Lesson view
    if (SESSION) {
      const S = SESSION;
      const fmtClock = `${Math.floor(S.secsLeft / 60)}:${String(S.secsLeft % 60).padStart(2, '0')}`;
      const pct = S.done ? 100 : Math.round(((S.idx + (S.answered ? 1 : 0)) / S.steps.length) * 100);

      if (S.done) {
        stopTimer();
        const st = window.dailyQuizStatus();
        const nextMod = st.modulesLeft[0];
        root.innerHTML = `<div class="gm-page" style="max-width:620px;margin:0 auto;display:grid;gap:16px">
          <section class="dq-hero" style="text-align:center;padding:28px 20px;justify-items:center">
            <div style="font-size:44px;line-height:1">🎉</div>
            <h2 style="margin:4px 0 0">${esc(S.mod.name)} Daily Complete!</h2>
            <p class="mut" style="margin:0;font-size:13.5px">Topic mastered: <b>${esc(S.topic.name)}</b></p>
            <div class="row" style="gap:10px;justify-content:center;flex-wrap:wrap;margin-top:6px">
              <span class="chip on" style="pointer-events:none">🔥 ${st.streak}-day streak</span>
              <span class="chip" style="pointer-events:none">⚡ +${S.xp} XP</span>
              <span class="chip" style="pointer-events:none">✓ ${st.done}/${st.total} modules today</span>
            </div>
            <div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px">
              ${nextMod ? `<button type="button" class="btn" id="dq-next-mod">Next: ${esc(nextMod.name)} (${minutes()} min)</button>` : ''}
              <button type="button" class="btn alt" id="dq-back-hub">Daily Hub</button>
            </div>
          </section>
        </div>`;
        root.querySelector('#dq-next-mod')?.addEventListener('click', () => {
          const m = mods.find(x => x.id === nextMod.id);
          if (m) startModuleSession(m);
        });
        root.querySelector('#dq-back-hub')?.addEventListener('click', () => { SESSION = null; dailyQuizPage(); });
        return;
      }

      const step = S.steps[S.idx];
      const isMulti = step.kind === 'mcq' && Array.isArray(step.q.a);
      const ansArr = step.kind === 'mcq' ? (Array.isArray(step.q.a) ? step.q.a : [step.q.a]) : [];

      root.innerHTML = `<div class="gm-page" style="max-width:680px;margin:0 auto;display:grid;gap:14px">
        <div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap">
          <button type="button" class="chip" id="dq-exit" style="min-height:34px;padding:4px 10px" aria-label="Exit daily quiz">✕</button>
          <div style="flex:1;min-width:0"><div class="dq-pbar"><i style="width:${pct}%"></i></div></div>
          <span class="tag" id="dq-timer" style="font-variant-numeric:tabular-nums">⏱ ${fmtClock}</span>
          <span class="tag">⚡ ${S.xp}</span>
        </div>

        <section class="card" style="padding:18px;display:grid;gap:14px">
          <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <span class="tag" style="background:color-mix(in srgb,var(--co) 16%,var(--bg));color:var(--co)">${esc(S.mod.name)} · ${esc(step.label)}</span>
            <span class="mut" style="font-size:12px">Step ${S.idx + 1} of ${S.steps.length}</span>
          </div>

          ${step.kind === 'mcq' ? `
            <h3 style="margin:0;font-size:17px;line-height:1.45">${esc(step.q.q)}</h3>
            ${isMulti ? '<p class="mut" style="margin:-8px 0 0;font-size:12px">Select all correct answers</p>' : ''}
            ${step.q.c ? `<pre class="dq-code">${esc(step.q.c)}</pre>` : ''}
            <div style="display:grid;gap:8px">
              ${step.q.o.map((opt, i) => {
                const isSel = S.selected.has(i);
                let cls = isSel ? ' sel' : '';
                if (S.answered) {
                  if (ansArr.includes(i)) cls = ' ok';
                  else if (isSel) cls = ' no';
                }
                return `<button type="button" class="dq-opt${cls}" data-dq-opt="${i}"${S.answered ? ' disabled' : ''}>
                  <span class="dq-opt-k">${String.fromCharCode(65 + i)}</span>
                  <span style="flex:1">${esc(opt)}</span>
                </button>`;
              }).join('')}
            </div>
          ` : step.kind === 'saq' ? `
            <h3 style="margin:0;font-size:17px;line-height:1.45">${esc(step.q.q)}</h3>
            ${step.q.c ? `<pre class="dq-code">${esc(step.q.c)}</pre>` : ''}
            <textarea id="dq-ans" class="dq-ta" placeholder="Type your answer in your own words…"${S.answered ? ' disabled' : ''}>${esc(S.textAns)}</textarea>
          ` : `
            <div>
              <h3 style="margin:0 0 6px;font-size:18px;line-height:1.35">Teach "${esc(step.topicName)}" in your own words</h3>
              <p class="mut" style="margin:0;font-size:13px">Explain what <b>${esc(step.topicName)}</b> is, how it works, or an example — as if explaining to a classmate. Writing in your own words locks it into memory!</p>
            </div>
            <textarea id="dq-ans" class="dq-ta" placeholder="In my own words, ${esc(step.topicName)} is…"${S.answered ? ' disabled' : ''}>${esc(S.textAns)}</textarea>
            <div class="mut" id="dq-wcnt" style="font-size:11.5px">${S.textAns.trim() ? S.textAns.trim().split(/\s+/).length : 0} words · aim for 12+ words</div>
          `}

          ${S.answered ? `
            <div class="dq-fb ${S.ok ? 'ok' : 'no'}">
              <b>${S.ok ? '✓ Great understanding!' : 'Keep learning — review this key point:'}</b>
              <p style="margin:0;font-size:13px;line-height:1.5">${esc(S.feedback)}</p>
              ${S.matchedKws.length || S.missedKws.length ? `<div class="row" style="gap:5px;flex-wrap:wrap;margin-top:4px">
                ${S.matchedKws.map(k => `<span class="tag" style="background:rgba(34,197,94,.2);color:#4ade80">✓ ${esc(k)}</span>`).join('')}
                ${S.missedKws.map(k => `<span class="tag" style="border-color:#fbbf24;color:#fbbf24">Remember: ${esc(k)}</span>`).join('')}
              </div>` : ''}
            </div>
          ` : ''}

          <div class="row" style="gap:8px;padding-top:4px">
            ${!S.answered
              ? `<button type="button" class="btn" id="dq-check">Check Answer</button>`
              : `<button type="button" class="btn" id="dq-cont">${S.idx + 1 < S.steps.length ? 'Continue' : 'Finish & Claim XP'}</button>`}
          </div>
        </section>
      </div>`;

      root.querySelector('#dq-exit')?.addEventListener('click', () => { stopTimer(); SESSION = null; dailyQuizPage(); });
      root.querySelectorAll('[data-dq-opt]').forEach(b => b.addEventListener('click', () => {
        const i = Number(b.dataset.dqOpt);
        if (isMulti) { if (S.selected.has(i)) S.selected.delete(i); else S.selected.add(i); }
        else { S.selected = new Set([i]); }
        dailyQuizPage();
      }));
      const ta = root.querySelector('#dq-ans');
      if (ta) {
        ta.addEventListener('input', () => {
          S.textAns = ta.value;
          const wc = document.getElementById('dq-wcnt');
          if (wc) wc.textContent = `${ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0} words · aim for 12+ words`;
        });
      }
      root.querySelector('#dq-check')?.addEventListener('click', () => {
        if (step.kind === 'mcq') {
          if (!S.selected.size) return;
          const got = [...S.selected].sort().join(',');
          const exp = ansArr.slice().sort().join(',');
          S.ok = got === exp;
          S.xp += S.ok ? 15 : 5;
          S.feedback = step.q.e || `Correct answer: ${ansArr.map(i => step.q.o[i]).join(', ')}`;
        } else if (step.kind === 'saq') {
          const txt = (S.textAns || '').trim();
          if (!txt) return;
          const low = txt.toLowerCase();
          const kws = Array.isArray(step.q.k) && step.q.k.length ? step.q.k : extractKeywords([step.q], '');
          S.matchedKws = kws.filter(k => low.includes(String(k).toLowerCase()));
          S.missedKws = kws.filter(k => !low.includes(String(k).toLowerCase())).slice(0, 4);
          S.ok = S.matchedKws.length >= Math.max(1, Math.ceil(kws.length * 0.35)) || txt.split(/\s+/).length >= 10;
          S.xp += S.ok ? 20 : 10;
          S.feedback = `Model answer: ${step.q.a}`;
        } else {
          const txt = (S.textAns || '').trim();
          const words = txt ? txt.split(/\s+/).length : 0;
          if (words < 5) {
            const wc = document.getElementById('dq-wcnt');
            if (wc) wc.innerHTML = '<span style="color:#fbbf24">Write at least a sentence (5+ words) in your own words first!</span>';
            return;
          }
          const low = txt.toLowerCase();
          S.matchedKws = step.keywords.filter(k => low.includes(k));
          S.missedKws = step.keywords.filter(k => !low.includes(k)).slice(0, 4);
          S.ok = words >= 10 || S.matchedKws.length >= 2;
          S.xp += 25;
          S.feedback = step.recap;
        }
        S.answered = true;
        dailyQuizPage();
      });
      root.querySelector('#dq-cont')?.addEventListener('click', () => {
        if (S.idx + 1 < S.steps.length) {
          S.idx++;
          S.answered = false;
          S.ok = false;
          S.feedback = '';
          S.matchedKws = [];
          S.missedKws = [];
          S.selected = new Set();
          S.textAns = '';
          dailyQuizPage();
        } else {
          S.done = true;
          markModuleDone(S.mod.id, S.xp);
          dailyQuizPage();
        }
      });
      return;
    }

    // Daily 5-Min Hub View
    const st = window.dailyQuizStatus();
    const tod = todayIso();
    const doneSet = new Set(Array.isArray(STORE.doneByDate[tod]) ? STORE.doneByDate[tod] : []);
    const pct = st.total ? Math.round((st.done / st.total) * 100) : 0;

    root.innerHTML = `<div class="gm-page" style="max-width:960px;margin:0 auto;display:grid;gap:16px">
      <header class="dashboard-head gm-head">
        <div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap">
          <button type="button" class="backbtn" data-a="home" title="Back" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <div>
            <h2 style="margin:0">Daily ${minutes()}-Min Quiz</h2>
            <p class="mut" style="margin:0;font-size:12.5px">One short quiz for each module, every day</p>
          </div>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <span class="chip on" style="pointer-events:none">🔥 ${st.streak} day${st.streak === 1 ? '' : 's'}</span>
          <span class="chip" style="pointer-events:none">⚡ ${st.xp} XP</span>
        </div>
      </header>

      ${mods.length ? `<section class="dq-hero">
        <div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div>
            <h3 style="margin:0;font-size:17px">${st.remaining === 0 ? 'All done for today' : `${st.done} of ${st.total} done today`}</h3>
            <p class="mut" style="margin:2px 0 0;font-size:14px">${st.remaining > 0 ? `About ${minutes()} minutes each. Do one a day to keep your streak.` : 'Come back tomorrow, or practise any module again.'}</p>
          </div>
          ${st.modulesLeft.length ? `<button type="button" class="btn" id="dq-quick-start">Start ${esc(st.modulesLeft[0].name)}</button>` : ''}
        </div>
        <div class="dq-pbar"><i style="width:${pct}%"></i></div>
      </section>` : ''}

      ${mods.length ? `<div class="dq-grid">
        ${mods.map(m => {
          const isDone = doneSet.has(m.id);
          const topic = pickDailyTopic(m);
          return `<div class="dq-mcard${isDone ? ' done' : ''}">
            <div class="row" style="justify-content:space-between;align-items:flex-start;gap:8px">
              <div style="min-width:0">
                <b style="font-size:15.5px;display:block">${esc(m.name)}</b>
                <span class="mut" style="font-size:12px">Today: ${esc(topic.name)}</span>
              </div>
              <span class="tag" style="${isDone ? 'background:var(--okz);color:var(--ok)' : ''}">${isDone ? '✓ Done' : minutes() + ' min'}</span>
            </div>
            <button type="button" class="btn alt" data-dq-start="${esc(m.id)}" aria-label="${isDone ? 'Practise again' : 'Start'}: ${esc(m.name)}">${isDone ? 'Practise again' : 'Start'}</button>
          </div>`;
        }).join('')}
      </div>` : `<section class="card" style="padding:28px 20px;text-align:center"><h3 style="margin:0 0 4px;font-size:18px">No quiz to do yet</h3><p class="mut" style="margin:0 0 14px">Add a module with your notes or slides, and it shows up here every day.</p><button type="button" class="btn" data-a="npnew">Add a module</button></section>`}
    </div>`;

    root.querySelector('#dq-quick-start')?.addEventListener('click', () => {
      const m = mods.find(x => x.id === st.modulesLeft[0]?.id);
      if (m) startModuleSession(m);
    });
    root.querySelectorAll('[data-dq-start]').forEach(b => b.addEventListener('click', () => {
      const m = mods.find(x => x.id === b.dataset.dqStart);
      if (m) startModuleSession(m);
    }));
  };
  /* changed on your other device or in another tab: read it again, so this page never saves an old copy over it */
  addEventListener('lil-sync', e => { if (e.detail.includes(STORE_KEY)) STORE = loadStore(); });
  addEventListener('lil-sync-draw', e => { if (e.detail.view === 'daily-quiz' && !SESSION) window.dailyQuizPage(); });
})();
