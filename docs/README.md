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

Elements marked `data-b` are built by an agent when their tab opens (`type`, `pop`, `box`, `row`, `line`). Blocks marked `data-v` get an outline check once everything inside them is built. With reduced motion turned on, or on a device that cannot keep up, everything is shown already built.

## Editing content

- **A role:** `data/work.json`. Roles appear in file order, and the first one is selected when the page opens. `media` is `null` until there is a visual; otherwise `{ "kind": "image" | "video" | "wire" | "log", ... }`.
- **A project:** `data/projects.json`. Leave `why` empty to hide the Inspiration section.
- **Courses:** `data/courses.json`. Links go to the Berkeley undergraduate catalog.

## Refreshing data

- **GitHub calendar and Spotify playlists:** `.github/workflows/refresh-data.yml` runs `scripts/refresh-data.mjs` every Monday and commits if anything changed. Spotify needs two repository secrets, `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET`; without them only GitHub is refreshed. Private playlists are dropped automatically.
- **Claude Code stats:** `npm run stats` reads this machine's `~/.claude/stats-cache.json` and writes totals only to `data/claude.json`. Commit the result.

## Keyboard

`1` to `6` switch tabs. `Esc` closes a project pop-up.
