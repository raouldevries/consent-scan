---
name: consent-scan
description: >-
  Scan a website for tracking and consent issues with the Chrome DevTools MCP.
  Loads the site in a clean browser context and records which trackers and
  cookies fire before consent, whether Reject actually blocks GA4, Google Ads
  and Meta hits, whether Accept fires them with the updated Consent Mode state
  (gcs, gcd), Consent Mode v2 defaults for all four parameters, duplicate GA4
  tags, hardcoded gtag next to GTM, and banner problems such as no reject
  option or pre-ticked boxes. Writes a report with findings by severity and
  evidence. Use for "consent scan", "cookie audit", "cookie scan", "check
  trackers before consent", "does reject work", "consent mode check", "GTM or
  GA4 hygiene check" on any URL. Read only: never changes a site or an
  account. Not for performance, SEO or accessibility audits.
---

# Consent Scan

Audit a website's tracking and consent behaviour by driving a clean Chrome
through the Chrome DevTools MCP and reading the network log, cookies, storage
and `dataLayer` in three phases: fresh load, Reject, Accept. Output is a
report with findings by severity, each backed by evidence (request URL,
parameter value, cookie name).

## Prerequisites

1. Tools named `mcp__chrome-devtools__*` must be available in the session.
   If they are not, stop and tell the user to install the server and restart
   the session:

   ```bash
   claude mcp add chrome-devtools --scope user -- npx chrome-devtools-mcp@latest --isolated=true
   ```

   Do not fall back to another browser tool for the scan itself. Claude in
   Chrome cannot read response headers, POST bodies or HttpOnly cookies, so
   its results would miss the cookies that matter most.
2. Google Chrome stable installed. The MCP launches its own throwaway profile
   (`--isolated`), so the user's normal Chrome profile is never touched.
3. Read only. Never log in, submit forms, buy anything, or change anything on
   the site or in any tag manager, analytics or ads account. The only clicks
   are consent banner buttons and one internal navigation link.

## Inputs

- `url` (required). Use the homepage unless the user names another page.
- Optional: a second internal URL for the persistence check. Otherwise pick
  the first link in the main navigation from the snapshot (not the logo, not
  the homepage, not an announcement bar above the menu).
- Optional: button labels, if the banner is in a language other than Dutch or
  English.

## References

Read these before the scan. They hold the exact snippets and tables; keep
SKILL.md as the procedure.

- `references/probes.md`: the `evaluate_script` probes, one file each under
  `references/probes/`, run with `sourcePath`; they return compact JSON.
- `references/trackers.md`: URL patterns and cookie names per vendor and
  category, plus CMP fingerprints.
- `references/consent-mode.md`: how to decode `gcs` and `gcd`, what
  Consent Mode v2 requires, expected values per phase.
- `references/report-template.md`: report structure and severity rubric.

## Procedure

Each phase runs in its own isolated browser context (`new_page` with
`isolatedContext`), so cookies and storage never leak between phases. Tool
names below are the short names of `mcp__chrome-devtools__<name>`.

Probes run from files. Call `evaluate_script` with `sourcePath` set to the
probe's path under `references/probes/` (probes.md has the exact call and
the copy step for a skill installed outside the project) and
`waitForStableDom: false`, except for the two click probes. Never paste
probe source into the call.

Keep context small. Never paste raw request lists, snapshots or `dataLayer`
dumps into the report. The **hits** probe replaces reading the request list
for classification. `list_network_requests` is only for finding a `reqid`
when you need headers or a POST body; then pass `resourceTypes`
`["document", "script", "xhr", "fetch", "ping", "other"]` and
`pageSize: 100`. `get_network_request` returns the full response body
inline, so for the document, `gtm.js` and any other large body pass
`responseFilePath` with a path inside the working directory, for example
`.scan-tmp/<phase>-<reqid>.network-response`. The MCP refuses paths outside
its workspace root, so the session scratchpad does not work. Snapshots go to
a file the same way (`take_snapshot` with `filePath`). Delete `.scan-tmp`
before committing.

Phase C does not depend on Phase B. Start it right after the Reject click
and run the two persistence checks side by side.

### Phase A: fresh load, no consent

1. `new_page` with `url` and `isolatedContext: "scan-a"`. Note the `pageId`.
2. Run the **wait** probe.
3. Run the **hits** probe. It lists every third-party host with a request
   count and every tracker request with vendor, path and the parameters
   that matter (`en`, `tid`, `id`, `ev`, `gcs`, `gcd`, `gcu`, `npa`,
   `auid`). Classify hosts it did not name with trackers.md; the rest go
   under unknown. Note `resources`: hits with `i` at or above it later are
   new.
4. `list_network_requests` with the resource type filter above, to get the
   `reqid` of the document, `gtm.js` and each tracker hit. Then
   `get_network_request`: tracker hits inline (small bodies; GA4 batches
   several events in one POST body, one per line), the document and
   `gtm.js` with `responseFilePath` into `.scan-tmp/`. Read the
   `Set-Cookie` response headers; these are the HttpOnly cookies
   JavaScript cannot see. Sample the rest, consent and tracking hosts first.
5. Grep the saved `gtm.js` for the tag inventory. It names the GA4, Ads and
   pixel ids before any consent click and shows which tag templates the
   container holds (table in trackers.md):

   ```bash
   grep -oE '"(G|AW|GT|DC|UA)-[A-Z0-9]{6,}"' .scan-tmp/a-gtm.network-response | sort | uniq -c
   grep -oE '"function":"__[a-z_0-9]+"' .scan-tmp/a-gtm.network-response | sort | uniq -c
   grep -oiE 'fbq\(|fbevents|bat\.bing|clarity\.ms|hotjar|licdn|tiktok|cmplz|Cookiebot|Optanon' .scan-tmp/a-gtm.network-response | sort | uniq -c
   grep -oE '[0-9]{15,16}' .scan-tmp/a-gtm.network-response | sort -u | head
   ```

   The last line lists Meta pixel ids (15 or 16 digits).
6. Run the **storage**, **consent**, **tags** and **banner** probes. Run
   **tcf** only if the tags probe reports `tcf: true`.
7. `take_snapshot` with `filePath: ".scan-tmp/a-snapshot.txt"`, then:

   ```bash
   grep -nE 'dialog|button' .scan-tmp/a-snapshot.txt | head -20
   grep -nA6 ' navigation' .scan-tmp/a-snapshot.txt | head -8
   ```

   The first gives the banner's accept, reject and settings `uid`s, the
   second the main navigation links for the persistence check. The banner
   probe already told you whether reject is on the first layer, the button
   styles and the checkbox states. No visible banner is itself a finding
   (the scan runs from the Netherlands, so geo-gating is no excuse).

### Phase B: Reject (same context as Phase A)

1. Click the reject-all control: `click` with its `uid`, or the
   **clickReject** probe, which finds the button by Dutch or English label
   through shadow roots. If reject exists only behind a settings or
   preferences button, open it and reject or save without ticking anything,
   and record the extra step as a finding. For a banner in a cross-origin
   iframe only the snapshot `uid` works.
2. Start Phase C now (step C1) in its own context, then come back here.
3. Run **wait**, then **hits**. New hits are those with `i` at or above the
   Phase A `resources` count. `get_network_request` any new tracker hit
   whose POST body or headers you need.
4. Re-run **storage** and **consent**. Expect a consent `update` with every
   type denied and no new marketing or analytics cookies.
5. Persistence: `navigate_page` (type `url`) to the second internal page in
   the same context. Run **wait**, **hits**, **storage** and **banner**.
   Expect no banner, no tracker hits beyond cookieless pings with
   `gcs=G100`, and a stored consent cookie that says denied.

### Phase C: Accept (fresh context)

1. `new_page` with `url` and `isolatedContext: "scan-c"`. Run **wait**,
   then **hits** for the boundary `resources` count, then `take_snapshot`
   to `.scan-tmp/c-snapshot.txt` and grep it as in A7 for the accept `uid`.
2. Click accept-all: `click` with the `uid`, or the **clickAccept** probe.
3. Run **wait**, then **hits**. Keep hits with `i` at or above the boundary.
   `get_network_request` the GA4 hits (POST bodies, `Set-Cookie` from a
   server-side host) and anything the hits probe could not parse. Expect
   `gcs=G111`, `gcd` letters `r`, Meta `/tr?...ev=PageView`, and the
   cookies `_ga`, `_ga_<id>`, `_gcl_au`, `_fbp` where those vendors exist.
4. Re-run **storage**, **consent** and **tags**.
5. Persistence: navigate to the second page in the same context, run
   **wait**, **hits**, **storage** and **banner**. Expect hits with granted
   state, the consent cookie present and no banner.

### Wrap up

1. Fill `references/report-template.md`. Write it to
   `reports/<host>-<YYYY-MM-DD>.md` in the current working directory (create
   the folder). Show the summary and the findings list in chat.
2. If a check gave a result that contradicts the others (for example no GA4
   hit at all on a site that clearly loads GTM), reload once in the same
   context before concluding, and say in the report that you did.
3. `close_page` the scan pages and delete `.scan-tmp`. The profile is
   deleted when the MCP exits.

## Checks and severity

| # | Check | Evidence | Severity when failed |
|---|---|---|---|
| 1 | No marketing or analytics hit before consent, or only cookieless pings with `gcs=G100` (Consent Mode advanced) | Phase A tracker hits with `gcs`, `gcd` | Critical if a hit carries granted state or the vendor has no consent mode (Meta, LinkedIn, TikTok, Hotjar, Clarity, Bing) |
| 2 | No marketing or analytics cookies before consent | Phase A `document.cookie` and `Set-Cookie`: `_ga`, `_ga_*`, `_gid`, `_gcl_au`, `_fbp`, `_fbc`, `_uetsid`, `_clck`, `_hj*`, `IDE`, `test_cookie`, YouTube `VISITOR_INFO1_LIVE` | Critical |
| 3 | Consent Mode v2 default present for all four types, all denied | `ics.entries` defaults, `dataLayer` consent default, `gcd` letters not `l`, `m` or `n` | High |
| 4 | Default set before any tag fires (Consent Initialization) | First GA4 or Ads hit has `gcd` letters `p`; `wasSetLate` not true; consent default appears before `gtm.js` in `dataLayer` | Medium |
| 5 | Reject respected, also on the next page | Phase B: no tracker hits beyond `gcs=G100`, `gcd` letters `q`, no new cookies, state persists | High |
| 6 | Accept applied, also on the next page | Phase C: `gcs=G111`, `gcd` letters `r`, Meta PageView, expected cookies | Medium (measurement broken, not a privacy issue) |
| 7 | Reject as easy as accept | Reject on the first layer; banner probe `style` (size, fill, font) equal for accept and reject | High if absent, Medium if only on the second layer, Info if only the fill differs |
| 8 | No pre-ticked non-essential boxes | Banner probe and snapshot checkbox states | Medium |
| 9 | No duplicate GA4 | One `tid` per property, one `page_view` per `tid` per load (a second `page_view` with `gcu=1` right after the consent update is the consent-update re-send, not a duplicate), `gtag/js` not loaded twice for the same id | Medium |
| 10 | No hardcoded gtag next to GTM | Inline `gtag('config'` or a `gtag/js` script without `&gtm=` while `gtm.js` also loads | Medium |
| 11 | Meta pixel honours consent | `fbevents.js`, `fbq` init and `/tr` hit per phase | Critical if `/tr` fires in Phase A or B |
| 12 | Inventory | Every third-party host classified; unknowns listed for review; Google Fonts and YouTube embeds noted | Info |

Severity drives the order in the report. This is a technical scan, not legal
advice; say so once in the report and keep legal remarks to the facts.

## Pitfalls

- `click` takes a `uid` from the latest `take_snapshot`. Take a new snapshot
  after anything changes on the page.
- An `aria-modal` banner hides the rest of the page from the snapshot, so
  the navigation grep finds nothing. Take the second page from the saved
  document instead: `grep -oE 'href="/[a-z0-9/-]+"' .scan-tmp/a-1-document.network-response | sort | uniq -c | sort -rn | head`.
- `wait_for` matches case-sensitively. Use the wait probe for timing and the
  snapshot for finding things.
- GTM-loaded Google tag URLs look like `gtag/js?id=G-…&l=dataLayer&cx=c&gtm=…`.
  A `gtag/js?id=G-…` script element without `&gtm=` is a hardcoded install.
- Server-side tagging shows as first-party hosts with `/g/collect`, `/gtm.js`
  or `/gtag/js` paths. Treat them as GA4 and GTM.
- `list_network_requests` and the hits probe cover requests since the last
  navigation; both reset after `navigate_page`. Use the hits probe's `i`
  against the earlier `resources` count to separate before and after a
  click. `get_network_request` with an old `reqid` still returns request and
  response headers after a navigation, but the response body is gone, so
  fetch bodies before you navigate.
- A cookieless ping before consent (`gcs=G100`, no cookies) is Consent Mode
  advanced behaviour by design. Report it as Low with the policy note from
  consent-mode.md, not as a tracker firing with consent.
- `google_tag_data.ics` is an internal object; use it as evidence alongside
  `gcd` on the wire, not alone.
- Chrome may block some third-party cookies. Report the `Set-Cookie` headers
  you saw and say the browser may have rejected them.
- Tags triggered on CMP category events (Complianz `cmplz_event_statistics`,
  `cmplz_event_marketing`) can fire before the CMP pushes the consent
  `update`. The first hit after Accept then carries `gcs=G100`, followed by
  a `gcu=1` re-send with `gcs=G111`. Report it as Low hygiene, not as Accept
  failing.
- `gcd` carries five letters on current tags, not four. Strip the digits and
  read the first four letters; see consent-mode.md.
- A server-side tagging host answers `/g/collect` with a `send_pixel` body
  that lists the Google Signals and Ads pings it fired. Count those as hits
  and expect `FPID`, `FPLC` and `FPGSID` cookies next to `_ga`.
