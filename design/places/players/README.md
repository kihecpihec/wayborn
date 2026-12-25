# Friends as characters, and the update reminder

**Approved by Ismar on 25 December 2026 in the third round. [Built](../../../docs/places-implementation.md#activity).** [The tab](tab.png) · [Friends page and profile](friends.png)

Ismar chose whole characters over a plain list, with a tap that opens the profile and a maximum. He agreed that all players can be listed. In the second round players to add also stood on the tab, which doubled the friends button at the top right. Now that button is the one place to add people. The Discord invite waits.

Names, levels and looks are illustrative. The pictures come from the web build at 390 × 844 with a [mock patch](source/mockup.patch) that never ships. They are not device evidence.

| Frame | What it shows |
| --- | --- |
| [01 No friends yet](review/01.png) | The only time players to add stand on the tab, instead of the Find players button |
| [02 With friends](review/02.png) | The tab as it is today: friends at the fire, then their adventures |
| [03 Nobody has shared](review/03.png) | As today, without the second Find players button |
| [04 Friends](review/04.png) | Behind the button at the top right: search, friends, players to add |
| [05 Friends, scrolled](review/05.png) | The end of the page |
| [06 Profile](review/06.png) | A tap on a character opens the profile that exists today |
| [07 Update reminder](review/07.png) | Sent to build 8 |

## Rules

- **Friends** stand in one row to swipe. **Players to add**: six on the page, ten in the row for someone without friends. Search finds everyone else.
- **Who is listed.** Every player with a username who is not you, not your friend, has no open or declined request with you and is not blocked in either direction. Guild members come first, then the newest players.
- **What is shown.** Username, character, level and "Your guild" for members of your own guild. All of it is on the open profile already. Never a place, a distance or who is online.
- **A tap on any character** opens their profile, also at the fire. Remove friend, Block and Report are already in the menu there, so the cards need no menu.
- **Requests** stay above the friends, as today.
- **Find players goes.** Its search moves to the top of Friends, so there is one page instead of two.

## Contract

[D25](../../../docs/decisions/README.md) point 1 said no suggestions. The [decision](../../../docs/decisions/next.md#25-december-2026--players-to-add-without-a-search) and [change 0068](../../../docs/specifications/changes/0068-players-to-add.json) amend it.

## The reminder for build 8

Published to the beta channel on 25 December 2026, after Ismar saw build 9 in TestFlight: update group `04d2756f-bd3c-43bc-a381-3b8cfdda8663`, runtime 0d3b1c0d1f68, which is build 8 only.

[build-8-reminder.patch](source/build-8-reminder.patch) applies to commit 26c1a834, the last one build 8 had. The sheet opens once per app start on a calm tab and never while an adventure is unfinished. Checked in Chromium, and the 502 unit tests pass. Not yet confirmed on an iPhone, including whether the button opens TestFlight.
