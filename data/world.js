/*
  WORLD DEFINITION  -  edit this file to change the game.
  Answers are stored as hashes (see tools/hash.js) so players cannot read them in the source.
  The plain-text answers are in docs/FACILITATOR.md (keep that file private).

  Hotspots are positioned by { zone, file, x, y } where x and y are fractions (0..1) of the photo
  width/height. Open the game with  ?dev=1  and click on a photo to get these numbers.
*/
window.WORLD = {
  title: 'TRIGGER',
  subtitle: 'Round 1 · The Breach',
  roundMinutes: 45,          // countdown shown to players
  scanPenaltySeconds: 60,    // time added when a player uses "Scan" to reveal hotspots
  titleImage: 'assets/img/oustide/overall1.webp',   // optional background on the login screen

  // ---- Players (each team: 2 people at PCs, 1 on paper) ----
  players: {
    A: {
      hash: 'k45ix0ef21',      // access code: ALPHA7
      call: 'ALPHA',
      role: 'Field Analyst',
      briefing:
        'Someone is inside the college network. The intruder left physical traces around campus, ' +
        'and some of them only YOU can see. Find the evidence tags that are marked for Alpha. ' +
        'Your partner Bravo is searching elsewhere and you cannot speak to them. ' +
        'Only your Decoder (the teammate with the paper puzzles) can pass messages between you.'
    },
    B: {
      hash: '21t5158zt3h',     // access code: BRAVO3
      call: 'BRAVO',
      role: 'Systems Scout',
      briefing:
        'Someone is inside the college network. You are the second pair of eyes on campus. ' +
        'Some evidence tags are visible only to Bravo. Your partner Alpha is searching elsewhere and you ' +
        'cannot speak to them. Only your Decoder (the teammate with the paper puzzles) can relay messages. ' +
        'Locked rooms open with codes the Decoder will solve on paper.'
    }
  },

  // ---- The 7 pieces. Together they read as one sentence. ----
  piecesTotal: 7,
  caseHash: '25ugzd74qti',     // FOLLOW THE CABLES TO THE SERVER ROOM
  caseHint: 'Put the 7 pieces in order (1 to 7). You and your partner each hold some of them.',

  // ---- Zones (one per photo folder) ----
  // floor: 0 = ground, 1 = first. map = rectangle on the schematic map (viewBox 760 x 420).
  zones: [
    // Ground floor
    { id: 'outside',       name: 'Main Entrance (Outside)', short: 'Entrance',     floor: 0, folder: 'oustide',                  map: { x: 300, y: 372, w: 160, h: 38 } },
    { id: 'main_hall',     name: 'Main Hall',               short: 'Main Hall',    floor: 0, folder: 'main hall',                map: { x: 320, y: 300, w: 120, h: 58 } },
    { id: 'stairs',        name: 'Main Stairs',             short: 'Stairs',       floor: 0, folder: 'main hall/main_left_stairs', map: { x: 255, y: 300, w: 55,  h: 58 } },
    { id: 'center_back',   name: 'Back Corridor',           short: 'Back',         floor: 0, folder: 'center_back',              map: { x: 200, y: 22,  w: 360, h: 44 } },
    { id: 'left_garden',   name: 'Left Garden',             short: 'L Garden',     floor: 0, folder: 'left_garden',              map: { x: 195, y: 86,  w: 160, h: 120 } },
    { id: 'right_garden',  name: 'Right Garden',            short: 'R Garden',     floor: 0, folder: 'right_garden',             map: { x: 405, y: 86,  w: 160, h: 120 } },
    { id: 'fl_corridor',   name: 'Front Left Corridor',     short: 'Front Left',   floor: 0, folder: 'front_left_corridor',      map: { x: 75,  y: 300, w: 170, h: 58 } },
    { id: 'd2',            name: 'Block D2',                short: 'D2',           floor: 0, folder: 'front_left_corridor/d2',   map: { x: 15,  y: 350, w: 70,  h: 40 } },
    { id: 'fl_side',       name: 'Front Left Side Corridor',short: 'Left Side',    floor: 0, folder: 'front_left_side_corridor', map: { x: 15,  y: 86,  w: 70,  h: 205 } },
    { id: 'fr_corridor',   name: 'Front Right Corridor',    short: 'Front Right',  floor: 0, folder: 'front_right_corridor',     map: { x: 515, y: 300, w: 170, h: 58 } },
    { id: 'fr_side',       name: 'Front Right Side Corridor', short: 'Right Side', floor: 0, folder: 'front_right_side_corridor', map: { x: 675, y: 86, w: 70,  h: 205 } },
    { id: 'ec_lab',        name: 'EC Lab',                  short: 'EC Lab',       floor: 0, folder: 'front_right_side_corridor/ec lab', map: { x: 690, y: 300, w: 60, h: 40 } },
    { id: 'seminar_hall1', name: 'Seminar Hall 1',          short: 'SH1',          floor: 0, folder: 'front_right_side_corridor/seminar_hall1', map: { x: 690, y: 345, w: 60, h: 40 } },

    // First floor (reached through the stairs)
    { id: 'canteen',       name: 'Canteen',                 short: 'Canteen',      floor: 1, folder: 'canteen',                  map: { x: 15,  y: 20,  w: 150, h: 80 }, requires: ['stairs'] },
    { id: 'library',       name: 'Library',                 short: 'Library',      floor: 1, folder: 'floor2_left_library',      map: { x: 15,  y: 110, w: 160, h: 120 }, requires: ['stairs'],
      lock: { hash: 'xvgrvvev4l', title: 'Library cabinet', hint: 'The librarian locked the cabinet with a 4-digit code. Your Decoder should have Sheet 1.' } },
    { id: 'f2_left',       name: 'First Floor · Left Corridor', short: 'Left Corridor', floor: 1, folder: 'floor2_left_corridor', map: { x: 75, y: 300, w: 170, h: 58 }, requires: ['stairs'] },
    { id: 'f2_right',      name: 'First Floor · CSE Corridor',  short: 'CSE Corridor',  floor: 1, folder: 'floor2_right_corridor', map: { x: 515, y: 300, w: 170, h: 58 }, requires: ['stairs'],
      lock: { hash: '1bkeobtlab', title: 'CSE wing door', hint: 'A 4-digit keypad guards the CSE wing. Your Decoder should have Sheet 2.' } },
    { id: 'f2_side',       name: 'First Floor · Lab Wing',  short: 'Lab Wing',     floor: 1, folder: 'floor2_right_side_corridor', map: { x: 675, y: 86, w: 70, h: 205 }, requires: ['stairs'],
      lock: { hash: '26kphl9obhx', title: 'Lab wing gate', hint: 'The gate asks for a one-word passphrase. Your Decoder should have Sheet 3.' } },
    { id: 'server_room',   name: 'SERVER ROOM',             short: 'SERVER',       floor: 1, map: { x: 590, y: 150, w: 75, h: 60 },
      hiddenUntil: 'routeDecoded', final: true,
      files: [
        { folder: 'floor2_right_side_corridor', file: 'IMG_20261130_165238.webp' },
        { folder: 'floor2_right_side_corridor', file: 'IMG_20261130_165243.webp' }
      ] }
  ],

  start: { zone: 'outside', index: 0 },

  // ---- Hotspots ----
  // type: 'piece'  -> evidence tag (goes to the case board). for: 'A' | 'B' (only that player sees it)
  //       'clue'   -> a note only the listed player(s) can read. for omitted = both players
  // PROVISIONAL positions: check them with ?dev=1 and nudge x/y if needed.
  hotspots: [

    // --- Doors / portals (click to walk into another area). Add more with ?dev=1 ---
    { type: 'go', label: 'Enter the main hall', to: { zone: 'main_hall', index: 0 }, r: 0.17, zone: 'outside', file: 'IMG_20261130_165823.webp', x: 0.50, y: 0.36 },
    { type: 'go', label: 'Go up the stairs', to: { zone: 'stairs', index: 0 }, r: 0.16, zone: 'main_hall', file: 'IMG_20261130_165709.webp', x: 0.74, y: 0.18 },
    // --- Alpha's pieces (1, 3, 5, 7) ---
    { type: 'piece', n: 1, word: 'FOLLOW', for: 'A', zone: 'canteen', file: 'IMG_20261130_170130.webp', x: 0.50, y: 0.58, r: 0.12,
      label: 'A black pouch', text: 'A black laptop pouch left on the table. Inside is a torn card stamped  PIECE 1 / 7 :  "FOLLOW".' },
    { type: 'piece', n: 3, word: 'CABLES', for: 'A', zone: 'main_hall', file: 'IMG_20261130_165716.webp', x: 0.46, y: 0.50, r: 0.12,
      label: 'A tag on the glass case', text: 'A small tag is taped to the glass case of the campus model.  PIECE 3 / 7 :  "CABLES".' },
    { type: 'piece', n: 5, word: 'THE', for: 'A', zone: 'f2_right', file: 'IMG_20261130_164755.webp', x: 0.08, y: 0.51, r: 0.09,
      label: 'A card on the extinguisher', text: 'A card is tied to the fire extinguisher with a cable tie.  PIECE 5 / 7 :  "THE".' },
    { type: 'piece', n: 7, word: 'ROOM', for: 'A', zone: 'right_garden', file: 'IMG_20261130_163433.webp', x: 0.45, y: 0.36, r: 0.10,
      label: 'Yellow warning sign', text: 'Behind the yellow warning sign someone pinned a card.  PIECE 7 / 7 :  "ROOM".' },

    // --- Bravo's pieces (2, 4, 6) ---
    { type: 'piece', n: 2, word: 'THE', for: 'B', zone: 'library', file: 'IMG_20261130_164546.webp', x: 0.36, y: 0.63, r: 0.11,
      label: 'Paper between the books', text: 'A folded paper is wedged between two books.  PIECE 2 / 7 :  "THE".' },
    { type: 'piece', n: 4, word: 'TO', for: 'B', zone: 'f2_right', file: 'IMG_20261130_164818.webp', x: 0.67, y: 0.78, r: 0.10,
      label: 'Yellow notebook', text: 'A yellow notebook on the lab desk. The last page has been torn out except one line.  PIECE 4 / 7 :  "TO".' },
    { type: 'piece', n: 6, word: 'SERVER', for: 'B', zone: 'main_hall', file: 'IMG_20261130_164153.webp', x: 0.50, y: 0.44, r: 0.10,
      label: 'Notice board', text: 'One notice on the board is not like the others. It is a card.  PIECE 6 / 7 :  "SERVER".' },

    // --- Clues (different for each player) ---
    { type: 'clue', for: 'A', zone: 'canteen', file: 'IMG_20261130_170122.webp', x: 0.62, y: 0.42, r: 0.10,
      label: 'Sticky note', text: 'A sticky note on the table: "Library cabinet = Sheet 1. The Decoder knows."' },
    { type: 'clue', for: 'B', zone: 'f2_side', file: 'IMG_20261130_165126.webp', x: 0.12, y: 0.50, r: 0.10,
      label: 'Notice on the glass', text: 'Notice: "LAB WING GATE - passphrase on Sheet 3. Ask the Decoder."' },
    { type: 'clue', zone: 'f2_right', file: 'IMG_20261130_164755.webp', x: 0.67, y: 0.04, r: 0.08,
      label: 'Lab sign', text: 'DATA SCIENCE LABORATORY - CSE RESEARCH CENTRE.  Logs show strange traffic from this wing at 02:14.' }
  ]
};
