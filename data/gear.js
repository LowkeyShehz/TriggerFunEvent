/*
  GEAR - things players pick up and keep in the inventory bar. Hand-edited (the admin editor does not touch it).

  The server room is sealed until the whole team has worked together:
    1. Case Board decoded (both players' pieces, put together by the Decoder) -> the Server Room appears on the map.
    2. The MASTER KEYCARD, found in the dark D5 store room (Lab Wing, behind CIRCUIT). It can only be found
       with the TORCH from Lab 4.
    3. The 4-digit OVERRIDE for the door. Each player finds two CABLE TAGS (Alpha: tags 1 and 2, Bravo: tags 3 and 4).
       A tag only shows a symbol; the Decoder's Sheet 4 turns symbols into digits. Answer: docs/FACILITATOR.md.

  Fields: id, key (folder/file), x/y/w/h (fractions of the photo), for ('A' / 'B' / '' = both),
  item (inventory id), icon, label, text. needs: { item, text } = cannot be taken without that item.
*/
window.GEAR = [
  { id: 'tag1', item: 'tag1', icon: '◆', for: 'A', key: 'groundfloor_RightWing/IMG_3205.webp', x: 0.06, y: 0.08, w: 0.1, h: 0.32,
    label: 'Cable tag 1 of 4', text: 'A plastic tag is zip-tied to the bundle of loose cables. It is stamped "1 / 4" and a single symbol: ◆. Your Decoder will know what it means (Sheet 4).' },
  { id: 'tag2', item: 'tag2', icon: '▲', for: 'A', key: 'right up corridor/IMG_20261203_163833_00.webp', x: 0.555, y: 0.36, w: 0.06, h: 0.12,
    label: 'Cable tag 2 of 4', text: 'Taped to the cable running along the door frame: a tag stamped "2 / 4" and the symbol ▲.' },
  { id: 'tag3', item: 'tag3', icon: '●', for: 'B', key: 'groundfloor_RightWing/IMG_3218.webp', x: 0.1, y: 0.02, w: 0.26, h: 0.08,
    label: 'Cable tag 3 of 4', text: 'Up on the conduit over the stairs hangs a tag stamped "3 / 4" with the symbol ●.' },
  { id: 'tag4', item: 'tag4', icon: '■', for: 'B', key: 'right up corridor side/lab2/IMG_20261202_154107.webp', x: 0.38, y: 0.26, w: 0.07, h: 0.12,
    label: 'Cable tag 4 of 4', text: 'A cable hangs loose from the lab ceiling. Its tag reads "4 / 4" and shows the symbol ■.' },
  { id: 'torch', item: 'torch', icon: '🔦', key: 'right up corridor side/lab4/IMG_20261202_153935.webp', x: 0.03, y: 0.52, w: 0.12, h: 0.08,
    label: 'Torch', text: 'A heavy torch left on the bench. It still works. Somewhere on campus is dark enough to need it.' },
  { id: 'keycard', item: 'keycard', icon: '💳', key: 'right up corridor side/IMG_d5_store2.webp', x: 0.04, y: 0.4, w: 0.42, h: 0.12,
    needs: { item: 'torch', text: 'It is pitch dark in here. Something might be on the shelves, but you cannot see a thing. You need a light.' },
    label: 'Master keycard', text: 'In the torchlight, wedged under the shelf: the MASTER KEYCARD for the server room. The intruder hid it here. The door still wants a 4-digit override.' }
];
