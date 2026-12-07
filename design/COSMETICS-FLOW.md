# Cosmetics flow (design proposal)

Page **13 Cosmetics & Shop** in `wayborn.pen`. Four connected screens, exports in `exports/cosmetics/`.

| ID | Screen | Node |
| --- | --- | --- |
| COS-01 | Avatar customization | u9tKZ |
| COS-02 | Owned cosmetics | A1Mn0 |
| COS-03 | Cosmetics shop | p7KA4 |
| COS-04 | Item details and purchase | fwrEw |

Flow: Profile > Customize avatar (COS-01) <-> Collection (COS-02) / Shop (COS-03) > item (COS-04).

## Art
All items are original pixel art on the avatar's own 21x26 cell grid, sampled from
`assets/profile-player-v2.png`. Hats, outfits and packs are layered onto that sprite, so
proportions and resolution match. Sources in `assets/cosmetics/source/` (`python3 build.py`,
then `outfits_icons.py`; paths are absolute to the author's worktree and need adjusting).
Catalog: 5 hats, 5 outfits, 4 packs. Only the starter look (Gold cap, Trail jacket, Green daypack)
is the established avatar; all others are proposals.

## Rules reflected
- Appearance never changes gameplay. Specialization is separate.
- Coins are earned in play. No paid currency, trading or payments. Prices, names, unlock
  sources, counts and the 410-coin balance are illustrative proposals.
- Prices/availability come from the server catalog; purchase debits and unlocks atomically
  with an idempotency key. Purchase does not auto-equip.
- Profile and map avatar update only after Save appearance succeeds (COS-01 shows saved vs preview).

## Not designed yet
Loading, empty, offline, save-failed, insufficient coins, purchase pending/succeeded/price-changed
states. Equipped non-default looks are not yet reflected in the Profile and World Map frames, which
still show the starter look (unchanged on purpose). Movement animation and directional sprites remain
implementation work. No manifest or flows.json entries were added.

# Avatar integration pass

Page **14 Avatar Integration** in `wayborn.pen`; exports in `exports/avatar-integration/`.

| ID | Board | Node |
| --- | --- | --- |
| AVI-01 | World Map with equipped avatar (active adventure) | z2eYO2 |
| AVI-02 | Main Profile aligned with cosmetics | AGDwu |
| AVI-03 | Customize avatar with explicit states (copy of COS-01) | tVYyt |
| AVI-04 | Avatar system logic board | IIS9X |

## Changes to existing frames
- **`Avatar / World presence`** (component nX5nw) now draws a hand-authored 13 x 15 px
  gameplay-scale sprite (`assets/cosmetics/mini-*.png`, source `mini2.py`) on a dark outline and a
  pale shadow ring. Footprint (48 x 60) and foot anchor are unchanged, so all refined map frames,
  the profile strip and the "On map" thumbnails update together. This edits the original map
  flow, not only the copy.
- A gold heading wedge (`heading-chevron-ne.png`) was added to the original MAP-03 active frame. It
  represents a cue shown only with a reliable heading; no heading is inferred.
- COS-01..04 were polished in place: state captions (Equipped / Owned / Preview), "Active now" rail,
  Save appearance + Reset preview, Collection button now reads "Customize avatar", Cancel instead of
  Not now, Preview / Equipped look toggle, try-on hint on the focused shop card.
- AVI-01..03 are copies of MAP-03, PRF-01 and COS-01 carrying the refinements. PRF-01 and COS-01 on
  their original pages are not replaced; promote AVI-02/AVI-03 after review.

## State vocabulary (see AVI-04)
Equipped (saved, active, shown on Profile and map) / Preview (not saved, only in Customize avatar and
item details) / Owned / For sale / Not enough coins / Saved appearance / On-map appearance.
Previews never reach Profile or the map. Cosmetics never change gameplay.

## Not designed or verified
Movement animation, directional sprites, device readability of the 33 px marker, save pending / failed
states, and exact equipped-look rendering for every item on the map (only the starter, Ranger hat and
Star beanie have gameplay-scale sprites). Profile still shows only the starter look in the originals.
