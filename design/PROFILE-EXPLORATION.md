> REJECTED / OBSOLETE FIRST PASS. Superseded by PROFILE-V2.md. Retained only as history.

# Character Profile / focused exploration

Scope: three main Character Profile concepts only. Page: archived on **15 Rejected · Profile pass 1** in `archive/wayborn-explorations.pen` (formerly in `wayborn.pen`).
No other feature has been redesigned. Original refined map flow and branding are
preserved. The earlier mass-generated screens are draft wireframes, not approved
implementation references; their inventory remains intact.

## Goal and review criteria

The character must be the focal point, with meaningful level/XP, a visible movement
specialization, permanent discovery versus current territory, earned achievements
and a clear cosmetic-customization entry. All UI is editable in Pencil; only the
original character and forest illustration are raster artwork. No map crop is used.
All concepts use Pixelify Sans, Nunito and the established navy/gold/cream/mint palette.
Frames are 430 × 932 logical pixels; exported PNGs are 860 × 1864.

## Three directions

| ID | Composition | Character / progression | Customization |
| --- | --- | --- | --- |
| PRF-A | Starlit Wanderer | Full-body figure in a twilight forest, level crest beside it, gold XP seam beneath; discovery ledger and trophy medallions below | Shirt control on stage |
| PRF-B | Travelers Folio | Portrait inkplate beside an oversized level and vertical XP ruler; editorial folio spine and exploration record | Change look alongside portrait |
| PRF-C | The Living Standard | Sage character insignia, offset level typography, dark identity ribbon and a trophy strip | Style on the character field |

Same illustrative player in every concept: Ismar, Walker, level 12,
2,545 / 3,000 XP, 455 XP to level 13, 12.6 ha lifetime discovery, 3.2 ha currently
held. These figures are coherent review data, not a production reward schedule.
Achievement names First Steps, New Horizons and Trail Keeper are illustrative
labels, not approved achievement definitions or unlock thresholds.
The character costume and forest are art proposals. The scene and insignia imply
no live location, guild rank, combat ability, stat bonus or additional game system.

## Interaction intent

- Appearance/Change look/Style opens existing planned cosmetic customization.
- Walker opens the freely editable specialization preference. No active activity
  is relabeled, no permissions change and no rewards are recalculated.
- XP uses confirmed totals only. Pending adventure XP must remain separate.
- Discovered area is lifetime personal progress; held area is mutable ownership.
- Achievement medallions open the relevant achievement; the section arrow opens
  the collection. Unlocked medals here are illustrative confirmed-state examples.
- Coin entry (A/B) opens the confirmed wallet. No paid currency or combat equipment.
- Settings and the five existing primary tabs retain their established destinations.
  The navigation here is local to these profile explorations; other pages are unchanged.
- Icons need 48-pixel hit areas independent of glyph dimensions. Small labels are
  secondary; native implementation must honor screen readers, large text and insets.

These are static editable concepts, not wired gameplay prototypes. A device layout,
large-text rendition, animation states and native interaction implementation are not
claimed. Human selection should precede further screen design.

## Reference study

The user supplied Pokémon GO, Octopath and Stardew Valley references. Their useful
principles were character presence, progression hierarchy, trophy identity, expressive
sprite staging and the relationship between a portrait and a compact identity ledger.
No game UI was traced and no third-party game artwork was copied into the concepts.

- [Pokémon GO: Trainer Profile & Progress](https://niantic.helpshift.com/hc/en/6-pokemon-go/faq/82-viewing-your-trainer-profile-progress/) — official documentation groups avatar style, level progress and medals in the profile.
- [Pokémon GO: Avatar customization](https://scopelyexplore.helpshift.com/hc/en/5-pokemon-go/faq/1090-how-do-i-customize-my-avatar/) — avatar appearance as player identity.
- [Nintendo: Octopath Traveler II](https://www.nintendo.com/us/whatsnew/embark-on-an-adventure-with-eight-new-travelers-in-octopath-traveler-ii/) — expressive pixel characters and atmospheric scene staging, rather than importing its combat system.
- Stardew Valley: user-supplied inventory screenshot; portrait plus identity ledger as a compositional observation, not an inventory feature proposal.

## Artwork provenance

Built-in image generation produced `assets/profile-traveler-v1.png` (transparent
full-body original character) and `assets/profile-forest-v1.png` (decorative forest).
The character is shared by all three concepts, making composition comparison fair.
No flattened interface is generated. The brief excludes weapons, pets and magic.
The detailed generation briefs are recorded in `profile-art-prompts.json`.

## Craft review

Rendered all three directions twice and refined portrait sizes, boot framing,
achievement sizing/captions, contrast and the folio customization placement.
The final Pencil bounds pass reports no clipping on the Profile Exploration page.
A separate inspection of the high-resolution exports follows the live canvas render.
This is visual evidence, not accessibility certification or device testing.
