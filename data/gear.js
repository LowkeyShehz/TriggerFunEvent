/*
  GEAR - things players pick up and keep in the inventory bar. Hand-edited (the admin editor does not touch it).

  The server room is sealed until the whole team has worked together:
    1. Case Board decoded (both players' pieces, put together by the Decoder) -> the Server Room appears on the map.
    2. The MASTER KEYCARD, found in the dark D5 store room (Lab Wing, behind CIRCUIT). It can only be found
       with the TORCH, locked in the electronics lab bench cupboard. Its code comes from the scope puzzle:
       Alpha reads CH1, Bravo reads CH2, the Decoder combines them on Sheet 5.
    3. The 4-digit OVERRIDE for the door. Each player finds two CABLE TAGS (Alpha: tags 1 and 2, Bravo: tags 3 and 4).
       A tag only shows a symbol; the Decoder's Sheet 4 turns symbols into digits. Answer: docs/FACILITATOR.md.

  Fields: id, key (folder/file), x/y/w/h (fractions of the photo), for ('A' / 'B' / '' = both),
  item (inventory id), icon, label, text, img (picture shown in the window). type: 'clue' = a note, not an inventory item.
  needs: { item, text } = cannot be taken without that item. lock: { hash, title, hint } = asks for a code first.
*/
window.GEAR = [
  { id: 'tag1', item: 'tag1', icon: '◆', for: 'A', key: 'groundfloor_RightWing/IMG_3205.webp', x: 0.05, y: 0.0, w: 0.11, h: 0.54,
    label: 'Cable tag 1 of 4', text: 'Among the loose cables hanging by the door, a plastic tag is zip-tied to the bundle. It is stamped "1 / 4" and a single symbol: ◆. Your Decoder will know what it means (Sheet 4).' },
  { id: 'tag2', item: 'tag2', icon: '▲', for: 'A', key: 'right up corridor side/lab3/IMG_20261202_154004.webp', x: 0.4, y: 0.435, w: 0.065, h: 0.065,
    label: 'Cable tag 2 of 4', text: 'The network rack on the far wall hangs open, cables spilling out. One of them carries a tag stamped "2 / 4" and the symbol ▲.' },
  { id: 'tag3', item: 'tag3', icon: '●', for: 'B', key: 'left corridor/IMG_20261203_122412_01.webp', x: 0.288, y: 0.54, w: 0.042, h: 0.06,
    label: 'Cable tag 3 of 4', text: 'Through the square hole above the counter a cable has been pushed through from the office behind. A tag is tied to its end: "3 / 4" and the symbol ●.' },
  { id: 'tag4', item: 'tag4', icon: '■', for: 'B', key: 'right up corridor side/lab2/IMG_20261202_154107.webp', x: 0.38, y: 0.26, w: 0.07, h: 0.12,
    label: 'Cable tag 4 of 4', text: 'A cable hangs loose from the lab ceiling. Its tag reads "4 / 4" and shows the symbol ■.' },
  // The scope puzzle (electronics lab, Main Hall right wing). Alpha sees CH1 (DATA), Bravo sees CH2 (STROBE).
  // The Decoder lines them up on Sheet 5: pulse counts of the windows where STROBE is high -> 4-digit code for the bench cupboard.
  { id: 'scope1', type: 'clue', for: 'A', key: 'groundfloor_RightWing/IMG_3213.webp', x: 0.525, y: 0.575, w: 0.135, h: 0.085, img: 'assets/puzzles/scope_ch1.svg',
    label: 'Oscilloscope, channel 1', text: 'The digital scope is still on, frozen on the last signal it caught. Only CH1 (DATA) is connected on this one. Count the pulses in each numbered window (a flat window is 0) and tell your Decoder (Sheet 5).' },
  { id: 'scope2', type: 'clue', for: 'B', key: 'groundfloor_RightWing/IMG_3213.webp', x: 0.53, y: 0.675, w: 0.135, h: 0.08, img: 'assets/puzzles/scope_ch2.svg',
    label: 'Oscilloscope, channel 2', text: 'The old analog scope underneath shows CH2 (STROBE) only. Tell your Decoder which numbered windows are HIGH (Sheet 5).' },
  { id: 'torch', item: 'torch', icon: '🔦', key: 'groundfloor_RightWing/IMG_3213.webp', x: 0.21, y: 0.8, w: 0.38, h: 0.14,
    lock: { hash: '2frlr13cue6', title: 'Bench cupboard', hint: 'A 4-digit combination lock on the cupboard under the bench. The code is hidden in the two scope traces above it: your Decoder has Sheet 5.' },
    label: 'Torch', text: 'Inside the cupboard, behind a tangle of probe leads: a heavy torch. It still works. Somewhere on campus is dark enough to need it.' },
  { id: 'keycard', item: 'keycard', icon: '💳', key: 'right up corridor side/IMG_20261204_190344_00.webp', x: 0.2, y: 0.7, w: 0.46, h: 0.26,
    needs: { item: 'torch', text: 'It is pitch dark in here. Something might be on the shelves, but you cannot see a thing. You need a light.' },
    label: 'Master keycard', text: 'In the torchlight, wedged under the shelf: the MASTER KEYCARD for the server room. The intruder hid it here. The door still wants a 4-digit override.' }
];
