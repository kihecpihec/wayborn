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

## How it works

- **Symbols.** Gold is the main one, cream the others. None has a word. Each keeps its old words for a screen reader.
- **Your character talks.** One bubble at a time. Large words mean a question, or something that stopped the adventure. The unicorn speaks for itself.
- **Goals** is the village's notice board. It stays during an adventure, and the board then says "This walk counts after you finish."
- **Paused.** Evening falls, a tent stands beside you and the time you have been paused runs in the bubble.
- **The line** from start to flag shows when an adventure began and ended, how long you moved and where you rested. Below it are the distance, the average pace or speed, and the cells you captured.
- **Cells everywhere.** Ground is counted in cells, never in m² or ha.
- **Sending.** The route in the stars keeps drawing itself. It is not a percentage, because the app does not know how much is sent.

## History

Two earlier restyles were not approved: clouds with a green ground sheet, and brown leather panels. Three open styles followed, and Ismar chose the first: "I like A the most, the goals should stay as they are in A."

## Art and sources

[build_open.py](build_open.py) draws the symbols, boxes and bubbles into [open-art](open-art/). It takes a tent, an hourglass and the map pictures from [art](art/), which [build_map.py](build_map.py) made for the rejected version. The frames are on the page "Map 4 · for approval". The committed Places.fig does not have this page yet.
