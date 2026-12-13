# Profile pass 2

**Superseded.** Archived on page **16 Exploration · Profile pass 2** in `archive/wayborn-explorations.pen` (formerly page 11 Profile Exploration).
The canonical profile is PRF-01 on `wayborn.pen` page 07. Rejected pass 1 concepts are on archive page 15.

- **PRF2-A / In-world Adventurer:** a playable sprite on Wayborn geography with a
  map-scale identity inset. Discovery, current ownership and completed adventures
  support the character rather than dominate the screen.
- **PRF2-B / RPG Status Screen:** navy HUD, sprite and exploration record side by
  side, compact progression and a shared-avatar identity strip.
- **PRF2-C / Wardrobe / Identity-first:** sprite preview with appearance categories,
  map-scale identity and a prominent customization entry. Head/outfit/pack category
  taxonomy is a draft proposal, not an approved inventory schema.

## Avatar identity

Every player has a personal customizable pixel avatar. The same equipped appearance
must drive the profile, the moving map avatar and the customization preview. These
concepts use the identical asset in large and small views to demonstrate that contract.
The map itself was not redesigned. Cosmetics change appearance, never gameplay power.
Shop details, specific cosmetic slots/catalog and purchase flow remain draft. The
avatar artwork, medal labels and numbers are illustrative. No combat stats or powers.

## Navigation

Five equal 78-pixel cells in a 390-pixel bar. Every icon is 22×22 at the same y=15;
each label is centered in its cell at y=44. Profile selection uses a centered 64×58
field and gold icon/text without changing position, size or baseline. This component
is scoped to the new profile concepts; existing map navigation remains untouched.

## Art and verification

Original built-in image generation: `assets/profile-player-v2.png`. Brief: a single
front-facing playable overworld sprite, coarse square pixel blocks, gold cap, navy
jacket, green backpack straps, tan trousers; transparent background; no scene, text,
weapons or detailed illustrative face. The generation is concept art, not a finished
animation sheet. All interface text, bars, controls and navigation are editable.

Rendered all three through Pencil and inspected them together. Final bounds check:
no clipping. Exports: `exports/profile-v2/PRF2-A.png`, `PRF2-B.png`, `PRF2-C.png` at
780×1688. Device accessibility and actual sprite animation are not claimed.
