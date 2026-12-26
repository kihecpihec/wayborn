# Profile · Your camp

**Changed on 26 December 2026** by [the wardrobe](../wardrobe/README.md): the top and the boxes of the camp (01 to 08, 25, 28), Customize (16 to 20) and Collection (21). Those frames show the earlier design.

**Approved by Ismar on 23 December 2026. [Built](../../../docs/places-implementation.md#profile), with the differences listed there.** [Overview](overview.png) · [Your camp everywhere](review/M01.png) · [Frame index](screens.json)

Part of [Places](../README.md). Profile is the player's camp: their tent, their character, their unicorn and a shelf with what they earned. The pages behind it are parts of the same camp. The 27 frames are 390 × 844 pt with 2× exports. Names and numbers are illustrative.

## Flow

| Step | Frames |
| --- | --- |
| **Your camp.** Name, coins, guild, league, specialty, level and totals, as today. | [01 Your camp](review/01.png), [02 First day](review/02.png), [03 Unicorn on a trip](review/03.png), [04 Another backdrop](review/04.png), [07 During an adventure](review/07.png), [08 Large text](review/08.png), [25 Silver without a guild](review/25.png) |
| **Without a connection.** | [05 Waiting to sync](review/05.png), [06 Waiting for a connection](review/06.png), [12 No saved progress](review/12.png), [20 Appearance not saved](review/20.png) |
| **The trail: your level.** You stand between two signposts, as far along as your XP. The roadmap is the road ahead. | [09 Level](review/09.png), [10 Reward roadmap](review/10.png), [11 Level 20 reward](review/11.png) |
| **The notebook and the cabinet.** Records are written in a field notebook. Each achievement has its own spot in the cabinet, a shadow until it is unlocked. | [13 Records](review/13.png), [14 Achievements](review/14.png), [15 First achievements](review/15.png) |
| **Inside the tent: Customize.** A mirror for appearance, a clothes rail for equipment, and the camp itself for backdrops. | [16 Appearance](review/16.png), [17 Equipment](review/17.png), [18 Backdrops](review/18.png), [19 Locked backdrop](review/19.png) |
| **The chest and the shelf: Collection.** | [21 Equipment](review/21.png), [22 Honors](review/22.png) |
| **The meadow, and plain pages.** Settings has no scene, only the camp's colors. | [23 Unicorn](review/23.png), [26 Name your unicorn](review/26.png), [27 Name not allowed](review/27.png), [24 Settings](review/24.png) |

## How the camp works

- **Backdrop.** The camp stands in the backdrop the player equipped, all six of them. The tent, shelf and rug never change, so it is always recognisably theirs.
- **Level trail.** The character's place between the signposts is the share of XP toward the next level, the same share as the bar.
- **Unicorn.** It stands in the camp while it is with the player. Its label opens the unicorn page. The label and the unicorn are one tap target.
- **Guild, league and specialty** open the same pages as today and don't depend on each other. A Silver player without a guild sees "No guild", "Silver" and "Walker". League is left out until the player has one, and "No guild" opens the Guild tab.
- **Waiting to sync.** The dashed end on the bar and "≈ +120 XP" are an estimate. They never count toward the level.
- **Clothes rail and chest** show pieces the player owns. The full list is always in the controls below.
- **Large text** stacks the guild, league and specialty and lets the page scroll. Nothing is cut off.
- **Motion** is on the [camp board](review/M01.png). Reduce Motion keeps everything still.

## Decided

1. **The shelf shows the four newest honors.** An honor here is a mastery emblem or the Trial crest. The player doesn't pick or arrange them.
2. **Everyone can see the shelf.** There is no setting. [Activity](../activity/README.md) has the visits. A player without honors has no shelf for visitors. Achievements and dates stay private. Ismar later opened titles and frames, too: the title waits for a new position, and the frame stands only around small portraits ([open profiles](../../../docs/decisions/next.md#23-december-2026--open-profiles)).
3. **The unicorn leaves the camp while it is on a trip.** A rainbow trail and "On a trip · 18 min" take its place. Only the owner sees this. Visitors always see the unicorn, because nobody else may know that a pet is out.
4. **Each player names their unicorn.** The pencil beside its name opens frame 26. Until then it is called Unicorn. A name has up to 16 letters, numbers and spaces, can be changed as often as the player likes, and doesn't have to be unique. The words that are blocked in usernames are blocked here too, because visitors see the name. The lock screen alert keeps saying "Your unicorn is back", because alerts never show names.

## Shop on the Profile

Ismar asked on 24 December 2026 to open the Shop directly from the Profile, and approved this frame the same day. In [frame 28](review/28.png), Shop stands beside Customize, so the page still fits without scrolling. At large text the two buttons stack. The Shop rows in Customize and Collection are gone, because the Profile is one step back from both. Items that link to their own spot in the Shop stay.

## Pick what is on your shelf

Ismar asked on 24 December 2026 that players pick what their shelf shows: crests, emblems, achievements and the league badges of past seasons. He approved these frames the same day. They replace "The player doesn't pick or arrange them" above, frame 22 and the page Crests and emblems.

| Frame | What it shows |
| --- | --- |
| [29 Your shelf](review/29.png) | Opens from the shelf in the camp and from Honors. Tap a spot, then what goes in it. |
| [30 Something else in a spot](review/30.png) | A league badge says its season. Save and Reset wake up after a change. |
| [31 Your shelf in the camp](review/31.png) | The player and everyone who visits see the same shelf. |
| [32 Just started](review/32.png) | Spots may stay empty. |
| [33 Not saved](review/33.png) | The choice stays on the screen. |
| [34 Honors](review/34.png) | "Your shelf" replaces the page "Crests and emblems". |

- Only earned things can be chosen, each one once. Until a player chooses, the shelf shows their honors as it does today.
- An achievement or a past league badge stays private until its owner puts it on the shelf. Dates are never shown.
- A season's badge is the highest league the player reached in it. Badges come from finished seasons, so the first ones arrive when Season 1 ends. The seasons and names in these frames are examples.
- Source: [profile-f.jsx](../source/profile-f.jsx).

## Unchanged

Levels, rewards, achievements, prices and unlocks stay as they are. These screens keep their layout and only take the colors of their part of the camp:

| Part | Screens |
| --- | --- |
| Tent | [Hair](../../journeys/review/P02.png), [Face](../../journeys/review/P03.png), [Headwear](../../journeys/review/P12.png), [Packs](../../journeys/review/P13.png), [Colors and entrance](../../journeys/review/51.png), [Choose a pet](../../pets/review/02.png) |
| Chest and shelf | [Titles](../../journeys/review/P04.png), [Frames](../../journeys/review/P05.png), [Mastery gear](../../journeys/review/P10.png), [More equipment](../../journeys/review/P11.png) |
| Trail | [Past rewards](../../journeys/review/32.png), [Level up](../../journeys/review/30.png) |
| Meadow | [New pet](../../pets/review/01.png), [Before level 5](../../pets/review/05.png), [It grew](../../pets/review/T12.png) |
| Plain, as in frame 24 | [Account](../../journeys/review/38.png), [Specialization](../../journeys/review/K02.png) and every other settings page |

Shop and Coins follow with the market stall. Friends, Inbox and other players' camps are in [Activity](../activity/README.md).

## Art and sources

[build_profile.py](build_profile.py) draws the new scenery into [art](art/). The backdrops, character, unicorn, outfits, honors and activity icons are existing art. Four trophies are new and small: a milestone for Ten kilometres, a stopwatch for First run, a wheel for First ride and a map for Cartographer. The other eight use the art the app has.

Text on the camp's colors has a contrast of at least 4.5 to 1. Large titles over a scene have at least 3 to 1. Device checks have not been done.
