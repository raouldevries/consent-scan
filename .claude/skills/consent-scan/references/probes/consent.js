/* Consent commands in dataLayer, the event sequence, and the Google tag's
   internal consent state (google_tag_data.ics). */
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
