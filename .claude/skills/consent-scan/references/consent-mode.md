# Google Consent Mode v2: what to expect and how to decode it

## What a correct setup looks like

1. A `gtag('consent', 'default', {...})` command runs before any Google tag
   fires, with all four v2 types present and denied for visitors in the EEA:
   `ad_storage`, `analytics_storage`, `ad_user_data`, `ad_personalization`.
   Optional but good: `wait_for_update: 500` and `region` restrictions.
   In GTM this belongs on the Consent Initialization trigger, or in an inline
   script in `<head>` before the GTM snippet. CMP templates (Cookiebot,
   Complianz, OneTrust and others) do this when "Consent Mode" is enabled in
   their settings.
2. A `gtag('consent', 'update', {...})` command runs when the visitor
   chooses. Reject keeps everything denied; Accept grants all four.
3. Two operating modes, both technically valid:
   - **Basic**: Google tags do not load until consent is granted. Before
     consent there are no GA4 or Ads hits at all.
   - **Advanced**: Google tags load before consent and send cookieless pings
     with `gcs=G100`, no cookies set. Google uses them for conversion
     modelling.
   Which mode a site uses is a policy choice. The Dutch Autoriteit
   Persoonsgegevens has taken the position that cookieless pings still
   process personal data (IP address, page URL) and need a legal basis.
   Report advanced-mode pings as Low with this note, never as Critical.
4. Meta, LinkedIn, TikTok, Microsoft, Hotjar and Clarity have no equivalent
   of advanced mode. Their tags must not fire before consent at all.

## `gcs` on GA4 and Ads hits

Format `G1` + ad_storage digit + analytics_storage digit.

| Value | ad_storage | analytics_storage |
|---|---|---|
| `G100` | denied | denied |
| `G101` | denied | granted |
| `G110` | granted | denied |
| `G111` | granted | granted |

No `gcs` parameter at all means Consent Mode is not implemented for that tag.

## `gcd` on GA4 and Ads hits

Encodes default and update state per consent type. The value is `1`
followed by digit and letter pairs, for example `13q3q3q2q5l1` (seen on
kuuma.nl, December 2026) or the older `13p3p3p3p5`. Strip the digits and read
the letters in order: ad_storage, analytics_storage, ad_user_data,
ad_personalization. Current tags append a fifth letter (seen as `l`) and a
trailing digit; the fifth slot is not documented, so ignore it. The digits
vary (`3`, `2`, `5`) and carry no state. This encoding is documented by the
community (Simo Ahava's Consent Mode write-ups), not by Google. If fewer than
four letters are present, say so in the report and rely on `gcs` and
`ics.entries` instead.

| Letter | Default | Update | Meaning |
|---|---|---|---|
| `l` | none | none | Consent Mode not set for this type |
| `m` | none | denied | update without default: default missing |
| `n` | none | granted | update without default: default missing |

`m` and `n` on every page, with `l` on the first page before the choice,
is the Cookiebot signature when the site never added the default snippet:
the CMP pushes its stored update before GTM on later pages, so those pages
behave (cookieless after Reject, granted after Accept), but the first page
fires with no consent state and sets cookies. The finding is the missing
default and the load order, not the later pages.
| `p` | denied | none | correct state before the visitor chooses |
| `q` | denied | denied | correct state after Reject |
| `r` | denied | granted | correct state after Accept |
| `t` | granted | none | default granted: wrong for EEA visitors |
| `u` | granted | denied | default granted, then revoked |
| `v` | granted | granted | default granted: wrong for EEA visitors |

Examples: `13l3l3l3l5` or `13l3l3l2l1l1` no Consent Mode at all.
`13p3p3p3p5` all four denied by default, visitor has not chosen yet.
`13q3q3q2q5l1` all four denied with an update: after Reject, or already on
load when the CMP pushes an `update` with the stored or default state
(Complianz does this, so `q` in Phase A is fine). `13r3r3r2r5l1` after
Accept. A value with only two letters (older `11…` shape) means Consent
Mode v1: `ad_user_data` and `ad_personalization` are missing, which fails
check 3.

## Other parameters worth noting

- `dma=1` with `dma_cps`: Digital Markets Act consent signals for EEA
  traffic. Observed values: `-` while denied, `a` after Accept; older
  write-ups show `syphamo`. Expected on Google Ads hits.
- `npa=1`: non-personalised ads, appears when `ad_personalization` is denied.
- `gclaw`, `gclid`, `auid` on Ads hits: click id and the `_gcl_au` value;
  they should not appear while ad_storage is denied.

## Expected values per phase

| Phase | Google tags (advanced mode) | Google tags (basic mode) | Meta and other vendors | Cookies |
|---|---|---|---|---|
| A: fresh load | GA4 and Ads pings with `gcs=G100`, `gcd` letters `p` (or `q` when the CMP pushes an update on load) | no hits | nothing | only CMP and strictly necessary cookies |
| B: Reject | pings still `gcs=G100`, `gcd` letters `q`; `dataLayer` consent update with all denied | still no hits | nothing | no new cookies; CMP cookie says denied |
| B: next page | same as above, banner gone | still no hits | nothing | same |
| C: Accept | hits with `gcs=G111`, `gcd` letters `r`; consent update all granted | tags load now and fire with `gcs=G111` | Meta `/tr` with `ev=PageView`, other vendors fire | `_ga`, `_ga_<id>`, `_gcl_au`, `_fbp`, vendor cookies |
| C: next page | `gcs=G111` on the pageview | same | fire normally | consent cookie persisted |

## Reading `google_tag_data.ics`

`ics.entries` has one object per consent type with `default` and `update`
booleans (true means granted). `usedDefault` and `usedUpdate` say whether
each command was ever called. `wasSetLate` set to true means a default
arrived after a tag already fired, which is the Consent Initialization
failure in check 4. The object is internal to the Google tag and may change;
pair it with `gcd` on the wire before calling something a finding.

## Duplicate GA4 and hardcoded gtag

- Two `page_view` events for the same `tid` on one load, or the same `tid`
  arriving from two different `gtag/js` loads, means duplicate tagging.
  Exception: after a consent update from denied to granted the Google tag
  re-sends the pageview with `gcu=1` (`_s=2`), following the cookieless
  `_s=1` hit. GA4 stores the `gcu=1` hit and uses the cookieless one for
  modelling, so this pair is not a duplicate.
- Tags that trigger on CMP category events can fire before the CMP's consent
  `update` reaches the `dataLayer`. Evidence: the first hit after Accept has
  `gcs=G100` and the `update` command sits after the category events. Low
  hygiene; the fix is a trigger on the update, or Consent Initialization with
  the built-in consent checks.
- `gtag/js?id=G-…&l=dataLayer&cx=c&gtm=…` is the Google tag loaded by GTM.
  A `gtag/js?id=G-…` script element in the HTML without `&gtm=`, or an inline
  `gtag('config', 'G-…')`, next to a `gtm.js` load means a hardcoded install
  beside GTM. It often bypasses the CMP's consent handling and doubles
  measurement.
