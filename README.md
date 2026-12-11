# Unidentified Food-Trucking Object

An alien chef, banished from Shefus Prime for terrible cooking, runs a food truck out of a UFO across four planets.

Built with **Three.js** (all models are made in code), shipped to desktop with **Electron**, headed for **Steam** (Windows, Mac, Steam Deck/Linux) with peer-to-peer co-op.

## Run it on your Mac

1. Install Node.js LTS (https://nodejs.org) — or `brew install node`.
2. In this folder:
   ```bash
   npm install
   npm start          # desktop app (Electron)
   ```
   Or `npm run web` and open http://localhost:5173/game/ in any browser.

Keys in the desktop app: **F11** fullscreen, **F12** dev tools.

## Layout

| Folder | What's in it |
|---|---|
| `game/` | The game itself — `index.html`, `style.css`, `src/*.js` (loaded in order, see index.html) |
| `game/src/platform.js` | The only file that knows whether we're in a browser or the desktop app (saves, quit, fullscreen, Steam) |
| `electron/` | Desktop wrapper: window, save files on disk, Steam hook-up (`steam.js`) |
| `tools/` | Web build, local server, smoke test, model exporter |
| `docs/` | Design notes and roadmap |

## Handy commands

| Command | Does |
|---|---|
| `npm run build:web` | One-file HTML build → `dist-web/ufto.html` |
| `npm run test:smoke` | Headless playtest of the main systems (run `npx playwright install chromium` once first) |
| `npm run export:models` | Every model as `.glb` → `tools/export-models/out/` |
| `npm run dist:mac` | Packaged Mac app → `dist/` (also `dist:win`, `dist:linux`) |

Saves: desktop app writes JSON files in the app's user-data folder (`~/Library/Application Support/Unidentified Food-Trucking Object/saves` on Mac); the browser version uses localStorage.
