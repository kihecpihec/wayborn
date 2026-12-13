# Character personalization (approved, D24)

Status: **approved by Ismar on 12 December 2026** (decision D24) and built in M5 (in review, not on a device yet). Canonical
nodes are on Pencil page **07b Character personalization** in `wayborn.pen` and are listed in `screen-manifest.json`
(COS-05 to COS-08, COS-01b, MAP-25, MAP-25b, ART-01). The 2× exports are in `exports/profile-cosmetics/` and
`exports/world-map-adventure/` (identical copies remain in `exports/proposals/personalization/`).

**Pending in Pencil (not done):** the pen.dev plan limit was reached on 12 December 2026, so the page is still titled
"07b ... (PROPOSAL, not approved)" and the kit (`pnVbT`: option tile, swatch, owner tag, owner dot) has not been moved to
page 03. Node ids and exports will not change. Rename the page, move the kit and re-export when the plan allows.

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
- The Founder's Crown is server-granted headwear. It is never sold, never unlockable, and accounts without it never see it.
- Territory tags show the owner's pixel portrait beside the display name, only inside the revealed map (D15).

## Decisions (all taken on 12 December 2026, D24)

1. Artwork approved: both bases, hairstyles, colours and the crown.
2. Who is a founder: exactly two accounts, Ismar and Hanan, by immutable account id, by migration. Never automatic.
3. Owners' appearance is shown with their display name inside the viewer's revealed map (D15 amended). No opt-out.
4. Facial hair and every other option are open on both bases.
5. All appearance options are free. Swatch touch targets are 48 pt where practical.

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

## Built, and where it differs from the frames

The app (`CustomizeScreen`, `AvatarStage`, `ItemSheet`, map territory tags) follows the approved frames. Differences:

| Where | Difference | Reason |
| --- | --- | --- |
| Hair colours (COS-06) | Eight swatches wrap to a second row of one | 48 pt targets do not fit eight in 350 pt |
| Appearance stage | Shown with a bare head, the map tile keeps the worn head item | As in the frames, so hair and face can be judged |
| Option tiles | Show the player's own current look, not a fixed example | Better preview; same tile size |
| Map tags | Names are Nunito, not Pixelify Sans, and the crown mark is a 2x pixel crown | The map page is a web view without the app font |
| Web build | Screenshots are browser captures | Not device evidence |
| Not designed, not built | Onboarding character step, loading/save-failed/offline states beyond the existing notices, crown in Collection, guild tags, Android | Listed as limits above |
