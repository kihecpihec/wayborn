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

## Frontier follow-up on the UI branch

The sections above record the initial backend run. The later OpenPencil approval at 91a8978 covers S01–29. See [the current contract](../specifications/competition.md) and [boundary provenance](../../data/si/README.md). Local evidence uses a dedicated Supabase stack and the repository's web runner at 390 × 844. None of this authorizes a live competition.

### Operation and storage

The original enrollment flow below is historical. See [automatic league entry](../evidence/automatic-leagues/README.md)
for the 21 December amendment, active-round repair, phone alerts and verification.

- Apply the original SCOREBOARD migration followed by `202612240002_frontier_leagues.sql`. The latter requires an empty registration table. Stop upgrade if it finds an existing registration. Never delete existing results to bypass the guard. It extends the season check, leaves the existing weekly launcher alone and allows an explicitly provisioned 112-day calendar. D27 is still the deployed scheduler.
- A service operator supplies a reviewed boundary release, materializes candidate cell centres and seals the metadata. The archive is external to Postgres. The database holds a digest, attribution and code list and maps each encountered H3 string to one municipality or known outside for the pinned release. Missing entries block publication. A worker must populate mappings before use. The included generator emits only test fixtures. It does not write hosted data.
- Supabase Auth identifies the caller. PostgreSQL uses private RLS tables with restricted functions. Scoring uses server transfers and renewals and the first eligible mode per cell. Frozen scope keys distinguish geographic totals from mode totals. No client submits a rank, XP, GPS point or claimed municipality to a scoring function. Onboarding sends the selected country and code. Adventure submission still uses the existing private validation path.
- `scoreboard_outcome` joins an authenticated owner's receipt to first claims, selecting the largest contributing municipality, lower code on equal counts. Only the owner's current place, progress or points are displayed. No previous rank is invented. `scoreboard_view` defaults to all activities and signs cursors per scope and mode.
- An operator provisions `league_rounds` before start. `league_enroll` stores an ordered history of choices. The service calls `league_lock` after roster lock and prior review. It draws from the pre-start choices and existing guild roster. `league_view` exposes only the caller's group. At release, after projection, the service calls `league_settle` once per round with safe retries. `league_seats` retains starting tier, place, points, reviewed tier and next tier. No scheduler or payment is enabled. A single qualifying guild returns policy_pending and holds settlement until its outcome rule is approved. A missing group never silently becomes Bronze.
- To roll back before activation, withhold registration and league seeds and revert the client. Existing published results, consent and evidence must survive any future rollback. Do not remove the extended calendar check while extended calendars exist.

### Local evidence and limits

The OSM mask and 212 municipal polygons were verified for internal consistency. Using the full polygons, a rolled-back local import mapped 150 resolution-11 cells around Maribor, 100 around Hoče-Slivnica and one outside Slovenia. This is separate from the synthetic end-to-end adventure and retry. The phone uses a simplified extract. It checks existing foreground permission, foreground state, a fresh reading and distance from ring edges. The 100 m accuracy bound, 30 s freshness, 25 m simplification buffer and 2.5 km foreign-outline buffer are conservative suggestion heuristics for this trial, never capture rules. Only Slovenia and portions of its four neighbours are covered. Verify device performance and borders before release.

Web deviations include the existing scenic podium, platform fonts, the inline activity menu outside iOS, existing Frontier navigation around rank detail, sample names, and text instead of new tier emblems. The results row shows a verified current standing. League links use the existing competition routes with scoring and schedule copy specific to each ladder. The beta rules remain available from the legacy overview. Separate league history, rule copy for all exceptions, automation of seed provisioning, mapping and settlement, live fairness review and device evidence are still open. SCOREBOARD-06 and 18 remain deferred.

### Reproducing the Frontier follow-up

Use separate fresh disposable databases for acceptance and screenshots. The offline receipt scenario starts its first synthetic round 60 seconds in the past. Recent captures from another run can belong to a different boundary fixture and correctly suppress that board. Reset only a verified local test stack between runs. Keep the local project name, ports and credentials outside commits.

- From `prototype/map`, `node_modules/.bin/tsx --test --test-name-pattern='^(SCOREBOARD|LEAGUES)-' acceptance/specifications.test.ts` passed 29 registered checks with 12 TODO. The league cutoff test uses season round 3 and checks both settled rank and next rank after retry. The final-round cases use round 8.
- On a separate clean stack, `SCOREBOARD_SHOTS=/tmp/frontier-review npx playwright test ui/scoreboard-screenshots.spec.ts --reporter=line` passed. The [21 comparisons](../scoreboard-screenshots/) pair the approved design on the left with Chromium on the right. SCOREBOARD-29 is exercised here. This separate journey does not promote the catalog TODO. It verifies an unsupported country, a Hoče-Slivnica suggestion overridden by Maribor, four filters, round 3 of 8, both league rules links, the private adventure result and a released guild season.
- Web uses a development indicator and lacks the native status bar. The header refresh action and direct enrollment control use existing components. The league background reuses the app mountain artwork. Sample standings, countdowns and eligibility reflect the fixture. The image comparisons provide no device, performance or field GPS evidence.
- Final clean migration and `npm test` run passed 346 unit tests and 332 acceptance checks with 159 project-wide TODO and zero failures. SCOREBOARD-30 checks the exact competition and 12 points, including when a synthetic window overlaps a prior frozen fixture. Official rounds remain contiguous. Typecheck, lint, web export, documentation, specification and frozen baseline checks passed.
