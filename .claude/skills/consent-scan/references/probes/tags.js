/* Tag inventory: GTM containers, Google tag scripts (and whether GTM loaded
   them), inline gtag('config') calls, Meta pixel, CMP fingerprints. */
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
