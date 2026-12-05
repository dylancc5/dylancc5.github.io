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
- [ ] Resume PDF (last changed 2026-11-19): it has no Cairn, LG NOVA, Momentous or UCSF; CITRIS says "Present"; the Specialization project still says five foundation models (GPT-4, Claude, Gemini, LLaMA, Mixtral) where the site says five seats, three models, two vendors
- [ ] Cairn demo-video and benchmark-report URLs; whether Amazon and LG NOVA get a public link
- [ ] Ping app link (TestFlight or App Store)
- [ ] `gh secret set SPOTIFY_CLIENT_ID` and `gh secret set SPOTIFY_CLIENT_SECRET`
- [ ] License for the research repo (MIT proposed)
- [ ] Numbers with no local source (Cairn 0.98 and the $10K grant; CITRIS 96%, 1,000+ players, 15,000+ scans, 4 campuses; Ping's users; Assistify 92%); Inspiration lines for ATHANOR, Tododachi and Ping
- [ ] Claude Code stats stop at 2026-11-18 because the local stats cache stopped there
- [ ] More photos, when he has them (`npm run photos`)

## Done earlier
- Redesign built on `redesign` and went live 2026-11-29 (migration, polish rounds 1 to 4, redundancy pass, live charts, cleanup pass). History is in `.claude/project-context.md` and git.
