/* LockInLah — Revi self-check: everyday questions run through Revi's on-device answers and routing.
   No AI is asked and nothing leaves the device. A failed case shows what Revi did, so an AI can fix it.
   Add a case when a thumbs-down shows a new mistake: {q, t, want}
     t 'sum'  : the on-device answer (aiFacts.sum) must match want (a RegExp)
     t 'none' : no on-device answer, so the question goes to the AI (a calculator answer would be wrong)
     t 'kind' : reviLive.kind(q) must equal want (chat, know, think …)
     t 'work' : reviLive.isUserWorkQuestion(q) must equal want (true = it reads your notes/tasks) */
(function () {
  const CASES = [
    { q: 'what is 12 times 12', t: 'sum', want: /\b144\b/ },
    { q: '15% of 80', t: 'sum', want: /\bis 12\b/ },
    { q: '0.1+0.2', t: 'sum', want: /= 0\.3$/ },
    { q: '100/8', t: 'sum', want: /= 12\.5$/ },
    { q: '5/0', t: 'sum', want: /divide by zero/i },
    { q: '11pm to 2am', t: 'sum', want: /^3 hours/ },
    { q: 'what date is 30 days from today', t: 'sum', want: /\d{1,2} \w+ \d{4}/ },
    { q: 'what time is it', t: 'sum', want: /\d{1,2}:\d{2}/ },
    { q: 'convert 5 km to miles', t: 'sum', want: /3\.11 miles/ },
    { q: 'x + 2 = 5', t: 'sum', want: /x = 3/ },
    { q: 'what day is christmas', t: 'sum', want: /25 December \d{4} is a \w+day/ },
    { q: 'what am i', t: 'none' },
    { q: 'who am i', t: 'none' },
    { q: 'hi revi what is gravity', t: 'none' },
    { q: 'what is overfitting', t: 'none' },
    { q: 'what is python 3', t: 'none' },
    { q: 'tell me more', t: 'none' },
    { q: 'how many days until my aml test', t: 'none' },
    { q: 'how are you', t: 'kind', want: 'chat' },
    { q: 'i had a rough day', t: 'kind', want: 'chat' },
    { q: 'what is dropout', t: 'kind', want: 'know' },
    { q: 'what am i', t: 'work', want: false },
    { q: 'who am i', t: 'work', want: false },
    { q: 'what is airflow', t: 'work', want: false },
    { q: 'tell me a joke', t: 'work', want: false },
    { q: 'what is due today', t: 'work', want: true },
    { q: 'summarise my notes', t: 'work', want: true },
    { q: 'what does my notes say about catchup', t: 'work', want: true }
  ];
  const short = v => v == null ? 'nothing' : String(v).replace(/\s+/g, ' ').slice(0, 90);
  function one(c, now) {
    const F = window.aiFacts, L = window.reviLive;
    let got, pass;
    try {
      if (c.t === 'sum' || c.t === 'none') { if (!F?.sum) return { ...c, pass: false, got: 'aiFacts not loaded' }; got = F.sum(c.q, now); pass = c.t === 'none' ? got == null : got != null && c.want.test(String(got)); }
      else if (c.t === 'kind') { if (!L?.kind) return { ...c, pass: false, got: 'reviLive not loaded' }; got = L.kind(c.q); pass = got === c.want; }
      else if (c.t === 'work') { if (!L?.isUserWorkQuestion) return { ...c, pass: false, got: 'reviLive not loaded' }; got = !!L.isUserWorkQuestion(c.q); pass = got === c.want; }
    } catch (e) { got = 'error: ' + (e?.message || e); pass = false; }
    return { q: c.q, t: c.t, want: c.want instanceof RegExp ? String(c.want) : c.want, got: short(got), pass };
  }
  function run(now = new Date()) { const results = CASES.map(c => one(c, now)); return { at: Date.now(), total: results.length, passed: results.filter(r => r.pass).length, results }; }
  const label = { sum: 'answer', none: 'goes to the AI', kind: 'type', work: 'reads your notes' };
  function report(r) {
    const bad = r.results.filter(x => !x.pass);
    return `Revi self-check: ${r.passed}/${r.total} passed (${new Date(r.at).toLocaleString()})\n` + (bad.length ? bad.map(x => `- "${x.q}" (${label[x.t]}): expected ${x.t === 'none' ? 'no on-device answer' : x.want}, got ${x.got}`).join('\n') : 'All passed.');
  }
  window.reviSelfCheck = { CASES, run, report };
})();
