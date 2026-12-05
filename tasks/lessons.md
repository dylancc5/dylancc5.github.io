# Lessons

- **Overlay canvases must share a coordinate box with the elements they trace.** Two real bugs came from this: a 1px border on the container shifted everything drawn by 1px, and sizing a fixed canvas from `window.innerWidth` (which includes the scrollbar) while its CSS box excluded it scaled every x position. Rule: size the canvas from its own `clientWidth`/`clientHeight`, and avoid borders on the element whose rect is the origin.
- **Do not treat long frame gaps as a slow device.** Browsers throttle animation frames for covered or background windows; a slow-device fallback must ignore gaps over ~250ms or it switches animation off for good.
- **Never use frames from personal footage as placeholders.** Trip videos contain friends and private messages. Use labelled placeholders until Dylan supplies images.
- **Secrets shared in chat never go into files or commands.** They belong in GitHub Actions secrets, set by Dylan.
- **The Playwright browser is shared with subagents.** Do not navigate or close it while a browser-using subagent is running.
- **Project visuals must never be simple line drawings** (Dylan: "cheap and tacky"). Use real screenshots, video, live demos or 3D wireframes.
- **Animated pages need a completion check, not a timed screenshot.** Count unbuilt `[data-b]` elements after waiting on animation frames; wall-clock waits mislead when the headless window is throttled.
- **A passing check is not a seen page.** The Photos tab went live broken in Safari: every image had loaded and every box was in place, but WebKit painted the pictures of two columns on top of the first. Check the pixels of anything visual (the verify helper screenshots each photo frame and fails on a blank one), run every engine before a push (`node .claude/skills/verify/run.mjs`), and look at the screenshots.
- **No CSS multi-column for anything with positioned children.** WebKit paints them in the wrong column. Build real column elements.
- **Take the narrowest reading of a colour or style request, and say which reading you took before building.** "Another accent instead of cyan" meant the hover colour only; swapping cyan site-wide cost a round. When scope is unclear, change the one thing under discussion.
