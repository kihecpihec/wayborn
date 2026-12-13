# World map and adventure gameplay (native direction)

> **Milestone note (7 Dec 2026):** these screens include territory capture and are the **M4** reference. For M2
> (walking and discovery only) implement page **04b M2 Movement & Discovery** instead; see `M2-DESIGN-PACKAGE.md`.

Page **04 World Map & Adventure** in `wayborn.pen` (page 16 before the 7 Dec 2026 consolidation). Canonical references; they replace the superseded
MAP-01 to MAP-05 and the matching drafts. 2x exports in `exports/world-map-adventure/`. Follows
`DESIGN_GUIDELINES.md` (Native experience. Pixelated world.). Nothing was tested on a device.

| ID | Screen | Node |
| --- | --- | --- |
| MAP-01 | Idle world map | fZwfz |
| MAP-02 | Adventure mode selection (sheet) | kxkXb |
| MAP-03 | Active adventure tracking | ruNT7 |
| MAP-08 | Closing the loop | vGDSb |
| MAP-10 | Territory captured feedback | eozek |
| MAP-06 | Paused adventure (sheet) | DmeiF |
| MAP-04 | Rival territory details (sheet) | uUbkm |
| MAP-09 | Own territory details (sheet) | M9404I |
| MAP-05 | Adventure completion (sheet) | TPImf |
| MAP-24 | First capture explanation (sheet, shown once) | cXicS |

## What is preserved
Pixel basemap, stepped fog, territory colors and owner tags, the reveal ring and the equipped
avatar as the moving player marker (shared `Avatar / World presence` component with the heading
wedge), trail and loop geometry, and every gameplay rule below. The superseded Refined World Map, kept as the art source, is archived in `archive/wayborn-explorations.pen`, page 08.

## Native components (page 03 Native Design System & Shared Components)
`Native / Status bar`, `Home indicator`, `Glass round button`, `Chip · glass`, `Chip · gold`,
`Primary button`, `Secondary button`, `Stat`, `Player chip`, `Tab bar · Map`. All screens instantiate
them; override text, icon and fill per use. Sheets (grabber, 34px corners) share one construction
pattern. Reuse these instead of redrawing chrome.

## Flow and behavior
1. **Idle (MAP-01):** map-first; one gold Start adventure; system tab bar. Browsing and panning never
   start recording or grant progress.
2. **Mode (MAP-02):** medium-detent sheet. Walk, Run, Cycle default to the saved specialization and
   apply to this adventure only. Mode and rules version lock on start; switching means finish and
   start another. Selection tick, light impact on Begin.
3. **Active (MAP-03):** *(superseded 7 Dec 2026: native tabs now stay visible while recording and paused, with the active-adventure banner on other tabs; see M2-03, M2-15 and `DESIGN_GUIDELINES.md` decision 10. Update before M4.)* Recording mode hides the tab bar. Glass HUD with distance, active time and
   the locked mode; fog clears along accepted movement; discovery XP is a dashed provisional chip;
   GPS chip; Pause primary, Finish secondary. Gaps are never bridged.
4. **Closing the loop (MAP-08):** pulsing start point, "Close the loop" distance chip, dashed
   provisional capture preview. Invalid, self-crossing, gapped or too-small loops explain zero capture
   without inventing rewards.
5. **Capture feedback (MAP-10):** route draws solid, the zone fills stepped in the owner color, pixel
   sparks, dashed estimated callouts, banner "Zone captured · pending". Only the overlapped part of a
   rival zone transfers. Medium impact on closure; a success haptic only after server confirmation.
6. **Paused (MAP-06):** small-detent sheet; trail ends at the pause point; paused time is shown and
   not counted. Resume keeps the mode. Finish adventure uses a native confirmation (not drawn).
7. **Territory details (MAP-04, MAP-09; corrected 7 Dec 2026 so that nothing under fog is outlined or measured):** medium-detent sheet, map stays interactive. Rival: owner's
   in-game display name and the area visible to you only; the outline is clipped by fog, and the zone's
   total size or hidden share is never shown. Own: area held, capture date, and the permanently revealed
   ground shown separately from mutable ownership. Recapturing your own zone earns no capture XP.
8. **Completion (MAP-05):** adventure is persisted on the device before this sheet. Separate estimated
   discovery and capture lines, estimated total, confirmed level bar with a dashed not-yet-added
   estimate, "Saved on this device · syncing". Done returns to the map; the Journal shows the pending
   card. The server confirms or adjusts; retries are idempotent.

## Confirmed decisions applied (7 Dec 2026, `DESIGN_GUIDELINES.md` §9)
- Discovery clears the fog to the real pixel-art terrain; no solid gold or coloured discovery cells. Ground
  revealed by capture looks the same as walked ground, while rewards stay separate.
- Discovery is reported as area and as places (MAP-05 shows "1.3 ha newly discovered · 6 places").
- Recapturing ground you already own earns no capture XP.
- **MAP-24 First capture explanation:** a one-time large-detent sheet over the capture moment. It explains
  that players who revealed the area see the territory under your display name, that discovery and
  captured ground stay revealed, and that rivals can take only the part their loop overlaps. Trigger
  timing and final copy are still to define.

## Not designed yet
Weak GPS, finish confirmation, offline recording, sync pending/confirmed/rejected, clock errors, GPS acquisition,
permission lost and interruption recovery now have native M2 versions on page 04b (`M2-DESIGN-PACKAGE.md`).
Still missing: map layers, map unavailable as a full state, browse preview, overlapping and invalid capture
states, save failed. They stay as draft state references and need native versions.
Haptics, motion, rotation of the heading cue and the real GPS marker behavior are unverified.
