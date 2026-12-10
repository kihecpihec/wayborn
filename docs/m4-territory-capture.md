# M4: territory capture and activity cards

Status: 10 December 2026. Built and tested locally (unit tests, the real local backend and a
browser). **Not deployed, and nothing has been tried on a phone.** The rules are D22 trial values with
no field evidence. Read with D15 and D22 in the [decision register](decisions/README.md), the CAPTURE,
CLAIM, TERRITORY, ACTIVITY and PRIVACY [specifications](specifications/FEATURES.md) and the
[device checklist](testing/m4-device-evidence.md).

## What a player gets

- **Username** (onboarding step for new players, Settings → Account, and a Map button for players who
  have none). Without one, adventures record discovery only.
- **While recording:** "Close the loop · 98 m" near the start, a gold ring on it, a dashed outline and
  "Preview ≈ 4.1 ha · pending" once a loop closes, and the cleared interior with the pending edge. At the
  first closed loop ever, the ownership explanation.
- **Result sheet and Activity:** a capture line (area, rival it was taken from, capture XP), the captured
  zone drawn as pixel blocks, active and elapsed time, and how much of it the player holds now.
- **Map:** current territory inside the player's revealed map only, own green and rivals red, with name
  tags; tapping opens the area visible to the player (own: also the last capture date).

## Contracts and compatibility

| Area | Change |
| --- | --- |
| Rules | `src/rules/capture.ts` (`capture-rules-v1`) is shared by the phone preview and the Edge function. The movement evaluator only gained an accepted-fix reader; its cells are unchanged (existing geography tests pass). |
| Wire | `CommitRequest.captureRules` (optional). `ExpeditionResult.capture` (only when requested). Progress change type `capture`; XP reason `capture_area`. RPCs `set_display_name`, `territory_view`. |
| Database | `202612110001_territory_capture.sql`: `profiles.display_name`, `territory`, `capture_reveals`, `captures`, and `p_capture` (default null) on `finalize_expedition` and `commit_submission`. Same transaction as before; no second award path. |
| Device storage | `PRAGMA user_version` 4: `walk_meta.capture_rules`, `revealed_cell`, `confirmed_capture`, `territory_cache`; the progress cursor restarts once so captures are fetched. |

Installed M3 apps keep working against the new backend: they send no `captureRules`, get no `capture`
field and ignore the `capture` change and `capture_area` XP rows. Walks already queued on a phone keep
discovery only.

**Order matters:** apply the migration, then deploy the function, then publish the app update. A new app
against the old function would have its commits rejected as `invalid_payload`, which is terminal (the
walk is kept on the phone but not retried).

No native dependency or Expo config changed, so the app can ship as an over-the-air update. The iOS
location purpose string correction is held back for the next native build
([beta distribution](beta-distribution.md)).

## Release order (nothing below has been run)

Merging to `dev` publishes the app update automatically, so the backend goes first, from this branch:

```sh
npx --yes supabase@2.122.1 link --project-ref hltnlqwlfswepktnkcvp
npx --yes supabase@2.122.1 db push --linked --dry-run   # expect exactly 202612110001
npx --yes supabase@2.122.1 db push --linked
npx --yes supabase@2.122.1 functions deploy expeditions --project-ref hltnlqwlfswepktnkcvp --no-verify-jwt
```

Then check that an installed M3 app still syncs a walk, and merge.

## For Hanan (rules owner): what changes in your area

- D22 resolves D03: thresholds, no path band for open or large routes, per-mode loop limits (D14).
- `evaluator.ts` exports `crossedCells` and `acceptedFixes`; the latter skips cell coverage.
- Please check the geometry (`capture.ts`), the limits and the 5 XP per cell against real routes.

## Not built

Guild filter and guild territory (M7), sharing and audiences (M6), territory-loss alerts (M6), viewport
filtering of the territory request (it pages the whole revealed set), coins, cosmetics and shop (M5),
username moderation beyond a word list (an operator clears a bad name in the database).

## Deviations from the canonical frames

| Frame | Deviation | Why |
| --- | --- | --- |
| MAP-03/06/08 | Native tabs stay visible while recording | D17 supersedes the frames. |
| MAP-08 | Pending interior is cleared fog with a dashed edge, not a stepped colour fill; no separate capture XP chip | The fog rule: pending ground never gets a solid fill. |
| MAP-10 | No "Zone captured" banner or sparks | Not built; the preview chip and a haptic mark the closure. |
| MAP-04/09 | Floating panel, not a native detent sheet; no place names; no "You see 100%" | No geocoding exists; own territory is always fully revealed to its owner. |
| MAP-04/09 | Cells are outlined as hexagons, not stepped pixel edges; tags use Nunito, not Pixelify Sans | The map page has no pixel font and no stepped territory renderer yet. |
| MAP-24 | Shorter copy; "Rivals" uses a warning icon | Icon set has no crossed swords. |
| ENT-04 | No avatar card, no live availability check; "Choose a name later" added | Availability is checked on save; skipping avoids blocking onboarding when the request fails. |
| MAP-05 | The zone picture on the result sheet is small | The native sheet cannot scroll. |
| ACT-01/04 | Zone drawn as blocks without the basemap; no title, route line or audience row | No route images; sharing is M6. |
| M2 copy | Several location and GPS warnings are shorter | Requested on 10 December 2026. |

Browser screenshots (390 × 844, web build, synthetic route; territory in the MAP-04 shot was drawn
directly into the map page): [`testing/m4-screens/`](testing/m4-screens/). Compare with
`design/exports/world-map-adventure/` (`vGDSb`, `cXicS`, `ruNT7`, `uUbkm`, `TPImf`),
`design/exports/activity-history/Fy8DV.png` and `design/exports/auth-onboarding/r8fUk.png`. The MAP-05
shot predates the smaller zone picture. These are not device evidence.
