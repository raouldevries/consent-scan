# consent-scan

A Claude Code skill that audits a website's cookie consent and tracking setup.
It drives a clean Chrome through Google's Chrome DevTools MCP, loads the site
three times (fresh, after Reject, after Accept) and writes a report with
findings by severity and the evidence behind each one.

It answers the questions a marketer or privacy officer actually asks:

- Which trackers and cookies fire before anyone has consented?
- Does Reject really stop GA4, Google Ads, Meta and the others, also on the next page?
- Does Accept fire them with the right Consent Mode state (`gcs`, `gcd`)?
- Is the Consent Mode v2 default complete (all four parameters) and set before the first tag?
- Is GA4 tagged twice, or is there a hardcoded gtag next to GTM?
- Does the banner offer Reject on the first layer, without pre-ticked boxes?

The scan is read only. It never logs in, submits a form, buys anything or
changes a site or an account. The only clicks are the consent banner buttons
and one internal navigation link. It is a technical scan of observed
behaviour, not legal advice. Only scan sites you own or are allowed to test.

## At a glance

Claude Code runs the skill and drives a clean Chrome through Google's Chrome
DevTools MCP. Nothing is installed on the site and your own browser profile
is never used.

```mermaid
flowchart LR
    CC["Claude Code<br/>runs the skill"] --> MCP["Chrome DevTools MCP"] --> CH["Clean Chrome<br/>throwaway profile"] --> SITE["The website"]
    CH -.->|"network log, cookies,<br/>dataLayer, banner"| CC
```

Every scan is three visits. Reject and Accept each get their own check on a
second page, because a choice that does not stick is as bad as no choice.

```mermaid
flowchart TD
    subgraph A["Phase A: fresh load"]
        direction LR
        A1["Load the site with no consent<br/>in a clean browser context"] --> A2["Record tracker hits, cookies,<br/>consent default, GTM tag<br/>inventory and the banner"]
    end
    subgraph B["Phase B: Reject"]
        direction LR
        B1["Click Reject<br/>in the same context"] --> B2["New hits or cookies?<br/>Consent update all denied?"] --> B3["Open a second page:<br/>does the choice stick?"]
    end
    subgraph C["Phase C: Accept"]
        direction LR
        C1["Click Accept<br/>in a fresh context"] --> C2["GA4, Ads and Meta fire with<br/>gcs=G111 and gcd letters r?"] --> C3["Open a second page:<br/>still granted?"]
    end
    A --> B
    A --> C
    B --> R["Report<br/>findings by severity, each with<br/>evidence and a fix"]
    C --> R
```

## Example

[reports/kuuma.nl-2026-12-02.md](reports/kuuma.nl-2026-12-02.md) is a real
report: summary table, setup found, findings from Critical to Info with
evidence and a fix per finding, and the raw observations per phase.

## Requirements

- [Claude Code](https://claude.com/claude-code)
- Google Chrome (stable)
- Node.js 20 or newer, for `npx`
- The Chrome DevTools MCP server, registered once per machine:

  ```bash
  claude mcp add chrome-devtools --scope user -- npx chrome-devtools-mcp@latest --isolated=true
  ```

  `--isolated=true` gives every scan a throwaway Chrome profile, so your own
  browser profile and logins are never touched. Start a new Claude Code
  session after adding it: the tools (`mcp__chrome-devtools__*`) only load in
  sessions started after the install.

## Run a scan

The simplest way is to work inside this repository, where the skill is a
project skill:

```bash
git clone <repo-url> consent-scan
cd consent-scan
claude
```

Then ask for a scan:

```
/consent-scan https://example.com
```

or in plain words: "run a consent scan on https://example.com". Claude reads
the skill, runs the three phases (a few minutes) and writes
`reports/<host>-<date>.md`. Optional inputs: a second internal page for the
persistence check, and the banner's button labels if the site is not in Dutch
or English.

### Use the skill in another project

Copy or symlink `.claude/skills/consent-scan` into that project's
`.claude/skills/`, or into `~/.claude/skills/` to have it in every project.
The DevTools MCP only reads files inside the current project, so when the
skill lives elsewhere Claude first copies the probe files into
`.scan-tmp/probes/`. The skill tells itself how; you do not need to do
anything.

## What is in the box

| Path | Purpose |
|---|---|
| `.claude/skills/consent-scan/SKILL.md` | The procedure: three phases, twelve checks, severity rubric, pitfalls |
| `references/probes/*.js` | Small scripts Claude runs in the page: tracker hits, cookies and storage, `dataLayer` consent state, tag inventory, banner controls, TCF, click fallbacks |
| `references/probes.md` | What each probe returns and how to call it |
| `references/trackers.md` | URL patterns and cookie names per vendor, CMP fingerprints, GTM template ids |
| `references/consent-mode.md` | How to read `gcs` and `gcd`, what Consent Mode v2 requires, expected values per phase |
| `references/report-template.md` | Report layout and severity rubric |
| `reports/` | Scan reports |

## How it works

1. **Phase A, fresh load.** Opens the site in an isolated browser context
   with no cookies. Records every third-party host, every tracker hit with its
   consent parameters, cookies set by JavaScript and by `Set-Cookie` headers,
   the `dataLayer` consent default and the Google tag's internal consent
   state, the GTM container's tag inventory, and the banner's buttons and
   checkboxes.
2. **Phase B, Reject.** Clicks reject in the same context, checks for new
   hits and cookies, then opens a second page to see whether the choice
   sticks.
3. **Phase C, Accept.** The same in a fresh context, expecting GA4, Ads and
   Meta to fire with granted state and the usual cookies.
4. **Report.** Findings ordered Critical, High, Medium, Low, Info, one per
   root cause, each with the request URL, cookie name or parameter that
   proves it and a one-sentence fix.

## Why Chrome DevTools MCP

- Google's official `chrome-devtools-mcp` launches a clean Chrome per scan
  and exposes the full request: request and response headers (`Set-Cookie`
  included), POST bodies and therefore HttpOnly cookies. Those are the
  cookies that matter most in a consent audit.
- The Claude in Chrome extension was considered and rejected for the scan
  itself. It can read request URLs, the console and page JavaScript, but not
  headers, POST bodies or HttpOnly cookies, so its results would miss exactly
  that.
- No existing skill did this end to end. Three were used for check ideas
  only: the GTM skill in thatrebeccarae/claude-marketing (container audit,
  Consent Mode default at Consent Initialization), DataGrail's Privacy Risk
  Audit (privacy law report from page source) and quality-max's Cookie and
  Privacy Scan (Playwright, what is set before Accept).

## Status

Version 0.1. Tested on one site (WordPress, Complianz, GTM with GA4, Google
Ads, Meta pixel, Microsoft Ads UET, server-side tagging). Not yet exercised:
banners in shadow DOM or cross-origin iframes, IAB TCF consent strings, sites
in other languages than Dutch and English. When a check misfires on a new
site, fix the skill files, not the report.

## Contributing

Keep `SKILL.md` the procedure and the references the facts. Add new vendors to
`trackers.md` and, if their requests should show up in the hits probe, to the
pattern list in `probes/hits.js`. Run `node --check` on any probe you change.
