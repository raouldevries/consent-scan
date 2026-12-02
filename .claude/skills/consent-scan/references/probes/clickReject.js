/* Clicks the reject-all control by label, through shadow roots. Fallback for
   when the snapshot gives no uid. Does not reach into cross-origin iframes.
   For another language copy this file into .scan-tmp/ and edit LABELS. */
() => {
  const LABELS = ['Alles weigeren', 'Weigeren', 'Weiger', 'Alleen noodzakelijk', 'Alleen functioneel', 'Ga verder met essentiële cookies', 'Alleen essentiële cookies', 'Essentiële cookies', 'Niet akkoord', 'Reject all', 'Reject', 'Decline', 'Deny', 'Only necessary', 'Essential only'];
  const all = (root, acc = []) => { for (const el of root.querySelectorAll('*')) { acc.push(el); if (el.shadowRoot) all(el.shadowRoot, acc); } return acc; };
  const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const norm = s => (s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const text = el => norm(el.innerText || el.value || el.getAttribute('aria-label'));
  const cands = all(document).filter(el => el.matches('button, a, [role=button], input[type=button], input[type=submit]') && vis(el));
  for (const label of LABELS) {
    const want = norm(label);
    const hit = cands.find(el => text(el) === want) || cands.find(el => text(el).includes(want));
    if (hit) { hit.click(); return { clicked: true, label, text: text(hit), tag: hit.tagName }; }
  }
  return { clicked: false, visibleButtons: cands.map(text).filter(Boolean).slice(0, 40) };
}
