# Players to add and friends as characters · 25 December 2026

[Decision](../../decisions/next.md#25-december-2026--players-to-add-without-a-search) · [Approved frames](../../../design/places/players/README.md) · [Change 0068](../../specifications/changes/0068-players-to-add.json)

Each pair puts the approved frame on the left and Chromium on the right, at 390 × 844 points. Friends and players are fixture data. This is web evidence only. There is no device evidence yet.

| Screens | Comparison |
| --- | --- |
| 01 to 03, the Friends tab | [tab.jpg](tab.jpg) |
| 04 and 05, the Friends page | [friends.jpg](friends.jpg) |
| Search, a request, a sent request, large text | [more.jpg](more.jpg). Not drawn, they follow the page and the earlier search. |

There are no differences in layout, color or type. Levels differ because the test data does. In 02 the list has three stories instead of six.

## Not in the frames

| State | What it does |
| --- | --- |
| A request that can't be sent | The reason stands under "Add friends" and Add stays |
| Large text | Two cards beside each other instead of three. A browser has no text size setting, so only the layout is checked. |
| Nobody at all | "No friends yet." under the search |
| A server without the list, or no connection | The players stay away. The search and "Try again" remain. |

The cases also ran at 375 × 667. Nothing is cut off, and the tab scrolls.

Open on a phone: swiping both rows inside a scrolling page, tapping a character at the fire, the keyboard over the search, large text, and VoiceOver.

Reproduce from `prototype/map`, with `SUPABASE_WORKDIR` set to a disposable stack and `PLACES_SHOTS` to an output directory: `npx playwright test ui/places-activity.spec.ts -g "FRIENDS-07|SOC-03|large text"`.
