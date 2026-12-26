# Goals · The village notice board

**Approved by Ismar on 23 December 2026 and [built the same day](../../../docs/places-implementation.md#goals).** [Overview](overview.png) · [Notes and collecting](review/M01.png) · [Frame index](screens.json)

**Approved on 25 December 2026 and [built](../../../docs/places-implementation.md#goals):** [the weekly goal apart from the daily ones](week/README.md), side by side on the board. It replaces the order, the two columns and the stubs described below, which are frames 01 to 11.

Part of [Places](../README.md), where every tab is a place in the Wayborn world. Today's goals hang on a village notice board, Mastery is a signpost at a crossroads, and the Trial crest stands in a cave. The 24 frames are 390 × 844 pt with 2× exports. Numbers are illustrative.

## Flow

| Step | Frames |
| --- | --- |
| **See today's goals.** Three daily goals, one weekly goal and the pinned objective each have a note. | [01 Today](review/01.png), [02 First day](review/02.png), [05 Today is done](review/05.png), [09 During an adventure](review/09.png), [11 Large text](review/11.png) |
| **Collect.** A finished note turns gold, comes loose and moves to the top. | [03 One ready](review/03.png), [04 Several ready](review/04.png), [10 Couldn't collect](review/10.png), [15 Collected](review/15.png), [16 With a new level](review/16.png) |
| **Open a note.** The board close up, with the note filling the screen. | [12 Daily](review/12.png), [13 Weekly](review/13.png), [14 Complete](review/14.png), [17 Ended](review/17.png) |
| **Without a connection.** | [06 Waiting to sync](review/06.png), [07 Offline](review/07.png), [08 Can't load](review/08.png) |
| **Look back.** | [18 Completed goals](review/18.png), [19 Nothing yet](review/19.png) |
| **Mastery and Trials.** | [20 Mastery](review/20.png), [21 First mastery](review/21.png), [22 Loopkeeper](review/22.png), [23 Triple compass](review/23.png), [24 Crest earned](review/24.png) |

## How the board works

- **Order.** Ready notes come first, each as a wide strip with its own Collect button, oldest deadline on top. Then the daily goals, the weekly goal and the pinned objective.
- **Two columns.** With an odd number of notes left over, the pinned objective becomes a wide strip. With nothing pinned, the weekly goal does.
- **Paper colors.** Distance is cream, places blue, loops mint, days peach and the pinned objective lavender. Ready is gold and ended is gray.
- **Collected goals** stay as torn stubs until their window ends.
- **Waiting to sync.** Places not yet confirmed are a dashed end on the bar and "+3 to sync". They never count as progress.
- **Loading** shows the same board with blank notes, so nothing jumps when the goals arrive.
- **Long boards** scroll. The title and section switch stay in place.
- **Large text** uses one column. Notes grow with their text and nothing is cut off.
- **Motion** is on the [motion board](review/M01.png). Coins appear only after the server confirms. Reduce Motion cross-fades every step.

## Approved changes

1. **Collect in one tap.** Today a ready goal opens a second screen, [Claim reward](../../journeys/review/31.png), before the reward is paid. That screen goes: Collect on the board or on the note asks the server directly. The rules do not change, and a reward is still never paid twice.
2. **"Collect" replaces "Claim"** in this tab, because the result already says "Goal collected". An ended goal says "This goal has ended" instead of "Claim window closed".
3. **A red high-top for walking goals.** Ismar chose D of [four shoes](shoe/options.png) on 24 December 2026. It replaces the brown boot everywhere the app shows a goal or an achievement. [draw_shoe.py](shoe/draw_shoe.py) draws it. The First steps trophy in the [achievements cabinet](../profile/art/cabinet.png) and on the Profile shelf is the same shoe. The review frames here still show the boot.

## Unchanged

Goal rules, rewards, deadlines, pinning and the server contract stay as they are. These Journeys screens keep their layout and only take the colors of their place:

| Place | Screens |
| --- | --- |
| Crossroads, as in frame 22 | [Loopkeeper rewards](../../journeys/review/15.png), [Pathfinder](../../journeys/review/65.png), [Wayfarer](../../journeys/review/66.png), [How mastery works](../../journeys/review/49.png), [Mastery unlocked](../../journeys/review/G04.png) |
| Cave, as in frame 23 | [Trial result](../../journeys/review/16.png), [What counts?](../../journeys/review/G05.png) |
| Native alert | [Replace pin?](../../journeys/review/71.png) |

## Art and sources

[build_goals.py](build_goals.py) draws the new scenery and papers into [art](art/), and [overview.py](../overview.py) joins the exports. The character, unicorn, icons, rewards and crest are existing art. The papers repeat in the middle and the board repeats downward, so both fit any phone width and text size.

Text on paper, wood and dark ground has a contrast of at least 4.5 to 1, and progress bars at least 3 to 1. Device checks have not been done.
