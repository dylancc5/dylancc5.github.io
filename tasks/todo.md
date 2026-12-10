# dylancc5.github.io: what is open

Plan for the current pass (2026-12-04): `~/.claude/plans/not-live-yet-1-validated-patterson-of-e56d0e89-1480-49cb-87c7-71e23eacd176.md`

## Round A: ship what is approved
- [x] Photos tab live (seven photos, pop-up, Instagram links); checked on the live URL at 1440 and 390
- [x] Email link in the header and the no-JavaScript summary
- [x] Build log reads "the last 12 months"; stats export windows to 12 months
- [x] Refresh workflow on current action versions and Node LTS
- [x] Old 8081 server, leftover scratchpad copy and the `stage-photos` worktree removed
- [x] Resume PDF checked against the site (findings below)
- [x] Round A pushed to `main`; workflow run by hand, green on Node 26

## Round B: verify as the outside judge
- [x] Photos coverage in `.claude/skills/verify/check.js`
- [x] WebKit runs (desktop, iPhone 15 profile at 393, 375 and 430): `node .claude/skills/verify/run.mjs`
- [x] Fixed what WebKit found: Photos columns painted wrong in Safari (was live), focus return after a click
- [ ] iPhone checklist for Dylan (real Safari)

## Round C: phone reading and cleanup (approved 2026-12-10, live)
- [x] 4:5 phone versions of the Amazon, Momentous and Atlas slides; repeats removed
- [x] Tracker staff sample page fits a phone
- [x] "Name first" declined: the approved intro stays (phone performance about 84)
- [x] Build log stats refreshed to 2026-12-09, published as Claude Code reports them

## Round D: stand-out pass
Four reviews ran 2026-12-10 (taste, motion, Apple and phone, break-it audit). Reports are in the session transcript; scripts and screenshots were in the session scratchpad.
- [x] Defect fixes built on `stage-roundd` (d1d6c06), all three browser profiles pass, published to the artifact. Awaiting Dylan's OK to commit and push:
  phone tap targets 44px, dock readable over scrolling content and fits 320px, honors rows, track rows, Close stays in reach, hover only where a pointer hovers, press feedback, interrupted builds no longer overlap, pop-up backdrop fades on close, instant tab scroll, count-up without flash, stuck pop-up routes, plain summary when data or JavaScript fails, refresh script refuses empty or halved playlists and writes atomically.
- [ ] Dylan picks which taste calls to build as switches: label style; Build log hours scale, lead numbers, captions; Music bars from track lengths; tile crops; photos without the neon frame; "Photos I have taken." heading; swipe between photos; build only the first screen; spring on the pop-up; track list flowing in the page; number-key shortcuts; Back after Close.

## Needs Dylan
- [ ] iPhone check on real Safari
- [ ] Resume PDF contents (his to edit; the link on the site is the one he confirmed 2026-12-10)
- [ ] Later, at his pace: numbers with no local source; Inspiration lines for ATHANOR, Tododachi and Ping; more photos

## Decided 2026-12-10
- Cairn links to its demo on YouTube (https://youtu.be/W8XhAFyxdD8, "Cairn PearX Demo"); no benchmark report link (private repo).
- Ping: keep the landing page links; the TestFlight link is down, so no app link.
- No license on the research repo.
- Spotify secrets are set; the refresh reads playlists through `/items` (the old `/tracks` endpoint answers 403). First full refresh: 5 playlists, 139 tracks.

## Done earlier
- Redesign built on `redesign` and went live 2026-11-29 (migration, polish rounds 1 to 4, redundancy pass, live charts, cleanup pass). History is in `.claude/project-context.md` and git.
