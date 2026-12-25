# Clearer characters

**B (new face, taller body) approved by Ismar on 25 December 2026, and built in the app the same day** ([change 0062](../../../docs/specifications/changes/0062-new-face-and-taller-body.json)). The separate pieces, the deep teal coat and the build order are approved too: face, body and coat first, then separate pieces with the new Customize screens ([built](../../../docs/evidence/separate-pieces/README.md) the same day), then another player up close. Editable: page "Characters · for approval" in `Places-recovered.fig`.

Ismar asked for characters that show better what they wear, how they look and whether they have a beard.

## What gets lost today

- The face has two rows of pixels below the eyes and no mouth, so a beard reads as a collar.
- In 14 of the 48 combinations of six skin tones and eight hair colors, the beard hardly differs from the skin (contrast under 1.5).
- Clothes get 11 of the 26 rows of pixels. Packs hide behind the body.
- Customize offers facial hair as words only, and clothes as folded items, not as they are worn.

## The choice

| | Face | Body | Size in pixels |
| --- | --- | --- | --- |
| Today | No mouth | Clothes 11 rows | 21 × 26 |
| A | Mouth, brows, readable beards, glasses and freckles | As today | 21 × 27 |
| **B, recommended** | As A | Clothes 14 rows | 21 × 30 |

[The choice](choice.png) · [Faces](faces.png) · [Clothes and packs](clothes.png)

## Screens

[Customize](customize.png): 01 the face close up in a mirror, with a picture for every beard and detail; 02 the outfit up close, tiles show it as worn; 03 packs open from behind, a button turns the character.
[Where you see people](people.png): 04 another player up close with what they wear and where it comes from (a new screen); 05 your camp; 06 the guild hall, where the front row stands 8 points lower.

## Separate pieces

Ismar asked for shirts, pants and shoes as separate pieces, and saw that the Duster coat blends into the skin.

[Customize with separate pieces](pieces.png), in place of 02 and 03 · [All pieces](all-pieces.png) · [Mix and match](mix.png) · [Clothes and skin](skin.png)

- 19 of the 22 outfits become a top; the Meadow dress, the Starlight gown and the Overalls stay whole and are worn without pants.
- Pants come from today's outfits, only the jeans are new. Shoes were two rows of pixels, so all but the Spark shoes are drawn again; rain boots, snow boots and sneakers are new.
- All 11 packs now have a back view.
- `blend.py` measures the color distance between clothes and the skin they touch (under 20 reads as one shape). The brown Duster coat fails clearly on five of six skin tones. Deep teal is at least 38 from every skin and 28 from every hair color. Four other pieces get a darker edge where they touch the skin.

Decided on 25 December: who owns an outfit gets all its pieces, and the new pants and shoes are sold in the Shop for fewer coins than a jacket: sneakers 80, jeans 90, rain boots 100, snow boots 120.

## Choose a face

Ismar on 25 December: "make the characters smile please, or that you can choose also the face of the characters". Decided the same day: faces are free, and choosing one is built in step 2 together with the separate pieces.

[Twelve faces](twelve-faces.png) · [The same faces on six people](expressions.png)

- [Choosing one](choose-a-face.png): 12 and 13 a new Face part in Customize, with all twelve faces on your own character and the eye colors; 14 a new part, Details: one row of beards, and freckles, blush and glasses, which a second tap takes off. These replace screen 01.
- [Where others see it](faces-in-places.png): 15 the podium, 16 the guild hall. The people, numbers and faces are examples.

How the drawings got here, from Ismar's answers on 25 December:

- "this is really really creepy": a wide dark smile, sad and angry mouths like moustaches, freckles like scratches, glasses one could hardly see.
- "i liked it when they had normal eyes": eyes keep the white beside the color.
- "this just looks creepy", about freckles and blush: they joined the mouth into one wide grin. Now **nothing on the cheeks touches the mouth**, and the smile is small and open. In a beard it shows teeth.
- "this is a lot better, for the last change make the glasses less ugly and thick": round glasses of thin gold wire. The gold was deeper on light skin and brighter on dark skin.
- "please also change the glasses, make them black or something, because they look horrible": [round black glasses](../../../docs/evidence/feminine-body/glasses.png) with a pale strip of lens beside each eye. The pictures on this page still show the gold ones.

The feminine body has red lips. Since [change 0066](feminine/README.md) it also has its own brows, lashes, chin, shoulders, arms and waist. Where hair covers the outer cheeks, blush moves one cell in.

All twelve faces are in the app, and Customize lets every player choose one.

The pictures of screens 01 to 11 were made before the smile and show a straight mouth.

## Still to draw

- The Shop row in screens 07 to 10 comes from an older frame. Since 24 December the Shop opens from the Profile, so the app leaves it out.
- The names, numbers and progress on the screens are examples. The two prices and "Cover 100 km" are the app's own.

## Rebuild

`polish.py` (the face and the body) and `wear.py` (shirts, pants, shoes and everything from behind) are the source of the character in the app. After changing it, run `prototype/map/tools/buildClothesArt.py` and `buildAvatarSprites.py`, change `avatar/person.ts` to match, and run the tests.

`today.json` keeps the characters as the app drew them before this change, with the looks of `people.json`. `build_art.py`, `build_faces.py`, `build_screens.py`, `build_pieces.py` and `build_expressions.py` draw the pictures from it. `source/` has the frames and the picture sheets they use.
