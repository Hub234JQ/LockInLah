// Decide from the user's question before adding system instructions or study notes.
(function () {
  const size = id => Number(/(?:^|[/_:-])gemma[-_]3[-_](4|12)b(?=$|[-_:@.])/i.exec(id)?.[1] || 0);
  /* small language jobs: the quick model is good enough. Everything else goes to the bigger one, which gets far more facts right */
  const quick = /^(?:(?:hi|hello|hey|thanks?|thank you|ok(?:ay)?|bye)(?:[, ]+(?:revi|there|again|so much))?[.!? ]*|(?:translate|spell|define)\b.{1,60}|(?:what(?:'s| is) )?[-\d.\s()+*/x×÷^]{3,30}\??)$/i;
  const task = (question, attachment = false) => !attachment && quick.test(String(question ?? '').trim()) ? 4 : 12;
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
