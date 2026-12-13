# M2 design package: movement tracking and personal discovery

Status: **design preparation complete (7 December 2026); all M2 product decisions are recorded** (DESIGN_GUIDELINES
§9, decisions 10 to 15). Page **04b M2 Movement & Discovery (build in M2)** in `wayborn.pen`, with 16 frames:
15 to build in M2, and M2-02 kept as the M3 mode-selection design. Their components are on page 03, board "M2 discovery components (reusable)"
(`CHaN0`). The 2× exports are in `exports/m2-discovery/` (780×1688) and `exports/m2-discovery/components/CHaN0.png`.

Sources: the M2 specifications and implementation on `origin/dev` at `f5ae29a` (PR #26 merged), including the NAV, LIFE,
GPS, STORE, FOG, XP, SYNC, RECONCILE and PROGRESS features, D02, D05, D06, D07, D13, D15 and D16,
`docs/m2-work-plan.md`, `docs/m2-fog-layer.md` and `prototype/map/src/syncCopy.ts`. This pass did not modify `dev` or
any application code. No device testing was done.

## What to build in M2

Agents implementing M2 use **only** these frames, except M2-02, which is reserved for M3. Everything else on page 04 is reserved for M4.

| ID | Screen | Node | Board | Replaces or varies | Specifications |
| --- | --- | --- | --- | --- | --- |
| M2-01 | Idle world map; Start adventure begins a Walk directly | `uPalE` | `duzmE` | M2 variant of MAP-01 | MAP-01..05, NAV-04/05, FOG-01, LIFE-01 |
| M2-02 | Adventure mode selection · **reserved for M3, do not build in M2** | `VsUab` | `S4m64` | M3 variant of MAP-02 | LIFE-01/04, D05, D13 |
| M2-03 | Active discovery adventure | `bdwjH` | `iY9F5` | M2 variant of MAP-03 | LIFE, GPS-01..17, FOG-02/03, XP |
| M2-04 | Paused adventure | `mzA16` | `NM4e2` | M2 variant of MAP-06 | GPS-06/07, LIFE-02, NAV-03 |
| M2-05 | Finish confirmation | `UkCNJ` | `q9vtTS` | Native version of draft MAP-11 | NAV-01, STORE-02 |
| M2-06 | Adventure complete, pending sync | `hCP0s` | `Vqumc` | M2 variant of MAP-05, replaces draft MAP-13 | STORE-02, SYNC-01, XP-03, NAV-02 |
| M2-07 | Confirmed result (server adjusted) | `lnrdU` | `Rwvgq` | Replaces draft MAP-14 | SYNC-01/02, XP-01/02, RECONCILE-01, PROGRESS-01 |
| M2-08 | Rejected adventure | `XnEFS` | `WsIXD` | New | SYNC-03, SYNC-05, D16 |
| M2-09 | Activity: adventures, sync states, banner | `OPh6w` | `O8Zxr` | M2 variant of ACT-01 | NAV-02/03/05, SYNC-01..05, PROGRESS-02 |
| M2-10 | Clock check (held `clock_ahead`) | `AMN0z` | `k4ngG` | New | SYNC-05, D16 |
| M2-11 | Waiting for a valid GPS fix | `H4DJnE` | `CXKTj` | New | LIFE-04, GPS-01..05 |
| M2-11b | GPS unavailable or location off | `SjCh9` | `nnIey` | Replaces draft MAP-22 | LIFE-01, MAP rules |
| M2-12 | Weak GPS while recording | `kLdZr` | `KiOHQ` | Replaces draft MAP-07 | GPS-03/10/14/16/17, FOG-02 |
| M2-13 | Offline recording | `mP14z` | `QFApN` | Replaces draft MAP-12 | SYNC-01, MAP-02/04 |
| M2-14 | Interrupted adventure recovery: Finish and save or Discard | `PQi0Q` | `YAbi4` | Replaces draft MAP-15 | STORE-01/02, LIFE-02/05 |
| M2-15 | Another tab while recording (Guild placeholder) | `tv4Zj` | `gOecg` | New | NAV-03/04, docs/09 banner |

The page also has a status board (`BAdiz`). Page 04 has a "Milestone status · reserved for M4" note (`aOZrl`).

### Reserved for later milestones (do not build in M2)

| Milestone | Designs |
| --- | --- |
| M3 | M2-02 mode selection (Walk, Run, Cycle) and Run and Cycle in MAP-02 |
| M4 | MAP-01 to MAP-06, MAP-08 to MAP-10, MAP-24: territory, owner tags, loop closure, capture XP, territory details, first-capture explanation |
| M5 and later | Goals, coins, cosmetics shop, notifications inbox, guilds, friends (pages 07 to 10) |

## Shared components (page 03, board `CHaN0`)

Group states as variants. Do not duplicate full screens.

| Component | Node | Axis | Values | Used in |
| --- | --- | --- | --- | --- |
| `M2 / Sync status` | `mTyTe` | state | waiting, saving, uploading, retrying, clock, signin, offline, confirmed, rejected | M2-06, M2-07, cards |
| `M2 / GPS status` | `s47vwe` | state | good, acquiring, weak, lost, offline, paused | M2-03, M2-11 |
| `M2 / Active adventure banner` | `GgEO1` | state | recording, paused, attention (weak GPS) | M2-09, M2-15 and every non-Map tab; shows status, active time, distance and a Map capsule |
| `M2 / Map notice` | `BFOjU` | kind | weak-gps, gps-lost, gps-unavailable, permission, offline, tiles, storage, sample-cap | M2-11b, M2-12, M2-13 |
| `M2 / Adventure card` | `KnOta` | state | waiting, uploading, retrying, clock, signin, confirmed, rejected | M2-09 |

The screens also reuse the existing native components: status bar, glass buttons, chips, primary and secondary
buttons, stats, player chip and tab bar. They also reuse `Avatar / World presence` and the original basemap and fog
artwork.

### Copy mapping to dev (`syncCopy.ts`)

The sync copy follows dev's strings, with "adventure" replacing "walk" as the activity word (decision 13):

| Sync state on dev | Chip and card copy |
| --- | --- |
| `pending` (sync available) | Saved on this device · waiting to sync |
| `uploading` | Uploading to Wayborn… |
| `held`, retryable | Couldn't sync yet · retrying at {time} |
| `held`, `clock_ahead` | Check your phone's date and time (detail sheet M2-10) |
| `held`, `session_expired` | Sign in again to continue syncing |
| `rejected` | Not accepted · still on this device. The detail (M2-08) shows `REJECTION_REASON[code]` |
| `confirmed` | Confirmed · {n} new places · +{xp} XP |

## Gameplay and visual rules

- **No M4 or M5 features.** No territory, owner tags, loop or capture preview, coins, guilds, goals or notifications.
  The notifications button is removed from the M2 map.
- **Discovery clears the fog** to the real pixel terrain (decision 5). The reveal is drawn as the basemap image
  clipped to the revealed cells, above the fog, so the terrain underneath is shown unchanged.
- **Pending versus confirmed:**
  - Ground first revealed on an unconfirmed adventure carries only a thin dashed ink outline (2 px, 4 on and 4 off;
    decision 14).
  - Confirmed ground has no edge. After a rejection the pending ground goes back to fog.
  - Confirmed discovery is never touched by a rejection.
  - The outline never fills or tints the terrain, so it never obscures the map (recorded in `DEV-SPEC-CHANGES.md` §5).
- **Places and area.**
  - 1 place = 1 H3 resolution-11 cell (D02), about 0.2 ha.
  - Counts and XP use places: "6 new places · ≈ +60 XP".
  - The completion headline uses area: "1.3 ha newly discovered", with "6 places" in the detail.
  - Area format (decision 15): round to the nearest 100 m²; below 10,000 m² show square metres ("8,600 m²"),
    otherwise hectares with one decimal ("1.3 ha"). Zero new places: "No new ground this time".
  - On the server, area derives from the confirmed cell count.
- **XP follows `xp-rules-v1` (D07).**
  - Each new place is worth 10 XP. Level n starts at 50 × n × (n − 1).
  - The illustrative player is Level 12 with 7,480 XP confirmed; level 12 runs from 6,600 to 7,800 XP.
  - The completion bar shows the confirmed fill and the estimate as a separate dashed segment.
  - The confirmed result (M2-07) replaces the estimate: here the server confirmed 5 of the 6 estimated places, for
    7,530 XP. The estimate is never added on top.
- **Estimates use "≈" in Nunito.** Pixelify Sans renders "≈" as "=", so pixel-font totals carry the
  approximation in the label instead, for example "TOTAL · ESTIMATE (≈)". Avoid the "fi" ligature in Pixelify
  titles: "Adventure accepted" and "Adventure interrupted" are used for that reason.
- **Gaps are never bridged.**
  - Weak GPS (M2-12): the avatar stays at the last accepted position with a dashed uncertainty ring, and the trail
    stops.
  - Pause (M2-04), interruption (M2-14) and resume all start new segments.
- **Permission is not a fix (M2-11).** Nothing records and no avatar or timer appears until the first valid sample.
- **Offline recording is not an offline map (M2-13).** Tiles that were never loaded show a plain fog-blue
  "Map not loaded" placeholder. Attribution is always visible.
- **Persist before acknowledging.**
  - M2-06 appears only after the finished adventure and its queue entry are stored atomically.
  - Rejected and held adventures keep their samples until the player discards them (D16).
- **Haptics:**
  - Light impact on Begin and Finish.
  - A success haptic only when the server confirms (M2-07).
  - An error haptic on a rejection received in the foreground.
  - No reward haptics on estimates.

## Navigation during an adventure (confirmed product decision, 7 December 2026)

- **Native tabs stay visible and usable while an adventure is recording or paused**, and also while the GPS search
  runs (M2-11) and during recovery (M2-14). The only exception is while a native confirmation is open (M2-05):
  the dimmed tab bar can't be used until the player picks an action.
- Players can browse Activity, Guild, Goals and Profile without interrupting the adventure. Each tab becomes
  functional in its own milestone. In M2, Activity works (M2-09); Guild, Goals and Profile are placeholders, shown
  by M2-15.
- **Switching tabs never pauses, finishes or discards an adventure.** Location updates, the active-time clock,
  the durable sample writer and the pending reveal run in the session layer (dev's `WalkSessionProvider`), not in
  the Map route. Leaving the Map tab must not unmount them.
- On every tab except Map, `M2 / Active adventure banner` sits directly above the tab bar:
  - It shows the status (Recording, Paused, or Recording with weak GPS), the active time and the distance, both
    updating live.
  - Its gold "Map" capsule returns to the Map tab in the same state.
  - Use the `NativeTabs` bottom accessory where it is available, otherwise a pinned view above the bar.
  - It never appears on the Map tab, which shows the HUD instead.
- On the Map, the recording controls (Pause, the finish flag, notices) sit above the tab bar. The paused (M2-04)
  and recovery (M2-14) states are non-modal floating panels above the tab bar, not modal sheets, so the map and
  tabs stay usable.
- Backgrounding the app is different from switching tabs. In the M2 foreground alpha, backgrounding still
  interrupts recording (LIFE-02). Switching tabs inside the app never does.
- The capture-era frames MAP-03, MAP-06, MAP-08 and MAP-10 on page 04 still hide the tab bar. They must be
  updated to this rule before M4.

## Implementation notes and gaps found against dev

1. **Fog renderer.** Dev's `docs/m2-fog-layer.md` still draws confirmed cells in solid gold and provisional cells
   with a navy outline and lighter fill. M2-01, M2-03 and M2-07 need the confirmed decision 5 renderer: fog cleared,
   terrain unchanged, pending edge only. This requires the specification change in `DEV-SPEC-CHANGES.md` §5 and is
   a blocker for matching the design.
2. **Recovery actions (decided).** M2-14 offers Finish and save (primary) and Discard only. Dev's Activity
   "Keep this walk" maps to Finish and save; continuing after a restart is not offered in M2.
3. **Mode selection (decided).** Start adventure begins a Walk directly in M2. M2-02 is the M3 design.
4. **Terminology (decided, A-18).** "Adventure" for the activity, "Walk" for the activity type. Dev copy such as
   "Start walk" and syncCopy's "walk" must be renamed (`DEV-SPEC-CHANGES.md` §10).
5. **Tab bar.** Tabs stay visible during adventures. The banner placement assumes `NativeTabs` (A-17, `DEV-SPEC-CHANGES.md` §7). With dev's interim
   JavaScript `Tabs`, use a pinned view above the bar.
6. **Area format (decided).** Nearest 100 m²; m² below 10,000 m², otherwise ha with one decimal
   (`DEV-SPEC-CHANGES.md` §5).
7. **Not designed:**
   - the launch and restore screen (A-10);
   - separate Goals and Profile placeholders (A-09); they reuse the M2-15 pattern;
   - a coin-free M2 profile (A-40);
   - the second-device first sync (RECONCILE-01), which reuses M2-01 with a "Refreshing discovery…" status;
   - sign-out with pending work (draft MAP-23).

## Recorded decisions (7 December 2026)

Approved by the product owner; recorded in `DESIGN_GUIDELINES.md` §9 and `screen-manifest.json`
(`m2DesignPackage.decisions`).

| # | Decision | Applied to |
| --- | --- | --- |
| 10 | Native tabs stay visible while recording and paused; tab switches never change the adventure | M2-03, M2-04, M2-05, M2-09, M2-11 to M2-15, `M2 / Active adventure banner` |
| 11 | M2 starts a Walk directly; mode selection arrives in M3 | M2-01 and M2-11 notes; M2-02 relabelled "reserved for M3", button "Begin adventure" |
| 12 | Recovery offers Finish and save or Discard | M2-14: Continue removed, Finish and save primary, destructive Discard button |
| 13 | Adventure in UI, Walk as the activity type | M2-08 and M2-10 copy; type labels stay "Walk" |
| 14 | Pending discovery uses a thin dashed outline | Already drawn on M2-03, M2-04, M2-06, M2-12 to M2-14 |
| 15 | Area: nearest 100 m²; m² below 10,000 m², otherwise ha with one decimal | `M2 / Adventure card` values ("8,600 m²"); M2-06 notes |

## Verification

- All 16 frames were exported at 1× and 2× and inspected visually. After decisions 11 to 15 all 16 frames, the
  component board and the inventory were re-exported at 2× and the changed frames (M2-02, M2-08, M2-09, M2-10,
  M2-14) inspected again; 605 component instances, none broken.
- Pencil `Get` checks reported no clipped text in the frames, apart from known false positives on auto-layout text
  inside instances, which render correctly.
- Fixes made during the review:
  - camera offsets so that the player stays visible above sheets;
  - a contrast fix on M2-11;
  - control overlaps on M2-11b and M2-12;
  - the "≈" glyph in Pixelify Sans;
  - the "fi" ligature in two titles;
  - copy length on M2-08.
- Not verified: device rendering, Dynamic Type, screen readers, dark-mode variants, motion, haptics and real GPS
  behaviour.
