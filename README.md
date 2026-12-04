# TRIGGER · Round 1 — The Breach

Image-based campus mystery game. Two players on separate PCs explore AITM through photos; a third teammate solves paper puzzles and relays information.

## Run
Open `index.html` in Chrome/Edge (works from `file://`, no server needed). Or `python3 -m http.server` in this folder.

## Images
Photos live in `assets/img/` (same folder names as your Drive export). After adding or changing photos:
```
node tools/build_manifest.js
```

## Edit the game
Everything is in `data/world.js`: players, zones, locks, pieces, clues, hotspot positions.
Answers are stored as hashes. Make one with `node tools/hash.js "ANSWER"`. Plain answers are in `docs/FACILITATOR.md` (keep private).

## Story guides (the Muted)
`data/guides.js` holds the story: nine doodled students (pictures in `assets/guides/`) who pop up once at certain photos, with separate text for Alpha and Bravo, a hint after two wrong Case Board answers, and a hooded figure hidden in a few photos who appears on the end screen. Edit it by hand; keys are `folder/file` like in `flow.js`. Facilitator details are in `docs/FACILITATOR.md`.

## Sealed server room, inventory and the Decoder pack
The Case Board only puts the server room on the map. Its door needs the master keycard (found in the dark D5 store room, only with the torch, which is locked in the electronics lab bench cupboard: its code comes from the two-scope puzzle, Sheet 5) and a 4-digit override built from four cable tags (Alpha finds tags 1-2, Bravo 3-4). Gear lives in `data/gear.js` (hand-edited); everything picked up shows in the 8-box inventory bar under the photo.

`docs/decoder_sheets.html` is the Decoder's paper: a relay log plus Sheets 1-5 (library, CSE wing, lab wing, override, scopes). Open it in a browser, pick Pack 1, 2 or 3 and print it (6 A4 pages), one copy per team. Answers are in `docs/FACILITATOR.md` only.

## Hints, Case Board, last 15 minutes
- **Hint** (top bar) tells the player what to look for next, in the order listed in `data/hints.js` (one list for Alpha, one for Bravo). Each hint adds 2 minutes (`hintPenaltySeconds` in world.js) and is counted; the end screen and the token (`TRG-A1-mmss-H2-XXXX`) show how many were used.
- **Case Board** has its own button in the top bar. **Back** is at the right end of the inventory bar.
- With 15 minutes or less left (`revealMinutes`), every clickable object and door is outlined.

## Three versions
`data/variants.js` holds three versions of the round (different login codes, message words and lock codes; same places and story), so neighbouring teams cannot copy each other. The login code picks the version and the game shows "Pack n" under the player's name. Print the matching Decoder pack from `docs/decoder_sheets.html?pack=n`. Codes for each version are in `docs/FACILITATOR.md`.

## Flow editor (admin only)
Everything about *where things are* is edited visually and saved to `data/flow.js`: links between pictures, objects (the pieces), clues, the start picture, and the photos themselves.

```
ADMIN_PASSWORD=choose-a-password node tools/admin_server.js
```
Open http://127.0.0.1:5501/admin.html and log in. The server only listens on your own machine and is the only thing that can save, so the deployed game cannot be edited by players.

**Editor tab**
- Choose **Link**, **◆ Object** or **✎ Clue** under the picture (keys `1` `2` `3`), then drag on the picture to draw it.
  - Link: pick the picture it leads to. "Add way back" puts a return area on the target.
  - Object: piece number, word, who sees it (Alpha/Bravo/Both), title and text.
  - Clue: who sees it, title and text.
- Drag to move, corners to resize, `Del` deletes, double-click a link to follow it.
- **▶ Set as game start** and **Set as area entry** (where the map drops players in that area).
- **+ Add photos**: upload photos into an existing area or a new one. They are resized to 1920 px WebP automatically and the manifest is rebuilt.
- **Delete photo**: moves the file to `assets/.trash/` (restore by moving it back and clicking **Rescan**). Links pointing to it become "not linked"; objects/clues on it are removed.
- The right panel lists all 7 objects and all clues; the Case Board answer is the object words in order 1..N and updates automatically when you save.

**Flowchart tab**
- Every picture is a node, every link an arrow. The start has a green **▶ START** flag; pictures with objects have orange **◆n A/B** tags and an orange border; clues have purple **✎** tags.
- Drag to arrange, **Shift+drag** from one picture to another to link them, double-click to edit. "Arrange by path from start" lays it out as a flowchart; "only linked pictures" hides the rest.
- An orange dot means the picture has no exits; faded means players cannot reach it.

`Ctrl+S` saves, `Ctrl+Z` undoes. Backups of `flow.js` go to `tools/.backups/`. Commit `data/flow.js`, `data/manifest.js` and any new photos when you're happy.

In the game, a picture that has links is navigated only through them. A picture without links is a dead end: players can only leave it with Back or the Map. (Arrow keys step through a folder only in dev mode, `?dev=1`.)

## Dev mode
`index.html?dev=1` — click a photo to get `x, y` for a hotspot, outline all hotspots, jump to any photo, unlock everything.
`?reset=1` clears saved progress.

## Notes
- Hotspot positions are provisional; verify each with dev mode.
- The photos include people in some folders; keep the repo private.
- GitHub Pages on a private repo needs a paid plan; local play works anywhere.
