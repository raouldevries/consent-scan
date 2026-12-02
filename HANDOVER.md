# Handover: build the consent-scan skill

## Goal
Build a Claude Code skill in this folder (`~/Projects/consent-scan`) that scans any website for tracking and consent issues by reading Chrome DevTools. First real target: https://kuuma.nl (GTM + GA4 + Google Ads, Meta pixel run by a colleague).

## Decisions already made
- Primary tool: Google's official Chrome DevTools MCP (`chrome-devtools-mcp`). It launches a clean Chrome instance per scan (no prior consent, my own profile untouched) and gives full request details.
- Claude in Chrome extension is fallback only. It reads request URLs, console and JavaScript, but not headers, POST bodies or HttpOnly cookies. That gap is why we use the DevTools MCP.
- No existing skill does this end to end. Reference points for check ideas only:
  - thatrebeccarae/claude-marketing GTM skill (container config audit, Consent Mode default at Consent Initialization)
  - DataGrail Privacy Risk Audit (privacy law report from page source)
  - quality-max Cookie & Privacy Scan (Playwright, what is set before Accept)
- The skill is read only: it never changes a site or an account.

## Current state
- Folder `~/Projects/consent-scan`, git branch `main`, first commit 2026-12-02, no remote.
- Chrome DevTools MCP 1.15.0 installed 2026-12-02 at user scope with your go:
  `claude mcp add chrome-devtools --scope user -- npx chrome-devtools-mcp@latest --isolated=true`.
  The tools load as `mcp__chrome-devtools__*` in any session started after the install.
- Docs verified (tool-reference.md, configuration.md, client-configurations.md on main): `get_network_request` returns request and response headers (Set-Cookie included) and bodies; `list_network_requests` filters by resource type and paginates; no cookie or storage tool exists, so JS cookies, localStorage and `dataLayer` go through `evaluate_script`; `new_page` takes `isolatedContext`, which gives each scan phase a clean context without restarting the browser; `--isolated` makes the profile a temp dir deleted on close.
- Skill in `.claude/skills/consent-scan/`: `SKILL.md` plus `references/probes.md`, `references/trackers.md`, `references/consent-mode.md`, `references/report-template.md`.
- First real run on https://kuuma.nl done 2026-12-02, report in `reports/kuuma.nl-2026-12-02.md`: no Critical or High findings, four Low, seven Info.
- Skill fixes from that run: `responseFilePath` and `filePath` must point inside the working directory (the MCP refuses other paths), so large bodies go to `.scan-tmp/` and that folder is deleted before committing; `gcd` decoding handles the five-letter shape `13q3q3q2q5l1`; the banner probe returns button size, fill and font for the equal-weight check; the second page is the first main-navigation link; the tracker table gained the `ccm/collect`, `rmkt/collect`, Google Signals and server-side tagging (`FPID`, `FPLC`, `FPGSID`) rows; a `gcu=1` pageview after the consent update is not counted as a duplicate.
- Second pass 2026-12-02 (with your go): probes are files under `references/probes/` run with `sourcePath` (a relative path works; paths outside the project are refused, so a skill installed in dotfiles copies them to `.scan-tmp/probes/` first); new `hits.js` lists third-party hosts and tracker requests with parsed `gcs`, `gcd`, `en`, `tid`, `ev` and a position `i` that serves as the before/after boundary; snapshots are saved to `.scan-tmp/` and grepped; the `gtm.js` grep is Phase A step 5 with a template id table in trackers.md; Phase C starts right after the Reject click; `wait.js` stops after 1.5 s of network quiet; the report template forbids IP addresses and cookie values. Tested: `get_network_request` by an old `reqid` after `navigate_page` still returns headers but no body. Every probe ran against kuuma.nl from its file.

## Next steps
1. Run the skill on a second site with a different CMP (Cookiebot or OneTrust) to exercise the shadow DOM and TCF paths that kuuma.nl did not touch.
2. Optional: move the skill into the dotfiles skills folder so it is available in every project, and keep this repo as the public copy.
3. Optional: add a remote and push when the repo should be public.

## Done means
MCP installed (with my go), working skill, one real report on kuuma.nl, committed.

## Working rules
- Ask for my go before installing or configuring anything. Give approvals and questions as plain text in the thread.
- No em dashes, en dashes or hyphens as separators in prose you draft for me.
- Verify installed versions and current docs before writing against the MCP.
