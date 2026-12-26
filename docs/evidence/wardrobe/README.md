# The wardrobe in rows

[Change 0072](../../specifications/changes/0072-wardrobe-in-rows.json) · [Approved mockups](../../../design/places/wardrobe/README.md) · [Differences from them](../../places-implementation.md#differences-from-the-mockups) · Browser pictures at 390 × 844 with test data. No phone has shown this yet.

## Customize

| Your clothes, then the rest | Trying on | Just bought |
| --- | --- | --- |
| ![Rows of four and the whole tent](rows.png) | ![The price, what is left, Buy and Shop](trying.png) | ![Yours, on you and not saved yet](bought.png) |

| Not enough coins | To earn | A season's secret |
| --- | --- | --- |
| ![Only what is missing](short.png) | ![Progress and the cup](to-earn.png) | ![A shadow and a hint](secret.png) |

| Hair | Face | Flag |
| --- | --- | --- |
| ![All 21 in rows](hair.png) | ![Twelve faces, eyes and details](face.png) | ![Six colors and the map strip](flag.png) |

## Profile and Collection

| Profile | Waiting to sync | Without a connection |
| --- | --- | --- |
| ![One panel, four boxes, three numbers](profile.png) | ![Two adventures wait, with their estimate](profile-waiting.png) | ![No level is made up](profile-offline.png) |

| Collection | One opened | Customize at 375 × 667 |
| --- | --- | --- |
| ![The cabinet with progress on its boards](collection.png) | ![What to do and what it gives](collection-open.png) | ![A little less of the tent](small-phone.png) |

## Tested

- `ui/clothes.spec.ts`: COSMETIC-32 (rows, trying on, buying once, saving), COSMETIC-33 (earning, the secret, nothing about the Founder's Crown) and COSMETIC-34 (Collection), with COSMETIC-13, 27, 28 and 31 on the new screen.
- `ui/economy.spec.ts`: COSMETIC-03, 04 and 08 with a real account and the local server.
- `ui/places-profile.spec.ts` at 390 × 844 and 375 × 667: first day, offline, waiting to sync, large text, an adventure, and a save that fails.
- `src/wardrobe.test.ts`: where things come from, their order, every note and the rack.

## Check on a phone

1. Scroll each kind of clothes, and tap a price in the last row. The tile moves above the note.
2. Buy something, then take it back with the arrow. It is still yours.
3. Buy with a bad connection.
4. Large text, an iPhone SE, and an Android phone with buttons at the bottom.
5. VoiceOver and TalkBack: the groups, the tick, the arrow and the question mark.
6. The Profile with a long name and more than 10,000 coins.
