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
- [x] Second audit of the site as it now stands (guidelines, design critique, every claim checked against its source). Plan: `~/.claude/plans/pasted-content-id-a3f8-you-re-iridescent-canyon-of-47b09903-87b7-4f73-99ae-771633d1a053.md`
- [x] Round 2b: seven copy corrections from the claim check, one label pattern on Projects, unused drawing code and images removed
- [x] Round 3: signature moments (name lights up by letter, role rule glides and numbers count up, tile grows into its pop-up)
- [x] Round 4: guideline fixes (phone dock, skip link and headings, pop-up focus, video autoplay and pause, idle canvas, fonts served locally, image sizes, chart text alternatives, 12px canvas text)
- [x] Dylan's picks (2026-11-29): name flickers on, Build log numbers count up, a closing project shrinks to its tile, no agent trace on tile hover, Work picture beside the title, Projects lead as it was, phone tabs in two rows, phone roles as a row of names. Pause/play is an icon. The other options were deleted.
- [x] Committed to `redesign` (not pushed)
- [x] Verify: re-audit, after screenshots, keyboard and console checks, Lighthouse, repo verify skill

- [x] Redundancy pass: each fact once per screen (committed)
- [x] Live charts for UCSF and the research project, CITRIS slide without repeats, Ergonosis slide showing the four benchmark scenarios (Dylan: keep for now)

## Open after the polish pass
- [ ] Research repo https://github.com/dylancc5/cohort-specialization is private. Fix its README ("five LLMs" should be five seats, three models), make it public, then add a GitHub link to the project on the site
- [ ] Go-live: merge `redesign` to `main` and push (needs Dylan's go; nothing is pushed)
- [ ] Set `SPOTIFY_CLIENT_ID` / `SPOTIFY_CLIENT_SECRET` as GitHub Actions secrets so the weekly refresh covers playlists
- [ ] Photos tab still shows placeholders (waiting on Dylan's photos)
- [ ] Never tested in Safari or on a real phone
- [ ] Confirm numbers with no local source: Cairn 0.98 judge agreement on 120 items and the $10K grant; CITRIS 96%, 1,000+ players, 15,000+ scans, 4 campuses; Ping's user numbers; Assistify 92%
- [ ] Inspiration lines Dylan has not confirmed in his own words: ATHANOR, Tododachi, Ping (drafts are live)
- [ ] Slides that still repeat text beside them: Assistify (92%, 2nd place), Momentous (seven agents, four criteria), Ergonosis headline equals the role title
- [ ] The tracker's staff sample page is 15px too wide on a phone: fix in the app, then rerun `scripts/bsla-demo/build.py`
- [ ] Remove the staging branch `stage-polish2` and its worktree once nothing else is in flight
