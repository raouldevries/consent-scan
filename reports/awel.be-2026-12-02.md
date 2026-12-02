# Consent scan: awel.be

Scanned 2026-12-02 from the Netherlands with a clean Chrome profile via
Chrome DevTools MCP. Pages: https://awel.be/ and https://awel.be/babbel.
This is a technical scan of observed behaviour, not legal advice.

## Summary

awel.be tracks every visitor before any choice and keeps doing so whatever
they choose. On a fresh load GA4 sends a page_view with Google Signals
audience pings, a hardcoded Universal Analytics tag sends a pageview to a
property Google stopped processing in 2024, and the Meta pixel sends PageView
and sets `_fbp`. "Ga verder met essentiële cookies" changes nothing: on the
chat page /babbel all of it fires again, and Meta even receives a
`SubscribedButtonClick` for the click on that button. There is no Consent
Mode at all, and the banner has no marketing category, so a visitor cannot
refuse the Meta pixel even in theory. Accept changes nothing either, because
everything already ran. The single most important fix is to gate the GA4 tag
and the Meta pixel in GTM on the cookie module's analytics and (new)
marketing events, with a Consent Mode v2 default of denied.

| Area | Result |
|---|---|
| Trackers before consent | 3 vendors fired: GA4 with Google Signals, Universal Analytics, Meta pixel plus its companion endpoint |
| Cookies before consent | `_ga`, `_ga_K9DMZHMTJP`, `_gid`, `_gat_UA-31801406-1`, `_fbp` |
| Consent Mode v2 default | none: `gcd=13l3l3l2l1l1`, no `gcs`, no `consent` command in `dataLayer` |
| Reject respected | no: all trackers fire again on /babbel after "essential cookies"; the click itself goes to Meta |
| Accept applied | nothing changes, everything already fired |
| Banner | three equal buttons on the first layer, essential-only offered, but no marketing category and "by continuing you agree" wording |

## Setup found

- CMP: Drupal EU Cookie Compliance module, categories method (`necessary`, `functional`, `analytics`), cookies `cookie-agreed`, `cookie-agreed-categories`, `cookie-agreed-version`, `dataLayer` events `cookie_consent_post_pref_load`, `cookie_consent_update`, `cookie_consent_<category>`, Rocketship theme classes
- GTM containers: GTM-5P3XFJBB (Google tag for G-K9DMZHMTJP, a GA4 event tag, the Meta pixel) and GTM-PQCSRM8 (a GA4 event tag, two Universal Analytics tags, a link click trigger), both injected by the Drupal google_tag module
- GA4 properties: G-K9DMZHMTJP, Google Signals on
- Universal Analytics: UA-31801406-1, hardcoded by the Drupal google_analytics module (`gtag/js?id=UA-…` without `&gtm=`, inline `gtag("config", "UA-31801406-1")`, plus `analytics.js`)
- Meta pixel: 1418017546687317 from GTM-5P3XFJBB, automatic events on, "auto web details" companion endpoint `mpc-pilot-3-s6uit34pua-ew.a.run.app/events`
- Other vendors: Google Fonts (`fonts.googleapis.com`, `fonts.gstatic.com`); first-party `/check-availability` for the chat
- Consent Mode: none
- Platform: Drupal 10 behind Varnish

## Findings

### Critical

1. **Meta pixel fires before consent and ignores the choice**
   Evidence: `facebook.com/tr/?id=1418017546687317&ev=PageView` on the fresh load, after "Ga verder met essentiële cookies", on /babbel in both contexts; `ev=SubscribedButtonClick` right after the essential-cookies click; `_fbp` set on load; `POST mpc-pilot-3-s6uit34pua-ew.a.run.app/events` with `fb.pixel_id`, `fb.fbp` and the page title in the body.
   Why it matters: a marketing tracker with no cookieless mode sends every page of a children's helpline, including the chat page, to Meta, and the banner offers no category under which a visitor could refuse it.
   Fix: in GTM-5P3XFJBB, fire the pixel only on a marketing consent event, and add a marketing category to the EU Cookie Compliance configuration so that event exists. Owner: GTM and Drupal.

2. **GA4 fires before consent with Google Signals and ignores the choice**
   Evidence: `region1.analytics.google.com/g/collect?tid=G-K9DMZHMTJP&en=page_view&gcd=13l3l3l2l1l1` on the fresh load and on /babbel after "essential cookies"; `stats.g.doubleclick.net/g/collect` and `google.nl/ads/ga-audiences` on every homepage load; cookies `_ga`, `_ga_K9DMZHMTJP` set before any choice. No `gcs` parameter on any hit.
   Why it matters: analytics cookies and audience pings for Google Ads go out before consent and after a refusal, on every page.
   Fix: in GTM, trigger the Google tag on `cookie_consent_analytics` instead of page load, add a Consent Mode v2 default with all four types denied (Consent Initialization trigger) and an update from the module's events, and turn Google Signals off unless `ad_storage` can be granted. Owner: GTM.

### High

3. **Hardcoded Universal Analytics tag beside two GTM containers**
   Evidence: `gtag/js?id=UA-31801406-1` without `&gtm=`, inline `gtag("config", "UA-31801406-1", {"anonymize_ip":true…})`, `analytics.js`, and `google-analytics.com/j/collect?v=1&t=pageview&tid=UA-31801406-1` on both pages in every phase; cookies `_gid` and `_gat_UA-31801406-1`.
   Why it matters: Google stopped processing Universal Analytics hits in July 2024, so this tag only sets cookies and sends page URLs and a client id to Google for nothing.
   Fix: remove the property from the Drupal google_analytics module (or uninstall the module). Owner: Drupal.

4. **No Consent Mode**
   Evidence: `dataLayer` has no `consent` command; `google_tag_data.ics` shows `usedDefault: false`, `usedUpdate: false`; `gcd=13l3l3l2l1l1` on every Google hit.
   Why it matters: without a default of denied the Google tags behave as if consent were granted, and the module's `cookie_consent_*` events never reach them.
   Fix: part of finding 2. Owner: GTM.

5. **Banner categories do not cover the trackers that run**
   Evidence: `cookie_categories: ["necessary","functional","analytics"]` in the page settings; Meta pixel and Google Signals audience pings run with no marketing category; banner text "Door verder te gaan, ga je akkoord met ons cookiebeleid" next to the choice buttons.
   Why it matters: the choice offered does not match what happens, and the text claims implied consent by continuing.
   Fix: add a marketing category, make GTM honour the categories (findings 1 and 2), and drop the "by continuing you agree" sentence. Owner: Drupal.

### Medium

6. **Two GTM containers with overlapping GA4 tags**
   Evidence: `gtm.js?id=GTM-5P3XFJBB` and `gtm.js?id=GTM-PQCSRM8` on every page; both contain a GA4 event tag for G-K9DMZHMTJP; PQCSRM8 also holds the legacy UA tags. One `page_view` per load was observed, so no double counting today.
   Why it matters: two containers double the maintenance and make consent gating twice as easy to get wrong.
   Fix: merge into one container and retire the UA tags. Owner: GTM.

### Low

7. **Google Fonts before consent**
   Evidence: `fonts.googleapis.com` on every page, `fonts.gstatic.com` on /babbel.
   Why it matters: the visitor's IP address goes to Google on every page; EU courts have ruled on this.
   Fix: self-host the fonts. Owner: Drupal theme.

### Info

8. **Essential-only click leaks to Meta**
   Covered by finding 1; listed here because it is the clearest demonstration: `facebook.com/tr/?ev=SubscribedButtonClick` immediately after "Ga verder met essentiële cookies". The pixel's automatic events send every button click.

9. **Cookie removal does not work**
   Evidence: `automatic_cookies_removal: true` in the module settings, yet `_ga`, `_gid` and `_fbp` remain after "essential cookies".
   The module only removes cookies listed in its configuration; none are listed. Gating the tags (findings 1 and 2) makes this moot.

10. **Banner styling**
    Evidence: all three buttons 410 by 36 px, white fill, same border and font.
    Equal weight, nothing to fix here.

## Phase detail

### A: fresh load, no consent
- Third-party hosts: 9, classified: marketing 4 (facebook.com, connect.facebook.net, the Cloud Run companion endpoint, google.nl ads audiences), analytics 3 (region1.analytics.google.com, stats.g.doubleclick.net, google-analytics.com), tag manager 1 (googletagmanager.com), functional 1 (fonts.googleapis.com), unknown 0
- Tracker hits: GA4 `page_view` `gcd=13l3l3l2l1l1` `npa=1` `dma_cps=a`, no `gcs`; Google Signals `stats.g.doubleclick.net/g/collect` and `google.nl/ads/ga-audiences`; UA `j/collect?v=1&t=pageview`; Meta `tr?ev=PageView`; companion `POST …/events?cee=no` with `event_name: PageView`, `fb.pixel_id`, `fb.fbp`, page title
- Cookies (JS): `_ga`, `_ga_K9DMZHMTJP`, `_gid`, `_gat_UA-31801406-1`, `_fbp`
- Cookies (Set-Cookie headers): document none (Varnish cached)
- Storage: localStorage `lastExternalReferrer`, `lastExternalReferrerTime` (Meta pixel)
- dataLayer: `gtag("js")`, `set developer_id.dMDhkMT`, `config UA-31801406-1`, two `gtm.js`, `cookie_consent_post_pref_load`, `cookie_consent_update`, `cookie_consent_necessary`; no `consent` command
- ics: `usedDefault` false, `usedUpdate` false
- Banner: dialog "Awel gebruikt cookies" with links "Ga verder met essentiële cookies", "Accepteer alle cookies", "Cookies beheren"; hidden checkboxes necessary (checked, disabled), functional and analytics unchecked

### B: Reject ("Ga verder met essentiële cookies")
- Clicked: "Ga verder met essentiële cookies", first layer
- New hits after click: Meta `tr?ev=SubscribedButtonClick`
- Consent update: `cookie_consent_post_pref_save` with necessary only, `cookie_consent_update`, `cookie_consent_necessary`; no Google consent update
- Cookies after: `cookie-agreed=2`, `cookie-agreed-categories=["necessary"]`, `cookie-agreed-version=1.0.0`; `_ga`, `_ga_K9DMZHMTJP`, `_gid`, `_fbp` still present
- Next page (/babbel): no banner; GA4 `page_view`, UA pageview, Meta `PageView` and companion POST all fire; `_gat_UA-31801406-1` set again

### C: Accept ("Accepteer alle cookies")
- Clicked: "Accepteer alle cookies"
- Hits after click: Meta `tr?ev=SubscribedButtonClick` only; everything else had already fired
- Consent update: `cookie_consent_post_pref_save` with all three categories, `cookie_consent_functional`, `cookie_consent_analytics`; no Google consent update
- Cookies after: `cookie-agreed-categories=["necessary","functional","analytics"]`, same tracker cookies as before
- Next page (/babbel): no banner; same hits as in B, `gcd` still `13l3l3l2l1l1`

## Unknown third parties

None. `mpc-pilot-3-s6uit34pua-ew.a.run.app` was classified as Meta from its request body (`fb.pixel_id`, `fb.fbp`, `ob3_plugin` event id).
