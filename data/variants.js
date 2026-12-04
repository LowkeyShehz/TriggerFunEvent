/*
  VERSIONS - three versions of the same round, so neighbouring teams cannot copy each other's codes.
  Hand-edited. A team's version is chosen by the access codes its players log in with; the Decoder gets the
  paper pack with the same number (docs/decoder_sheets.html prints all three). The game header shows "PACK n".

  Each version overrides: the player access codes, the 7 piece words (and so the Case Board message),
  the lock codes (zone id -> hash), the bench cupboard code, the scope pictures and the guide texts that
  give part of an answer (A / B = what Alpha / Bravo sees). Everything else (places, objects, story) is the same.
  All answers are hashes (node tools/hash.js "ANSWER"); plain answers are in docs/FACILITATOR.md only.
*/
window.VARIANTS = [
  { id: 1,
    players: { A: 'k45ix0ef21', B: '21t5158zt3h' },
    words: ['FOLLOW', 'THE', 'CABLES', 'TO', 'THE', 'SERVER', 'ROOM'], caseHash: '25ugzd74qti',
    locks: { library: 'xvgrvvev4l', f1_right: '1bkeobtlab', f1_side: '26kphl9obhx', server_room: 'wrqinh9b8d' },
    objLocks: { torch: '2frlr13cue6' },
    imgs: { scope1: 'assets/puzzles/scope_ch1.svg', scope2: 'assets/puzzles/scope_ch2.svg' },
    guides: {
      page: { A: "Page holds up a torn bookmark with \"4 _ _ 1\" scribbled on it, and taps the library door. \"Part of the cabinet code. Your partner saw another part. Your Decoder has the rest (Sheet 1).\"", B: "Page holds up a torn bookmark with \"_ _ 7 _\" scribbled on it, and taps the library door. \"Part of the cabinet code. Your partner saw another part. Your Decoder has the rest (Sheet 1).\"" },
      scout: { A: "Scout points at the standee by the centre pillar, then up the stairs. A note: \"Upstairs: books on the left, computers on the right. And check the windows in the right wing.\" And look up where cables hang loose: the unfinished hall in this wing (boxes and chairs everywhere) has a whole bundle by its door. On the back, scribbled in a hurry: \"CSE door: G C _ _\". Your partner got the other half; your Decoder has the letter key (Sheet 2).", B: "Scout points down the right wing. A note: \"Find the SEMINAR HALL sign. One notice on that board is not like the others. Upstairs: books on the left.\" On the back, scribbled in a hurry: \"CSE door: _ _ A I\". Your partner got the other half; your Decoder has the letter key (Sheet 2)." },
      volt: 'Volt draws a battery, a bulb and wires going all the way round in a loop. Then points up the stairs. "The lab wing gate wants the word for this. Sheet 3. And the electronics lab downstairs: both scopes are still showing the signal from that night."'
    } },
  { id: 2,
    players: { A: 'adayukzag3', B: '13f6rk205uc' },
    words: ['TRACE', 'THE', 'WIRES', 'INTO', 'THE', 'SERVER', 'ROOM'], caseHash: '205izxs0jn3',
    locks: { library: '177zt2adhi8', f1_right: '1r7s353c0ho', f1_side: 'mhpooz1cgz', server_room: '2730uxrz1w7' },
    objLocks: { torch: '1uq3n6xr870' },
    imgs: { scope1: 'assets/puzzles/scope_ch1_v2.svg', scope2: 'assets/puzzles/scope_ch2_v2.svg' },
    guides: {
      page: { A: "Page holds up a torn bookmark with \"_ 3 _ 4\" scribbled on it, and taps the library door. \"Part of the cabinet code. Your partner saw another part. Your Decoder has the rest (Sheet 1).\"", B: "Page holds up a torn bookmark with \"8 _ _ _\" scribbled on it, and taps the library door. \"Part of the cabinet code. Your partner saw another part. Your Decoder has the rest (Sheet 1).\"" },
      scout: { A: "Scout points at the standee by the centre pillar, then up the stairs. A note: \"Upstairs: books on the left, computers on the right. And check the windows in the right wing.\" And look up where cables hang loose: the unfinished hall in this wing (boxes and chairs everywhere) has a whole bundle by its door. On the back, scribbled in a hurry: \"CSE door: B H _ _\". Your partner got the other half; your Decoder has the letter key (Sheet 2).", B: "Scout points down the right wing. A note: \"Find the SEMINAR HALL sign. One notice on that board is not like the others. Upstairs: books on the left.\" On the back, scribbled in a hurry: \"CSE door: _ _ F J\". Your partner got the other half; your Decoder has the letter key (Sheet 2)." },
      volt: 'Volt draws an aerial with wavy lines spreading out of it. Then points up the stairs. "The lab wing gate wants the word for this. Sheet 3. And the electronics lab downstairs: both scopes are still showing the signal from that night."'
    } },
  { id: 3,
    players: { A: '96w9uza4jj', B: '1q5ghylh4hv' },
    words: ['THE', 'DATA', 'LEAKS', 'FROM', 'THE', 'SERVER', 'ROOM'], caseHash: '7jql3prv5u',
    locks: { library: '21s3gqo8jjj', f1_right: '76awl0k808', f1_side: '1ixhm5f5h0z', server_room: 'ptau01frw1' },
    objLocks: { torch: 'k6i6zm1pew' },
    imgs: { scope1: 'assets/puzzles/scope_ch1_v3.svg', scope2: 'assets/puzzles/scope_ch2_v3.svg' },
    guides: {
      page: { A: "Page holds up a torn bookmark with \"6 1 _ _\" scribbled on it, and taps the library door. \"Part of the cabinet code. Your partner saw another part. Your Decoder has the rest (Sheet 1).\"", B: "Page holds up a torn bookmark with \"_ _ _ 3\" scribbled on it, and taps the library door. \"Part of the cabinet code. Your partner saw another part. Your Decoder has the rest (Sheet 1).\"" },
      scout: { A: "Scout points at the standee by the centre pillar, then up the stairs. A note: \"Upstairs: books on the left, computers on the right. And check the windows in the right wing.\" And look up where cables hang loose: the unfinished hall in this wing (boxes and chairs everywhere) has a whole bundle by its door. On the back, scribbled in a hurry: \"CSE door: E J _ _\". Your partner got the other half; your Decoder has the letter key (Sheet 2).", B: "Scout points down the right wing. A note: \"Find the SEMINAR HALL sign. One notice on that board is not like the others. Upstairs: books on the left.\" On the back, scribbled in a hurry: \"CSE door: _ _ D H\". Your partner got the other half; your Decoder has the letter key (Sheet 2)." },
      volt: 'Volt draws a battery with a big arrow pushing out of its + end, and writes "the PUSH". Then points up the stairs. "The lab wing gate wants the word for this. Sheet 3. And the electronics lab downstairs: both scopes are still showing the signal from that night."'
    } }
];
