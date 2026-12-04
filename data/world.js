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
  hintPenaltySeconds: 120,   // time added for each Hint
  revealMinutes: 15,         // with this many minutes (or fewer) left, everything clickable is outlined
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
        'Only your Decoder (the teammate with the paper puzzles) can pass messages between you. ' +
        'The trail ends at the server room, but its door is sealed: your team will need the master keycard and a 4-digit override code.'
    },
    B: {
      hash: '21t5158zt3h',     // access code: BRAVO3
      call: 'BRAVO',
      role: 'Systems Scout',
      briefing:
        'Someone is inside the college network. You are the second pair of eyes on campus. ' +
        'Some evidence tags are visible only to Bravo. Your partner Alpha is searching elsewhere and you ' +
        'cannot speak to them. Only your Decoder (the teammate with the paper puzzles) can relay messages. ' +
        'Locked rooms open with codes the Decoder will solve on paper. ' +
        'The trail ends at the server room, but its door is sealed: your team will need the master keycard and a 4-digit override code.'
    }
  },

  // ---- The 7 pieces. Together they read as one sentence. ----
  piecesTotal: 7,
  caseHash: '25ugzd74qti',     // FOLLOW THE CABLES TO THE SERVER ROOM
  caseHint: 'Put the 7 pieces in order (1 to 7). You and your partner each hold some of them.',

  // ---- Zones (one per photo folder) ----
  // floor: 0 = ground, 1 = first. map = rectangle on the schematic map (viewBox 760 x 420).
  // Folders without a zone here (the lab rooms, d5 etc.) are reached only through links in data/flow.js.
  zones: [
    // Ground floor
    { id: 'outside',       name: 'Main Entrance (Outside)', short: 'Entrance',     floor: 0, folder: 'oustide',                  map: { x: 300, y: 372, w: 160, h: 38 } },
    // The main hall holds both grand staircases (and the right-wing corridor photos). Visiting it opens the first floor on the map.
    { id: 'stairs',        name: 'Main Hall & Right Wing',  short: 'Main Hall',    floor: 0, folder: 'groundfloor_RightWing',    map: { x: 300, y: 290, w: 160, h: 72 } },
    { id: 'left_back',     name: 'Back Left Corridor',      short: 'Back Left',    floor: 0, folder: 'left back',                map: { x: 15,  y: 22,  w: 175, h: 44 } },
    { id: 'center_back',   name: 'Back Courtyard',          short: 'Back',         floor: 0, folder: 'center back',              map: { x: 200, y: 22,  w: 360, h: 44 } },
    { id: 'right_back',    name: 'Back Right Corridor',     short: 'Back Right',   floor: 0, folder: 'right back',               map: { x: 570, y: 22,  w: 175, h: 44 } },
    { id: 'left_garden',   name: 'Left Garden',             short: 'L Garden',     floor: 0, folder: 'left_garden',              map: { x: 195, y: 86,  w: 160, h: 120 } },
    { id: 'right_garden',  name: 'Right Garden',            short: 'R Garden',     floor: 0, folder: 'right_garden',             map: { x: 405, y: 86,  w: 160, h: 120 } },
    { id: 'l_side',        name: 'Left Side Corridor',      short: 'Left Side',    floor: 0, folder: 'left corridor side',       map: { x: 15,  y: 76,  w: 70,  h: 214 } },
    { id: 'l_corridor',    name: 'Left Corridor',           short: 'Left Corridor',floor: 0, folder: 'left corridor',            map: { x: 135, y: 300, w: 155, h: 58 } },
    { id: 'fl_corridor',   name: 'Front Left Corridor',     short: 'Front Left',   floor: 0, folder: 'front_left_corridor',      map: { x: 15,  y: 300, w: 110, h: 58 } },
    { id: 'r_corridor',    name: 'Right Corridor',          short: 'Right Corridor', floor: 0, folder: 'right corridor',         map: { x: 470, y: 300, w: 195, h: 58 } },
    { id: 'fr_side',       name: 'Front Right Side Corridor', short: 'Right Side', floor: 0, folder: 'front_right_side_corridor', map: { x: 675, y: 86, w: 70,  h: 205 } },
    { id: 'ec_lab',        name: 'EC Lab',                  short: 'EC Lab',       floor: 0, folder: 'front_right_side_corridor/ec lab', map: { x: 690, y: 300, w: 60, h: 40 } },
    { id: 'seminar_hall1', name: 'Seminar Hall 1',          short: 'SH1',          floor: 0, folder: 'front_right_side_corridor/seminar_hall1', map: { x: 690, y: 345, w: 60, h: 40 } },

    // First floor (open on the map once the Main Hall has been visited)
    { id: 'canteen',       name: 'Canteen',                 short: 'Canteen',      floor: 1, folder: 'canteen',                  map: { x: 15,  y: 20,  w: 150, h: 80 }, requires: ['stairs'] },
    { id: 'f1_left',       name: 'First Floor · Left Wing', short: 'Left Wing',    floor: 1, folder: 'left corridor up',         map: { x: 15,  y: 110, w: 70,  h: 180 }, requires: ['stairs'] },
    { id: 'f1_front_left', name: 'First Floor · Library Corridor', short: 'Library Corridor', floor: 1, folder: 'left corridor up 2', map: { x: 95, y: 300, w: 250, h: 58 }, requires: ['stairs'] },
    { id: 'library',       name: 'Library',                 short: 'Library',      floor: 1, folder: 'left corridor up 2/library', map: { x: 95, y: 200, w: 130, h: 90 }, requires: ['stairs'],
      lock: { hash: 'xvgrvvev4l', title: 'Library cabinet', hint: 'The librarian locked the cabinet with a 4-digit code. Your Decoder should have Sheet 1.' } },
    { id: 'reference',     name: 'Reference Room',          short: 'Reference',    floor: 1, folder: 'left corridor up 2/reference room', map: { x: 235, y: 200, w: 110, h: 90 }, requires: ['stairs'] },
    { id: 'f1_right',      name: 'First Floor · CSE Corridor', short: 'CSE Corridor', floor: 1, folder: 'right up corridor',     map: { x: 415, y: 300, w: 250, h: 58 }, requires: ['stairs'],
      lock: { hash: '1bkeobtlab', title: 'CSE wing door', hint: 'A 4-digit keypad guards the CSE wing. Your Decoder should have Sheet 2.' } },
    // The lab rooms (lab2, lab3, lab4) are sub-folders reached only from inside the Lab Wing, so they sit behind this lock.
    { id: 'f1_side',       name: 'First Floor · Lab Wing',  short: 'Lab Wing',     floor: 1, folder: 'right up corridor side',   map: { x: 675, y: 86,  w: 70,  h: 205 }, requires: ['stairs'],
      lock: { hash: '26kphl9obhx', title: 'Lab wing gate', hint: 'The gate asks for a one-word passphrase. Your Decoder should have Sheet 3.' } },
    // Labs inside the Lab Wing: they share its gate (inside) and work from the map only after the player has been in (explore).
    { id: 'lab2', name: 'Lab 2', short: 'Lab 2', floor: 1, folder: 'right up corridor side/lab2', map: { x: 395, y: 225, w: 80, h: 65 }, requires: ['stairs'], inside: 'f1_side', explore: true },
    { id: 'lab3', name: 'Lab 3', short: 'Lab 3', floor: 1, folder: 'right up corridor side/lab3', map: { x: 485, y: 225, w: 80, h: 65 }, requires: ['stairs'], inside: 'f1_side', explore: true },
    { id: 'lab4', name: 'Lab 4', short: 'Lab 4', floor: 1, folder: 'right up corridor side/lab4', map: { x: 575, y: 225, w: 90, h: 65 }, requires: ['stairs'], inside: 'f1_side', explore: true },
    { id: 'server_room',   name: 'SERVER ROOM',             short: 'SERVER',       floor: 1, folder: 'server room',              map: { x: 585, y: 150, w: 80,  h: 60 },
      hiddenUntil: 'routeDecoded', final: true,
      hiddenTitle: 'A sealed door',
      hiddenText: 'A heavy door with a dead keycard reader. Cables run under it, but nothing tells you what is inside. Put the 7 message pieces together on the Case Board first: the message will tell you where this leads.',
      // Sealed until the team has the keycard (data/gear.js) and the override from the four cable tags (Decoder Sheet 4).
      lock: { hash: 'wrqinh9b8d', needs: 'keycard', title: 'Server room door',
        noItem: 'A keycard reader blinks red next to the door. Nothing happens without the master keycard. The Muted say the intruder hid it somewhere dark.',
        hint: 'The master keycard turns the reader green. Now it wants a 4-digit override. Alpha holds cable tags 1 and 2, Bravo holds 3 and 4; your Decoder turns the symbols into digits with Sheet 4.' } }
  ],

  start: { zone: 'outside', index: 0 },

  // ---- Hotspots ----
  // NOTE: once data/flow.js has "items" (it does after the first save in admin.html), the game uses those
  // objects and clues instead of the list below. Edit them in the admin editor; this list is only the original seed.
  // type: 'piece'  -> evidence tag (goes to the case board). for: 'A' | 'B' (only that player sees it)
  //       'clue'   -> a note only the listed player(s) can read. for omitted = both players
  // PROVISIONAL positions: check them with ?dev=1 and nudge x/y if needed.
  hotspots: [

    // Doors between pictures are drawn in the admin editor (admin.html) and saved in data/flow.js.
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
