/* Gives delayed tags time to fire. Resolves once the resource count has been
   stable for 1.5 s, capped at 5 s. Raises the resource timing buffer so the
   hits probe keeps every entry. */
async () => {
  try { performance.setResourceTimingBufferSize(1000); } catch (e) {}
  const count = () => performance.getEntriesByType('resource').length;
  const before = count();
  const start = Date.now();
  let last = before;
  let stableSince = start;
  while (Date.now() - start < 5000) {
    await new Promise(r => setTimeout(r, 250));
    const c = count();
    if (c !== last) { last = c; stableSince = Date.now(); }
    else if (Date.now() - stableSince >= 1500) break;
  }
  return { before, after: last, waitedMs: Date.now() - start };
}
