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

## Flow editor (admin only)
Links between pictures (click the lab door in the corridor photo -> open the lab photo) are drawn in a visual editor and saved to `data/flow.js`.

```
ADMIN_PASSWORD=choose-a-password node tools/admin_server.js
```
Open http://127.0.0.1:5501/admin.html and log in with that password. The server only listens on your own machine and is the only thing that can save, so the deployed game cannot be edited by players.

- **Editor tab:** pick a picture on the left, drag on it to draw a clickable rectangle, choose the picture it leads to. Drag to move, corners to resize, `Del` to delete, double-click to follow. "Add way back" puts a return area on the target.
- **Flowchart tab:** every picture as a node and every link as an arrow. Drag to arrange, **Shift+drag** from one picture to another to link them, double-click to edit. "Only linked pictures" hides the rest.
- **Set as game start / Set as area entry:** where the game begins, and where the map drops players in each area.
- Warnings: pictures with no exits (dashed orange) and pictures players cannot reach (faded).
- `Ctrl+S` saves, `Ctrl+Z` undoes. A backup of the previous `flow.js` is kept in `tools/.backups/`. Commit `data/flow.js` when you're happy.

In the game, a picture that has links is navigated only through them. A picture without links still lets players step to the previous/next photo in its folder.

## Dev mode
`index.html?dev=1` — click a photo to get `x, y` for a hotspot, outline all hotspots, jump to any photo, unlock everything.
`?reset=1` clears saved progress.

## Notes
- Hotspot positions are provisional; verify each with dev mode.
- The photos include people in some folders; keep the repo private.
- GitHub Pages on a private repo needs a paid plan; local play works anywhere.
