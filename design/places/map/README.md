# Map · The unrolled map

**For approval, 24 December 2026. Nothing is built yet.** [Overview](overview.png) · [Frame index](screens.json)

Part of [Places](../README.md). The Map hangs from a wooden rod, and everything you do is in a leather pack below it. After an adventure you sit at the campfire from [Activity](../activity/README.md) while your route is sent. The 29 frames are 390 × 844 pt with 2× exports. Names, numbers and rewards are illustrative.

An earlier Map restyle, with clouds on top and a green ground sheet, was rejected. This one does not reuse it.

## Flow

| Step | Frames |
| --- | --- |
| **Before an adventure** | [01 Ready to play](review/01.png), [02 The first time](review/02.png), [03 How are you moving?](review/03.png), [04 Finding you](review/04.png) |
| **On an adventure** | [05 Walking](review/05.png), [06 Close your loop](review/06.png), [07 Running](review/07.png), [08 Weak GPS](review/08.png), [09 Paused](review/09.png), [10 Finish?](review/10.png), [11 Goals during an adventure](review/11.png) |
| **When something is in the way** | [12 Recording interrupted](review/12.png), [13 Wayborn closed during a walk](review/13.png), [14 Location is off](review/14.png), [15 Map unavailable](review/15.png), [16 Loop too large](review/16.png), [17 Choose a name](review/17.png), [18 Couldn't save](review/18.png) |
| **Sending your adventure** | [19 Sending](review/19.png), [20 Confirmed](review/20.png), [21 Where the XP came from](review/21.png), [22 Your first places](review/22.png), [23 Saved offline](review/23.png), [24 Sending stopped](review/24.png), [25 The phone's clock](review/25.png), [26 Not accepted](review/26.png) |
| **The unicorn's trip** | [27 Send your unicorn?](review/27.png), [28 On its trip](review/28.png), [29 It's back](review/29.png) |

## How it works

- **Goals during an adventure.** The Goals note hangs under the numbers while you record, pause or have weak GPS. The board then shows one extra line, "This walk counts after you finish." The recording banner takes you back.
- **The pack.** Its height follows what it says. The buckle appears in every step after Play.
- **Small pictures** stand beside a message and never carry it alone.
- **Sending.** The route is drawn in the stars. Gold means sent, blue dashes mean waiting, and grey means not accepted. The fire burns while sending works and is out while the walk waits.
- **The gold drawing is not a percentage.** The app does not know how much has been sent, so the line keeps drawing itself until the server confirms. With Reduce Motion the route stays still and only the words change.
- **Map credits** always sit in one line in the pack.

## Unchanged

The map itself, fog, routes, territory colors and labels, the tab bar, what every button does and the order of the steps stay as they are. The level sign still opens the Frontier standing sheet, which keeps its look.

## Art and sources

[build_map.py](build_map.py) draws the rod, signs, pack, buttons and small pictures into [art](art/). It also cleans the map pictures used behind the frames. The campfire, characters and unicorn are existing art. The frames are on the page "Map 2 · for approval" and in [source](../source/README.md) as `map-a` to `map-e`. The committed Places.fig does not have this page yet.

Device checks and large text have not been done.
