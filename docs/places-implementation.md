# Places implementation record

[Approved designs](../design/places/README.md) · [Decision](decisions/next.md#23-december-2026--places-starting-with-goals) · [Goals evidence](evidence/places-goals/README.md) · [Activity evidence](evidence/places-activity/README.md)

| Place | Tab | Status |
| --- | --- | --- |
| Village notice board | Goals | In the iOS beta since 23 December 2026 (PR #92, update group `a70891c6-16f7-4a23-b090-c12f8c28e6ad`), phone checks open |
| Campfire | Activity | Built 23 December 2026, not released, web evidence only |
| Camp, guild hall, summit, market stall | Profile, Guild, Frontier, Shop | Not built |

## Shared by every place

- **`src/places/PlaceScreen.tsx`** is the shell of a place: the scene, the title and section switch fixed on top, scrolling content and the active-adventure banner. A scene has an anchor under the header, so it fits any status bar and scales with the phone's width. It stays still or scrolls with its content.
- **`src/places/Paper.tsx`** draws papers, pins, progress bars and sign arms. A paper is two drawn edges with its own color between them, so it grows with its text.
- **`src/ui/placeTheme.tsx`** gives shared rows, rules, notices and quiet text the colors of their place. Screens outside a place keep navy.
- **`tools/buildPlaceArt.py`** and **`tools/buildActivityArt.py`** cut the app's art from the approved drawing scripts. Nothing is redrawn.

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

## Activity

| Frames | Where |
| --- | --- |
| 01 to 05, 07 to 10 Journal | `activity/Journal.tsx`, `activity/AdventureSky.tsx` |
| 06 All adventures | `activity/AllAdventures.tsx`, route `/activity/all` |
| 11 to 14 Friends at the fire | `social/FriendsFeed.tsx` |
| 15 to 18 Friends, requests and search | `social/FriendsScreens.tsx` |
| 19 to 22 Mailbox | `social/InboxScreens.tsx` |
| 23 to 26 Camps | `social/PlayerProfile.tsx` |
| M01 Motion | `RouteInStars` in `activity/PixelSky.tsx`, `activity/Campfire.tsx` |

- **The route in the stars** is made by `activity/constellation.ts` from the readings this phone stored. It is scaled to fill the sky, so it carries no place and no size. Nothing is sent or requested for it. A pause stays a gap, a waiting or refused route is dashed, and only confirmed ground is filled.
- **An adventure from another phone** shows its captured ground, or plain stars.
- **Friends** never get a route. Their sky and rows use the shared 32 × 12 shape that the feed already returned.
- **Campfire colors only:** the adventure result, Report player, Block and Remove friend.
- Sync, rewards, sharing, blocking, the server and the frozen scenarios did not change.

### Screens that are gone

| Gone | Now |
| --- | --- |
| Friend requests, frame 17 | Friends lists received and sent requests together. They were two screens for the same people. |
| "An adventure was interrupted" on the Journal, frame 08 | The banner over the tab bar says the same with the same button, on every tab |
| "Back to map" and "Back to search" under a profile | The back button |

### Differences from the frames

| Frame | Difference | Reason |
| --- | --- | --- |
| All | Title sizes, icons and the browser's tab bar | As in Goals |
| 08, 17 | See above | The same thing was shown twice |
| 01 to 05 | The sky is lower while the banner is shown and on short phones | Open adventure stays in view |
| 05 | Active time is "–" | The server's result has no active time |
| 05, 19, 21, 23 | Areas and distances read "3.0 ha", "8,700 m²" and "14.0 km" | The app's usual number format |
| 19 | "Your unicorn is back" | Unicorn names are not built |
| 21 | No shape when none of the lost ground is on the player's map, and a line says so | Fog is never uncovered |
| 23 to 25 | No shelf of honors and no unicorn name | The server doesn't return them yet. Both come with Profile. |
| 26 | Opened from anywhere but the map: "This player can't be shown." without a button | The frame's text is about ground |
| M01 | The flame flickers in three frames | The frames draw one. The other two lean it, made by the same script. |

### Double screens left in other tabs

- **Your territory**, opened by tapping your own ground, repeats Profile almost completely. Decide with Profile whether the tap opens Profile instead.

Open: no phone has shown these screens yet. Check text size, Reduce Motion, haptics, swiping between adventures, the route drawing with a long real walk, safe areas and scrolling on an iPhone and an Android phone before release.
