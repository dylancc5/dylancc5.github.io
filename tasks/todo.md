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

## Round D: stand-out pass (live 2026-12-10)
- [x] Defect fixes from four reviews (taste, motion, Apple and phone, break-it audit): 0eda786
- [x] Taste edits, one commit each so any can be reverted alone: Build log (lead figures, hours chart past its outlier, no captions); Music bars from track lengths, track list flows on phones; photos without the frame, heading for screen readers only, swipe and arrow keys between photos; tile crops for Cortex, the tracker and FollowCut; spring on the pop-up, Back after Close, number keys removed; labels in the text face; agents work on screen first and unwatched work runs 4x, never skipped (Projects builds in about 1.5 s, was 3.3 s)
- [x] Meta: canonical link, touch icon, favicon.ico, social image size and alt text; the 404 page shows its message for 4 s; upper-case hashes work
- [ ] Not built: a "gentler, not zero" reduced-motion mode; forced-colours visual check; 200% text size on phones

## Round E (live 2026-12-11)
- [x] `emil:animation-performance`: builds lay the page out once per frame (Projects 243 layouts to 134, Work 186 to 92); frames over 33 ms at 6x throttle went from 2 to 6% to none. Dock blur and the name's glow measured as free.
- [x] Semantics: section labels are h3, honors a list, new-tab text on external links, date as `<time>`
- [x] Small polish: name and playlist fades now apply, dock ring glow, pitch and links on return to Work, track list overscroll
- [x] Nits: lone photo capped, empty states
- [ ] Option, not built (changes the look): cap the agent canvas at 1.5x pixel density on phones. The canvas commit is the largest per-frame cost in headless runs and scales with its pixels; whether it matters on a real phone is unmeasured.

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
