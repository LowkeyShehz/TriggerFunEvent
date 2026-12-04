/*
  HINTS - what the Hint button tells a player (costs WORLD.hintPenaltySeconds, counted on the end screen).
  Hand-edited. Each player's list is in the order they should do things; the Hint button shows the first
  target that is not done yet. Hints never give codes: they point at a place and say which Sheet the
  Decoder needs.

  target:  'piece:N'        piece N picked up
           'gear:ID'        an object from data/gear.js picked up (tag1..tag4, torch, keycard, scope1, scope2)
           'note:KEY'       the note (clue) on that picture read
           'step:case'      Case Board solved
           'step:server'    round finished
*/
window.HINTS = {
  A: [
    { target: 'piece:3', text: 'Piece 3 is in the Main Hall, right after the entrance. Look at the standee banner beside the centre pillar.' },
    { target: 'gear:tag1', text: 'Cable tag 1: in the right wing there is an unfinished hall full of boxes and chairs. A bundle of loose cables hangs just inside its door, top left.' },
    { target: 'piece:1', text: 'Piece 1: further down the right wing, at an open window. Look at the crumpled paper on the window sill.' },
    { target: 'note:groundfloor_RightWing/IMG_3208.webp', text: 'There is a note at the same right-wing window: look at the window latch, just above the sill.' },
    { target: 'piece:7', text: 'Piece 7 is outside, in the Right Garden. Look at the yellow warning sign.' },
    { target: 'piece:5', text: 'Piece 5: use the Map to go to the Left Side Corridor and walk into the classroom at the end. Check the front desk.' },
    { target: 'gear:scope1', text: 'The electronics lab is in the right wing (two oscilloscopes on the bench). Click the TOP scope and tell your Decoder how many pulses are in each numbered window.' },
    { target: 'gear:torch', text: 'The torch is locked in the cupboard under the bench in the electronics lab. Your Decoder works out the code from both scopes (Sheet 5).' },
    { target: 'gear:tag2', text: 'Cable tag 2: inside the Lab Wing on the first floor (gate word from your Decoder, Sheet 3), go into Lab 3. Look at the open network rack on the far wall.' },
    { target: 'gear:keycard', text: 'The master keycard: in the Lab Wing, walk to the D5 hall and through the door into the dark store room. Bring the torch and check the bottom shelf.' },
    { target: 'step:case', text: 'Tell your Decoder all your words. They will give you the full message to type on the Case Board.' },
    { target: 'step:server', text: 'Go to the Server Room (the doorway in the Lab Wing, or the Map). Use the keycard, then the 4-digit override your Decoder builds from all four cable tags (Sheet 4).' }
  ],
  B: [
    { target: 'piece:6', text: 'Piece 6: in the right wing, find the SEMINAR HALL sign. Check the notice board on the right wall.' },
    { target: 'note:groundfloor_RightWing/IMG_3218.webp', text: 'There is a note at the back staircase at the end of the right wing: look at the wooden cupboard.' },
    { target: 'gear:tag3', text: 'Cable tag 3: use the Map to go to the Left Corridor and walk to the end. Look at the square hole in the wall above the counter on the left.' },
    { target: 'gear:scope2', text: 'The electronics lab is in the right wing (two oscilloscopes on the bench). Click the LOWER scope and tell your Decoder which numbered windows are HIGH.' },
    { target: 'gear:torch', text: 'The torch is locked in the cupboard under the bench in the electronics lab. Your Decoder works out the code from both scopes (Sheet 5).' },
    { target: 'piece:2', text: 'Piece 2 is in the Library on the first floor (cabinet code from your Decoder, Sheet 1). Walk down the aisle between the glass cabinets and check the top shelf.' },
    { target: 'gear:tag4', text: 'Cable tag 4: inside the Lab Wing (gate word from your Decoder, Sheet 3), go into Lab 2 and look up at the cable hanging from the ceiling.' },
    { target: 'piece:4', text: 'Piece 4 is in the Data Science lab. Get there through the Lab Wing (CSE door code from your Decoder, Sheet 2) and look under the keyboard on the front desk.' },
    { target: 'note:right up corridor/IMG_ds_lab.webp', text: 'In the Data Science lab, read what the big screen says.' },
    { target: 'gear:keycard', text: 'The master keycard: in the Lab Wing, walk to the D5 hall and through the door into the dark store room. Bring the torch and check the bottom shelf.' },
    { target: 'step:case', text: 'Tell your Decoder all your words. They will give you the full message to type on the Case Board.' },
    { target: 'step:server', text: 'Go to the Server Room (the doorway in the Lab Wing, or the Map). Use the keycard, then the 4-digit override your Decoder builds from all four cable tags (Sheet 4).' }
  ]
};
