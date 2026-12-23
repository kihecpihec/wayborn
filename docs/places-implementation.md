# Places implementation record

[Approved designs](../design/places/README.md) · [Decision](decisions/next.md#23-december-2026--places-starting-with-goals) · [Goals evidence](evidence/places-goals/README.md)

| Place | Tab | Status |
| --- | --- | --- |
| Village notice board | Goals | Built 23 December 2026, web evidence only |
| Camp, campfire, guild hall, summit, market stall | Profile, Activity, Guild, Frontier, Shop | Not built |

## Shared by every place

- **`src/places/PlaceScreen.tsx`** is the shell of a place: the scene, the title and section switch fixed on top, scrolling content and the active-adventure banner. A scene has an anchor under the header, so it fits any status bar and scales with the phone's width. It stays still or scrolls with its content.
- **`src/places/Paper.tsx`** draws papers, pins, progress bars and sign arms. A paper is two drawn edges with its own color between them, so it grows with its text.
- **`src/ui/placeTheme.tsx`** gives shared rows, rules, notices and quiet text the colors of their place. Screens outside a place keep navy.
- **`tools/buildPlaceArt.py`** cuts the app's art from the approved drawing scripts. Nothing is redrawn.

## Goals

| Frames | Where |
| --- | --- |
| 01 to 11 Board | `economy/GoalsScreen.tsx`, `economy/GoalNotes.tsx`. The order comes from `goalBoard` in `economy/model.ts`. |
| 12 to 14, 17 Note | `economy/GoalDetailScreen.tsx` |
| 15, 16 Collected | `economy/CollectedScreen.tsx` |
| 18, 19 Completed goals | `economy/GoalHistoryScreen.tsx` |
| 20 to 24 Mastery and Trials | `progression/MasteryScreens.tsx` |
| M01 Motion | `ReadyNote` in `economy/GoalNotes.tsx` |

- **Collecting** (`economy/useCollect.ts`) calls the existing `goal_claim`. The note stays while the server decides, and drops only when the reward is confirmed. Without an answer it says so and can be tried again, because a repeated claim returns the stored reward. The Claim reward screen and its `/claim` route are gone.
- **Receipts** wait until "Goal collected" is on screen, so a new level never opens over it.
- **Large text**, from 1.25 times the normal size, uses one column.
- **Reduce Motion** shows finished notes already tilted and fades them out.
- Rules, rewards, deadlines, the server and the frozen scenarios did not change. `NAV-04` now looks for a daily goal instead of the old "Daily" heading.

### Differences from the frames

| Frame | Difference | Reason |
| --- | --- | --- |
| All | The title is 29 pt and pushed titles 23 pt instead of 28 and 21. The switch keeps its text size. | The header is the same on every tab |
| All | Icons are SF Symbols and Material Symbols. The web build has its own tab bar. | Native controls; the frames use stand-ins |
| 01 to 11 | Task names are set slightly tighter | The app's Inter is wider, and "Explore 20 places" has to fit on one line |
| 08 | No section switch when progression never loaded | Mastery and Trials have nothing to show then |
| 11 | In the browser the title and switch keep their size | A browser has no text size setting. On a phone they grow, the switch up to its usual limit. |
| 16 | Unlocked gear has a chevron | The row opens the item |
| 20 | While recording, the player is not at the crossroads and "Progress updates after confirmation." replaces the help button | Not drawn. The text comes from Journeys 58. |
| 22 | The previewed gear also plays its entrance. A tap plays it again. | Kept from Journeys 14 |
| 14, not collected | A line above the button says why, and the button says "Try again" | Not drawn. The words follow frame 10. |

Open: no phone has shown these screens yet. Check text size, Reduce Motion, haptics, the swing and drop, safe areas and scrolling on an iPhone and an Android phone before release.
