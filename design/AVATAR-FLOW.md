# Profile, wardrobe and world identity

**Superseded by PRF-01 and COS-01** (`wayborn.pen` page 07). Archived on page **17 Superseded · Profile & Avatar flow** in `archive/wayborn-explorations.pen`; the shared avatar components now live on `wayborn.pen` page 03. Historical description follows: page **12 Profile & Avatar Flow**. PRF-01 Main Profile uses the
PRF2-B status composition with a pixel-world stage and a small in-world identity
preview. AVT-01 Customize Avatar converts PRF2-C into a secondary appearance screen.
The original avatar artwork is preserved at `assets/profile-player-v2.png`.

## Shared system

`Avatar / Equipped identity` is one reusable component. Large profile presentation,
wardrobe preview and `Avatar / World presence` reference it. The map presence uses
a 36×51 display with a dark, pale-outlined ground base. The small rendering preserves
the cap, outfit and backpack identity; it is not a separate character illustration.
The five refined map HUDs use this same artwork, replacing the older portrait.

Map idle/start/active/rival states replace the generic arrow with this avatar.
Its foot anchor stays at the original accepted player position. The result screen
has no live marker; its HUD carries the same identity. No synthetic live location
is added to the historical result. No directional cue is added without a reliable
heading. Movement animation and directional sprites remain implementation work.
GPS failure must retain the last accepted position with uncertainty; camera panning
never moves the gameplay position or grants progress.

## Screen flow

Map Profile tab → PRF-01 Main Profile → Customize avatar → AVT-01 Customize Avatar.
Back returns to profile. Save commits the selected equipped appearance and updates
profile, HUD and map from the same account-bound appearance. The mockup depicts an
already-equipped Gold cap; pending/error save states still need implementation design.
Appearance affects no gameplay attributes. Specialization remains independent.
Head/outfit/pack taxonomy, specific items, catalog/shop and save interaction are draft
proposals. No purchase flow or shop screen is introduced in this pass.

## Navigation

The profile and wardrobe share the aligned five-cell navigation from pass 2.
The refined map screens with persistent navigation now reuse that component with
Map selected. Selection changes color/background only, never icon position or label
baseline. Each 78-pixel cell centers a 22-pixel icon at y=15 and label at y=44.
Contextual map sheets/results retain their existing navigation visibility.

## Review evidence and scope

Rendered idle map, active map, Main Profile and wardrobe together. Inspected shared
sprite scaling, ground anchoring, HUD identity and category layout. Final profile-flow
bounds check reports no clipping. Seven 2× references are in `exports/avatar-flow/`.
The map references in `exports/app/` are refreshed. No application source, gameplay,
backend, commits or pushes are part of this design pass. Animation, device readability
and backend appearance synchronization are not claimed as tested.
