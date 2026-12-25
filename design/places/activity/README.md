# Activity · The campfire

**Approved by Ismar on 23 December 2026. [Built](../../../docs/places-implementation.md#activity), except the shelf and the unicorn's name.** [Overview](overview.png) · [The sky and the shelf](review/M01.png) · [Frame index](screens.json)

[Friends as characters](../players/README.md) replaces frames 16 and 18 and the list in 15.

Part of [Places](../README.md). At the end of the day you sit by the fire and look back. Your adventures are drawn in the stars, friends who shared one sit beside you, and news waits in the mailbox. The 26 frames are 390 × 844 pt with 2× exports. Names and numbers are illustrative.

## Flow

| Step | Frames |
| --- | --- |
| **Look back.** One adventure at a time, newest first. Swipe or use the arrows. | [01 Journal](review/01.png), [02 An older adventure](review/02.png), [05 From another phone](review/05.png), [06 All adventures](review/06.png), [07 First evening](review/07.png), [10 Large text](review/10.png) |
| **When something isn't finished.** | [03 Waiting to sync](review/03.png), [04 Not accepted](review/04.png), [08 Interrupted adventure](review/08.png), [09 During an adventure](review/09.png) |
| **Friends at the fire.** | [11 Friends at the fire](review/11.png), [12 Nobody has shared yet](review/12.png), [13 Can't load friends](review/13.png), [14 No longer shared](review/14.png) |
| **Find and manage friends.** | [15 Friends](review/15.png), [16 Find players](review/16.png), [17 Requests you sent](review/17.png), [18 No friends yet](review/18.png) |
| **The mailbox: Inbox.** | [19 Inbox](review/19.png), [20 All quiet](review/20.png), [21 Territory changed](review/21.png), [22 Update unavailable](review/22.png) |
| **Visit another camp.** | [23 A friend's camp](review/23.png), [24 Another player's camp](review/24.png), [25 No league or honors](review/25.png), [26 Profile unavailable](review/26.png) |

## How it works

- **The sky** draws the player's own route as a constellation. It comes from the record on this phone, so it works offline, and no other player sees it. Without that record the sky shows only the captured ground, or plain stars if nothing was captured.
- **Friends' adventures** never show a route. The sky shows the newest shared zone shape, and every row with a zone has its own small one. A row opens that friend's camp, as today.
- **Who sits at the fire.** You and up to three friends who shared last. It says nothing about who is online or where anyone is.
- **The fire is lit** once there is an adventure to tell. It is out on the first evening, without friends and without a connection.
- **The mailbox** has letters and a raised flag while something is unread. Older news loads at the end of the list.
- **Visits** show the owner's backdrop, character and unicorn, and the shelf once they have an honor. The guild appears only to friends and fellow members, and the league only if the owner shares it, as today. Nothing says what is hidden. Remove friend, Block and Report stay in the menu.
- **Plain pages** without a scene are lists: All adventures, Friends, Find players and requests.
- **Motion** is on the [board](review/M01.png). Reduce Motion keeps everything still.

## Decided

1. **One adventure at a time.** Today the Journal opens as a list. Here the newest adventure fills the screen, and the list is one tap away under All adventures.
2. **Your own route in the stars.** The app doesn't draw past routes today. This one is only for the player, on the phone that recorded it.

Everyone can see the shelf, as decided in [Profile](../profile/README.md#decided).

## Unchanged

Sync, rewards, sharing, friend limits, blocking and what other players may see stay as they are, apart from the shelf and the unicorn's name. These screens only take the campfire's colors: [the adventure result](../../journeys/review/29.png) and its variants, [Report player](../../journeys/review/J03.png), [Block](../../journeys/review/J04.png) and [Remove friend](../../journeys/review/E09.png).

## Art and sources

[build_activity.py](build_activity.py) draws the scenes, constellations, zone shapes and portraits into [art](art/). Other camps come from the [Profile script](../profile/build_profile.py). Characters, unicorn, honors, badges and activity icons are existing art.

Text on the campfire's colors has a contrast of at least 4.5 to 1. Device checks have not been done.
