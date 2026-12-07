# M2 work plan: first complete walking-and-discovery alpha

Status: proposal for Ismar and Hanan, 6 December 2026. It splits the M2 outcome in
[the roadmap](08-development-roadmap.md) without changing it. Decisions already
accepted are in the [decision register](decisions/README.md): D02 (resolution 11, rules
`h3-walk-segments-v1` provisional), D05, D06 (always-chunked upload), D07 (`xp-rules-v1`),
D15 (territory vision, no capture in M2) and D16 (time policy). No calendar dates are
invented; work is ordered by dependency.

## Decisions still open

### Need approval from both of you

| # | Decision | Recommendation | Why it needs approval |
| --- | --- | --- | --- |
| 5 | Store raw samples on the server | Yes, privately: owner-only rows, no public or other-user access. Retention and deletion stay with D12 before any external beta | D15 needs the ordered track for later loop evaluation and the vision includes Strava-like history; it is also the most sensitive data we hold |
| 7 | Server runtime for validation | Supabase Edge Function running the same pure TypeScript rules module as the app; Postgres with the `h3-pg` extension is the fallback. The spike (6 December 2026) passed: at most 63 ms per 1,000 samples against the 1 s target, with identical cells on Deno and Node; see [the runtime spike](testing/m2-runtime-spike.md). Still subject to Hanan's approval and a hosted-runtime check | One evaluator for app and server is what makes GEO-01 parity reliable; the 2 s CPU limit per request is the risk |
| 8 | M2 exit scenarios | Keep these in M2 and move the others by change record, not silently. See the list below | Moves scenarios between milestones and changes the M2 exit definition, which the roadmap fixes |

Scenarios in the M2 exit, all required: GEO-01, 02, 05, 06, 07; FOG-02, 03 and FOG-01's
restart and second-device part; API-01..06; XP-01, 02, 03, 05, 06; SYNC-01..05;
RECONCILE-01; PRIVACY-01's private-rows part and PRIVACY-02's XP part; PROGRESS-01, 02;
and the M1 items AUTH-02 (submission half), ISOLATION-02 and NAV-02.

Moved with their reason: XP-04 (needs running and cycling, M3); FOG-01's owner-change
clause, RECONCILE-02 and RECONCILE-03 (need ownership and claims, M4); PRIVACY-01's public
territory part, rewritten for D15 (territory visible only inside the viewer's revealed
map) under TERRITORY in M4; PRIVACY-02's ownership part (the ownership table arrives in M4).
M2 creates no ownership table and no display name.

### Technical details to settle during implementation

| # | Detail | Recommendation |
| --- | --- | --- |
| 6 | Local walks saved before migration v2 | Treat them as `walk` with `h3-walk-segments-v1`; they are development test data |
| 9 | When to sync | On foreground, after finishing a walk, after sign-in, with bounded backoff and a manual Sync now; no new package |
| 10 | Browser | No recording or submission (D11); it can show confirmed progress read-only later |
| 11 | Fog and reveal style | Decided in D17 (7 December 2026): revealed ground clears the fog to unchanged terrain, pending ground has a thin dashed outline, confirmed ground has none. Ismar implements it (ownership change, 8 December 2026). H3 cells need not look like hexagons (D02) |
| 12 | `event_outbox` | Deferred to M5, its first consumer (decided 6 December 2026). Finalize stays one transaction; adding the outbox later is one insert plus an idempotent backfill from the expedition and XP ledger rows |
| - | Idempotency, cursor, staging | Idempotency by `(user, expedition id)` plus the content hash. Cursor is a per-user counter increased while the progress row is locked, so it is gap-free. Staged chunks live in a private table with an expiry |
| - | Constants | Backoff, page sizes and rate limits start from the D06 trial values and are tuned from measurements |

## Shared interfaces

Defined in [the submission contract](m2-submission-contract.md) and its typed constants, then
changed only by agreement. Ismar owns the contract, the
migrations and the package manifests; Hanan owns the geography module. Since 8 December
2026 Ismar also owns the map layers and all other UI (see the ownership change in
[the roadmap](08-development-roadmap.md)).
Rules code is pure TypeScript with no React Native or Expo imports, in
`prototype/map/src/rules/`, so the app, tests and the server can all import it.

**1. Sample and evaluator (Hanan implements, Ismar calls).**

```ts
type Sample = readonly [sequence: number, segment: number, latitude: number,
  longitude: number, accuracyM: number, recordedAt: number];
// EvaluatorState is the JSON checkpoint exported by the shared evaluator.
evaluateChunk(version: string, state: EvaluatorState | null, samples: readonly Sample[]):
  { state: EvaluatorState; cells: string[] } | { reason: string }
summarize(state): { rulesVersion; distanceM; acceptedSamples; rejected }
```

Import both functions and the `EvaluatorState` type from
[`src/rules/evaluator.ts`](../prototype/map/src/rules/evaluator.ts). Validate the
submission shape and ordering at the endpoint. Pass `null` for the first chunk and
the previous JSON checkpoint for each subsequent chunk. The checkpoint holds the
last usable fix and segment, a timestamp for ordering, and cumulative statistics.
Stage it with the sorted, unique cells emitted for that chunk. A cell can recur in
multiple chunks. At commit, union the staged cells and call `summarize` on the last
checkpoint. Map `rejected` to `rejectedSamples` in the expedition result.

The summary counts baseline fixes and accepted movement fixes. The sparse rejection
counters are `invalid_fix`, `jump`, `jitter`, and `out_of_order`. Transport ordering
errors are handled by submission validation. A terminal evaluator failure returns
only `unsupported_rules_version`, `unsupported_region`, or `coverage_limit`. The
evaluator adds no database migration.

GEO-07 verifies that one pass and every two-chunk split give the same distance and
union of cells, including a continuous crossing, a segment break and a long gap.
The [Node benchmark](testing/m2-runtime-spike.md#chunk-aware-node-benchmark) measures
evaluation CPU with a prior checkpoint.

**2. Submission API (Ismar).** `PUT /expeditions/{id}/chunks/{index}` with the samples and
chunk hash; `POST /expeditions/{id}/commit` with schema, mode, rules version, start and
finish times, sample count and the content hash over all samples in order;
`GET /expeditions/{id}`; `progress_changes(after_cursor, limit)`. A result reports counts
and a cursor, not thousands of cell IDs; cells arrive through the changes pages. Stable
error codes are listed in the contract PR: terminal (`invalid_payload`,
`unsupported_rules_version`, `invalid_time`, `sample_outside_activity`, `out_of_order`,
`unsupported_region`, `coverage_limit`, `id_conflict`, `content_hash_mismatch`) and
retryable (`session_expired`, `rate_limited`, `clock_ahead`, `chunk_missing`, network and 5xx).

**3. Discovery view (Hanan consumes, Ismar fills).**

```ts
type DiscoveryView = { confirmed: ReadonlySet<string>; provisional: ReadonlySet<string> };
```

Hanan computes `provisional` from local draft and pending samples with the same evaluator.
Ismar fills `confirmed` from the account-scoped SQLite cache that sync keeps current.
The local integration now connects that cache to Map Home; hosted and phone checks
remain required (see [integration evidence](testing/m2-edge-sync-integration.md)).

## Requirements for shared rules code (Deno and Expo)

Verified by the [runtime spike](testing/m2-runtime-spike.md). Anything the server imports from
`prototype/map/src/rules/` or `prototype/map/src/contracts/` must follow these:

1. **Explicit `.ts` extensions on relative imports** (`from "./geo.ts"`). The Deno edge runtime
   cannot boot with `from "./geo"`. Use `import type` for type-only imports.
2. **`allowImportingTsExtensions` in `prototype/map/tsconfig.json`**, otherwise `tsc` fails with
   TS5097. One added line; whoever needs it first adds it, and the identical line merges cleanly.
   ESLint, the tsx tests, the Metro web build and the iOS bundle already accept the extensions.
3. **Bare third-party imports resolve through the function's `deno.json`**
   (`"h3-js": "npm:h3-js@4.5.0"`). **That version must equal the one in
   `prototype/map/package-lock.json`** (4.5.0 today); a mismatch would break app/server parity
   (GEO-01). Bump both together and re-run the parity cases. Pin an exact version, not a range. The pin
   is checked in CI by `scripts/check_runtime_compat.py` (added with the validation and staging PR).
4. **Pure code only**: no `react-native`, `expo-*` or Node built-ins in shared modules. Hashing
   uses an injected function (the phone has `expo-crypto`, the server has Web Crypto).
5. Existing files that import the rules without extensions keep working in the app; they only
   need updating when the server imports them.

## Branches and merge order

Everything starts from the M2 specification PR (`t3/m2-specification`, docs and scenarios
only, separate from PR #20) and rebases on `dev` once PR #20 merges. One active task each,
small branches, integrated commit tested after every merge.

| Order | Branch | Owner | Contents | Needs |
| --- | --- | --- | --- | --- |
| 0 | `t3/m1-completion-google-signin` (PR #20) | Ismar | M1 completion | Hanan's review |
| 0 | `t3/m2-specification` | Ismar | Decisions D06, D07, D16, scenarios, change records | PR #20 or retarget to `dev` |
| 1 | `t3/m2-contract` | Ismar | Types, error codes, canonical hash, fixtures for two players and one offline walk | spec PR |
| 1 | `t3/m2-evaluator-chunks` | Hanan | Chunk-aware evaluator and GEO-07 | interface 1 above only |
| 2 | `t3/m2-backend-finalize` | Ismar | Migration 002, row-level security, `finalize_expedition`, local database tests | contract |
| 2 | `t3/m2-fog-layer` | Hanan | Discovery layer for confirmed and provisional cells | interface 3 above only |
| 3 | `t3/m2-edge-submission` | Ismar | Chunk, commit, result and changes endpoints; runtime spike gate | evaluator, finalize |
| 3 | `t3/m2-field-tools` | Hanan | Replay tool and thresholds report for GEO-06 | evaluator |
| 4 | `t3/m2-sqlite-sync` | Ismar | SQLite migration v2, chunk planner, sync worker | contract, edge |
| 5 | `t3/m2-reconcile-ui` | Both | Confirmed cache into the map, Activity and Profile results, NAV-02 | sync, fog |
| 6 | `t3/m2-two-device-demo` | Both | Two-device run, evidence record, status changes | everything |

## First tasks

**Ismar.** Merge PR #20 after Hanan reviews it, open the M2 specification PR, then write the
contract PR with fixtures. In parallel, run the Deno spike using today's `segmentCells`
(no waiting for Hanan): CPU per 1,000-sample chunk, dense street and open area, and the
cost of a maximum-size finalize. The spike result confirms or reverses decision 7.

**Hanan, can start immediately without any backend.**

1. Review PR #20 and the M2 specification PR (decisions and scenarios).
2. `t3/m2-evaluator-chunks`: write the GEO-07 test first (split a track at every boundary,
   including a segment break and a gap over 15 s, compare with the one-pass result), then
   build `evaluateChunk` and `summarize` around the existing `segmentCells` rules without
   changing GEO-05 results. Add a Node benchmark for CPU per chunk.
3. `t3/m2-fog-layer`: render confirmed and provisional H3 cells from fixture sets, replace
   the demo approximate grid in every production flow, and write the style note (decision 11).
4. `t3/m2-field-tools` and the GEO-06 walks: replay recorded samples with accuracy limits of
   20, 30 and 50 m and report cells per 100 m (see the
   [field test plan](testing/m2-geography-field-test.md)). The walks need a phone and a way
   to export samples, which is the first thing to agree.

**Waits for Ismar.** Server-integrated tests and parity (GEO-01 against the real function),
real confirmed cells, reconcile after sync, and the two-device demo.

## Integration gates

After each merge, run the baseline checks, the app checks and the local backend suite on the
integrated commit before dependent work starts. Hanan's evaluator merges before the Edge
Function imports it. M2 is done only when the exit scenarios above pass and the two-device
demo and the GEO-06 results are recorded; a web build is not evidence.

## Local endpoint and sync integration (7 December 2026)

`t3/m2-edge-sync-integration` combines SQLite sync `60a6c50` with dev `4561766`.
The Edge function imports Hanan's shared evaluator, stages checkpoints, validates commit
hashes/times and calls the existing atomic finalizer. Mobile sync uses the authenticated
HTTP transport and the map consumes the account-owned confirmed cache. API contracts,
rule versions and feature statuses are unchanged. The new support migration adds a durable
chunk rate limit and service-only commit snapshot/cleanup functions.

See [scope, checks and handoff](testing/m2-edge-sync-integration.md). Hosted deployment,
phone offline/restart and two-device evidence, GEO-06 and the remaining M2 scenarios are
still gates; this is not an M2 completion claim.
