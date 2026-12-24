# Character options · No hat, more hair, more clothes

**Approved by Ismar on 24 December 2026** ([prices and answers](../clothes/README.md)) and [built](../../../docs/places-implementation.md#clothes), not released. Drawn as a proposal on 23 December 2026. [Overview](overview.png) · [Today and proposed](review/M01.png) · [Hair with and without hats](review/M02.png) · [Mix and match](review/M03.png) · [Frame index](screens.json) · [OpenPencil](Avatar.fig)

A hat comes off, and the chosen hair stays. There are 13 new hairstyles, 8 new outfits and 2 new things to wear on the head, drawn on the approved 21 × 26 character. Everybody can wear everything. The eight phone frames are 390 × 844 pt in the approved Places wardrobe, with 2× exports. Names, ownership and numbers are illustrative.

## Why the female options feel limited

Checked in `origin/dev` at `b7ccd1c`, which includes the Places Profile (#94).

| Finding | Where |
| --- | --- |
| **The hat is not part of the character art.** Hats are a separate layer, and the script and the app can already draw a bare head. | `character.py`, `composeGrid` in `prototype/map/src/avatar/character.ts` |
| **The server requires one.** `appearance.head` can’t be empty and has to be a catalog item the player owns. The catalog has no “none”. | `202612120001_economy.sql`, `appearance_write` in `202612230001_progression_mastery.sql` |
| **The wardrobe has no way to take it off.** Head lists owned hats only. Pet already has a “No pet” tile. | `CustomizeScreen.tsx` |
| **The map puts it back.** A bare head is drawn with the Gold cap. | `miniGrid` in `character.ts` |
| **A hat hides most of the hair.** Under a Gold cap the top bun keeps 0 of its 45 hair pixels and curls keep 6 of 86. | [M02](review/M02.png) |
| **Feminine changes 5 of 546 pixels.** Choosing it leaves the hair as it was, and the default is the Explorer crop. | `character.py` |
| **10 outfits have 6 outlines.** Five share one, and all ten stand on the same khaki shorts. There is no dress, skirt or long trousers. | [M01](review/M01.png) |
| **A new account owns one hat, one jacket and one pack.** | `202612120001_economy.sql` |

## Frames

| Step | Frames |
| --- | --- |
| **Take the hat off, or change it.** The hair is the same in all three. | [01 Wearing a hat](review/01.png), [02 No hat](review/02.png), [03 Another hat](review/03.png) |
| **Choose hair.** | [04 Hair](review/04.png) |
| **Choose clothes.** | [05 A dress](review/05.png), [06 For climbing](review/06.png) |
| **Wear something that leaves the hair showing.** | [07 A flower crown](review/07.png) |
| **After saving.** | [08 Your camp, no hat](review/08.png) |

## Design decisions

- **“No hat” is the first tile.** It shows the player’s own hair, so it says what they get back. It is chosen, saved and reset like any hat.
- **The hat that came off hangs on the rail.** Nothing is lost, and it is easy to find again. The same goes for clothes.
- **The Hair page always shows the head bare**, so the choice is visible. A hat that is being worn waits on the chest.
- **Hats make room for hair.** Big hair shows at the sides, and buns and puffs move below the brim. The approved top bun and curls get the same treatment.
- **The flower crown sits on the hair. The headscarf covers all of it**, on purpose.
- **Five groups, one row.** Short, Long, Textured, Tied and Protective jump to a place in the same row of 21 styles, so nothing is behind a filter.
- **Outfits differ in outline, not only in color.** Every new outfit has its own, because on the map a character is 33 × 38 pt and the outline is what is left.
- **No new locks between bodies.** All hair, clothes and headwear work on both. The last look on M03 wears the masculine body.

| New | |
| --- | --- |
| Hair | Bob, shag, undercut · long waves, long with fringe · afro, long coils, two puffs · side braid, space buns · box braids, locs half up, cornrows |
| Clothes | Meadow dress, Starlight gown, Trail skirt, Breeze set, Overalls, Climber, Duster coat, Puffer jacket |
| Head | No hat, Flower crown, Headscarf |

## What building it needs

1. **A “no hat” value** that the save accepts without an owned item, and that never reads as a missing one.
2. **Older apps.** `equip_appearance` serves apps that don’t know the new hair, clothes or “no hat”. They need a stand-in they can draw, and their next save must not overwrite the real choice. The same function already does this for level and mastery items.
3. **New hair names** in the database check, in `appearance_write` and in the app.
4. **Two hair shapes per style**, bare and under a hat, plus a map version of each. The eight approved styles need map versions without a hat, which are drawn here.
5. **Map rows for each new outfit**, and pack straps that stay off bare arms and outlines.
6. **Full-width hair tiles.** Option portraits are cut to 17 of 21 columns today, which would clip wide hair.
7. **Rail order.** The app hangs the last two owned items. Here the piece just taken off comes first. The hooks are 56 pt apart, so the 84 pt straw hat needs the rail to itself.
8. **Catalog entries** for eight outfits and two head pieces.

## Open questions

1. **Which clothes are free?** A new account owns one jacket, so more outfits in the shop won’t help on day one. A dress or skirt among the starters would. No prices are proposed.
2. **May the approved top bun and curls change under hats?** Players who wear them would see a different character after the update.
3. **Should a new feminine character start with other hair than the Explorer crop?**
4. **Is there a “No pack” too?** The pack slot has the same rule as the hat.
5. **More headscarf colors?** One is drawn. A single pink is a poor choice for something people may wear every day.

## Limits

- No device checks, and no animation or views from the side or back, because nothing is built.
- Very short hair, such as the buzz cut, still disappears under most hats.
- Not drawn: loading, offline and failed saves, large text, the round face chips, and the season caps and laurels with new hair.
- At map size, some hair is told apart by a few pixels only. Under a Gold cap, two puffs, space buns and the shag are close, and so are curls and the afro.
- The hair names should be reviewed by people who wear these styles.

## Art and sources

[sprites.py](sprites.py) holds the new pixels as text. [build_art.py](build_art.py) puts them on the approved character and writes [art](art/). It needs NumPy and Pillow. [build_screens.py](build_screens.py) writes the editable frames into [source](source/), and [render.ts](render.ts) turns those into Avatar.fig, the exports and the overview. The tent, camp, chest, tab bar, map, unicorn and approved hats and clothes are existing work, and no approved file was changed.

Each build checks that 19,360 approved looks still come out pixel for pixel the same, and that 36,306 new combinations keep the eyes and mouth visible, the outline of the hair closed and every pixel inside the grid.
