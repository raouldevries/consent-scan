# Tracker and CMP patterns

Classify every third-party request host with this table. Anything not
listed goes under "unknown third party" in the report for the user to judge.
Patterns are substrings of the request URL unless marked as a path.

## Google

| Pattern | What | Category | Key params and cookies |
|---|---|---|---|
| `googletagmanager.com/gtm.js?id=GTM-` | GTM container | tag manager | container id in `id`; Drupal's google_tag module loads it from `/sites/default/files/google_tag/<id>/google_tag.script.js` |
| `googletagmanager.com/gtag/js?id=` | Google tag (gtag.js) | tag loader | `&gtm=` present means GTM loaded it (current form `?id=…&cx=c&gtm=…`); absent means hardcoded |
| `googletagmanager.com/gtag/destination?id=` | Ads or GA4 destination loaded by GTM | tag loader | `id` AW- or G- |
| path `/g/collect` on `google-analytics.com`, `analytics.google.com`, `region1.*`, or any first-party host | GA4 hit | analytics | `tid` (G-), `en` (event), `cid`, `sid`, `gcs`, `gcd`, `dma`, `dma_cps`, `npa`. POST body holds extra events, one per line |
| `stats.g.doubleclick.net/g/collect`, `td.doubleclick.net/td/ga/rul`, `region1.analytics.google.com/g/s/collect`, `google.nl/ads/ga-audiences` | GA4 Google Signals | marketing | fires only with ad_storage granted |
| path `/collect?v=1` | Universal Analytics (legacy) | analytics | `tid` UA- |
| `googleadservices.com/pagead/conversion/` | Google Ads conversion | marketing | conversion id in path, `gcs`, `gcd`, `gclaw`, `auid` |
| `google.com/pagead/1p-user-list/` | Google Ads remarketing (first-party list) | marketing | `gcs`, `gcd` |
| `googleads.g.doubleclick.net/pagead/viewthroughconversion/` | Google Ads remarketing | marketing | `gcs`, `gcd` |
| `pagead2.googlesyndication.com/ccm/collect`, `google.com/ccm/collect`, `google.nl/ccm/collect` | Google Ads page_view, consent_update and conversion pings (Consent Mode endpoint) | marketing | `tid` AW-, `en`, `gcs`, `gcd`, `npa`, `dma`, `dma_cps`, `auid` (the `_gcl_au` value, only when granted) |
| `ad.doubleclick.net/ccm/s/collect` | Google Ads ping, doubleclick leg | marketing | `auid` |
| `google.com/rmkt/collect/<id>` | Google Ads remarketing | marketing | `gcd`, `dma_cps` |
| `td.doubleclick.net/td/rul/` | Google Ads remarketing list | marketing | |
| `fls.doubleclick.net`, `ad.doubleclick.net/ddm/`, `adservice.google.com/ddm/fls/` | Floodlight (CM360, DV360) | marketing | |
| `googlesyndication.com`, `pagead2.googlesyndication.com` (paths other than `/ccm/collect`) | AdSense | marketing | |
| `fonts.googleapis.com`, `fonts.gstatic.com` | Google Fonts | functional, Info note | IP shared with Google; EU court rulings exist |
| `google.com/recaptcha`, `gstatic.com/recaptcha` | reCAPTCHA | functional | cookie `_GRECAPTCHA` |
| `youtube.com/embed/`, `youtube.com/iframe_api`, `i.ytimg.com` | YouTube embed | marketing cookies via embed | `VISITOR_INFO1_LIVE`, `YSC`; fix is `youtube-nocookie.com` |
| `maps.googleapis.com`, `maps.google.com` | Google Maps | functional, note | |

Cookies set by Google tags: `_ga`, `_ga_<id>` (GA4 client and session), `_gid`, `_gat` (UA), `_gcl_au` (Ads conversion linker, only with ad_storage granted), `_gcl_aw`, `_gcl_gs`, `_gcl_gb` (click ids), `IDE`, `test_cookie`, `DSID` (doubleclick.net, third party, HttpOnly), `NID`, `1P_JAR` (google.com).

Server-side tagging: a first-party subdomain that answers `/g/collect` (own sGTM, Stape, TAGGRS with response header `x-tags-server`) sets `FPID` (HttpOnly, 2 years), `FPLC` (20 hours) and `FPGSID` (30 minutes) on its responses, next to `_ga`. Its response body lists the Google Signals and Ads pings the server fired as `send_pixel` entries.

## Meta

| Pattern | What | Category | Notes |
|---|---|---|---|
| `connect.facebook.net/<locale>/fbevents.js` | Meta pixel library | marketing | loading alone is not a hit, but `fbq('init')` sets `_fbp` |
| `facebook.com/tr/?id=<pixel>&ev=` or POST to `facebook.com/tr` | Meta pixel hit | marketing | `id`, `ev` (PageView, ViewContent, Lead), `dl`, `fbp`, `fbc`, `eid` |
| `facebook.com/privacy_sandbox/pixel/` | Meta pixel attribution | marketing | |
| `POST <random host>/events?cee=no` with `fb.pixel_id` and `fb.fbp` in the body; hosts seen on Google Cloud Run (`*.a.run.app`) and AWS (`*.ecs.us-east-1.on.aws`) | Meta pixel "auto web details" companion endpoint (`ob3_plugin` event ids) | marketing | the body also carries the page title and description |
| `capi-automation.s3.us-east-2.amazonaws.com/public/client_js/capiParamBuilder/` | Meta Conversions API parameter builder, loaded by the pixel when `optin_meta_enabled_capi=true` | marketing | |
| `facebook.com/tr/?…&ev=SubscribedButtonClick` | Meta pixel automatic events: every button click, including the consent banner's own buttons | marketing | fires as long as the pixel is loaded |
| `connect.facebook.net/signals/config/` | Pixel config | marketing | |

Cookies: `_fbp` (first party, set by fbevents.js), `_fbc` (click id), `fr`, `datr` (facebook.com, third party). Meta has no cookieless consent mode; a `/tr` hit before consent is a tracker firing without consent. `fbq('consent','revoke')` exists but is rarely used; CMPs usually block the pixel tag instead.

## Other marketing and analytics

| Pattern | Vendor | Category | Cookies |
|---|---|---|---|
| `snap.licdn.com/li.lms-analytics/insight.min.js`, `px.ads.linkedin.com/collect` | LinkedIn Insight | marketing | `li_fat_id`, `lidc`, `bcookie`, `UserMatchHistory` |
| `analytics.tiktok.com/i18n/pixel/events.js`, `analytics.tiktok.com/api/v2/pixel` | TikTok pixel | marketing | `_ttp`, `_tt_enable_cookie` |
| `bat.bing.com/bat.js`, `bat.bing.com/action/0`, `bat.bing.com/actionp/0` (`evt=consent&src=update` is UET's consent signal) | Microsoft Ads UET | marketing | `_uetsid`, `_uetvid` (also mirrored in localStorage), `MUID` |
| `clarity.ms/tag/`, `*.clarity.ms/collect` | Microsoft Clarity | analytics (session recording) | `_clck`, `_clsk`, `CLID`, `MUID` |
| `static.hotjar.com`, `script.hotjar.com`, `in.hotjar.com`, `*.hotjar.io` | Hotjar | analytics (session recording) | `_hjSession*`, `_hjid`, `_hjFirstSeen` |
| `s.pinimg.com/ct/core.js`, `ct.pinterest.com/v3` | Pinterest tag | marketing | `_pin_unauth`, `_pinterest_ct_ua` |
| `sc-static.net/scevent.min.js`, `tr.snapchat.com` | Snap pixel | marketing | `_scid`, `_scid_r` |
| `static.ads-twitter.com/uwt.js`, `analytics.twitter.com`, `t.co/i/adsct` | X (Twitter) pixel | marketing | `muc_ads`, `personalization_id` |
| `redditstatic.com/ads/pixel.js`, `alb.reddit.com` | Reddit pixel | marketing | `_rdt_uuid` |
| `dynamic.criteo.com`, `sslwidget.criteo.com`, `gum.criteo.com` | Criteo | marketing | `cto_bundle`, `uid` |
| `cdn.taboola.com`, `trc.taboola.com` | Taboola | marketing | `t_gid` |
| `amplify.outbrain.com`, `tr.outbrain.com` | Outbrain | marketing | `obuid` |
| `dwin1.com` | Awin | marketing (affiliate) | `_aw_m_*`, `aw*` |
| `js.hs-scripts.com`, `js.hs-analytics.net`, `track.hubspot.com`, `js.hsforms.net` | HubSpot | analytics and marketing | `__hstc`, `hubspotutk`, `__hssc`, `__hssrc` |
| `static.klaviyo.com`, `a.klaviyo.com` | Klaviyo | marketing | `__kla_id` |
| `trackcmp.net` | ActiveCampaign | marketing | `prism_*` |
| `chimpstatic.com`, `mailchimp.com/mcjs` | Mailchimp | marketing | |
| `cdn.segment.com`, `api.segment.io` | Segment | analytics router | `ajs_anonymous_id`, `ajs_user_id` |
| `cdn.mxpnl.com`, `api.mixpanel.com` | Mixpanel | analytics | `mp_*` |
| `cdn.amplitude.com`, `api2.amplitude.com` | Amplitude | analytics | `AMP_*` |
| `plausible.io/js`, `cdn.usefathom.com`, `scripts.simpleanalyticscdn.com`, `static.cloudflareinsights.com` | Cookieless analytics | analytics, usually fine without consent | none |
| `matomo`, `piwik` in path or host | Matomo | analytics | `_pk_id`, `_pk_ses` (cookieless mode possible) |
| `hotjar`, `mouseflow.com`, `smartlook.com`, `fullstory.com`, `luckyorange.com` | Session recording | analytics | vendor cookies |
| `widget.intercom.io`, `client.crisp.chat`, `embed.tawk.to`, `static.zdassets.com` | Chat widgets | functional, often set cookies | note in inventory |
| `js.stripe.com`, `m.stripe.network` | Stripe.js | functional (fraud) | `__stripe_mid`, `__stripe_sid` |
| `cdn.trustpilot.net`, `widget.trustpilot.com` | Trustpilot widget | functional | |

## Consent Management Platforms

Identify the CMP from scripts and cookies; the report names it.

| Pattern | CMP | Consent cookie or storage |
|---|---|---|
| `consent.cookiebot.com/uc.js`, `consentcdn.cookiebot.com` | Cookiebot (Usercentrics) | cookie `CookieConsent`, JS `window.Cookiebot.consent`; `data-blockingmode="manual"` on the script tag means Cookiebot blocks nothing itself; it pushes `consent update` commands plus `ads_data_redaction` and `cookie_consent_<category>` events, but the site must add the `consent default` snippet above the GTM snippet itself |
| first-party `/wp-content/plugins/complianz-gdpr/` | Complianz (WordPress) | cookies `cmplz_consented_services`, `cmplz_marketing`, `cmplz_statistics`, `cmplz_preferences`, `cmplz_functional`, `cmplz_banner-status`, `cmplz_policy_id` |
| `cdn-cookieyes.com`, `cookieyes.com` | CookieYes | cookie `cookieyes-consent` |
| `cdn.cookielaw.org`, `optanon` | OneTrust | cookies `OptanonConsent`, `OptanonAlertBoxClosed`, JS `OptanonActiveGroups` |
| `app.usercentrics.eu`, `*.usercentrics.eu`, `privacy-proxy.usercentrics.eu` | Usercentrics | localStorage `uc_settings`, `uc_user_interaction` |
| `sdk.privacy-center.org`, `api.privacy-center.org` | Didomi | cookies `didomi_token`, `euconsent-v2` |
| `cdn.iubenda.com`, `cs.iubenda.com` | iubenda | cookie `_iub_cs-<id>` |
| first-party `/wp-content/plugins/borlabs-cookie/` | Borlabs (WordPress) | cookie `borlabs-cookie` |
| `static.axept.io`, `client.axept.io` | Axeptio | cookie `axeptio_cookies`, `axeptio_authorized_vendors` |
| `app.termly.io` | Termly | cookie `TERMLY_API_CACHE`, localStorage |
| `cmp.osano.com` | Osano | cookie `osano_consentmanager` |
| `quantcast.mgr.consensu.org`, `cmp.quantcast.com` | Quantcast Choice | cookie `euconsent-v2`, `addtl_consent` |
| `consent.cookiefirst.com`, `edge.cookiefirst.com` | CookieFirst | cookie `cookiefirst-consent` |
| `*.sp-prod.net`, `cdn.privacy-mgmt.com`, `sourcepoint` | Sourcepoint | cookies `consentUUID`, `euconsent-v2`; banner in a cross-origin iframe |
| `consent.trustarc.com`, `consent-pref.trustarc.com` | TrustArc | cookie `notice_behavior`, `cmapi_cookie_privacy` |
| `cookiehub.net` | CookieHub | cookie `cookiehub` |
| `policy.app.cookieinformation.com` | Cookie Information | cookie `CookieInformationConsent` |
| `cdn.consentmanager.net`, `delivery.consentmanager.net` | consentmanager.net | cookie `__cmpconsentx`, `__cmpcvc` |
| first-party `moove_gdpr_popup` cookie | GDPR Cookie Compliance (WordPress) | cookie `moove_gdpr_popup` |
| classes `eu-cookie-compliance-*`, `drupalSettings.eu_cookie_compliance` | EU Cookie Compliance (Drupal) | cookies `cookie-agreed`, `cookie-agreed-categories`, `cookie-agreed-version`; `dataLayer` events `cookie_consent_post_pref_load`, `cookie_consent_update`, `cookie_consent_<category>`; the module pushes category events but no Google consent command unless its Consent Mode option is on |
| `klaro` in script path | Klaro | cookie or localStorage `klaro` |
| `tarteaucitron` in script path | tarteaucitron | cookie `tarteaucitron` |

If a `__tcfapi` function exists the CMP implements IAB TCF v2; run the tcf
probe and report `gdprApplies`, `eventStatus` and the purpose consents.

## GTM container templates

The `"function":"__…"` ids in a saved `gtm.js` say which tag types the
container holds, before any consent click. Grep for them in Phase A.

| Id | Tag |
|---|---|
| `__googtag` | Google tag (GA4 or Ads configuration) |
| `__gaawe` | GA4 event |
| `__awct` | Google Ads conversion tracking |
| `__sp` | Google Ads remarketing |
| `__gclidw` | Conversion linker |
| `__awec`, `__awud` | Google Ads enhanced conversions or user-provided data |
| `__baut` | Microsoft Ads UET |
| `__flc`, `__fls` | Floodlight counter and sales |
| `__ua` | Universal Analytics (legacy) |
| `__html` | Custom HTML; Meta, LinkedIn and TikTok pixels usually live here |
| `__img` | Custom image pixel |
| `__cvt_<n>` | Community gallery template; the number does not say which |
| `__paused` | Wrapper around a paused tag |
| `__v`, `__u`, `__e`, `__jsm`, `__smm`, `__tg`, `__evl`, `__f`, `__gtcs` | Variables and triggers, not tags |

## Categorising first-party requests

Requests to the site's own host are functional unless the path matches a GA4,
GTM or gtag pattern (server-side tagging) or a known CMP plugin path. CDNs
(`cloudflare`, `jsdelivr`, `unpkg`, `cdnjs`, `cloudfront`, `akamai`,
`fastly`) and image hosts are functional and need no mention beyond the
inventory count.
