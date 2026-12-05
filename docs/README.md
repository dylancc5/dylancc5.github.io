# dylancc5.github.io

Dylan Chen's personal site. A static page with no build step: GitHub Pages serves the repo root as it is.

## Run it locally

```
npm run dev        # python3 -m http.server 8000, then open http://localhost:8000
```

## How it is put together

| Path | What it holds |
|---|---|
| `index.html` | The page shell: dock, hero, the six tab sections and the project pop-up |
| `css/site.css` | All styles. Colours and fonts are tokens on `:root` |
| `js/main.js` | Boot, tab routing (`#work`, `#projects`, `#academics`, `#build-log`, `#music`, `#photos`, and `#projects/<slug>` for a pop-up), clicks and keys |
| `js/engine.js` | The six agents: task kinds, even work sharing, the frame loop and the logo intro |
| `js/draw.js` | Canvas drawing: trails, the dodecahedron mark, and the small in-page canvases |
| `js/render.js` | Builds lists from the JSON in `data/` |
| `data/*.json` | Content. Edit these to change roles, projects, courses and playlists |
| `media/` | Images and video used by Work and Projects |
| `assets/fonts/` | The three font files, served from this site (no Google Fonts request) |
| `demos/bsla-tracker/` | Two public sample pages of the BSLA Workshop Tracker, built by `scripts/bsla-demo/build.py` |

Elements marked `data-b` are built by an agent when their tab opens (`type`, `pop`, `box`, `row`, `line`). Blocks marked `data-v` get an outline check once everything inside them is built. With reduced motion turned on, or on a device that cannot keep up, everything is shown already built: no agents, no clip autoplay, no count-up.

The canvas stops redrawing after 20 seconds without input and starts again on the next pointer move, key, scroll or touch. Charts that do not move (bars, calendar grids, hours) are painted once per size and tab colour.

Three short moments sit on top of the agents: the name lights up letter by letter on load (`@keyframes lit` in `css/site.css`), the selected role's rule glides between rows and its numbers count up (`.rail`, `countUp` in `js/render.js`), and a project tile's picture grows into its pop-up and shrinks back on close (`openModal` / `closeModal` in `js/main.js`).

## Editing content

- **A role:** `data/work.json`. Roles appear in file order, and the first one is selected when the page opens. `media` is `{ "kind": "image" | "video" | "steps" | "cases" | "cloud", ... }`: an image or clip in `media/` (16:10), a line of results drawn from `rows` (`steps`), a case-by-case before and after (`cases`), or the NASA point cloud from `data/andromeda.json`. `null` drops the frame and sets the text across the full width. Every number in `facts` must come from a source you can point to.
- **A project:** `data/projects.json`. Leave `why` empty to hide the Inspiration section.
- **A photo:** drop the original into `photos-src/` (ignored by git), run `npm run photos`, then give the new entry in `data/photos.json` a `title`, `place` and `alt`. The script writes two sizes to `media/photos/` with all metadata removed (phone photos carry GPS), and records camera details as text. The order of entries is the order on the page.
- **Courses:** `data/courses.json`. Links go to the Berkeley undergraduate catalog.

## Refreshing data

- **GitHub calendar and Spotify playlists:** `.github/workflows/refresh-data.yml` runs `scripts/refresh-data.mjs` every Monday and commits if anything changed. Spotify needs two repository secrets, `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET`; without them only GitHub is refreshed. Private playlists are dropped automatically.
- **Claude Code stats:** `npm run stats` reads this machine's `~/.claude/stats-cache.json` and writes totals only to `data/claude.json`. Commit the result.

## The BSLA sample pages

`python3 scripts/bsla-demo/build.py [path to the tracker app]` rebuilds `demos/bsla-tracker/cohort.html` and `student.html` from the app's own files plus `scripts/bsla-demo/demo.patch` (the invented sample data). It works on a temporary copy and never changes the app folder. Do not edit the two pages by hand.

## Keyboard

`1` to `6` switch tabs. `Esc` closes a project pop-up. The first Tab press reaches a "Skip to content" link. While a pop-up is open, the page behind it is inert.
