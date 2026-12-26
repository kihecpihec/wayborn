# The wardrobe · Customize, Collection and the Profile

**Approved 26 December 2026, [built](../../../docs/places-implementation.md#wardrobe).** [Try the mockups: every phone works](mockups.html)

Part of [Places](../README.md). Ismar asked for clothes in rows instead of one row that scrolls sideways, for the pieces you don't have yet and how to get them, and for Customize and Shop buttons with the personality of the [Map](../map/README.md).

| Sheet | State |
| --- | --- |
| [Your clothes](review/1-ways.png) | **A approved** |
| [Everything else in Customize](review/4-the-rest.png) | **Approved** |
| [Earn it, or wonder what it is](review/5-earn.png) | **Approved** |
| [Collection](review/6-collection.png) | **Approved** |
| [Your Profile](review/2-buttons.png) | **Approved**: B for the buttons, the layout P3, and one low panel at the top. A slimmer version of the whole page was drawn and not taken |
| [The whole tent](review/7-tent.png) | **Approved**, with the open rack |
| [Buy and Shop in Customize](review/3-buy.png) | **1 approved**, with the Shop button beside "Not yours yet" |

## Decided by Ismar on 26 December 2026

1. Clothes follow A.
2. The Map's gold tick and a cream arrow replace "Save appearance" and "Reset". This changes Decided 2 of the [Shop](../shop/README.md). Screen readers keep the words.
3. What is for sale can be bought in Customize. The Shop stays one tap away.
4. The Founder's Crown is never shown, not even as a shadow. This is what [D24](../../../docs/decisions/README.md) already says.
5. Season pieces are a question mark on the shadow of the piece. They stand last in their own category, with a slight hint and nothing about where they are from.
6. Buy is green with a coin, and Shop is teal with a little shop. Both symbols stand next to their words. Without enough coins there is nothing to press.
7. No generic buttons, here or anywhere. This is now a rule for [every place](../README.md).
8. Different things have different colors. The Profile buttons are B: a bright box with a large symbol standing out of it. Quieter versions of B were drawn and not taken. Not these either: symbols that are all gold, a signpost, plum boxes, small scenes as buttons, and a large coin and stall without words in the note.
9. The Stats page stays as it is in the app.
10. The Profile follows P3: your level hangs in the sky, with your name above the bar, and the numbers stand on paper. Not taken: P1 with one card, and P2 with a number on each button.
11. Customize shows the whole tent, with at most six of your own clothes beside you. Not taken: a clothesline across the tent, and two closets.

## What changes

- **Rows.** Your things first, then "Not yours yet". The name of what you picked stands above the rows, so the tiles need no names.
- **For sale.** Full color with a price on paper. A tap tries it on. The note says the price and what you'd have left. Buy and Shop stand in it. After buying, it stays on you until the tick or the arrow. It is yours either way. Without enough coins the note only says how many are missing.
- **Pieces of a set** say what comes with them. The price is for the whole outfit, as today.
- **To earn.** Faded, with a lock and a dark tag. A tap tries it on and says what to do and how far you are. A symbol opens where it is earned: the cup for an achievement, the signpost for level rewards, the path's own symbol for a mastery path. It can't be saved.
- **Secret.** Only the shadow, last in its category, and a hint when you tap it. It isn't tried on. Its name and where it is from aren't written or read aloud.
- **Three groups.** You (body, hair, face), Clothes (head, shirt, pants, shoes, pack) and Camp (backdrop, pet, flag). Details join Face. The category buttons show what you have on.
- **The whole tent.** Customize showed a close-up, twice as large, so the rail, the lantern and the chest were cut off. Now the whole tent from the [Profile](../profile/README.md) stands there. You are drawn at 6 pt to a pixel instead of 8. Hair and Face keep the mirror up close.
- **Your clothes in the tent.** An open wooden rack stands left of you. Up to six of your own shirts and pants hang on it, three on each of two rods, the newest first. What you have on isn’t there, and with fewer clothes the other places stay empty. The clothes there can’t be tapped, because the rows below do that. The suitcase and the blanket on its shelf only belong to the picture. The arrow back moves to the right, above the tick, so it doesn’t cover the rack. You and the rug stand a little further to the right.
- **The top of the Profile.** Level, name, bar, coins and Settings stand in one panel, 60 pt high, with the same edges as the boxes below. The coins stand above their number, so 12,400 fits too. The name is 22 pt instead of 28. Pencil and gear are drawn at 1.5 pt to a pixel, so they need their own exports for 2× and 3× screens.
- **Profile, around the buttons.** These don't match today: rounded pills, thin line icons (pencil, gear, chevrons), a thin smooth level bar, and three numbers that float without a box or a symbol and can't be tapped. Now they are stepped boxes, a pixel bar with a gold level badge, and a boot, a map and your own flag for the numbers. A long name gets smaller until it fits. With 20 letters, the most allowed, that is about 70% of its size.
- **Collection** is what you earned: Achievements and Honors. The cabinet stands here. Each spot can be tapped, and a shadow has its progress on the board. The list of unlocked achievements goes, because the cabinet shows them.
- **The Shop** keeps its [approved](../shop/README.md) buttons.
- **Pet.** "What your unicorn does" was a plain row. Now you ask Comet.
- **Collection › Equipment goes.** Customize shows all of it now. Level rewards stay behind your level, and mastery gear stays in Goals. "View collection" after a new piece opens Customize.

## One look

- **Fonts.** Every text in the phones has the font, weight, size and line height of a style in [typography.ts](../../../prototype/map/src/ui/typography.ts). As today, Jersey 20 is only for the player's name and the title in Honors.
- **Shapes.** Pixel boxes are for what belongs to the drawn world: name plates, category pictures and notes. On the Profile the facts, the coins and the level join them. Tiles keep the app's rounded shapes, colors and sizes.
- **Symbols.** On a scene or a note they are drawn like the Map's, with an ink outline, a cream rim and a soft shadow. Inside a colored box they have only the outline. Each is at least 44 pt to tap, and screen readers get its words, such as "Buy for 240 coins".

## Still open

Ismar approved the frames without a word on these, so the app does what stands first in each.

1. **Achievements in two places.** Stats stays as it is, so its Achievements page shows the same cabinet as Collection. Both stay. The other way is that one opens the other.
2. **Season pieces are not secret everywhere.** The season's page in Frontier already shows the cap, the pennant and the laurel with their pictures. That stays, as the place to look. The other way is shadows there, too.
3. **Old seasons.** Only the newest season's shadows are shown, so nobody sees pieces that can't be earned anymore.

Items, prices, levels and achievements are the ones in the migrations. Who owns what, progress, distances and coins are examples.

## Built without a frame

A purchase or save that fails, a price that changed, offline, large text, small phones, the banner during an adventure and Reduce Motion. They follow the closest approved pattern and are listed in the [implementation record](../../../docs/places-implementation.md#wardrobe). Nothing was tried on a phone.

## Art and sources

[build_art.py](build_art.py) draws what is new: the four Profile symbols, the boot, the map, the pencil and the gear, the coin, the small shop, the signpost, the rail symbol, the rack, the closet, the cup, two arrows, a lock and the question mark. `button-*`, `stall-*`, `hang-*`, `road-sign`, `*-ink`, `*-mid`, `shirt-mini`, `bars-mini`, `cup-mini`, `coin-big`, `coin-mid`, `tent-line`, `tent-closet` and `roof` in `art/` belong to rejected rounds and are not used. Everything else is the app's art. [build_wardrobe.py](build_wardrobe.py) bundles [source](source/) with the app's own character code into the page and draws the sheets. It needs esbuild, Pillow, NumPy and Playwright's headless Chromium. These frames are not in a design file yet.
