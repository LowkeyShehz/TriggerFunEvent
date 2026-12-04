# TRIGGER Round 1 — Facilitator sheet (KEEP PRIVATE)

## Access codes
| Player | Code |
|---|---|
| Alpha (Field Analyst) | ALPHA7 |
| Bravo (Systems Scout) | BRAVO3 |

## Locks (answers come from the Decoder's paper sheets)
| Lock | Where (folder) | Answer | Paper sheet |
|---|---|---|---|
| Library cabinet | First floor, Library (`left corridor up 2/library`) | 4271 | Sheet 1 (to design) |
| CSE wing door | First floor, CSE corridor incl. the Data Science lab (`right up corridor`) | 7319 | Sheet 2 (to design) |
| Lab wing gate | First floor, Lab wing incl. Lab 2/3/4 and D5 (`right up corridor side`) | CIRCUIT | Sheet 3 (to design) |

A door that leads into a locked area asks for the code; so does clicking that area on the map.
First-floor areas open on the map once the player has been in the Main Hall (it has the staircases). Every
player walks through the Main Hall at the start, so in practice the first floor is open from the beginning.

## The 7 pieces
(Placed in admin.html, saved in data/flow.js. Positions as of 3 Dec 2026.)
| # | Word | Holder | Area | What to click |
|---|---|---|---|---|
| 1 | FOLLOW | Alpha | Canteen (map, first-floor tab) | Black pouch on the table |
| 2 | THE | Bravo | Library, aisle between the glass cabinets (**locked: 4271**) | Paper between the books, top right shelf |
| 3 | CABLES | Alpha | Main Hall, first picture after the entrance | Tag on the standee banner left of the centre pillar |
| 4 | TO | Bravo | Data Science lab (CSE, **locked: 7319**). Only linked from the Lab wing, so also needs **CIRCUIT** | Paper under the keyboard on the front desk |
| 5 | THE | Alpha | CSE corridor, first picture (**locked: 7319**) | Card on the red fire hose reel |
| 6 | SERVER | Bravo | Main Hall / right wing corridor with the SEMINAR HALL sign | Notice board on the right wall |
| 7 | ROOM | Alpha | Right Garden | Yellow warning sign |

Clues:
- Alpha, Canteen: sticky note "Library cabinet = Sheet 1."
- Bravo, Main Hall right wing, foot of the back staircase: note on the wooden cupboard, "Lab wing gate = Sheet 3."
- Both, Data Science lab (CSE, locked): the big screen says DATA SCIENCE LABORATORY - CSE RESEARCH CENTRE, strange traffic at 02:14.

The Lab wing (CIRCUIT) holds no pieces itself, but it is the only way into the Data Science lab, so Bravo needs all three codes. Alpha needs only 7319.

Final message: **FOLLOW THE CABLES TO THE SERVER ROOM**. Entering it on the Case Board adds the Server Room to the map (first-floor tab). Players walk the two server-room photos (folder `server room`); the round ends with a completion token (time + role) to show you.

## Scoring ideas
Time shown on the end screen includes +60s per Scan used. Tokens look like `TRG-A-1234-XXXX` (role, mm ss, check code).

## Reset a PC
Open `index.html?reset=1`.

## Story guides: the Muted (data/guides.js)
At 02:14 someone started copying student records; students whose data was taken lost their voice.
Nine doodled students (assets/guides) pop up once, the first time a player reaches certain spots, and their
notes are kept in the player's Notes panel. Edit texts and spots in `data/guides.js`.

| Guide | Where | Gives |
|---|---|---|
| Pip | Start (outside) | The premise |
| Scout | Main Hall | Alpha: standee + upstairs layout; Bravo: notice board by SEMINAR HALL |
| Tote | Canteen interior | Points Alpha at the pouch; tells Bravo to pass it on |
| Page | Library corridor door | Bookmark "4 _ _ 1" (cross-check for Sheet 1) |
| Volt | Back staircase | A loop circuit drawing (hint for CIRCUIT, Sheet 3) |
| Hum | Data Science lab | Sets up the 02:14 screen clue |
| Dash | Right Garden yellow sign | Alpha: the last piece is here; Bravo: tell your partner |
| Blip | Case Board, after 2 wrong answers | "Order matters, 1 to 7" |
| The hooded figure | Faint in the CSE corridor (far right wall) and at the end of the library aisle; end screen | The intruder: "You followed the cables. So did I." End screen shows hood sightings (x / 2). |
