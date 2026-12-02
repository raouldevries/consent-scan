/* Visible consent controls across shadow roots with size, fill and font,
   checkbox states, and consent iframes. The snapshot stays the source for
   uids. */
() => {
  const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const all = (root, acc = []) => { for (const el of root.querySelectorAll('*')) { acc.push(el); if (el.shadowRoot) all(el.shadowRoot, acc); } return acc; };
  const els = all(document);
  const text = el => (el.innerText || el.value || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const words = /accept|accepteer|akkoord|toestaan|allow|agree|reject|weiger|afwijzen|decline|deny|refuse|noodzakelijk|necessary|essential|functioneel|instellingen|settings|voorkeuren|preferences|manage|customi[sz]e|aanpassen|save|opslaan|cookie|consent/i;
  const style = el => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), bg: cs.backgroundColor, color: cs.color, border: cs.borderTopWidth + ' ' + cs.borderTopStyle + ' ' + cs.borderTopColor, fontSize: cs.fontSize, fontWeight: cs.fontWeight }; };
  const buttons = els.filter(el => el.matches('button, a, [role=button], input[type=button], input[type=submit]') && vis(el))
    .map(el => ({ tag: el.tagName.toLowerCase(), text: text(el), id: el.id || undefined, cls: String(el.className || '').slice(0, 80), style: style(el) }))
    .filter(b => b.text && words.test(b.text));
  const checkboxes = els.filter(el => el.matches('input[type=checkbox], [role=checkbox], [role=switch]')).map(el => ({
    checked: 'checked' in el ? el.checked : el.getAttribute('aria-checked') === 'true',
    disabled: 'disabled' in el ? el.disabled : el.getAttribute('aria-disabled') === 'true',
    visible: vis(el),
    label: ((el.labels && el.labels[0] && el.labels[0].innerText) || el.getAttribute('aria-label') || (el.closest('label') && el.closest('label').innerText) || el.id || el.name || '').replace(/\s+/g, ' ').trim().slice(0, 60)
  }));
  const iframes = Array.from(document.querySelectorAll('iframe')).map(f => f.src).filter(s => /consent|cookie|cmp|privacy|sourcepoint|sp-prod|didomi|usercentrics|onetrust|cookielaw|quantcast|trustarc/i.test(s));
  return { consentButtons: buttons.slice(0, 25), checkboxes: checkboxes.slice(0, 25), consentIframes: iframes, shadowHosts: els.filter(el => el.shadowRoot).length };
}
