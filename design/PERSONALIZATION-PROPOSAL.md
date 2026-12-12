# Character personalization (proposal, not approved)

Status: 11 December 2026. Design only. **Nothing here is implemented, canonical or approved**, and nothing was tested
on a device. Pencil page **07b Character personalization (PROPOSAL, not approved)** in `wayborn.pen`; the approved
pages are unchanged. Not in `screen-manifest.json` until approved.

| ID | Screen | Node | Export |
| --- | --- | --- | --- |
| COS-05 | Customize · Appearance · Body (base, skin tone) | `ONUbn` | [png](exports/proposals/personalization/ONUbn.png) |
| COS-06 | Customize · Appearance · Hair (style, colour) | `bQTSQ` | [png](exports/proposals/personalization/bQTSQ.png) |
| COS-07 | Customize · Appearance · Face (eyes, facial hair, detail) | `Hhkvh` | [png](exports/proposals/personalization/Hhkvh.png) |
| COS-01b | Customize · Equipment with Founder's Crown | `w9y25` | [png](exports/proposals/personalization/w9y25.png) |
| COS-08 | Founder's Crown item sheet | `Ad2BX` | [png](exports/proposals/personalization/Ad2BX.png) |
| MAP-25 | Territory owner labels with portraits | `OdToP` | [png](exports/proposals/personalization/OdToP.png) |
| MAP-25b | Owner labels zoomed out (portrait dots) | `pgOA9` | [png](exports/proposals/personalization/pgOA9.png) |
| ART-01 | Layered artwork, all combinations | `Pjkt8` | [png](exports/proposals/personalization/Pjkt8.png) |
| Kit | Option tile, swatch, owner tag and dot | `pnVbT` | [png](exports/proposals/personalization/pnVbT.png) |

## Sprite system

Source: `assets/cosmetics/source/character.py`; output: `assets/cosmetics/character/`. One 21 × 26 grid and one foot
anchor. Back to front: back hair, pack (back), body (skin), eyes, outfit, pack straps, face detail, facial hair,
front hair, headwear. Hats, outfits and packs are the approved definitions, unchanged. A hat hides hair above row 9;
the Founder's Crown sits on top of the hair. The script writes nothing unless the default layers reproduce
`char-default`, `char-preview-ranger`, `char-tryon-beanie` and `mini-default` pixel for pixel, so existing players
look the same.

Options: 2 base characters, 6 skin tones, 8 hairstyles, 8 hair colours, 5 eye colours, 4 facial hair choices,
4 face details (the counts include "none").

## Behaviour proposed

- Customize has two sections, **Appearance** and **Equipment**. Appearance options are free and never sold.
- One Save appearance and one Reset cover both sections; leaving discards the preview.
- The Founder's Crown is server-granted headwear. It is never sold, and accounts without it never see it.
- Territory tags show the owner's pixel portrait beside the display name, only inside the revealed map (D15).

## Decisions needed

1. Approve the artwork: both bases, hairstyles, colours and the crown.
2. Who is a founder? For example: every account created before a date, a fixed list, or the project team only.
3. May other players see a territory owner's appearance? D15 covers the display name only. This is new shared data
   and needs a specification change, including whether a player can opt out.
4. Should facial hair be offered on both bases (as drawn)?

## Limits and gaps

- The feminine base differs only in lashes, chin, mouth and default hair, so that every outfit fits both bases.
- At map size (13 × 15 px) hairstyles are hard to tell apart; eye colour, facial hair and details do not show.
- Swatches and tiles are 38 to 48 px visual; implementation must keep the 48 px target (`target-min`) by extending hit
  areas, which is tight for eight hair colours in one row (about 44 px).
- Not designed: a character step in onboarding, loading, save-failed and offline states, the crown in Collection,
  guild tags with portraits, large text sizes and Android.

## Implementation notes (after approval)

- About 15,000 appearances times 100 equipment looks cannot be pre-rendered like today's 100 sprites. The app and the
  map page must compose layers at run time; this should need no new native dependency, so it can ship over the air.
- Appearance needs additive columns and a server function that validates every value; existing rows default to the
  shipped look.
