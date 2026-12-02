# Report template

Save as `reports/<host>-<YYYY-MM-DD>.md`. Replace everything in angle
brackets. Keep each evidence line to one request URL (query string trimmed
to the relevant params), one cookie name, or one parameter value. Leave out
sections that have nothing to say rather than writing "none".
Never write the scanning machine's IP address, client ids or cookie values
into the report; write `<visitor IP>` and cookie names only.

```markdown
# Consent scan: <host>

Scanned <YYYY-MM-DD> from the Netherlands with a clean Chrome profile via
Chrome DevTools MCP. Pages: <url> and <second url>. This is a technical scan
of observed behaviour, not legal advice.

## Summary

<Two or three sentences: does the site track before consent, does Reject
work, does Accept work, what is the single most important fix.>

| Area | Result |
|---|---|
| Trackers before consent | <none / cookieless pings only / N trackers fired> |
| Cookies before consent | <none beyond CMP / list> |
| Consent Mode v2 default | <all four denied / missing: …> |
| Reject respected | <yes / no: …> |
| Accept applied | <yes / no: …> |
| Banner | <reject on first layer / reject hidden / no banner> |

## Setup found

- CMP: <vendor, version if visible, consent cookie name>
- GTM containers: <GTM-…>
- GA4 properties: <G-…>
- Google Ads: <AW-…>
- Meta pixel: <id>
- Other vendors: <list>
- Consent Mode: <v2 / v1 / none>, <basic / advanced>

## Findings

### Critical

1. **<Title>**
   Evidence: <request URL or cookie or parameter>
   Why it matters: <one sentence>
   Fix: <one sentence, who owns it if known>

### High

### Medium

### Low

### Info

## Phase detail

### A: fresh load, no consent
- Third-party hosts: <count>, classified: <marketing N, analytics N, CMP N, functional N, unknown N>
- Tracker hits: <list with gcs/gcd per hit>
- Cookies (JS): <names>
- Cookies (Set-Cookie headers): <names, mark HttpOnly>
- dataLayer consent commands: <default at index N with …>
- ics: <defaults, usedUpdate, wasSetLate>

### B: Reject
- Clicked: <label, layer>
- New hits after click: <list or none>
- Consent update: <values>
- Cookies after: <names>
- Next page: <hits, cookies, banner state>

### C: Accept
- Clicked: <label>
- Hits after click: <GA4 gcs/gcd, Ads gcs/gcd, Meta ev>
- Consent update: <values>
- Cookies after: <names>
- Next page: <hits, consent cookie>

## Unknown third parties

<host, first request URL, guess at purpose, for the user to classify>
```

## Severity rubric

| Severity | Use when |
|---|---|
| Critical | Personal data leaves to a marketing or analytics vendor before consent or after Reject: a hit with granted state, a Meta or other non-consent-mode tracker firing, or marketing/analytics cookies set. Also: no consent banner at all on a site with trackers. |
| High | Consent Mode v2 default missing or incomplete (a type missing, or defaults granted for EEA); Reject not fully respected on the next page; no reject option anywhere. |
| Medium | Default set after tags fired; duplicate GA4; hardcoded gtag beside GTM; pre-ticked boxes; reject only on the second layer; Accept not applying (measurement loss). |
| Low | Cookieless pings before consent (advanced mode) with the policy note; missing `dma_cps`; minor hygiene. |
| Info | Inventory, Google Fonts, YouTube embeds, chat widgets, anything the user should know but need not fix. |

Order findings by severity, then by how many visitors it affects. One
finding per root cause: a Meta pixel firing in Phase A and Phase B is one
Critical finding with two evidence lines, not two findings.
