# M4: territory capture and activity cards

Status: 11 December 2026. **Released to the beta** ([release record](#release-record)), including the continuity
hotfix. **The device checklist is still open:** physical iPhone testing is pending. The rules are D22 provisional beta
values; the only field evidence so far is the walk that led to the hotfix. Read with D15 and D22 in the [decision register](decisions/README.md), the CAPTURE,
CLAIM, TERRITORY, ACTIVITY and PRIVACY [specifications](specifications/FEATURES.md) and the
[device checklist](testing/m4-device-evidence.md).

## What a player gets

- **Username** (onboarding step for new players, Settings → Account, and a Map button for players who
  have none). Without one, adventures record discovery only.
- **Anything enclosed counts:** any number of loops anywhere in one adventure, the same for walking,
  running and cycling. 10 capture XP per newly taken cell, once per cell in 24 hours.
- **While recording:** "Close the loop · 98 m" with a gold ring on the nearest place that would enclose
  ground, a warning when an area is over 4 km², a dashed outline and
  "Preview ≈ 4.1 ha · pending" once a loop closes, and the cleared interior with the pending edge. At the
  first closed loop ever, the ownership explanation.
- **Result sheet and Activity:** a capture line (area, rival it was taken from, capture XP), the captured
  zone drawn as pixel blocks, active and elapsed time, and how much of it the player holds now.
- **Map:** current territory inside the player's revealed map only, own green and rivals red, with name
  tags; tapping opens the area visible to the player (own: also the last capture date).

## Short interruptions and recovery (hotfix, 10 December 2026)

The first field walk captured nothing: see the
[continuity amendment](decisions/README.md#d05-d18-d22-amendment-signal-continuity-separate-from-movement).
Standing still and isolated bad readings no longer end a segment (distance, discovery and capture), and a
short signal loss in place is joined for capture only. The phone preview and the server read samples
through the same code. A result with no capture says whether GPS gaps split the route.

Needs the app update for stationary readings, noise tolerance and pause marks; the server change alone
recovers older recordings. To verify on a phone: whether iOS keeps delivering fixes while standing still
with the screen locked (5 and 15 minutes). If it does not, such a stop is an interruption.

It was released after the migration and function, and recovery was then applied ([release record](#release-record)).
Phones receive recovered ground and XP on their next sync. A rollback redeploys the previous function; recovered
captures stay. To recover further missed captures, run the dry run first:

```sh
cd prototype/map
npx tsx tools/recoverCaptures.ts --linked           # dry run, review
npx tsx tools/recoverCaptures.ts --linked --apply
```

For M5: recovery writes the same rows as a commit (`captures`, `xp_events`, `expeditions.result.capture`),
so capture achievements and records count it. A daily or weekly goal counts it by the adventure's finish
time, only while that window can still be claimed. M5's migration `202612120001` sorts after this one and
does not redefine any capture function; it is not applied to the hosted project. Recovery posts no coins itself.

### Poor readings after a break (14 December 2026)

A second field walk, 1 h 20 min around one block, captured nothing: see the
[incident record](testing/m4-incident-2026-12-14.md). The hotfix refused to join a break when a reading on either side was
worse than 25 m, but the readings right after a gap are the poor ones. A reading worse than 25 m now waits for the first
accurate reading, which decides the join under the same distance limits ([D22 amendment 2](decisions/README.md#d05-d18-d22-amendment-2-poor-readings-after-a-break-14-december-2026),
CAPTURE-18). That walk also contained a 58-minute pause resumed about 50 m away, which is still correctly not joined, so it
remains uncaptured (the player confirmed the pause was intentional; no manual recovery). The paused panel now says to resume
within 15 m to keep a loop joined. Approved by Ismar; not deployed.

## Contracts and compatibility

| Area | Change |
| --- | --- |
| Rules | `src/rules/capture.ts` (`capture-rules-v4`; v1 until 14 December, v2 until 25 December and v3 until 26 December 2026, all still accepted) is shared by the phone preview and the Edge function; it finds the holes in a grid drawing of each continuous segment, after every reading since v4, so what a loop captured stays captured. The movement evaluator only gained an accepted-fix reader; its cells are unchanged (existing geography tests pass). |
| Wire | `CommitRequest.captureRules` (optional). `ExpeditionResult.capture` (only when requested). Progress change type `capture`; XP reason `capture_area`. RPCs `set_display_name`, `territory_view`. |
| Database | `202612110001_territory_capture.sql`: `profiles.display_name`, `territory`, `capture_reveals`, `captures`, `capture_rewards`, and `p_capture` (default null) on `finalize_expedition` and `commit_submission`. Same transaction as before; no second award path. |
| Device storage | `PRAGMA user_version` 4: `walk_meta.capture_rules`, `revealed_cell`, `confirmed_capture`, `territory_cache`; the progress cursor restarts once so captures are fetched. |

Installed M3 apps keep working against the new backend: they send no `captureRules`, get no `capture`
field and ignore the `capture` change and `capture_area` XP rows. Walks already queued on a phone keep
discovery only.

No native dependency or Expo config changed, so the app can ship as an over-the-air update. The iOS
location purpose string correction is held back for the next native build
([beta distribution](beta-distribution.md)).

## Release record

Both releases went backend first, because merging to `dev` publishes the app update automatically and a new app against
the old function would have its commits rejected as `invalid_payload` (terminal: the walk is kept on the phone but not
retried). Project `hltnlqwlfswepktnkcvp`; over-the-air updates on channel `beta`, iOS, runtime `4cb426315d3b…`.

| Release (10 December 2026, UTC) | Migration | Merge to `dev` | Update group |
| --- | --- | --- | --- |
| M4 territory capture | `202612110001` | PR #41, `e01e637`, 19:17 | `70c8a509-293b-4b5f-8942-01726d1e4fba` |
| Continuity hotfix | `202612110002` | PR #42, `ae71421`, 22:51 | `3cc11774-aab3-46f0-8d2a-6c1e759846e1` |

Checked read-only on 11 December 2026: both migrations are on the hosted project; `expeditions` is version 4, active,
`verify_jwt: false`; `capture_recoveries` holds one applied recovery; both merge runs passed CI and published.

Not recorded: a check that an installed M3 app still syncs after deployment, the hosted function's CPU time for a large
capture, and every row of the [device checklist](testing/m4-device-evidence.md).

## Server performance (local measurements, not the hosted runtime)

| Case | Capture evaluation (Node) |
| --- | --- |
| One area just under 4 km² (about 1,900 cells) | 0.1 s |
| Four such areas (about 7,000 cells) | 0.2 s |
| 100,000 samples of laps or street grid | under 0.2 s |
| 100,000 samples in a straight line (400 km) | 0.5 s |

A 4 km² walk uploaded and committed through the local Edge function and database in about 0.2 s. The
hosted function's CPU limit (2 s per request) has not been measured; check one large capture after
deploying. The phone preview costs under 1 ms per fix on average on a desktop, with a worst fix of 59 ms
when a maximum area closes; not measured on a phone.

## For Hanan (rules owner): what changes in your area

- D22 resolves D03: thresholds, one rule set for all modes, enclosure instead of loops back to the start.
- `evaluator.ts` exports `acceptedFixes` (with accuracy), which skips cell coverage; its cells are unchanged.
- Please check the geometry (`capture.ts`), the limits against real routes.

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
