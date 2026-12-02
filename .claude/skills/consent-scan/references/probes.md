# Probes for `evaluate_script`

The probes live as files in `references/probes/`. Run one with:

```
mcp__chrome-devtools__evaluate_script
  pageId: <scan page>
  sourcePath: ".claude/skills/consent-scan/references/probes/<name>.js"
  waitForStableDom: false        (omit for clickReject and clickAccept)
```

`sourcePath` is resolved against the MCP's working directory, which is the
project folder Claude Code was started in, and the MCP only reads files
inside that folder. When the skill is installed elsewhere (for example the
dotfiles skills folder), copy the probes first and point `sourcePath` at the
copy:

```bash
mkdir -p .scan-tmp && cp -R <skill folder>/references/probes .scan-tmp/probes
```

Never paste probe source into the call. The files are the only copy. Every
probe returns a small JSON object and caps its output.

| Probe | Returns | Notes |
|---|---|---|
| `wait.js` | `before` and `after` resource counts, `waitedMs` | Resolves once the resource count has been stable for 1.5 s, capped at 5 s. Raises the resource timing buffer to 1000 so `hits` keeps every entry. Run it first after every load and click. |
| `hits.js` | `resources` (entries so far), `bufferMayHaveOverflowed`, `thirdPartyHosts` with counts, `hits`: tracker requests with `i` (position), `vendor`, `host`, `path`, `type` and the parsed `en`, `tid`, `id`, `ev`, `gcs`, `gcd`, `gcu`, `npa`, `dma_cps`, `auid`, `evt` | Reads the resource timing buffer, so it sees GET and POST URLs but not POST bodies, response headers or the document request. Hits with `i` at or above an earlier `resources` value are new since then. First party is the page's registrable domain (two labels, three for `co.uk` style suffixes), so a server-side tagging host counts as first party and still shows up as a hit by path. Hosts not in its pattern list appear only under `thirdPartyHosts`; classify those with trackers.md. |
| `storage.js` | `cookies` (name, length, 60-char preview), `localStorage`, `sessionStorage` | HttpOnly cookies are not here; read them from `Set-Cookie` headers with `get_network_request`. |
| `consent.js` | `consentCommands` from `dataLayer`, `events` in order, `firstEntries`, `ics` (`google_tag_data.ics` entries with `default` and `update` booleans, `usedDefault`, `usedUpdate`, `wasSetLate`) | `wasSetLate` is an undocumented internal flag that Google's Tag Assistant uses for the "default set too late" warning; treat it as a hint and pair it with `gcd` on the wire. |
| `tags.js` | GTM scripts, `gtag/js` scripts split by whether GTM loaded them, containers in `google_tag_manager`, inline `gtag('config')` calls, GTM ids in the HTML, `fbq` pixels, CMP fingerprints, `tcf` | A `gtag/js` script without `&gtm=` next to `gtm.js` is a hardcoded install. |
| `banner.js` | `consentButtons` with text, class and `style` (width, height, fill, text colour, border, font size and weight), `checkboxes` with checked and visible state, `consentIframes`, `shadowHosts` | Evidence for checks 7 and 8. The snapshot stays the source for `uid`s. |
| `tcf.js` | `gdprApplies`, `eventStatus`, `cmpId`, `purposeConsents`, `vendorsConsented` | Only when `tags` reports `tcf: true`. |
| `clickReject.js`, `clickAccept.js` | `clicked`, the matched `label` and button text, or `visibleButtons` when nothing matched | Fallback when the snapshot gives no clickable `uid` (shadow DOM). Dutch and English labels built in, most specific first, exact match before substring. They do not reach into cross-origin iframes; for those use the snapshot `uid`. For another language copy the file into `.scan-tmp/` and edit `LABELS`. Leave `waitForStableDom` at its default. |
