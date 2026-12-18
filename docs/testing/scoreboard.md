# SCOREBOARD · local integration evidence

Contract `scoreboard-rules-v1` ([features](../specifications/FEATURES.md#scoreboard-municipal-and-national-standings), [detail](../specifications/competition.md), [change 0042](../specifications/changes/0042-scoreboard-d31-reconciliation.json)). Migration `supabase/migrations/202612240001_scoreboard.sql`. Suites `prototype/map/acceptance/scoreboard.suite.ts` (real local Supabase) and `prototype/map/src/scoreboard.test.ts` (domain). Adapters `prototype/map/acceptance/exerciseScoreboard.ts`.

**This is local evidence only.** No hosted project, staging, device, licensed dataset or real Slovenian geometry was used. Status stays `planned`.

## Environment

- 18 December 2026, branch `t3/scoreboard-scoring-slice` from `origin/dev` 589a1bb.
- Disposable Supabase stack with its own project ID and ports (untracked copy of `config.toml`, studio and analytics off). Never linked to a hosted project. Supabase CLI 2.122.1.
- Boundary data is a **synthetic fixture release** (`fixture: true`): cells near 41° S 125° W assigned to codes 070 Maribor, 160 Hoče - Slivnica and 001 by hand. It exercises attribution plumbing, not real borders. Fixture releases are refused where test controls are off (SCOREBOARD-24).

## Results

| Check | Result |
|---|---|
| Missing migration (red) | Suite stops in setup: boundary tables do not exist. |
| Renewal trigger disabled (red) | SCOREBOARD-15 fails `0 !== 12`, SCOREBOARD-16 fails `'cycle' !== 'walk'`. 17 still passes (a repeat of a scored cell adds nothing either way). |
| Blank install, all migrations, `scoreboard.suite.ts` | 23 of 23 pass. |
| Previous schema then `migration up` | Applies cleanly; suite 23 of 23. |
| `competition.suite.ts` regression on the same stack | 28 of 28 pass. |
| `src/scoreboard.test.ts` | 3 of 3 pass. |
| Full `npm test` in `prototype/map` (unit, all acceptance suites, Edge function) | Unit 338 of 338. Acceptance 485 tests: 324 pass, 0 fail, 161 TODO. `npm run typecheck`, `npm run lint` and `npm run build:web` pass. A first full run failed every Edge-endpoint case because the isolated edge runtime briefly could not resolve DNS for its npm dependencies; after restarting that container the full run was clean. |
| `specifications.test.ts --test-name-pattern=^SCOREBOARD-` | 21 pass, 6 TODO (06, 09, 10, 18, 20, 21), 0 fail, on three consecutive runs. One earlier gate run failed in SCOREBOARD-05 and could not be reproduced in eight later runs; the assertions now print the response for diagnosis. |

The first integration slice (“one confirmed adventure with 150 Maribor and 100 Hoče-Slivnica cells…”) returns 150, 100 and 250 points, and a lost-response retry returns the saved result with unchanged points, XP and renewal evidence.

## Not covered

- SCOREBOARD-06: reviewer captures are excluded from scoring, but they still change ownership in the shared world. That needs BETA_ACCESS enforcement in the capture path.
- SCOREBOARD-18: the agreement has no season dimension, but no season transition was rehearsed.
- SCOREBOARD-09, 10, 20 and 21: no OpenPencil frames are approved, so there is no surface and no device run.
- Real H3 attribution against licensed Slovenian polygons and independent GIS fixtures (Hanan).
- Load: `scoreboard_view` recomputes first claims from the round's evidence on each call. Measure p50/p95 on dense fixtures and materialize before activation. Enumeration rate limits are not implemented.
