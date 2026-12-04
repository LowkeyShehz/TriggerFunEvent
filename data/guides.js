/*
  THE MUTED - story guides for Round 1. Hand-edited, like world.js.

  Story: at 02:14 someone started copying the student records out of the college network.
  Every student whose record is taken loses their voice. The Muted still walk the campus in
  their TRIGGER hoodies, but they cannot speak: they point, hold up notes and leave messages.
  The players cannot talk to each other either, so the Decoder carries every message.
  The hooded figure (008) is the intruder: glimpsed in a few photos, waiting in the server room.

  cast:   character id -> name and picture (assets/guides/<id>.png).
  guides: pop up the first time a player reaches a picture (key = folder/file, like flow.js),
          or on a trigger ('caseFail': after N wrong Case Board answers).
          text = shown to both players; A / B = shown only to Alpha / Bravo (overrides text).
  cameos: the hooded figure hidden in the background of a photo. x, y = top-left corner and
          h = height, as fractions of the photo. Clicking it counts a sighting (shown at the end).
  finale: what the hooded figure says on the end screen.
  Never put lock codes or the final message here in plain text.
*/
window.GUIDES = {
  cast: {
    '009': { name: 'Pip',   tag: 'the new kid' },
    '001': { name: 'Scout', tag: 'knows every corridor' },
    '006': { name: 'Tote',  tag: 'carries everyone\'s stuff' },
    '002': { name: 'Page',  tag: 'lives in the library' },
    '004': { name: 'Hum',   tag: 'heard the hum at 02:14' },
    '007': { name: 'Volt',  tag: 'lab assistant' },
    '003': { name: 'Dash',  tag: 'the runner' },
    '005': { name: 'Blip',  tag: 'freezes when nervous' },
    '008': { name: '???',   tag: 'hood up, face hidden' }
  },

  guides: [
    { id: 'pip', who: '009', key: 'oustide/IMG_20261130_170009.webp',
      text: 'Pip holds up a shaky note: "At 02:14 my voice just... went. Others lost theirs too. Someone is copying us out of the system. They left pieces of a message around campus. Find them. And collect the cable tags: the server room will not open without them."' },

    { id: 'scout', who: '001', key: 'groundfloor_RightWing/IMG_20261203_163454_00.webp',
      A: 'Scout points at the standee by the centre pillar, then up the stairs. A note: "Upstairs: books on the left, computers on the right. And check the windows in the right wing." And look up where cables hang loose: the unfinished hall in this wing (boxes and chairs everywhere) has a whole bundle by its door.',
      B: 'Scout points down the right wing. A note: "Find the SEMINAR HALL sign. One notice on that board is not like the others. Upstairs: books on the left."' },

    { id: 'tote', who: '006', key: 'groundfloor_RightWing/IMG_3208.webp',
      A: 'Tote points at the crumpled paper on the window sill and writes: "Not mine. Not anyone\'s. It turned up last night."',
      B: 'Tote shrugs and writes: "Nothing here is meant for you. But tell your Decoder: this window matters to your partner."' },

    { id: 'page', who: '002', key: 'left corridor up 2/IMG_20261202_154705.webp',
      text: 'Page holds up a torn bookmark with "4 _ _ 1" scribbled on it, and taps the library door. "The cabinet code. Your Decoder has the rest (Sheet 1)."' },

    { id: 'volt', who: '007', key: 'groundfloor_RightWing/IMG_3218.webp',
      text: 'Volt draws a battery, a bulb and wires going all the way round in a loop. Then points up the stairs. "The lab wing gate wants the word for this. Sheet 3. And the electronics lab downstairs: both scopes are still showing the signal from that night."' },

    { id: 'hum', who: '004', key: 'right up corridor/IMG_ds_lab.webp',
      text: 'Hum taps the headphones and points at the big screen. A note: "The hum started at 02:14. From this lab... and from the dark store room off the D5 hall. Whatever they left there, you will need light to find it."' },

    { id: 'dash', who: '003', key: 'right_garden/IMG_20261130_163433.webp',
      A: 'Dash, out of breath, points behind the yellow sign: "Someone in a hood pinned something there. Last piece, I think."',
      B: 'Dash points at the yellow sign: "There is a card behind it, but it will not show itself to you. Tell your Decoder: your partner has to look here."' },

    { id: 'blip', who: '005', trigger: 'caseFail', after: 2,
      text: 'Blip freezes, then slowly holds up a note: "Order matters. Piece 1 first, piece 7 last. You only hold some of them: ask your Decoder for the rest."' }
  ],

  cameos: [
    { id: 'hood1', key: 'right up corridor/IMG_20261202_154527.webp', x: 0.515, y: 0.38, h: 0.13 },
    { id: 'hood2', key: 'left corridor up 2/library/IMG_20261202_154854.webp', x: 0.43, y: 0.33, h: 0.17 }
  ],

  finale: { who: '008', text: 'The hooded figure turns from the racks. A note: "You followed the cables. So did I."' }
};
