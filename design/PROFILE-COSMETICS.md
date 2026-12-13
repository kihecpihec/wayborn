# Profile and cosmetics (native direction)

Page **07 Profile & Cosmetics** in `wayborn.pen` (page 18 before the 7 Dec 2026 consolidation). Five screens; 2x exports in `exports/profile-cosmetics/`.
Follows `DESIGN_GUIDELINES.md` (Native experience. Pixelated world.). Nothing was tested on a device.

| ID | Screen | Node |
| --- | --- | --- |
| PRF-01 | Main Profile | S97fui |
| COS-01 | Customize avatar | VNqMN |
| COS-02 | Collection | bKnRj |
| COS-03 | Cosmetics shop | mJFUn |
| COS-04 | Item preview and purchase (sheet) | X9BuA |

`PRF-01` keeps its ID. `COS-01` to `COS-04` reuse the old page 13 IDs for the same screens in native form
(Customize avatar, Collection, Shop, purchase). The former pages 06, 11, 12, 13 and 14 are archived in `archive/wayborn-explorations.pen` (pages 10, 16, 17, 18, 19) as the artwork and
state source. `Avatar / Equipped identity` and `Avatar / World presence` moved to page 03; nothing was deleted.

## One avatar everywhere
The equipped look (Gold cap, Trail jacket, Daypack) is drawn from the same approved sprite: the large
profile sprite, the Customize stage, the Collection tiles, the shop try-on, and the map sprite
(`Avatar / World presence`). Profile shows only the saved look; its map tile uses the shared component.
Customize and the purchase sheet show an unsaved preview, labelled **Preview** with an **On map** thumbnail
of the previewed look. Active now / Saved always shows what Profile and map currently use.

## State vocabulary (matches AVI-04)
Equipped (saved, green check) / Owned / Preview (gold outline, not saved) / For sale (price) / Not enough
coins (price stays visible, shortfall shown) / In shop (locked, dashed). Buttons: Save appearance, Reset,
Customize, Shop, Buy for N coins, Close. Cosmetics are appearance only; they never change gameplay.

## What is native, what stays pixel
Native: tab bar (Profile only), pushed screens with back button, segmented controls, pull-down menu for
specialization, capsule actions, form sheet with grabber and detent, glass chips. Pixel: avatar, items, coin,
awning, stage, stat numerals and titles. Item tiles keep a game-inventory feel (slots, equipped badges,
dashed locked slots, platform ellipses) instead of generic list rows.

## Rules kept
Coins are earned only; no payments or paid currency. Prices, names, sources, the 410 balance and counts are
illustrative proposals. The server owns price, ownership and balance; purchase debits and unlocks atomically
with an idempotency key; buying does not equip; equipping an unowned item is rejected. A success haptic fires
only after server confirmation.

## Not designed yet
Outfit and Pack tabs in Customize, Records and Achievements segments, save pending or failed, offline,
empty states, purchase pending, succeeded, insufficient coins, price changed, already owned, filters, and a
full-height scrolled shop. Haptics and motion are described only.
