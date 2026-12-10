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

## Round C: phone reading and cleanup (review in the artifact)
Built on branch `stage-roundc` (worktree in the session scratchpad), published to the artifact, awaiting Dylan's review. Not committed to `redesign`.
- [ ] Review: 4:5 phone versions of the Amazon, Momentous and Atlas slides
- [ ] Review: Amazon slide without "50+ test plans"; Momentous slide without its stack line, and the text beside it no longer says "seven agents"
- [ ] Decide: "Name first" (the name shows at once, the intro draws beside it). Measured phone performance 84 to 100, largest paint 4.5 s to 0.9 s. Off keeps the approved intro.
- [ ] Review: tracker staff sample page fits a phone (one CSS line in `~/projects/bsla-tracker/AdminStyles.html`, not deployed to the live app)

## Round D: stand-out pass
- [ ] Taste and direction skills, motion skills, Apple design re-evaluation, audit; one ranked list for Dylan to pick from

## Needs Dylan
- [ ] Review Round C in the artifact (phone slides, repeats, "Name first", tracker page)
- [ ] iPhone check on real Safari
- [ ] Cairn demo link: no video is in the Drive "Cairn Master Folder"; the finished 1:52 narrated demo is local (`~/projects/cairn/outputs/demo_v2/cairn_demo_v2_vo_music_4k.mp4`). Waiting on his OK to make it public. The benchmark report lives in a private repo (Cairn-2026/Phase-1), so it has no public URL.
- [ ] Type `/stats` in Claude Code once so the local stats cache moves past 2026-11-18; then `npm run stats`
- [ ] Resume PDF contents (his to edit; the link on the site is the one he confirmed 2026-12-10)
- [ ] Later, at his pace: numbers with no local source; Inspiration lines for ATHANOR, Tododachi and Ping; more photos

## Decided 2026-12-10
- Ping: keep the landing page links; the TestFlight link is down, so no app link.
- No license on the research repo.
- Spotify secrets are set; the refresh reads playlists through `/items` (the old `/tracks` endpoint answers 403). First full refresh: 5 playlists, 139 tracks.

## Done earlier
- Redesign built on `redesign` and went live 2026-11-29 (migration, polish rounds 1 to 4, redundancy pass, live charts, cleanup pass). History is in `.claude/project-context.md` and git.
