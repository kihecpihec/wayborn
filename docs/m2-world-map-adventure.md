# M2 World Map and adventure experience (plan steps 1, 5, 6 and 7)

Status: implemented on branch `t3/m2-world-map-ui` and **approved by Ismar on 8 December 2026**
after testing on his iPhone ("it works and looks great"), with the decisions below. One
consolidated iPhone review; Android and the other checks in the limitations stay open.
It covers steps 1, 5, 6 and 7 of the [UI implementation plan](10-ui-implementation-plan.md)
and builds on the [UI foundation](ui-foundation.md), [native navigation](native-navigation.md)
and [authentication and onboarding](auth-onboarding.md).

Designs: page 04b, M2-01 and M2-03 to M2-15 (`design/M2-DESIGN-PACKAGE.md`), the page 03
boards and `Avatar / World presence`. M2-02 (mode selection) is M3 and was not built.
No territory, owner tags, loop or capture preview, capture XP, coins, goals or
notifications were added.

## What changed

| Area | Change | Files |
| --- | --- | --- |
| Fog of war (FOG-04, FOG-05) | A canvas in a Leaflet pane above the basemap draws the canonical stepped fog: a 12 pt grid anchored to world pixels, three bands (near `#e4edf7`, mid `#c3d4ea`, deep `#9db3d0`, chamfer distance 3 and 8 squares) and sparse plus-shaped stars. Revealed squares (confirmed or pending) are left transparent, so the basemap terrain shows unchanged; the old gold and navy cell fills and the basemap desaturation are gone. Pending ground gets only a 2 px ink edge, dash 4 on 4 off, where it meets fog; confirmed ground has none. The grid source is plain JavaScript shared by the WebView and Node tests. | `src/map/fogLayer.ts`, `src/map/mapDocument.ts` |
| Player marker | The pixel avatar sprite (`assets/ui/mini-default.png`, embedded as a data URI) on its ground ellipse replaces the SVG hero and gold halo. It dims while paused or stopped; a dashed gold uncertainty ring marks a weak or lost signal at the last accepted position (M2-12). | `src/map/mapSprites.ts`, `src/map/mapDocument.ts` |
| Trail | Ink casing with a gold line, a start square and a pause marker. Segments are never joined across a pause, interruption or GPS gap; earlier segments are kept as display state in the session (`trail`). | `src/adventure/trail.ts`, `src/WalkSession.tsx` |
| Map chrome (M2-01, M2-03, M2-04, M2-11 to M2-14) | Full-screen map with glass chrome: player chip (confirmed level and XP only), live HUD (distance, active time, Walk / Paused / Stopped chip), dashed discovery estimate chip ("6 new places · ≈ +60 XP · pending"), layers and recenter glass buttons, GPS status chip, map notices, Start adventure / Cancel GPS search / Pause plus the finish flag, and non-modal floating panels for paused, interrupted and recovery. The camera keeps the player between the HUD and the controls or open sheet. Attribution stays visible above the controls. | `src/map/MapHome.tsx`, `src/map/mapScreen.ts`, `src/ui/WorldMap.tsx` |
| Finish confirmation (M2-05) | iOS system action sheet, Android system alert, and a drawn equivalent in the browser build (`ConfirmHost`). Nothing changes until the player confirms; the tabs cannot be used while it is open. | `src/ui/Confirm.tsx` |
| Recovery (M2-14) | A draft left by an earlier app run is shown on the Map with its trail, distance, active time and estimated new places, with Continue (until three hours after the last reading), Finish and save, or Discard adventure (destructive, confirmed). Other tabs show an "Interrupted · Walk" banner and Activity points to the Map. | `src/map/MapHome.tsx`, `src/adventure/useStoredAdventure.ts`, `src/adventure/adventureSummary.ts` |
| Results and sync (M2-06, M2-07, M2-08, M2-10) | One route `/adventure/[id]`, presented as a native form sheet (`fitToContents`, system grabber, 34 pt corners). It opens only after `finish()` has stored the adventure and its queue entry, and reads everything from storage, so reopening from Activity shows the same adventure. Pending: area headline, places, "≈ +XP" estimate, "TOTAL · ESTIMATE (≈)", level bar with the dashed estimate, sync chip. Confirmed: server places and XP only, "Confirmed by Wayborn · time", XP to the next level. Rejected: reason, stats, Keep on this device or Discard adventure…. `clock_ahead`: the clock check with Try again now. Success haptic only when the server confirms while the sheet is open; error haptic on a rejection. | `src/adventure/AdventureResult.tsx`, `src/adventure/adventureResultModel.ts`, `src/app/(app)/adventure/[id].tsx` |
| Activity (M2-09) | Adventure cards, newest first, grouped Today and Earlier, with distance, active time, places and area, XP (estimate in Nunito with "≈", confirmed in Pixelify) and the `M2 / Sync status` chip; a card opens the result sheet. Storage and sync problems are map notices; Sync now stays. The current adventure is shown by the banner, not a card. | `src/ActivityList.tsx` |
| GPS, offline and errors | Notices for location not allowed / off (with Settings), weak signal, signal lost, GPS unavailable, offline (`expo-network`), storage unavailable and save failed. The session records why an adventure stopped (`notice` is now a kind, not a string); the lifecycle reducer is unchanged. | `src/adventure/useForegroundWalk.ts`, `src/map/mapScreen.ts`, `src/useOnline.ts` |
| Glass | `GlassSurface`: Liquid Glass (`expo-glass-effect`) on iOS 26 and later, system blur (`expo-blur`) under the translucent navy fill on older iOS and the web build, the translucent fill on Android, opaque navy with Reduce Transparency. Used by glass chips, round buttons, notices, the banner panel, floating panels and the HUD. | `src/ui/Glass.tsx` |
| Copy | "Adventure" replaces "walk" in player-facing copy, including `syncCopy.ts` and store errors (decision 13, foundation L11). Contracts, storage and type labels ("Walk") are unchanged. | `src/sync/syncCopy.ts`, `src/storage/accountWalkStore.ts`, `src/sync/syncController.ts` |
| Display rules | Area format (decision 15), places, estimated discovery XP (10 per place, xp-rules-v1 trial) and level bounds (50 × n × (n − 1), D07) for display only; the server stays authoritative. | `src/progressDisplay.ts` |

Dependencies added with `npx expo install` (SDK 58, all included in Expo Go):
`expo-glass-effect ~58.0.6`, `expo-blur ~58.0.6`, `expo-network ~58.0.6`. This settles the
glass part of foundation limitation L1.

Unchanged: the walking rules, evaluator, `DiscoveryView`, `foregroundWalk` lifecycle,
recorder, storage schema, sync worker and server. Recording still lives in
`WalkSessionProvider` above the tabs; switching tabs never pauses, finishes or discards.

## Visual comparison

Side-by-side images (design export scaled to 390×844 next to a 390×844 render with iPhone
14 insets) are in [`testing/m2-world-map/`](testing/m2-world-map/): M2-01, M2-03 to M2-13
and M2-15. M2-07, M2-08 and M2-10 show the sheet from the development showcase (they need a
synced backend to reach in the browser); M2-14 is in the showcase only (it needs native
storage). These are **web renders, not device evidence**.

### Visual deviations

| # | Deviation | Reason | Decision needed? |
| --- | --- | --- | --- |
| 1 | No permanent location text on the idle Map (as M2-01). Onboarding (ENT-06, ENT-11) carries the explanation; a player who chose "Not now" there sees it in a native confirmation before the system request. The ENT-06 detail and ENT-11 safety line are reworded to cover "with the app open" and "routes aren't checked". | Decided by Ismar, 8 Dec 2026; ACCESS-03 changed (change record 0022). | Decided. The contextual confirmation is not drawn; design may draw it. |
| 2 | Resolved 9 Dec 2026 (D18, automatic GPS recovery): weak GPS keeps recording as drawn in M2-12 (Walk chip, Pause and the flag, the "Weak GPS signal" notice in place of the GPS chip, dashed ring). Not drawn: "GPS signal lost" after 15 s without a fix, "Still no reliable GPS" after 60 s, and "Still searching for GPS" during a long search, all on the `M2 / Map notice` gps-lost variant. | D18 (change record 0024). | Design: confirm the lost and 60 s notice copy. |
| 3 | An in-session interruption (backgrounding, signal timeout) uses the M2-14 panel layout with Resume and Finish adventure. | M2-14 covers recovery after a restart; LIFE-02 requires Resume after backgrounding in the same session. | Approved by Ismar, 8 Dec 2026. Replaced 25 December 2026: both cases show Continue, save and throw away ([Map frames 32 to 35](../design/places/map/README.md)). |
| 4 | Fog and reveal are quantized to a 12 pt world grid; a resolution-11 cell becomes a stepped block, and at low zoom a cell shows at least one square. | Matches the stepped canonical frames; the exact cell shape is not drawn in the design. | No. Check on device. |
| 5 | Attribution reads "© OpenStreetMap contributors, © OpenMapTiles · OpenFreeMap" instead of "Wayborn pixel style", and sits just above the lowest control group. | Provider attribution is mandatory (MAP-03). | No. |
| 6 | The result sheet's level bar shows the confirmed totals from the last progress page; the player chip and sheet show level 1 until the first sync. | Confirmed values only (PROGRESS). | No. |
| 7 | M2-07's line "Estimated 6 places. One was already discovered on another of your devices" becomes "1 place on this route was already discovered, so it earns no new XP" from the server's `revisitedCellCount`. | Once confirmed, the earlier estimate is no longer knowable without storing it. | Design: confirm copy. |
| 8 | Recovery and the banner say "Interrupted · Walk / Finish or discard it on the Map". | Banner variants for recovery are not drawn (native navigation N5). | Approved by Ismar, 8 Dec 2026. Replaced 25 December 2026: both cases show Continue, save and throw away ([Map frames 32 to 35](../design/places/map/README.md)). |
| 9 | Browser only: sheets are drawn (no native form sheet), JavaScript tabs, Pixelify titles cannot auto-shrink ("Adventure not accept…" truncates at 390 pt on the web; iOS shrinks it). | Platform. | No. |
| 10 | Icons are SF Symbols / Material Symbols (`square.3.layers.3d`, `clock.arrow.circlepath`, `archivebox`, `arrow.clockwise` added). | Lucide is a stand-in. | Icon review (foundation L3). |
| 11 | The completion sheet dims nothing and the map stays interactive behind it only on iOS where the system allows; the medium detent is `fitToContents`. | Expo Router form sheet. | Check on device. |

## Tests and checks

New and changed cases (expected values written by hand from the specifications and designs):

- **FOG-04** (`ui/fog.spec.ts`, browser): renders a confirmed cell, a pending neighbour and
  fog, in the pixel and standard styles; reads the fog canvas pixels: revealed ground is
  transparent, fog is one of the three fog colours, the dashed ink edge exists and belongs to
  the pending cell only, the basemap has no filter, attribution stays visible.
- **FOG-05** (`acceptance/exerciseFogRejection.ts`, real SQLite and the account store): a
  pending walk overlapping confirmed discovery is rejected; its pending-only ground returns to
  fog with no outline, the confirmed cell stays revealed, and all samples remain stored.
- **PROGRESS-03** (domain): the scenario's five areas and the zero-place headline.
- `src/worldMap.test.ts`: Map states and notices, result sheet models (M2-06/07/08/10), level
  bounds, trail segments, stored-adventure totals, fog bands and edges, recovery banner, and
  the avatar sprite matching the asset.
- **ACCESS-03** (changed contract): the idle Map shows no explanation; Start adventure shows
  the explanation before any location request, Not now makes no request, Continue starts.
- Existing browser cases MAP-01..03, LIFE-01, LIFE-03, STARTUP-01, NAV-01, NAV-03..07
  and AUTH-08/11 now drive the new controls and copy; their scenarios and assertions are
  unchanged (NAV-01 additionally checks that the tabs are blocked while the confirmation is
  open). `syncCopy` tests follow the renamed copy and the new chip mapping.
- FOG, PROGRESS and NAV stay **planned**: FOG-01..03, NAV-02 and PROGRESS-01/02/04 need the
  backend or native storage. ACCESS-03 is the only contract change (change record 0022); no status changed.

Results on 8 December 2026 (local): `npm run typecheck`, `npm run lint`, `npm run test:unit`
(201 passing), `npm run build:web`, all 34 Playwright UI specs, and from the repository root
`check_docs.py`, `specifications.py`, `check_baseline.py`, `test_baseline.py`,
`check_contract.py`, `check_runtime_compat.py`. `npm run test:acceptance`: 95 passing, 88 TODO,
13 failing; the failures are the backend cases (GEO-01, API-01..06, SYNC-01/02/03/05,
RECONCILE-01, real Edge HTTP) because the local Supabase stack runs without the Edge runtime,
as recorded for the earlier UI steps; CI serves the function. `npx expo-doctor` reports seven
SDK patch updates that predate this branch (expo, expo-router, expo-location and others); they
were not changed here.

## Fixes found during the first iPhone test (8 December 2026)

- **Every iPhone adventure was rejected** ("It could not be read", `invalid_payload`). iOS
  `expo-location` reports `timeIntervalSince1970 * 1000`, a fractional millisecond, while the
  expedition contract requires whole milliseconds (`isCount(recordedAt)`). Browsers and the
  automated tests always produce integers, so nothing caught it before a phone synced. The
  location adapter now floors the time (`src/location/locationFix.ts`, unit test in `worldMap.test.ts`).
  Adventures recorded before the fix keep their fractional times and stay rejected; discard them.
- **A GPS search that timed out before any fix** offered Resume and Finish and opened a result
  sheet although nothing was stored. It now shows "No GPS fix yet · Nothing was recorded" with
  Start adventure.

## Remaining limitations

| # | Limitation | What to do |
| --- | --- | --- |
| W1 | Device evidence is one iPhone review (iOS version not recorded); Android untested. | Record the iOS version next time; test Android (native navigation N2). |
| W2 | Liquid Glass, blur and Reduce Transparency paths are untested on a device. | Check every glass surface on iOS 26 and on iOS 18 or earlier. |
| W3 | Form sheet `fitToContents` height with the largest Dynamic Type size is untested; the content does not scroll. | Check M2-06 at the largest text size; switch to fixed detents if it clips. |
| W4 | Resolved in the M2 stabilization (9 Dec 2026): the fog canvas moves with the map pane and is redrawn only after the view moves 4 squares from where it was drawn, on zoom, resize or new discovery (FOG-04 panning case). Older-phone frame rate is still unmeasured. | Pan quickly on both reference phones. |
| W5 | Activity reads each stored adventure's samples once to show distance, active time and the estimate. | Store per-adventure totals at finish if large histories are slow. |
| W6 | Offline detection uses `expo-network`; recording never depends on it. | Check airplane mode on device. |
| W7 | Resolved 9 Dec 2026 by D18: weak or missing GPS never stops the watcher; rejected samples and 15 s silences break the segment; the first valid fix resumes tracking on a new segment; active time counts only within 15 s of the last valid fix; a warning haptic and notice after 60 s (LIFE-06..10). | Field walk under cover and in a dense street on both phones (D18 evidence). |
| W8 | Leaflet was loaded from unpkg at runtime, so a cold start without a connection showed no map, fog, trail or avatar, and MAP-02/MAP-03 depended on the CDN. Resolved 9 Dec 2026: Leaflet 1.9.4 is a pinned dependency inlined into the map document (`src/vendor/leafletSource.ts`, regenerated by `scripts/vendor-leaflet.mjs`, checked against the package by a unit test). Basemap tiles still need the network. | Check a cold start in airplane mode on device. |
| W9 | Reduce Motion was not read anywhere. Resolved 9 Dec 2026 for the map: the camera jumps instead of gliding and tiles and zoom do not animate. | Check on device with Reduce Motion on. |

## Consolidated iPhone review

Expo Go for SDK 58 contains every module used (`expo-glass-effect`, `expo-blur`,
`expo-network`, `expo-symbols`, `expo-haptics`). A development build made before this branch
must be rebuilt.

1. From `prototype/map`: `npm ci`, then `npm run start:iphone`; scan the QR code and open it in
   Expo Go. Sign in. Note the iOS version (26 shows Liquid Glass; 18 and earlier show blur).
2. **Idle Map (M2-01).** Fog in three stepped bands with stars; earlier confirmed or pending
   ground shows the real pixel terrain, pending ground with a thin dashed edge only. Player
   chip top left, layers and recenter buttons, attribution, Start adventure, native tabs.
   Toggle the layers button: the fog and reveal look the same on the standard map.
3. **GPS search (M2-11).** Indoors, Start adventure: "Waiting for a valid GPS fix…", dark
   Cancel GPS search, no avatar or timer. Cancel returns to idle.
4. **Recording (M2-03).** Outdoors, start and walk: HUD distance and time, Walk chip, gold trail
   with a start square, the pixel avatar, fog clearing to terrain with a dashed edge, the
   "≈ +XP · pending" chip once new places appear, "GPS good · Recording". Light haptic on
   Start and Pause. Pan away: recenter returns; nothing changes the totals.
5. **Tabs while recording (M2-15, M2-09).** Visit every tab: banner with live time and
   distance; the Map is unchanged on return.
6. **Offline (M2-13).** Airplane mode while recording: "You're offline" notice; recording
   continues; areas never loaded show fog blue "Map not loaded". Turn it off again.
7. **Paused (M2-04).** Pause: floating panel with distance, active time and paused time
   counting up, Resume and Finish adventure; tabs usable; the trail ends with a pause marker.
8. **Finish (M2-05).** Finish adventure: system action sheet. Keep going changes nothing.
   Finish adventure: light haptic, then the completion sheet (M2-06) with the system grabber,
   area headline, estimate, dashed estimate on the level bar and the sync chip. Pull it down
   or tap Done; open it again from Activity.
9. **Sync results (M2-07 to M2-10).** With the hosted backend, watch the chip go from waiting
   to uploading to "Confirmed · n new places · +XP" (success haptic only then), the dashed
   edge disappear from confirmed ground, and the confirmed sheet. Rejections and the clock
   check can be reviewed in the showcase (`npm run showcase:iphone`, sections "World Map
   chrome" and "Adventure results").
10. **Weak or lost signal (M2-12, D18).** Under heavy cover: the "Weak GPS signal" notice,
    dashed ring, recording continues (Walk chip, Pause); distance stops; after 15 s without a
    fix "GPS signal lost"; after 60 s a warning haptic and "Still no reliable GPS"; back in the
    open, tracking resumes by itself on a new trail segment.
11. **Background and recovery (M2-14, D19).** While recording on a native build, lock the phone, then
    open another app, and return: recording continued (iOS shows the location indicator, Android a
    notification) and nothing was lost. In the browser, hiding the page shows the Adventure
    interrupted moment with Continue, Finish and save and Discard adventure. Then force-quit while
    recording and reopen: the same three choices; Continue goes on with the same adventure; other tabs
    show the "Interrupted · Walk" banner.
12. **Location denied (M2-11b).** Deny location for Wayborn in Settings, Start adventure:
    "Location is off for Wayborn" with Settings, which opens the app's settings.
13. Accessibility: VoiceOver on the HUD, chips, round buttons, panels and the sheet; the
    largest text size on the sheet (W3); Reduce Transparency (glass becomes opaque).
14. Record the results in the device evidence table below.

## Device evidence

| Date | Device and build | What was checked | Result | Reviewer |
| --- | --- | --- | --- | --- |
| 8 December 2026 | Ismar's iPhone (iOS version not recorded), Expo Go SDK 58 via Expo tunnel, hosted development backend with a pre-verified test account | The World Map and adventure flow end to end, including sync after the iOS timestamp fix | Passed: "it works and looks great", approved | Ismar |

Not reported individually: each numbered review step, VoiceOver, the largest text size,
Reduce Transparency, haptics and Android (W1 to W3). This is device evidence for the M2
World Map UI, not for LIFE-02 or the GPS field scenarios.

A reusable, pre-verified account on the hosted development backend exists for further
device testing. Its credentials are kept outside the repository and must never be committed.
| 9 December 2026 | Ismar's iPhone (iOS version not recorded), Expo Go SDK 58, hosted development backend with the reusable test account | Consolidated stabilization review (consolidated checklist above) | Reviewed and approved by Ismar. No itemised per-step results, iOS version or screenshots were recorded, so W1 to W3, the Android check, the older-phone fog frame rate and the D18 field walk (weak signal under cover, 15 s and 60 s thresholds on a real trail) remain unverified on a device | Ismar |
