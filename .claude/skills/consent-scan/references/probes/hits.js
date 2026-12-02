/* Tracker hits and third-party hosts from the resource timing buffer.
   Each hit carries i, its position in the buffer, so hits with i at or above
   an earlier `resources` count are new since then. */
() => {
  const labels = location.hostname.split('.');
  const sld = /^(co|com|org|net|gov|ac|edu)$/.test(labels[labels.length - 2] || '') && labels.length > 2 ? 3 : 2;
  const own = labels.slice(-sld).join('.');
  const patterns = [
    [/stats\.g\.doubleclick\.net\/g\/collect|\/g\/s\/collect|ads\/ga-audiences|td\.doubleclick\.net\/td\/ga/, 'GA4 Google Signals'],
    [/google-analytics\.com\/(j\/|r\/)?collect\?v=1|\/collect\?v=1/, 'Universal Analytics (legacy)'],
    [/\/g\/collect|analytics\.google\.com/, 'GA4'],
    [/googletagmanager\.com\/(gtm\.js|gtag\/js|gtag\/destination)/, 'Google tag loader'],
    [/\/ccm\/collect|\/ccm\/s\/collect|\/rmkt\/collect|pagead\/conversion|pagead\/viewthroughconversion|pagead\/1p-user-list|googleadservices\.com|doubleclick\.net/, 'Google Ads'],
    [/facebook\.com\/tr|facebook\.net\/signals|fbevents\.js|facebook\.com\/privacy_sandbox|\/events\?cee=no|capi-automation\.s3|capiParamBuilder/, 'Meta'],
    [/bat\.bing\.com/, 'Microsoft Ads UET'],
    [/clarity\.ms/, 'Microsoft Clarity'],
    [/licdn\.com|ads\.linkedin\.com/, 'LinkedIn'],
    [/analytics\.tiktok\.com/, 'TikTok'],
    [/hotjar\.(com|io)/, 'Hotjar'],
    [/pinimg\.com\/ct|ct\.pinterest\.com/, 'Pinterest'],
    [/sc-static\.net|tr\.snapchat\.com/, 'Snap'],
    [/ads-twitter\.com|analytics\.twitter\.com|t\.co\/i\/adsct/, 'X'],
    [/redditstatic\.com\/ads|alb\.reddit\.com/, 'Reddit'],
    [/criteo\.(com|net)/, 'Criteo'],
    [/hs-scripts\.com|hs-analytics\.net|track\.hubspot\.com/, 'HubSpot'],
    [/klaviyo\.com/, 'Klaviyo'],
    [/googlesyndication\.com/, 'AdSense']
  ];
  const keys = ['en', 'tid', 'id', 'ev', 'gcs', 'gcd', 'gcu', 'npa', 'dma_cps', 'auid', 'evt'];
  const entries = performance.getEntriesByType('resource');
  const hosts = {};
  const hits = [];
  entries.forEach((e, i) => {
    let u;
    try { u = new URL(e.name); } catch (err) { return; }
    const thirdParty = !(u.hostname === own || u.hostname.endsWith('.' + own));
    if (thirdParty) hosts[u.hostname] = (hosts[u.hostname] || 0) + 1;
    const match = patterns.find(p => p[0].test(e.name));
    if (!match) return;
    const params = {};
    for (const k of keys) { const v = u.searchParams.get(k); if (v !== null) params[k] = v.slice(0, 40); }
    hits.push({ i, vendor: match[1], host: u.hostname, path: u.pathname.slice(0, 60), type: e.initiatorType, params });
  });
  return {
    resources: entries.length,
    bufferMayHaveOverflowed: entries.length >= 250,
    thirdPartyHosts: Object.entries(hosts).sort((a, b) => b[1] - a[1]).map(h => ({ host: h[0], count: h[1] })),
    hits: hits.slice(0, 60)
  };
}
