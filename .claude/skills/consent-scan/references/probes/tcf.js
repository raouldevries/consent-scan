/* IAB TCF v2 state. Only when the tags probe reports tcf: true. */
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
