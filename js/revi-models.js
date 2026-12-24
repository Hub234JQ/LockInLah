// Decide from the user's question before adding system instructions or study notes.
(function () {
  const size = id => Number(/(?:^|[/_:-])gemma[-_]3[-_](4|12)b(?=$|[-_:@.])/i.exec(id)?.[1] || 0);
  const complex = /\b(?:code|coding|programming|(?:write|create|build|fix) (?:an? |this )?(?:function|program|script|app|query|website)|debug\w*|refactor\w*|implement\w*|python|javascript|typescript|sql|algorithm\w*|stack trace|syntax error|analy[sz]\w*|compare|contrast|evaluate|derive|prove|proof|solve|calculate|forecast|predict\w*|trade[- ]offs?|pros and cons|step[- ]by[- ]step|in depth|in detail|detailed|break (?:it|this) down|walk me through|explain (?:why|how)|reasoning|proofread|what if|summari[zs]e|diagram|screenshot)\b/i;
  function task(question, previous = '', attachment = false) {
    const q = question.trim();
    if (attachment || q.length > 240 || complex.test(q) || q.includes('```') || /\?.+\?/s.test(q)) return 12;
    if (/^(?:why|how so|continue|go on|and then|explain (?:that|it)|give me an example|what about|fix it|show me how)\b/i.test(q) && complex.test(previous)) return 12;
    return 4;
  }
  // ready = the models in memory. Swapping takes LM Studio about half a minute, so the one that is ready goes first.
  function candidates(selected, ids, target, ready = []) {
    if (!size(selected) || !target) return [selected];
    const available = ids.filter(id => typeof id === 'string' && size(id));
    const pick = n => size(selected) === n && available.includes(selected) ? selected : available.find(id => size(id) === n);
    const ordered = [pick(target), pick(target === 4 ? 12 : 4)].filter(Boolean).sort((a, b) => ready.includes(b) - ready.includes(a));
    return ordered.length ? ordered : [selected];
  }
  window.reviModels = { size, task, candidates };
})();
