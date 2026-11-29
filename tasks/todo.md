# Redesign migration (branch `redesign`)

Plan: `~/.claude/plans/alright-i-think-its-mighty-snowflake.md`. Source sketch: `prototypes/neon/round15.template.html` (untracked).

- [x] Commit old site's pending edits as a final snapshot (37fab0a)
- [x] Create `redesign` branch
- [x] Scaffold: `index.html`, `css/site.css`, `js/*.js`, `data/*.json`, `media/`
- [x] Port engine, drawing and renderers; content moved to JSON
- [x] Fixed viewport overlay, sticky dock, fixed pop-up, hash routing
- [x] Text changes: "Contribution", new resume link, 2026 stats labels
- [x] No-JS summary, reduced-motion static mode
- [x] Favicon, social image, meta tags, 404
- [x] Polish: keyboard shortcuts (1-6, Esc), focus rings, hover states, phone scroll-to-role (tab sweep-out not done)
- [x] `scripts/refresh-data.mjs`, weekly workflow, `scripts/export-claude-stats.py`
- [x] Remove old site files; update `.gitignore`, `package.json`, `docs/README.md`
- [x] Verify at 1440 and 390 widths; link check; secret and base64 grep
- [ ] Hand Dylan a local preview and the content checklist (STOP: no push to main until he approves)
- [ ] Go-live: add content, merge to `main`, push, check the live site

## Needed from Dylan before go-live
- Photos and Instagram account; decide on Places
- Visuals: LG NOVA, Momentous, UCSF, Ergonosis, NASA; screenshots for Cortex and Ping
- Inspiration lines: ATHANOR, Tododachi, Ping; confirm the three drafts
- Cairn demo-video and benchmark-report URLs
- Fuller LG NOVA description
- Confirm ATHANOR was a hackathon build; number of skills he wrote
- `gh secret set SPOTIFY_CLIENT_ID` / `SPOTIFY_CLIENT_SECRET`

## Review
Built on `redesign`, 2026-11-19. Not pushed.

Verified locally with a headless browser:
- 1440x900 and 390x844: all six tabs build every element, no console errors, no sideways scroll.
- Work: role switching rebuilds the feature and Contribution; NASA shows its three proof links; roles with no links hide the Links label.
- Projects: tile opens the pop-up at `#projects/<slug>`, Close returns to `#projects`, page scroll locks, Back works.
- Music: 56 tracks listed for "ride", Spotify link correct.
- Dock agent lands exactly on its ring centre (873,40 vs 873,40).
- Reduced motion: pages and pop-up render fully built with no animation.
- 38 external links: all 200 except LinkedIn (999) and Gamma (403), which block automated requests.
- No Spotify secret and no base64 blobs in the staged tree.
- `refresh-data.mjs` run locally for GitHub (197 contributions). Spotify half is untested until the secrets exist.

Not done / known gaps:
- Tab sweep-out animation was skipped.
- Not tested in Safari or on a real phone.
- The Actions workflow has not run (it only runs from `main`).
- Content still missing: see the list above.

# Polish pass (2026-11-26 onward)
Each round: build in staging, show in the artifact, commit after Dylan approves.
- [x] Before screenshots at 1440 and 390; guideline audit; design critique; plan approved
- [x] Round 1: colour mix, type and spacing scales, hover rules
- [x] Round 2: Work panel, Projects grid, real or designed visuals for every role and project, copy checked against sources, two new projects (Specialization pipeline, BSLA Workshop Tracker)
- [ ] Second audit of the site as it now stands (guidelines plus design critique)
- [ ] Round 3: signature moments
- [ ] Round 4: guideline fixes
- [ ] Verify: re-audit, after screenshots, keyboard and console checks, Lighthouse, repo verify skill
