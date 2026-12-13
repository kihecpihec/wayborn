# M7 — Guilds: final review before deployment

Date: 13 December 2026. Branch `t3/m7-guilds-1`, PR #53 to `dev`. Nothing is merged or deployed. D26 records the owner's answers and amendments.

## What changed

- **D26** (`guild-rules-v1`): one guild per player; request, open guild or friend invitation; Leader / Officer (max 5) / Member; 30 members;
  24 h wait after leaving or removal; contribution = ground a member holds now. Spec: TEAM rules and TEAM-01..17.
- **Backend** `202612160001_guilds.sql` (additive): guild tables and RPCs, inbox kinds, Guild alerts, `player_profile` returns `guild` for friends and
  fellow members. **App**: Guild tab, details, create/edit, invite, inbox filter, "Guild news" switch, guild chip on profiles, optional guild layer on
  the Map (Settings > Map & display, default on). No dependency or native module added.
- **Blocking**: members who block each other stay in the guild; appearance, profile and shortcuts are withheld; management is unchanged.
- "Your share" stays until M8; no weekly standings; temporary disclaimers removed.

## Map rendering: root cause and fixes

Traced backend (`territory_view`, `progress_changes`) → sync worker → local storage → fog and territory overlay → renderer.

- **The missing ground was a test fixture limit, not a product bug.** The web build has no durable storage (`walkDatabase.ts` returns null), so sync never
  ran in browser tests; phones use SQLite. A test seam (`globalThis.__waybornWalkDatabase`, backed by real SQLite in Node by `ui/sqliteBridge.ts`) lets the
  unchanged sync, storage, fog and renderer run end to end. Nothing is injected into the map; fog is not bypassed.
- **A real bug, fixed**: "Show on map" could be undone by the recenter logic, and the framing could land at zoom 15, where the pixel world is not drawn
  (blank map). It now keeps the framing and never goes below zoom 16.
- **Regression test** `ui/guild-map.spec.ts` (TEAM-17, also run by the specification suite): no guild marks nothing; in a guild the viewer and the mate are
  marked and the rival is not; layer off leaves owners and names identical; a guild mate's unrevealed ground is never present; Show on map lands at zoom
  16 or more on the ground; recenter returns to the player's place.
- **Territory tab preview**: it keeps the zone shape. A pixel-terrain preview inside the tab was considered and not built (a second renderer with live tile
  traffic in a scrolling screen); the real terrain is on the Map through "Show on map". Your decision if you want it.

## Evidence (local Supabase and local Edge functions)

| Check | Result |
| --- | --- |
| Unit tests | 289 / 289 |
| Playwright, whole suite (map, fog, capture, social, profile, navigation, `guild-map`) | 64 / 64 |
| Acceptance suite, one full run | 355 pass, 37 TODO, 1 fail. The failing case ("an invitation is one inbox event...") lost a race: `push_claim` claims every pending push and test files run in parallel. It passes alone (1 / 1). Test isolation, not a product bug. |
| `guild.test.ts` under a 384 MB heap cap | 29 / 29 |
| typecheck, lint | clean |
| `check_docs`, `specifications`, `check_baseline --base-ref origin/dev`, `test_baseline`, `check_runtime_compat` | pass |

Build 5 and the latest `dev`: `origin/dev` has no commits beyond the base (it includes the activity-sharing hotfix, #52). No native module or dependency
changed and the runtime check passes. The old-app compatibility is described in `docs/m7-guilds.md`.

Not tested: any iPhone behavior (layout, native sheets, haptics, VoiceOver, push delivery), SQLite on a device with guild ground, and the hosted backend
(the migration has only run locally).

## Screenshots (`docs/m7-screenshots/`, web renders, not device evidence)

All twelve proposed screens (01 to 05b, 08 to 09, 12 to 16, 22), the Guild screens, profile integration (17 friend, 18 own), the Map & display switch (19),
and the Map with the guild layer on (20, and 20b zoomed to owner names) and off (21). The Map shots come from the real pipeline above. Side-by-sides with
the 2x exports: `compare-GLD-*`.

## Risks and decisions

1. Installed M6 apps do not show guild events and count them in their badge until updated; they keep working. Apply the migration before the OTA update.
2. Name moderation is report-then-operator; D26 contribution semantics need Hanan's review before M8.
3. Optional: pixel-terrain preview in the Territory tab.

## Deployment plan (not executed)

Apply the migration to the hosted project, publish the OTA on the current channel (no native change), smoke test with two accounts.
