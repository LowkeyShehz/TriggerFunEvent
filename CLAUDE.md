# TRIGGER · Round 1 — project handover

Read this first. It is the context for any Claude Code session (terminal or VS Code extension) working in this repo.

## What this is
A browser game for the TRIGGER college event (AITM Bhatkal). Teams of 3:
- **Alpha** and **Bravo** sit at separate PCs and explore the AITM campus through photos (Ren'Py-style: click doors to move, click objects to inspect). They cannot talk to each other.
- The **Decoder** has paper puzzle sheets, relays messages between them and solves the codes that open locked areas.

Round 1 goal: find **7 objects** (pieces). Each player sees only some of them. Their words, in order, form the message `FOLLOW THE CABLES TO THE SERVER ROOM`. Typing it on the Case Board reveals the **Server Room**. Walking into it shows a "data is being leaked" breach and ends the round with a completion token (`TRG-<role>-<mmss>-<check>`) for the organisers.

Owner: Aysha (GitHub `LowkeyShehz`). Repo: `LowkeyShehz/TriggerFunEvent`, branch `master` (work directly on master unless asked).

## Run it
- **Game:** open `index.html` (works from `file://`, Live Server, or the admin server). Access codes: `ALPHA7`, `BRAVO3`.
  - `?dev=1` dev panel (jump to any picture, outline hotspots, unlock all, click photo for coordinates). Arrow keys step through a folder **only in dev mode**.
  - `?reset=1` wipes saved progress (or use the in-game **Restart** button).
- **Admin flow editor:** `node tools/admin_server.js`, then http://127.0.0.1:5501/admin.html
  - Password from env `ADMIN_PASSWORD` or a `.env` file in the repo root (`ADMIN_PASSWORD=...`). Never print or commit it.
  - `PORT=5502 node tools/admin_server.js` if 5501 is busy (VS Code Live Server often takes 5500/5501).
- **After adding/removing photos by hand:** `node tools/build_manifest.js` (the admin editor does this itself when uploading/deleting).
- **Hash an answer:** `node tools/hash.js "ANSWER"`.

No build step, no npm dependencies. Node is only needed for the tools and the admin server.

## Files
| Path | What it is |
|---|---|
| `index.html`, `css/style.css`, `js/engine.js` | The game (vanilla JS, one IIFE). |
| `js/util.js` | `TRG.hash()` = cyrb53 of `'trg|' + normalised(answer)`; works in browser and node. |
| `data/manifest.js` | **Generated.** `window.MANIFEST = { folder: [files...] }`, from `assets/img`. |
| `data/world.js` | Hand-edited: title, timer, players (code hashes, briefings), **zones** (areas: name, floor, folder, map rectangle, locks, `requires`, `hiddenUntil`, `final`), original seed hotspots. |
| `data/flow.js` | **Written by the admin editor.** Links between pictures, objects & clues, start picture, area entries, new areas, flowchart layout, case-board hash. |
| `admin.html`, `css/admin.css`, `js/admin.js` | Admin flow editor (Editor tab + Flowchart tab). |
| `tools/admin_server.js` | Local-only (127.0.0.1) static server + password-protected API: `POST /api/login`, `/api/flow` (save flow.js, keeps backups in `tools/.backups/`), `/api/upload?folder=` (WebP body), `/api/delete` (moves photo to `assets/.trash/`), `/api/manifest` (rescan). |
| `tools/build_manifest.js` | Scans `assets/img`, exports `build()`. Only files named `IMG_*.webp/jpg/png` count; ordered by `IMG_YYYYMMDD_HHMMSS` then `IMG_NNNN`. |
| `docs/FACILITATOR.md` | Plain-text answers for organisers. **Private.** Partly outdated (see below). |
| `assets/img/<folder>/IMG_*.webp` | Photos, 1920 px WebP. Folder names may contain spaces and sub-folders (`aitm/...` style paths were flattened, e.g. `right up corridor side/lab2`). |

## Data model (important)
- A **picture key** is `folder + '/' + file`, e.g. `right up corridor side/lab2/IMG_3203.webp`. Links, items, start and entries all use keys.
- **Zones** (world.js) map a folder to an area. A zone with `files: [...]` (the server room) takes specific pictures out of their folder.
  Any manifest folder without a zone automatically becomes an extra area `area:<folder>` (name from `FLOW.areas[folder].name`), reachable only through links, **not drawn on the map** (only zones with `map` rectangles are).
- **Links** (`FLOW.links[key] = [{id,x,y,w,h,to,label}]`, x/y/w/h are 0..1 fractions of the photo): if a picture has any links, players can leave it only through them. Pictures with no links fall back to stepping prev/next along their folder (edge zones).
- **Items** (`FLOW.items = [{id,type:'piece'|'clue',key,x,y,w,h,n,word,for:'A'|'B'|'',label,text}]`). If `FLOW.items` exists it replaces the circles in `world.js` `hotspots`.
  `FLOW.caseHash` / `FLOW.piecesTotal` override world.js; the editor computes them from the piece words 1..N on save.
- **Gating** in the engine: `zoneState()` → `hidden` (e.g. server room until `routeDecoded`), `na` (`requires: ['stairs']` not yet visited), `locked` (zone `lock.hash`), `ok`. Links into a locked/na zone show the lock/explanation instead of moving.
- Player state lives in `localStorage['trigger_r1_state_v1']` (role, timer start, penalty, zone/idx, visited, unlocked, found, notes, routeDecoded, done, `trail` for the Back button).

## Conventions
- Keep everything working from `file://`: data is loaded as `<script>` globals, never `fetch`ed, in the game. Plain ES5-style JS, no modules, no frameworks, no build.
- Never put plain-text answers in game files; store `TRG.hash(answer)` and put the plain answer in `docs/FACILITATOR.md`.
- Photos: only `IMG_*` names are picked up. Resize to max 1920 px WebP q85 (the admin upload does this in the browser).
- Don't hand-edit `data/manifest.js`; don't hand-edit `data/flow.js` while the admin editor has unsaved changes (it overwrites the whole file).
- `.env`, `tools/.backups/`, `assets/.trash/` must stay out of git.
- Test after engine changes: log in as both roles, walk a link, open a lock (`4271`), pick up a piece, decode the case board, reach the server room end screen, use Back and Restart. Headless Chrome + Playwright works well for this.

## Current state (3 Dec 2026)
Done: game engine, map with floors, locks, per-player pieces/clues, case board, breach finale, timer + scan penalty, Back (previous picture) and Restart buttons, admin editor (links, objects, clues, start/entry, add/delete photos, flowchart with START/object/clue markers), local admin server.

The photos were re-shot and the old folders partly replaced. 84 links are drawn and all valid. **Broken / to do, in priority order:**
1. **Server room is gone.** `world.js` zone `server_room` lists two files in `floor2_right_side_corridor`, which no longer exists, so the round cannot finish. Pick the new server-room photo(s) and update `files`.
2. **`world.js` zones point at deleted folders:** `main hall`, `main hall/main_left_stairs` (the `stairs` zone that unlocks the first floor!), `center_back`, `front_left_corridor/d2`, `front_left_side_corridor`, `front_right_corridor`, `floor2_left_library`, `floor2_left_corridor`, `floor2_right_corridor`. Remap zones to the new folders: `center back`, `left back`, `right back`, `left corridor`, `left corridor side`, `left corridor up`, `left corridor up 2` (+ `/library`, `/reference room`), `right corridor`, `right up corridor`, `right up corridor side` (+ `/lab2`, `/lab3`, `/lab4`), `groundfloor_RightWing`. Give each a name, floor and map rectangle; move the locks (library 4271, CSE wing 7319, lab wing CIRCUIT) and the `requires: ['stairs']` rule to the right new zones; redraw the SVG map layout if needed (viewBox 760×420).
3. **5 pieces and 2 clues sit on deleted photos** (pieces 2, 3, 4, 5, 6 and both first-floor clues). Re-place them in the admin editor (the right panel lists all objects; missing ones show their old key).
4. Update `docs/FACILITATOR.md` (locations of pieces, which zones are locked).
5. `.env` is tracked in git (it was committed once). Run `git rm --cached .env`, commit, and have the owner change the password.
6. Paper puzzle sheets for the Decoder (Sheets 1–3 giving 4271, 7319, CIRCUIT) are not designed yet.
7. Hosting: repo should be private (photos show people); GitHub Pages on a private repo needs a paid plan, so the event plan is local play (open `index.html` on each PC, or one admin server on the LAN only if deliberately changed).
