# Map · Just the symbols

**Approved 24 December 2026, [built](../../../docs/places-implementation.md#map).** [Frame index](screens.json)

Part of [Places](../README.md). The Map fills the screen. Nothing on it is a panel: only pixel symbols, small navy boxes and your own character, who says what is going on. After an adventure you sit at the campfire from [Activity](../activity/README.md). Names, numbers and rewards are illustrative.

| Sheet | Frames |
| --- | --- |
| [Before an adventure](review/4a-before.png) | 01 to 04 |
| [On an adventure](review/4b-adventure.png) | 05 to 10. 11, Goals, is the [approved board](../goals/README.md) with one line more. |
| [When something is in the way](review/4c-problems.png) | 12 to 18 |
| [Sending an adventure](review/4d-sending.png) | 19 to 22 |
| [When it can't be sent yet](review/4e-waiting.png) | 23 to 26 |
| [The same adventure in Activity](review/4f-activity.png) | 27, 28 |
| [The unicorn's trip](review/4g-unicorn.png) | 29 to 31 |
| [Continuing an interrupted adventure](review/4h-continue.png) | 32 to 35, in place of 12 and 13 |
| [You know it's yours](review/4i-capture.png) | 36 to 40 |
| [Your own color](review/4j-colour.png) | 41 to 43. 41 is in the [tent](../profile/README.md). |

## How it works

- **Symbols.** Gold is the main one, cream the others. None has a word. Each keeps its old words for a screen reader.
- **Your character talks.** One bubble at a time. Large words mean a question, or something that stopped the adventure. The unicorn speaks for itself.
- **Goals** is the village's notice board. It stays during an adventure, and the board then says "This walk counts after you finish."
- **Paused.** Evening falls, a tent stands beside you and the time you have been paused runs in the bubble.
- **Interrupted.** Play goes on with the same adventure, the tick saves it and the red trash can throws it away, after your character has asked. Three hours after the last recorded reading only the tick and the trash can are left.
- **Captured.** When a loop closes, its ground fills with your color, a flag is planted there and your character says how many cells it brought. The flag at the top counts the cells of the whole adventure. It is pending until you finish, and that is said in words, not drawn.
- **Colors.** A flag in Customize sets the color of your ground for everyone who sees it. Without a choice yours is green and everyone else's red.
- **The line** from start to flag shows when an adventure began and ended, how long you moved and where you rested. Below it are the distance, the average pace or speed, and the cells you captured.
- **Cells everywhere.** Ground is counted in cells, never in m² or ha.
- **Sending.** The route in the stars keeps drawing itself. It is not a percentage, because the app does not know how much is sent.

## History

Two earlier restyles were not approved: clouds with a green ground sheet, and brown leather panels. Three open styles followed, and Ismar chose the first: "I like A the most, the goals should stay as they are in A."

Frames 32 to 35 came on 25 December 2026, because an interrupted adventure seemed to offer only Discard. Ismar chose symbols without names, asked for the trash can and its question, and agreed to the three hours. Frame 33 was agreed in words and drawn afterwards.

Frames 36 to 43 were drawn on 26 December 2026, because Ismar walked around an area and only knew after finishing what was captured. Approved the same day: "i agree with all your choices".

## Art and sources

[build_open.py](build_open.py) draws the symbols, boxes and bubbles into [open-art](open-art/). It takes a tent, an hourglass and the map pictures from [art](art/), which [build_map.py](build_map.py) made for the rejected version. The frames are on the page "Map 4 · for approval". The committed Places.fig does not have this page yet. [build_continue.py](build_continue.py) draws 32 to 35 from the same art. [build_capture.py](build_capture.py) draws 36 to 43. Neither set is in a design file.
