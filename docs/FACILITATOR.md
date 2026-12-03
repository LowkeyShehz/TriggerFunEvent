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
