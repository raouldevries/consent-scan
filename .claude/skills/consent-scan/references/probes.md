# Probes for `evaluate_script`

Pass each function as the `function` parameter of
`mcp__chrome-devtools__evaluate_script` with the scan page's `pageId`.
Default `format` is `"function"`. Set `waitForStableDom: false` for every
probe except **clickByText**. All probes return JSON-serialisable objects and
cap their output so they stay small.

## wait

Gives delayed tags time to fire. Returns the resource count so you can see
whether more requests arrived.

```js
async () => {
  const before = performance.getEntriesByType('resource').length;
  await new Promise(r => setTimeout(r, 5000));
  return { before, after: performance.getEntriesByType('resource').length };
}
```

## storage

Cookies visible to JavaScript, localStorage and sessionStorage. HttpOnly
cookies are not here; read them from `Set-Cookie` headers.

```js
() => {
  const cookies = document.cookie.split(';').map(s => s.trim()).filter(Boolean).map(s => {
    const i = s.indexOf('=');
    const name = i < 0 ? s : s.slice(0, i);
    const value = i < 0 ? '' : s.slice(i + 1);
    return { name, len: value.length, preview: value.slice(0, 60) };
  });
  const dump = st => Object.keys(st).map(k => ({ key: k, preview: String(st.getItem(k)).slice(0, 80) }));
  return { url: location.href, cookies, localStorage: dump(localStorage), sessionStorage: dump(sessionStorage) };
}
```

## consent

Consent commands in `dataLayer`, the event sequence, and the Google tag's
internal consent state (`google_tag_data.ics`). `ics.entries[type]` carries
`default` and `update` booleans per consent type. `wasSetLate` is an
undocumented internal flag that Google's own Tag Assistant uses for the
"default set too late" warning; treat it as a hint.

```js
() => {
  const dl = Array.isArray(window.dataLayer) ? window.dataLayer : [];
  const isArgs = e => Object.prototype.toString.call(e) === '[object Arguments]';
  const entries = dl.map((e, i) => {
    if (isArgs(e) || Array.isArray(e)) {
      const a = Array.from(e);
      return { i, cmd: a[0], target: typeof a[1] === 'string' ? a[1] : undefined, data: a[0] === 'consent' ? a[2] : undefined };
    }
    if (e && typeof e === 'object') {
      const keys = Object.keys(e);
      const consentKeys = keys.filter(k => /consent|storage|ad_user_data|ad_personalization/i.test(k));
      return { i, event: e.event, keys: keys.slice(0, 10), consent: consentKeys.length ? Object.fromEntries(consentKeys.map(k => [k, e[k]])) : undefined };
    }
    return { i, type: typeof e };
  });
  let ics;
  try {
    const raw = window.google_tag_data && window.google_tag_data.ics;
    ics = raw ? JSON.parse(JSON.stringify({ entries: raw.entries, usedDefault: raw.usedDefault, usedUpdate: raw.usedUpdate, wasSetLate: raw.wasSetLate })) : undefined;
  } catch (err) { ics = { error: String(err) }; }
  return {
    dataLayerLength: dl.length,
    consentCommands: entries.filter(x => x.cmd === 'consent'),
    events: entries.filter(x => x.event).map(x => `${x.i}:${x.event}`).slice(0, 60),
    firstEntries: entries.slice(0, 12),
    ics
  };
}
```

## tags

Tag inventory: GTM containers, Google tag scripts (and whether GTM loaded
them), inline `gtag('config')` calls, Meta pixel, CMP fingerprints.

```js
() => {
  const scripts = Array.from(document.scripts).map(s => s.src).filter(Boolean);
  const gtmJs = scripts.filter(s => /googletagmanager\.com\/gtm\.js/.test(s));
  const gtagJs = scripts.filter(s => /googletagmanager\.com\/gtag\/js/.test(s));
  const html = document.documentElement.outerHTML;
  const uniq = a => Array.from(new Set(a));
  const fb = window.fbq;
  const pixels = fb && fb.instance && fb.instance.pixelsByID ? Object.keys(fb.instance.pixelsByID) : undefined;
  const cb = window.Cookiebot && window.Cookiebot.consent;
  return {
    gtmScripts: gtmJs,
    gtagScriptsFromGtm: gtagJs.filter(s => /[?&]gtm=/.test(s)),
    gtagScriptsStandalone: gtagJs.filter(s => !/[?&]gtm=/.test(s)),
    gtmContainersLoaded: window.google_tag_manager ? Object.keys(window.google_tag_manager).filter(k => /^(GTM|G|AW|DC|UA)-/.test(k)) : [],
    inlineGtagConfig: uniq(html.match(/gtag\(\s*['"]config['"]\s*,\s*['"][^'"]+['"]/g) || []),
    inlineGtmSnippets: uniq(html.match(/GTM-[A-Z0-9]{4,}/g) || []),
    hasGtag: typeof window.gtag === 'function',
    hasFbq: typeof fb === 'function',
    fbqPixels: pixels,
    cmp: {
      cookiebot: !!window.Cookiebot,
      cookiebotConsent: cb ? { marketing: cb.marketing, statistics: cb.statistics, preferences: cb.preferences, method: cb.method } : undefined,
      onetrust: !!window.OneTrust,
      optanonActiveGroups: window.OptanonActiveGroups,
      complianz: !!(window.cmplz_get_cookie || window.complianz),
      cookieyes: !!window.getCkyConsent,
      usercentrics: !!window.UC_UI,
      didomi: !!window.Didomi,
      iubenda: !!window._iub,
      borlabs: !!window.BorlabsCookie,
      axeptio: !!window.axeptio,
      cookiefirst: !!window.CookieFirst,
      tcf: typeof window.__tcfapi === 'function'
    }
  };
}
```

## banner

Visible consent controls across shadow roots with their size, fill and font
(evidence for the equal-weight check), checkbox states, and consent iframes.
A heuristic that complements the snapshot; the snapshot stays the source for
`uid`s.

```js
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
```

## tcf

Only when the tags probe reports `tcf: true` (IAB TCF v2 CMP present).

```js
async () => {
  if (typeof window.__tcfapi !== 'function') return { tcf: false };
  return await new Promise(res => {
    const t = setTimeout(() => res({ tcf: true, timeout: true }), 3000);
    window.__tcfapi('getTCData', 2, (d, ok) => {
      clearTimeout(t);
      res({ tcf: true, ok, eventStatus: d && d.eventStatus, cmpId: d && d.cmpId, gdprApplies: d && d.gdprApplies,
        purposeConsents: d && d.purpose && d.purpose.consents,
        vendorsConsented: d && d.vendor && d.vendor.consents ? Object.values(d.vendor.consents).filter(Boolean).length : undefined });
    });
  });
}
```

## clickByText

Fallback when the snapshot gives no clickable `uid` for a banner button
(shadow DOM). Edit `LABELS` to the reject or accept labels you need, most
specific first. Leave `waitForStableDom` at its default here. Does not reach
into cross-origin iframes; for those use the snapshot `uid`.

```js
() => {
  const LABELS = ['Alles weigeren', 'Weigeren', 'Alleen noodzakelijk', 'Reject all', 'Decline', 'Only necessary'];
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
```
