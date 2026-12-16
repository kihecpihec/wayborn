# Wayborn · Progression & Mastery

[Final implementation handoff](HANDOFF.md) · Approved design · M10.1 · 15 December 2026

[OpenPencil source](Mastery.fig) · [Offline review](review.html) · [Motion](review.html#9) · [Imported reference](Wayborn-reference.fig) · [Frame index](screens.json) · [Art manifest](art/layers.json)

Open the source and imported reference FIG files in OpenPencil 0.18.0. The first is the editable M10.1 document. The second is a separate import of the canonical [Wayborn source](../wayborn.pen) from dev `56645b5`. It includes 14 pages counting the generated Icons page. Keep the original as the authority for earlier screens. The archive is excluded. No original, application file, design token, server contract or migration changed.

The offline review runs by opening review.html with the repository present. Select a group, then a frame for the 780 × 1688 export. Motion plays the actual strips on demand. No account data, service calls or saved choices. All examples represent independent synthetic accounts unless linked below.

## Backdrop refinement

[Backdrop picker and art](../backdrops/README.md) · [Approved version before this change](Mastery-before-backdrops.fig)

The current source uses Sunward Vale as its sample equipped scene. Only the 50 stage areas across 46 frames changed. The other 18 exports are unchanged. The additional library page contains the six shared scene components. The selection flows and existing app screens live in Backdrops.fig. Earlier review notes below refer to the original pass.

## Scope and approvals

The [handoff](HANDOFF.md) consolidates the approval boundary, proposed gameplay values, animation contract and integration checks. The M10 planning register at `aef2a20` remains the reference for numbered decisions. Presentation is approved. The private title and frame selectors, Roman tier labels and external patch numbers stay as designed. Public showcase publishing and inspection belong to later phases.

## Walkthrough and acceptance examples

The feature goal is to make an ordinary confirmed adventure rewarding even on familiar ground. Never blend projected and confirmed progress. Bar fill uses XP above the current threshold divided by the level span. Show the next gear distance independently of the pin. Remaining figures always use the confirmed total.

| Frames | Given and when | Expected design |
| --- | --- | --- |
| D01 → L01 → L03–04 | Open Profile’s level row at 18,360 XP | Level 19, 1,260 of 1,900, with 640 XP to level 20 and 11,640 to level 25. Open any gear row to preview. L05 starts at verified zero. L06 continues after 100. |
| R04 → R01 → L02 → C02–03 → D07 → S08 | Save locally, then confirm 760 XP | Estimate stays outside the bar. 19,120 total, 120 of 2,000, five Coins and one jacket. Compare saved appearance, explicitly save and await confirmation. Close or back discards a preview. D06 replay is presentation only. |
| R07, R08, L07–08 | Cross an ordinary level, claim goal XP or jump from level 4 to 11 | Compact line for an ordinary level. Goal and level reasons stay separate. One skippable batch receipt for 25 ordinary plus 65 achievement Coins and two items. No replay payment. |
| M01–08, D02–03 | Select Mastery inside Goals | All paths advance independently. Today's progress and lifetime days stay separate. A UTC finish date counts at most once on each path. Ladder steps are 1, 5, 20, 50, 100, 200, 365, then each additional 365 days. The local midnight equivalent in M07 is illustrative. |
| T01–08, D08 | Pin or replace a target and confirm one or two walks | A 3.2 km walk, 100 revisits and a valid self-held loop qualify all paths and one crest. Splitting across two subthreshold walks can advance days without a crest. Replace and remove require no reset. A failed change keeps the prior pin. Late sync can add a past day without reopening an expired goal. |
| R02–03 | All paths start at 19 and that familiar walk confirms | Zero discovery and capture XP. Three complete Signature items and one first-time crest together. No mastery currency. |
| R05–06, D04, S05 | Return at level 100 with both achievements paid and the coat owned | One summary for 815 missing Coins and 11 new pieces. Verify only known evidence in the same environment. Unknown dates remain unknown. No duplicate grants or cross-environment transfer. |
| C01–08, D05, S07 | Inspect equipment, change a palette or reselect frame I after II | Owned, locked, preview, saved and equipped are distinct. All earlier styles remain available. No item or style gives power. Honors consume no equipment slots. |
| S01–06, M08 | Load, go offline, receive a rejection, refresh stale inventory or begin recording | Unknown totals stay absent. Recovery preserves the saved appearance. Keep the adventure banner, tabs and controls accessible. Queue any celebration until recording ends. |

The intended path rules are one valid confirmed captured enclosure even with no transfers, 20 places from new places plus whole groups of five revisits, and 3,000 walking-equivalent metres summed across modes before flooring. For Triple compass use one recorded mode and its 3/4/10 km Walk/Run/Cycle threshold. Do not combine outings for the crest. Confirmed UTC dates, qualifying evidence and wallet changes come from the server. No local inference from current territory.

## Native fit and accessibility

- Existing entry points are ProfileScreen, GoalsScreen, AdventureResult, CollectedScreen, CollectionScreen, ItemSheet, CustomizeScreen and WalletScreen. Keep the five tabs. Goals gains a segment beside existing goal content. The level row pushes progress. The wardrobe and pin actions use native sheets with a grabber, dismissal and focus return. Use a larger detent for large text. Preserve existing Activity history, sharing rules, map attribution and manual claims outside the shown portions.
- The library copies page 03 status, home, glass controls, primary and secondary actions, tab bar, recording banner and avatar references. Chrome instances override labels and icons. Lucide is for review only. Use SF Symbols or Material Symbols in the native client. UI uses existing tokens, Nunito and Pixelify Sans. Color and motion never carry status alone.
- Allow at least 44 pt hit areas, scroll overflow and reflow at large type as in S06. Read title, confirmed change, progress, next reward and actions in that order. Example announcement for R01 is “Level 20. 120 of 2,000 XP. 5 Coins added. Ridgeline jacket unlocked.” Read R04 as “Estimated 760 XP. Saved offline. Level 19 unchanged.” Read an equipped color by name. Read frame tiers as numbers. Hide decorative bursts, repeated art and sprites from focus.
- One selection haptic for tabs and options, light impact on a primary action, one success after confirmed settlement, error on failure. No reward haptic on opening, replay, pending estimates or historical rereads. Allow immediate skip. Required celebration timing is a 160 ms stepped reveal and 800 ms entrance, then optional idle. No audio, flashing or active recording effects. Instant stills for low power, Reduce Motion, chips and map. Preserve selected options even when effects are suppressed.
- Review differences from the older exports include a new Goals segment and private pin, the level and equipment links, a source-specific collection section, the new honors views and a separate estimate. The screens show the relevant viewport of longer lists. D01 uses the shared detail stage beside the profile stats so the avatar stands on the scene’s contact shadow. Existing profile controls, filters and full catalog remain available outside the shown views. The export is an iOS design reference. Android controls, text scaling, live haptics, screen reader behavior and physical-device performance remain unverified.

## Pixel masters and handoff

Run `python3 -I design/m10-1/atelier.py` from the repository root with Pillow to rebuild just this folder’s art. The hand-authored rows and sparse pixels use the checked-in character, art and mini2 definitions. No generated app sprite code or golden baseline is touched. Use the layer data for composition. The flattened PNGs are review and static assets. Keep the original Ranger coat. No new Founder art or unowned slot.

- A01–04 cover all 11 level pieces, item icons and map silhouettes. Pair the Expedition patch with a separate Pixelify level string at 125 and each later multiple of 25. A05–07 cover all three emblems, six title strings, both colors, equipment and frame motifs. A08 compares the combined looks on both bases. The crest is in T02 and D05.
- Asset stems are design IDs. Approve an explicit catalog mapping before integration. The manifest contains version, provenance, English names, descriptions, slot, anchors, palette keys, row data and PNG SHA-256 values. Sparse coordinates are row, column, color. A dot is transparent. Dyes only affect the specified item. Do not recolor the wearer or other layers.
- Preserve the existing back hair, back pack, body and eyes, outfit, straps, facial detail, facial hair, front hair and headwear order, including the poncho exception. Keep the 21 × 26 grid at 336 × 416, mini 13 × 15 at 130 × 150, face crop x4 y5 size 13 × 13 and 48 × 60 map box anchored at 24,50. Scale with nearest neighbor. The game’s face contrast rules still apply. The small combined glasses example uses the contrasting linen key on brown skin.
- Each motion strip contains eight horizontal 41 × 34 frames. Place the 21 × 26 avatar at 10,4 above the effect. Each entrance frame lasts 100 ms once and each idle frame lasts 200 ms looping. Atlas settles to the still. Keep a single lead entrance. The offline review exercises all seven looks. Motion is external to the editable FIG.
- OpenPencil 0.18 imported the original into a separate file. Strict-font rendering passed for the new document. MCP reopened both and reported available fonts. The new file has 56 UI states plus eight art proof frames, with separate text, images and component instances. The frame index uses stable names because document node IDs can change on import. The design review, art checks and repository checks supply no implementation, backend or device evidence.

Before implementation, record the remaining gameplay approvals and review the contracts and service evidence for phases A–C. No change to release readiness, roadmap, deployed environments or frozen specifications.
