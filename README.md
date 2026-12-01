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

## Dev mode
`index.html?dev=1` — click a photo to get `x, y` for a hotspot, outline all hotspots, jump to any photo, unlock everything.
`?reset=1` clears saved progress.

## Notes
- Hotspot positions are provisional; verify each with dev mode.
- The photos include people in some folders; keep the repo private.
- GitHub Pages on a private repo needs a paid plan; local play works anywhere.
