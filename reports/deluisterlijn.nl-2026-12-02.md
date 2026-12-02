# Consent scan: www.deluisterlijn.nl

Scanned 2026-12-02 from the Netherlands with a clean Chrome profile via
Chrome DevTools MCP. Pages: https://www.deluisterlijn.nl/ and
https://www.deluisterlijn.nl/luisterkennis/. This is a technical scan of
observed behaviour, not legal advice.

## Summary

deluisterlijn.nl has a correct banner and a Cookiebot setup that mostly
works, with one hole: the first page a visitor sees. GTM loads before
Cookiebot and no Consent Mode default is ever set, so on a fresh load GA4,
Google Signals and two Google Ads accounts fire with no consent state at all
and set `_ga`, `_ga_CEBZLV0FN0` and `_gcl_au` before any choice. From the
moment the visitor chooses, Cookiebot does its job: Weigeren pushes a denied
update, deletes those cookies, and on the next page the Google tags send
only cookieless pings; Alles toestaan grants everything, the Meta pixel
fires only then, and both states persist. The one fix is to add Cookiebot's
Consent Mode default snippet (all four types denied) above the GTM snippet
and load Cookiebot before GTM.

| Area | Result |
|---|---|
| Trackers before consent | GA4 with Google Signals, Google Ads page_view pings for AW-1016535295 and AW-18344029313; no `gcs`, `gcd=13l3l3l2l1l1`; no Meta |
| Cookies before consent | `_ga`, `_ga_CEBZLV0FN0`, `_gcl_au` |
| Consent Mode v2 default | missing: no `consent default` command, `usedDefault` false; updates present, so `gcd` letters are `m` and `n`, never `p`, `q` or `r` |
| Reject respected | from the second page on: denied update before GTM, cookieless pings only (`gcs=G100`), cookies deleted; the first page had already tracked |
| Accept applied | yes: `gcs=G111`, remarketing for both Ads accounts, Meta PageView, `_fbp`; persists on the next page |
| Banner | Cookiebot, Weigeren on the first layer, same size as Alles toestaan (which carries the accent fill), categories visible, nothing pre-ticked |

## Setup found

- CMP: Cookiebot (cbid `e7ff3ce4-07d4-4821-a782-27ff5b186fa6`), manual blocking mode, cookie `CookieConsent`, `dataLayer` events `cookie_consent_update` and `cookie_consent_<category>`, consent updates pushed as `gtag` commands with `ads_data_redaction`
- GTM containers: GTM-PVK7MJMW, loaded before Cookiebot's `uc.js` in the HTML; holds 3 Google tags, 2 GA4 event tags, 10 Google Ads conversion tags, a conversion linker, 1 custom HTML tag (the Meta pixel), 4 paused tags, link click and form submit triggers
- GA4 properties: G-CEBZLV0FN0, Google Signals on
- Google Ads: AW-1016535295 and AW-18344029313, both with page_view pings and remarketing
- Meta pixel: 574829555717679 from the custom HTML tag, fires on marketing consent only; companion endpoint `p0-….ecs.us-east-1.on.aws/events` and the Conversions API parameter builder from `capi-automation.s3.us-east-2.amazonaws.com`
- Other vendors: none (no Google Fonts, no reCAPTCHA seen); Gravity Forms first party
- Consent Mode: updates only, no default; advanced behaviour after Reject
- Platform: WordPress with an Acorn (Laravel) theme

## Findings

### Critical

1. **Google tags fire on the first page before consent, with no consent state**
   Evidence: `region1.analytics.google.com/g/collect?tid=G-CEBZLV0FN0&en=page_view&gcd=13l3l3l2l1l1` with no `gcs`; `stats.g.doubleclick.net/g/collect` and `google.nl/ads/ga-audiences`; `google.com/ccm/collect?en=page_view&tid=AW-1016535295&auid=…` and the same for AW-18344029313; cookies `_ga`, `_ga_CEBZLV0FN0`, `_gcl_au` set on load. `dataLayer` holds no `consent default`; `google_tag_data.ics` reports `usedDefault: false` and, after the click, `wasSetLate: true`. In the HTML the GTM snippet (byte 403) precedes `consent.cookiebot.com/uc.js` (byte 1536).
   Why it matters: on every first visit a client id, a conversion linker id and audience pings reach Google before the banner is answered. Cookiebot repairs it afterwards (it deletes the cookies on Weigeren and the next page is cookieless), but the first page view has already been recorded with cookies.
   Fix: put Cookiebot's Consent Mode default snippet (all four v2 types denied, `wait_for_update: 500`) above the GTM snippet and load `uc.js` before `gtm.js`, as Cookiebot's Google Consent Mode guide shows. After that the first page sends cookieless pings and the `gcd` letters become `p`, `q` and `r`. Owner: WordPress theme header.

### Info

2. **Reject works from the second page on**
   Evidence: after Weigeren, `consent update` with all types denied, cookies reduced to `CookieConsent`; on /luisterkennis/ the update arrives before `gtm.js`, GA4 and both Ads tags send `gcs=G100`, `gcd=13m3m3m2m5l1`, no cookies, no Google Signals, no Meta.
   Nothing to fix beyond finding 1; the `m` letters only mean the default is missing.

3. **Accept works and persists**
   Evidence: `consent update` all granted; `viewthroughconversion`, `rmkt/collect` and `pagead/1p-user-list` for both Ads accounts with `gcd=13n3n3n2n5l1`; `facebook.com/tr/?id=574829555717679&ev=PageView`; `_fbp` set; on /luisterkennis/ `gcs=G111` and one GA4 `page_view`.

4. **Meta pixel honours consent** (for the pixel owner)
   Evidence: no `fbevents.js` and no `/tr` on the fresh load or after Weigeren on either page; after Alles toestaan the pixel loads with `optin_meta_enabled_capi=true`, posts its PageView to a Meta endpoint on AWS (`…ecs.us-east-1.on.aws/events?cee=no`, body with `fb.pixel_id` and `fb.fbp`) and loads the Conversions API parameter builder from an Amazon S3 bucket.
   Nothing to fix. List the two AWS hosts in the cookie policy if it names hosts.

5. **Two Google Ads accounts**
   Evidence: AW-1016535295 and AW-18344029313 both receive page_view pings and remarketing hits on every page; ten conversion tags in the container.
   Expected if one is an Ad Grants account; otherwise consolidate.

6. **Banner styling**
   Evidence: Weigeren, Selectie toestaan and Alles toestaan are all 285 by 58 px, 15 px, weight 600; Alles toestaan has the red fill, the other two a red border on white.
   Same size and typography; the fill nudges toward Accept. Within what most regulators accept.

7. **Housekeeping**
   Evidence: 4 paused tags in GTM-PVK7MJMW; a hidden "Verkoop of deel mijn persoonsgegevens niet" checkbox and `us_privacy=1---` on Ads hits from Cookiebot's US privacy feature; a `wp is not defined` JavaScript error on every page.

## Phase detail

### A: fresh load, no consent
- Third-party hosts: 8, classified: marketing 4 (google.com ccm, ad.doubleclick.net, google.nl ads audiences, stats.g.doubleclick.net), analytics 1 (region1.analytics.google.com), tag manager 1 (googletagmanager.com), CMP 2 (consent.cookiebot.com, consentcdn.cookiebot.com), unknown 0
- Tracker hits: GA4 `page_view` `gcd=13l3l3l2l1l1` `npa=1` `dma_cps=a`, no `gcs`; Google Signals `stats.g.doubleclick.net/g/collect` and `google.nl/ads/ga-audiences`; Google Ads `ccm/collect` `en=page_view` for both AW ids with `auid`; `ad.doubleclick.net/ccm/s/collect`
- Cookies (JS): `_ga`, `_ga_CEBZLV0FN0`, `_gcl_au`; localStorage `_gcl_ls`
- Cookies (Set-Cookie headers): document none
- dataLayer: `set developer_id.dMWZhNz`, `gtm.js`, `gtm.dom`, `gtm.load`; no `consent` command
- ics: `usedDefault` false, `usedUpdate` false
- Banner: Cookiebot dialog with buttons Weigeren, Selectie toestaan, Alles toestaan; checkboxes Noodzakelijk (checked, disabled), Voorkeuren, Statistieken, Marketing unchecked and visible

### B: Reject (Weigeren)
- Clicked: Weigeren, first layer, via the label probe
- New hits after click: none
- Consent update: `ad_storage`, `ad_user_data`, `ad_personalization`, `analytics_storage`, `functionality_storage`, `personalization_storage` denied, `security_storage` granted; `set ads_data_redaction`; `cookie_consent_update`; ics `usedUpdate` true, `wasSetLate` true
- Cookies after: `CookieConsent` only; `_ga`, `_ga_CEBZLV0FN0`, `_gcl_au` and `_gcl_ls` deleted
- Next page (/luisterkennis/): no banner, Cookiebot widget only; denied update at `dataLayer[1]` before `gtm.js`; GA4 and both Ads tags send `gcs=G100`, `gcd=13m3m3m2m5l1`, `npa=1`, `dma_cps=-`; no Google Signals, no Meta; cookies still `CookieConsent` only

### C: Accept (Alles toestaan)
- Clicked: Alles toestaan, via the label probe
- Hits after click: `viewthroughconversion` and `rmkt/collect` for both AW ids, `pagead/1p-user-list` on google.com and google.nl, all `gcd=13n3n3n2n5l1` `npa=0`; `fbevents.js`, `signals/config/574829555717679`, `facebook.com/tr/?ev=PageView`; Meta companion POST on AWS and the CAPI parameter builder script; Cookiebot `logconsent.ashx?action=accept&method=strict&usercountry=NL`
- Consent update: all seven types granted; `cookie_consent_preferences`, `cookie_consent_statistics`, `cookie_consent_marketing`; ics `wasSetLate` true
- Cookies after: `_ga`, `_ga_CEBZLV0FN0`, `_gcl_au`, `_fbp`, `CookieConsent`
- Next page (/luisterkennis/): no banner; granted update before `gtm.js`; one GA4 `page_view` with `gcs=G111`, Ads page_view and remarketing with `gcs=G111`, Meta PageView; consent cookie persisted

## Unknown third parties

None. The two AWS hosts were classified as Meta from the request body (`fb.pixel_id`, `fb.fbp`, `ob3_plugin` event id) and the script path (`capiParamBuilder`).
