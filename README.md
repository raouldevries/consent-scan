# consent-scan

A Claude Code skill that scans a website for tracking and consent issues by reading Chrome DevTools.

## Goal

Run one command against a URL and get a report on:

- Trackers and cookies that fire before consent
- Whether Reject actually blocks marketing and analytics hits
- Whether Accept fires the expected tags with the consent state updated
- Google Consent Mode v2: default state, all four parameters, gcs/gcd on GA4 and Ads hits
- GTM and GA4 hygiene: duplicate tags, hardcoded gtag next to GTM
- Banner problems: no reject option, pre-ticked boxes

## Approach

- Chrome DevTools MCP (`chrome-devtools-mcp`) for network requests with full details, console and scripts, in a clean Chrome instance per scan
- Claude in Chrome as a fallback where needed
- Flow: fresh load with no consent → Reject → fresh load → Accept → report

## Status

- 2026-12-02: folder created. Chrome DevTools MCP 1.15.0 installed at user scope with `claude mcp add chrome-devtools --scope user -- npx chrome-devtools-mcp@latest --isolated=true`.
- 2026-12-02: skill written in `.claude/skills/consent-scan/`: `SKILL.md` plus references for the probes, tracker patterns, Consent Mode decoding and the report template.
- 2026-12-02: first real run on kuuma.nl, report in `reports/kuuma.nl-2026-12-02.md`. The run fixed the skill in four places: saved request bodies must stay inside the working directory, `gcd` decoding handles the five-letter shape, the banner probe reports button size and fill, and the tracker table gained the newer Google Ads endpoints and server-side tagging cookies.

- 2026-12-02, second pass: probes moved to `references/probes/*.js` and run with `sourcePath`, a `hits` probe reads tracker requests from the resource timing buffer, snapshots are saved to a file and grepped, the GTM container grep became a step, Phase C runs alongside Phase B, and the wait probe stops as soon as the network is quiet. Verified against kuuma.nl.

Next: run it on a second site with a different CMP, then move the skill into the dotfiles skills folder so it is available in every project.
