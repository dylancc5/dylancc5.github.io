# What the site says about Dylan Chen

Generated from the site's own data. Each heading carries the id to pass to point_to.

## Summary
- Pitch: AI engineer with an ML core. I build agents and make them reliable.
- B.A. Applied Mathematics, Data Science concentration
- B.A. Data Science, Business and Industrial Analytics emphasis
- Graduating spring 2027
- GPA: 3.87 (UC Berkeley)

## Honors [tab:academics]
- Dean’s List, College of Letters and Science, 2024
- SkyDeck Intern Scholarship, One of four recipients, 2025
- SCET Innovation Fellow, Gold tier, 2025
- Certificate of Leadership, Berkeley Student Leadership Academy, 2025

## Coursework [tab:academics]
COMPSCI 61B Data Structures; COMPSCI 188 Artificial Intelligence; COMPSCI 189 Machine Learning; DATA C88C Computational Structures in Data Science; DATA C100 Principles and Techniques of Data Science; DATA C101 Data Engineering; DATA 144 Data Mining and Analytics; EECS 126 Probability and Random Processes; MATH 53 Multivariable Calculus; MATH 54 Linear Algebra and Differential Equations; MATH 55 Discrete Mathematics; MATH 104 Analysis; MATH 110 Abstract Linear Algebra; MATH 113 Abstract Algebra; MATH 128A Numerical Analysis; MATH 170 Mathematical Methods for Optimization; MATH 185 Complex Analysis; STAT 20 Probability and Statistics

## Work
His role at each organization, as the site gives it. The site does not say who founded or owns any of them.

### Amazon AWS. His role: SDE intern, 2026 [role:aws]
A QA agent that runs the tests. Built on Bedrock AgentCore. It turns plain language into automated QA flows that drive real browsers through a live WebRTC call.
- 10 min → 90 s: per test run, about 6x faster
- 6,700+: runs a year
- $0.005: per run
- Authored four packages (Runner, Planner, Lambda, CDK) on a new pipeline, backed by a library of 50+ test plans.
- Chose deterministic WebRTC-stats verdicts over LLM judging, so a pass means the same thing every run.
- Stack: Bedrock AgentCore · Lambda · CDK · WebRTC

### NASA Ames. His role: ML engineer intern, 2025 [role:nasa]
ANDROMEDA: why did the job fail?. A root-cause analysis pipeline for failed supercomputer jobs, trained on unlabeled logs.
- 2+ h → min: failure triage
- 2,000+: job logs
- Trained a contrastive neural net on Drain3-parsed job logs to surface recurring failure patterns.
- Integrated clustering, semantic embeddings and attention mapping to keep the results interpretable.
- Stack: PyTorch · Drain3 · contrastive learning
- Links: Presentation poster https://drive.google.com/file/d/1lRJ5cv7-unSLubHFsKvJ2QevQqF3INwK/preview; Pitch deck https://drive.google.com/file/d/1DVHBN2jxJOajNr5XpON41OjfDboa8b6r/preview; Summary video https://drive.google.com/file/d/1-T4NgWlQIQro22tfcw6z6prmCVkHH27S/preview

### Cairn. His role: Chief Technical Officer, 2026 [role:cairn]
Contracts for AI agents. A verification engine that finds the policies an agent is missing, compiles them into executable contracts, and injects fixes when the agent drifts.
- 100%: recall on 4 seeded bug classes, zero false alarms
- 0.98: judge agreement with a 120-item gold set
- $10K: equity-free grant, 500 Global
- Built counterexample search over isolated Postgres sandboxes that produces ledger states an agent cannot tell apart, exposing hallucination.
- Built an independent evaluator that scores completed work, harmful writes and redundant review.
- Stack: Python · Postgres · DuckDB · Docker
- Links: Demo video https://youtu.be/W8XhAFyxdD8

### LG NOVA. His role: Software engineer, contract, 2026 [role:lgnova]
One searchable workspace for project knowledge. An internal knowledge and project intelligence platform for scattered project data, documents and updates.
- Built the frontend for an AI-assisted tool that drafts approval requests: a type-first flow, drafts saved on the server, and tests, wired to the backend API.
- On the backend, reconciled the LLM question flow, added validation that blocks invented values, and wrote an eval runner to check each draft.
- Stack: React · TypeScript · Flask · PostgreSQL + pgvector · AWS Bedrock

### UCSF TECH Lab. His role: Machine learning researcher, 2025 [role:ucsf]
Does glucose-monitor data predict diabetes complications?. Machine learning research on the NIH AI-READI dataset: 2,280 people with and without Type 2 diabetes, with glucose monitors, labs, ECG, wearables and surveys.
- 0.52 → 0.72: AUC from disease duration and treatment alone
- +0.004: AUC added by glucose-monitor data
- 30: analyses rebuilt into one tested pipeline
- Built the project's first predictive model, for self-reported diabetic retinopathy: six pre-declared nested models, 20x5 repeated cross-validation and paired bootstrap intervals. Duration and treatment carry the signal; glucose-monitor data adds nothing over HbA1c.
- Rebuilt the exploratory analyses into a tested pipeline that reproduces each earlier number before correcting it. Caught a label leak in the features and a survey-parsing bug that had tripled the food-insecurity rate.
- Stack: Python · scikit-learn · pandas
- Links: AI-READI https://aireadi.org/

### CITRIS Quest. His role: Product and technical lead, 2025 [role:citris]
A campus game that reads stickers. Players on 4 UC campuses hunt pixel-art stickers and scan them. An EfficientNetV2 classifier reads every scan.
- 1,000+: beta players
- 96%: accuracy
- 15,000+: scans
- Led a multidisciplinary team from idea to deployment.
- Built the Flutter app with GPS geofencing, a Supabase backend and SQLite caching for offline play. The classifier is served with FastAPI on Hugging Face.
- Stack: Flutter · Supabase · EfficientNetV2 · FastAPI
- Links: Project proposal https://drive.google.com/file/d/1tH-nPo0WLAK6llzU4fuZCydMHaSEtV0L/preview; Pitch deck https://gamma.app/docs/CITRIS-Quest-Slide-Deck-tzx9ettz7h4kau7

### Momentous Health. His role: Agentic AI developer, 2025 [role:momentous]
Agents that draft clinical reports. A CrewAI and CAMEL-AI pipeline that drafts neuropsychology reports section by section and keeps the confident ones as precedent.
- Built the report pipeline from intake to care plan, with retrieval tools over Qdrant for diagnostic criteria, treatment guidelines and similar past cases.
- Engineered the CriticAgent layer, which scores every section and sends weak ones back, and the case memory behind it.
- Stack: CrewAI · CAMEL-AI · Qdrant · FastAPI
- Links: Momentous Health https://momentous-health.com/

### Goplai. His role: Computer vision engineer, 2026 [role:goplai]
Did the shot go in?. YOLOv8 finds the ball and the hoop. An LSTM reads the trajectory and calls made baskets from raw game footage.
- 6% → 100%: recall
- 143 → 0: false positives
- +44%: F1 over baseline
- Built the 15-feature trajectory extractor between the detector and the classifier, with cooldown-based NMS for clip-level shot detection.
- Trained ScoringLSTMMaxPool with weighted cross-entropy loss and attention max pooling.
- Stack: YOLOv8 · PyTorch · LSTM
- Links: Goplai https://joingoplai.com/; Demo video https://www.youtube.com/watch?v=5Jm6bv3n1So

### Ergonosis. His role: Data infrastructure engineer, 2026 [role:ergonosis]
A data review layer that tunes itself. Six specialized CrewAI agents give continuous, automated audit coverage.
- 97%: deterministic SQL and ML logic
- ~99%: F1 per failure mode
- Built a tool-first, LLM-light architecture that cuts inference cost without giving up recall.
- Validated detection with a four-scenario benchmark harness: missing data, duplicates, orphans and clean.
- Stack: CrewAI · SQL
- Links: Ergonosis https://ergonosis.tech/

## Projects (personal, outside any company)

### ATHANOR (2nd place · Open Project hackathon) [project:athanor]
An autonomous research agent that turns a one-sentence materials need into hypotheses, candidate structures, physics tests and a synthesis route.
- Why he built it: New models for materials science kept coming out, and a friend works in the field. I was curious how far agentic AI research could push that frontier.
- How it works: Five Claude agents (Strategist, Generator, Skeptic, Analyst, Controller) run multi-round campaigns. They write each hypothesis with its falsification test in advance, physics engines score the candidates, and the analyst judges every result against that test.
- Stack: Python · FastAPI · Next.js · Three.js · Claude · MACE · Open Catalyst · GFN2-xTB
- Results: In the replayed campaign it screened 4 solid electrolyte candidates and refuted its own hypothesis in 12 min 26 s on one machine, avoiding an estimated 1,680 CPU-hours of DFT.
- Links: GitHub https://github.com/dylancc5/athanor; Live demo https://athanor-dylancc5-7738.vercel.app/

### Ping (1st place · Hack with Claude) [project:ping]
Relationship memory for iOS: it remembers who you met and nudges you to follow up.
- Why he built it: Most of my internships, projects and opportunities came from meeting someone and following up. Most people never follow up, because keeping track of everyone is tiring.
- How it works: You capture a contact by voice or text and the app pulls out the name, company and notes. It nudges you when to reach out and drafts a follow-up in your own style, which you edit and send yourself.
- Stack: SwiftUI · Supabase · pgvector · Gemini embeddings
- Results: Won against 200+ builders. On TestFlight with 25 beta users, 50+ on the waitlist and 2,000+ contacts imported.
- Links: Landing page https://dylancc5.github.io/ping-landing/; Landing page repo https://github.com/dylancc5/ping-landing

### FollowCut (Hackathon · Meta AI, Indie track) [project:followcut]
Type who the video is about and it cuts a beat-synced vertical edit that follows them.
- Why he built it: Hours of trip footage hide a few moments worth reliving. I wanted an edit centered on the people I love, without scrubbing through all of it.
- How it works: SAM 3.1 segments the named person in every clip. Candidate 4, 6 and 8-beat moments are scored on how present, clear and large the subject is. A model then picks the shots, rejects look-alikes and returns a shot list on a 120 BPM grid. The renderer follows the subject with a smoothed crop and grades only them.
- Stack: Python · PyTorch · SAM 3.1 · OpenCV · ffmpeg · Next.js
- Results: 0.42 s per frame on an M5 Pro; a full run segments about 1,200 frames.
- Links: GitHub https://github.com/dylancc5/dev-meta-ai-events-global-hackathon; Live replay https://dylancc5.github.io/dev-meta-ai-events-global-hackathon/

### Specialization pipeline (Research · Rose Hills fellow, 2026) [project:specialization]
Can a general-purpose LLM be trained into a domain expert? A five-seat cohort of models learns from a curriculum and debates each case to consensus.
- Why he built it: A neuropsychological evaluation takes a clinician hours and leaves patients waiting weeks. I wanted to see whether a small team of models could learn a specialty the way a trainee does.
- How it works: Five seats, filled by three models from two vendors, draft a neuropsychology report, debate it in rounds and vote toward a consensus threshold, with retrieval over a knowledge graph and a full audit trail. Separately, a LoRA adapter fine-tunes a local Llama-3.1-8B on synthetic cases.
- Stack: Python · MLX · LoRA · ChromaDB · NetworkX · GPT-4o-mini · Claude Haiku
- Results: A LoRA adapter that trains 0.13% of the weights, in about 18 minutes on a laptop, raised exact DSM-5 code accuracy from 31% to 54% on 35 synthetic cases. A minimal setup matched the full five-seat debate at under 1% of the cost on five cases. The samples are small, so these are early results.
- Links: GitHub https://github.com/dylancc5/cohort-specialization; Rose Hills research page https://research.berkeley.edu/rose-hills/dylan-chen/

### BSLA Workshop Tracker (Web app · Berkeley Student Leadership Academy) [project:bsla-tracker]
Shows each student in the Berkeley Student Leadership Academy how close they are to finishing the program, and shows staff the whole cohort at a glance.
- Why he built it: The original tracker was a spreadsheet full of 0s and 1s. I wanted students to open something that looked good and told them where they stood.
- How it works: Students fill in a form after each workshop. The tracker matches answers to the roster by email, works out progress against four core workshops, three electives and a reflection, and flags data problems, such as a mistyped email or an unknown workshop, for staff to fix.
- Stack: Google Apps Script · Google Sheets · Google Forms · JavaScript
- Results: In use across three cohort years: rosters of 97, 150 and 141 students and 1,546 workshop form responses so far. About 4,500 lines, with the progress rules kept in one engine that is tested on its own.
- Links: Sample student page demos/bsla-tracker/student.html; Sample staff page demos/bsla-tracker/cohort.html

### Assistify (2nd place · Baidu ERNIE hackathon) [project:assistify]
A voice guide that reads the screen and helps older people use smartphone apps safely and on their own.
- Why he built it: Phones assume a familiarity many older people do not have, and dense, confusing interfaces lock them out.
- How it works: It reads the phone screen, identifies the interface elements and anything suspicious, and guides the user with spoken narration. It remembers past interactions.
- Stack: Flutter · ERNIE-4.5-VL · Supabase · pgvector
- Results: 92% task completion in beta.
- Links: GitHub https://github.com/dylancc5/assistify; Demo video https://www.youtube.com/watch?v=Gn3NqlGXeak

### Cortex (Hackathon · Cal Hacks) [project:cortex]
A documentation copilot that turns a neuropsychology visit into a structured report.
- Why he built it: Most neuropsychologists spend at least three hours writing each report, and some spend up to twenty.
- How it works: Visit audio is transcribed with Deepgram. Five Claude agents combine the transcript, test scores and patient history, draft the report sections and flag what they are unsure of. Drafts are finalized in the app.
- Stack: Next.js · TypeScript · Claude · Deepgram · Redis · Firebase
- Results: Built with a teammate. Tested on synthetic patients only.
- Links: GitHub https://github.com/hy0ren/cortex

### Tododachi (macOS app · personal tool) [project:tododachi]
A native to-do app for the Mac.
- Why he built it: I wanted a to-do system shaped around how I work, synced with the Apple Reminders already on my phone. So I built one, and a few friends and family use it now too.
- How it works: A corner icon opens a task panel with cards, categories, and Today, Focus and Overdue views. My own build syncs with Apple Reminders; the public release does not yet.
- Stack: Swift · AppKit · HTML panel
- Results: Seven public releases so far, notarized for macOS.
- Links: GitHub https://github.com/dylancc5/tododachi

## Build log: his use of coding agents, last 12 months [tab:build-log]
- 1,256 Claude Code sessions (29 a week), longest streak 66 days, 16.6B tokens, counted to 2026-12-09
- 256 GitHub contributions in the last 12 months, counted to 2026-12-10
- 8 personal projects, 5 of them hackathon builds

## Music [tab:music]
Public Spotify playlists he keeps: power (14 tracks), explore (19 tracks), ride (56 tracks), haze (22 tracks), drift (28 tracks).

## Photos he has taken [tab:photos]
- Highway 1, Big Sur, California, May 2026 [photo:highway-1]
- Neon clock, Golden Gate Bridge toll plaza, San Francisco, May 2026 [photo:neon-clock]
- Pagoda, Japanese Tea Garden, Golden Gate Park, San Francisco, Sep 2026 [photo:pagoda]
- House finch, UC Berkeley, May 2026 [photo:finch]
- Mallard and ducklings, Lincoln Memorial Reflecting Pool, Washington, DC, Nov 2026 [photo:ducklings]
- Succulent wall, Ruth Bancroft Garden, Walnut Creek, Aug 2026 [photo:succulents]
- Olive trees, Apple Park Visitor Center, Cupertino, Aug 2026 [photo:olive-walk]
