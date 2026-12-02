# Consent scan: kuuma.nl

Scanned 2026-12-02 from the Netherlands with a clean Chrome profile via
Chrome DevTools MCP. Pages: https://kuuma.nl/ and https://kuuma.nl/locaties/.
This is a technical scan of observed behaviour, not legal advice.

## Summary

kuuma.nl does not track visitors before consent. No GA4, Meta or Microsoft
hit fires on a fresh load, and the only pre-consent request to an ad vendor
is a cookieless Google Ads ping (`gcs=G100`, Consent Mode advanced). Reject
is respected on the homepage and on the next page. Accept fires GA4, Google
Ads, the Meta pixel and Microsoft Ads UET with all four Consent Mode types
granted, also on the next page. The Consent Mode v2 default is complete and
set before GTM loads. Nothing is Critical or High. The most useful fix is a
hygiene one: the Google tags fire on the Complianz category events one step
before the consent update, so the first GA4 and Ads hit after Accept still
carries the denied state.

| Area | Result |
|---|---|
| Trackers before consent | cookieless Google Ads ping only (`gcs=G100`, `npa=1`); no GA4, Meta or UET |
| Cookies before consent | none beyond CMP and functional (`wp-wpml_current_language`); third-party `_GRECAPTCHA` from reCAPTCHA |
| Consent Mode v2 default | all four denied at `dataLayer[0]`, before `gtm.js`, `wasSetLate` false |
| Reject respected | yes, on both pages; Complianz cookies `deny`, no tracker hits beyond the cookieless Ads ping |
| Accept applied | yes, on both pages; `gcs=G111`, `gcd` letters `r`, Meta PageView, UET pageview, `_ga`, `_gcl_au`, `_fbp`, `_uetsid` |
| Banner | Complianz, reject on the first layer, same size as accept, no pre-ticked boxes |

## Setup found

- CMP: Complianz GDPR Premium 7.6.0, consent cookies `cmplz_marketing`, `cmplz_statistics`, `cmplz_preferences`, `cmplz_functional`, `cmplz_banner-status`, `cmplz_consented_services`, `cmplz_saved_categories`, `cmplz_policy_id`, `cmplz_id`
- GTM containers: GTM-N83BSLRR, one load per page, no inline gtag beside it; the container holds 8 paused tags
- GA4 properties: G-87N1BRKWRT, collected first party through a server-side container at `bqkza.kuuma.nl` (TAGGRS, response header `x-tags-server`), Google Signals on
- Google Ads: AW-11401847093, with conversion tracking, enhanced conversions and user-provided data tags in the container; remarketing active after consent
- Meta pixel: 1941995095980153, loaded from a GTM custom HTML tag after the Complianz marketing event
- Other vendors: Microsoft Ads UET 187218665 (via GTM, uses UET consent mode); reCAPTCHA Enterprise (Gravity Forms); Mollie.js; WP Google Maps (`wpgmza-api-consent-given`); Google Fonts (Roboto, pulled in by reCAPTCHA); cdn.datatables.net (CSS)
- Consent Mode: v2. Google Ads in advanced mode (cookieless page_view ping before consent), GA4 effectively basic (no hit until the Complianz statistics event)

## Findings

### Low

1. **Cookieless Google Ads ping before consent (Consent Mode advanced)**
   Evidence: `pagead2.googlesyndication.com/ccm/collect?en=page_view&gcs=G100&gcd=13q3q3q2q5l1&npa=1&dma=1&dma_cps=-` on the fresh load and again on /locaties/ after Reject; no cookies sent or set.
   Why it matters: this is Consent Mode working as designed, but the Dutch Autoriteit Persoonsgegevens takes the position that cookieless pings still process personal data (IP address, page URL) and need a legal basis.
   Fix: policy choice. To stop it, fire the Google Ads tag on the Complianz marketing event like the GA4 tag, accepting the loss of modelled conversions. Owner: GTM.

2. **Google tags fire one step before the consent update on Accept**
   Evidence: first GA4 hit after Accept `bqkza.kuuma.nl/g/collect?en=page_view&_s=1&gcs=G100&gcd=13q3q3q2q5l1`, then `en=page_view&_s=2&gcs=G111&gcu=1&gcd=13r3r3r2r5l1`; Ads `ccm/collect?tid=AW-11401847093&en=page_view&gcs=G100` at the same moment. In `dataLayer` the events `cmplz_event_marketing`, `cmplz_event_statistics` and `cmplz_event_preferences` (indexes 7 to 9) come before the consent `update` (index 10).
   Why it matters: every Accept starts with a denied-state hit to Google that the consent update then repairs with a `gcu=1` re-send. Reports do not double count (the cookieless hit goes to modelling, GA4 stores the `gcu=1` one), but the trigger order is wrong.
   Fix: in GTM, trigger the GA4 and Ads configuration tags after the consent update (a trigger on the update, or Consent Initialization with the built-in consent checks) instead of on the Complianz category events. Owner: GTM.

3. **reCAPTCHA Enterprise loads on every page before consent**
   Evidence: `www.google.com/recaptcha/enterprise.js` and the anchor iframe on both pages in every phase; response `Set-Cookie: _GRECAPTCHA=…; Path=/recaptcha; HttpOnly`, 6 months, on google.com.
   Why it matters: a Google third-party cookie and Google Fonts load before any choice, also on pages where the only form is the footer newsletter field.
   Fix: list `_GRECAPTCHA` as functional in the cookie policy, or load reCAPTCHA only when a form is focused (Gravity Forms setting). Owner: WordPress.

4. **First-party cookie with the visitor's IP address**
   Evidence: `Set-Cookie: ipwhois_coords={"id":854,"ip":"<visitor IP>"}; Max-Age=86400; path=/` on the /locaties/ document response in the Reject context; not HttpOnly; not set on the Accept-context visit.
   Why it matters: the cookie stores the IP address in clear text for 24 hours, more than a nearest-location lookup needs.
   Fix: store only the resolved location id. Owner: WordPress theme or the plugin that calls ipwhois.

### Info

5. **Meta pixel honours consent** (for the pixel owner)
   Evidence: no `fbevents.js` and no `facebook.com/tr` request on the fresh load or after Reject, on either page. After Accept: `facebook.com/tr/?id=1941995095980153&ev=PageView` on both pages, `_fbp` set, advanced matching parameters (`cud[em]`, `cud[ph]`) empty.
   Nothing to fix. The pixel fires from GTM after the Complianz marketing event, so its consent handling lives in the GTM trigger, not in Meta settings.

6. **Microsoft Ads UET present and consent aware**
   Evidence: `bat.bing.com/bat.js` loads only after Accept; `bat.bing.com/actionp/0?evt=consent&src=update&asc=G` precedes the pageview; cookies `_uetsid`, `_uetvid` plus localStorage copies.
   Not in the briefing. Add it to the cookie policy if it is not there.

7. **Server-side tagging cookies**
   Evidence: `bqkza.kuuma.nl` sets `FPID` (HttpOnly, 2 years), `FPLC` (20 hours) and `FPGSID` (30 minutes) on `/g/collect` responses, only after Accept, next to `_ga` and `_ga_87N1BRKWRT`.
   Make sure the cookie policy names them.

8. **Google Signals is on**
   Evidence: `region1.analytics.google.com/g/s/collect`, `google.nl/ads/ga-audiences` and `stats.g.doubleclick.net/g/collect` fire after Accept with `gcs=G111`.
   Correct given `ad_personalization` granted; worth knowing for the privacy policy.

9. **Site-level consent mirror**
   Evidence: localStorage `kuuma_consent` is `{"v":"denied"}` on load and `{"v":"granted"}` after Accept, set by the theme's booking tracking script.
   Not a tracker.

10. **Banner styling**
    Evidence: `Accepteren` and `Weiger` are both 155 by 52 px, 16 px, weight 400, on the first layer. Accept has a dark fill with white text, Reject a white fill with black text on a white banner.
    Same size and typography; the colour contrast favours Accept. A matching outline on Reject would remove the nudge.

11. **GTM housekeeping**
    Evidence: 8 paused tags in GTM-N83BSLRR.
    Remove or document them.

## Phase detail

### A: fresh load, no consent
- Third-party hosts: 7, classified: marketing 1 (pagead2.googlesyndication.com), tag manager 1 (googletagmanager.com), functional 5 (google.com and gstatic.com for reCAPTCHA, fonts.gstatic.com, js.mollie.com, cdn.datatables.net), unknown 0
- Tracker hits: Google Ads `ccm/collect` `en=page_view`, `gcs=G100`, `gcd=13q3q3q2q5l1`, `npa=1`, `ads_data_redaction=1`, `dma=1`, `dma_cps=-`; no GA4, no Meta, no UET
- Cookies (JS): `wp-wpml_current_language`
- Cookies (Set-Cookie headers): document none; `_GRECAPTCHA` on google.com (HttpOnly, third party)
- Storage: localStorage `popupNext`, `kuuma_consent` denied; sessionStorage `cmplz_user_data`, `cmplz_id`
- dataLayer consent commands: `default` at index 0 with `ad_storage`, `analytics_storage`, `ad_user_data`, `ad_personalization`, `personalization_storage` denied and `security_storage`, `functionality_storage` granted; Complianz `update` at index 3 with the same values; `gtm.js` at index 4
- ics: all four defaults false, `usedDefault` true, `usedUpdate` true, `wasSetLate` false
- Banner: dialog "Beheer toestemming" with Accepteren, Weiger and Bekijk voorkeuren on the first layer; checkboxes Functioneel checked, Voorkeuren, Statistieken and Marketing unchecked

### B: Reject
- Clicked: Weiger, first layer
- New hits after click: `POST kuuma.nl/wp-json/complianz/v1/track` only (Complianz consent log)
- Consent update: two `update` commands (indexes 7 and 8), all four types denied
- Cookies after: `cmplz_marketing=deny`, `cmplz_statistics=deny`, `cmplz_preferences=deny`, `cmplz_functional=allow`, `cmplz_banner-status=dismissed`, `cmplz_saved_categories=["functional"]`, `cmplz_policy_id`, `cmplz_id`, `wpgmza-api-consent-given=0`; no marketing or analytics cookies
- Next page (/locaties/): no banner; same cookies plus `ipwhois_coords`; one Google Ads `ccm/collect` ping with `gcs=G100`, `gcd=13q3q3q2q5l1`; no GA4, Meta or UET

### C: Accept
- Clicked: Accepteren
- Hits after click: GA4 `page_view` `gcs=G100` then `page_view` `gcs=G111` `gcu=1` `gcd=13r3r3r2r5l1`, two `user_engagement`; Ads `gtag/js?id=AW-11401847093&cx=c&gtm=`, `ccm/collect` `en=consent_update`, `viewthroughconversion/11401847093` `gcd=13r3r3r2r5l1`, `rmkt/collect`, `pagead/1p-user-list`; Meta `tr?id=1941995095980153&ev=PageView`; UET consent update and pageview; Google Signals pings
- Consent update: index 10, all seven types granted
- Cookies after: `_ga`, `_ga_87N1BRKWRT`, `_gcl_au`, `_fbp`, `_uetsid`, `_uetvid`, `FPID` (HttpOnly), `FPLC`, `FPGSID`, Complianz cookies `allow`, `wpgmza-api-consent-given=1`
- Next page (/locaties/): no banner; one GA4 `page_view` with `gcs=G111`; Ads, Meta PageView and UET pageview fire with granted state; consent cookies persisted

## Unknown third parties

None. Every third-party host was classified.
