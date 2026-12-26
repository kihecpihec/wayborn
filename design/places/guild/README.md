# Guild · The guild hall

**Approved by Ismar on 23 December 2026 and [built](../../../docs/places-implementation.md#guild).** [Navigation](../navigation/README.md) replaces the Frontier buttons drawn here. [Overview](overview.png) · [Six halls](review/M01.png) · [Frame index](screens.json)

Part of [Places](../README.md). A guild has a hall in its own colors, with its members on the carpet and its ground on the wall. Without a guild you stand in the street outside, where every guild has a house. The 28 frames are 390 × 844 pt with 2× exports. Names and numbers are illustrative.

## Flow

| Step | Frames |
| --- | --- |
| **Your hall.** | [01 Your guild hall](review/01.png), [02 Another guild, as a member](review/02.png), [03 A new guild](review/03.png), [04 During an adventure](review/04.png), [05 Can't load your guild](review/05.png), [06 Large text](review/06.png) |
| **Members, territory and options.** | [07 Members](review/07.png), [08 A member's options](review/08.png), [09 About, as a member](review/09.png), [10 About, as the Leader](review/10.png), [11 Leave guild](review/11.png), [12 Guild territory](review/12.png), [13 No territory visible yet](review/13.png), [14 Invite a friend](review/14.png) |
| **The guild street: finding a guild.** | [15 Find a guild](review/15.png), [16 Invited to a guild](review/16.png), [17 Request waiting](review/17.png), [18 Waiting period](review/18.png), [19 No guild with that name](review/19.png), [20 Can't load guilds](review/20.png) |
| **At a guild's door.** | [21 A guild by request](review/21.png), [22 An open guild](review/22.png), [23 Request sent](review/23.png), [24 Another guild, as a member](review/24.png), [25 Guild not available](review/25.png) |
| **The workshop: your own guild.** | [26 Create guild](review/26.png), [27 Name taken](review/27.png), [28 Edit guild](review/28.png) |

## How it works

- **Colors.** The guild's emblem colors the banners, carpet, map and house. There are six emblems, so six halls. The emblem and the name always say which guild it is.
- **Who stands in the hall.** Up to six members: you in front, the Leader behind you, then Officers, then the order of the member list. It says nothing about who is online. A member with a block between you isn't drawn, because their look is withheld today.
- **The wall map** shows the ground of every member in the color of their flag, also where you have never been. It has no streets or places. Until 26 December 2026 it showed only explored ground in the guild's color. The map is blank until there is something to show.
- **The street** shows the houses of the first four guilds in the list. A search without a result shows an empty plot, where a new guild could stand. At night, during the waiting period, the doors are closed.
- **The door** is open when anyone can join and closed when joining is by request. After a request, your letter hangs on it.
- **The workshop** shows the banner with the chosen emblem as you pick it.
- **Join requests** appear only to the Leader and Officers, and only when someone is waiting. Otherwise they see Invite a friend in that place. Members see neither.
- **Plain pages** without a scene are lists: Members and Invite a friend.
- **Motion** is on the [board](review/M01.png). Reduce Motion keeps everything still.

## Decided

1. **Members and territory are one tap away.** Today they open inside the tab, under the guild's name. Here the hall fills the tab, and each has its own page. Join requests also move to the Members page, with a count in the hall.
2. **Your role** moves from a label beside the guild's name to the Members row.

## Unchanged

Roles, limits, joining, the 24 hour wait, reports, blocking and what outsiders may see stay as they are. A full guild keeps its message above a disabled Join button. These only take the hall's colors, like frame 11: [Disband](../../journeys/review/U10.png), [Transfer leadership](../../journeys/review/U11.png), [Remove member](../../journeys/review/U12.png), the report reasons, and withdrawing an invitation. Frontier follows with the summit.

## Art and sources

[build_guild.py](build_guild.py) draws the halls, street, doors, map table and workshop into [art](art/). Characters, emblems and the other portraits are existing art. The ground shapes are examples.

Text has a contrast of at least 4.5 to 1. Device checks are open.
