# M2 runtime spike: can an Edge Function evaluate a chunk?

Measured 6 December 2026 on a developer laptop (Linux), for decision 7 in the
[M2 work plan](../m2-work-plan.md). The question: does the shared TypeScript segment
rules run on the Supabase Edge Function runtime within the agreed target of **at most
1 s CPU per 1,000-sample chunk**, against the platform limit of 2 s CPU per request
([D06](../decisions/README.md))?

Result: **pass, with a large margin**, with the caveats below. The spike used today's
`segmentCells` (rules version `h3-walk-segments-v1`); Hanan's chunk-aware evaluator is not
merged yet and must be measured again when it is.

## Method

- Source: `supabase/spikes/runtime/` (throwaway; never deploy it). `prepare.sh` copies it and
  the app's real rule modules into the gitignored `supabase/functions/spike-runtime`, then
  `npx supabase functions serve spike-runtime --no-verify-jwt` serves it. `node.ts` runs the
  same tracks on Node.
- Runtime: local `supabase-edge-runtime-1.77.8` (Deno 2.1.4), `h3-js` 4.5.0 (the version in
  `package-lock.json`, pinned in the function's `deno.json`).
- Tracks (`tracks.ts`, synthetic, every sample passes the D05 accuracy limit):
  `typical` an accepted fix every 3 s, 4 m apart; `turns` the same with a 90 degree
  staircase every 5 samples; `hz1` one fix per second at 1.4 m/s (most skipped by the 3 m
  jitter rule); `worst` the longest continuous step D05 allows (59 m in 14.9 s) swinging 20
  degrees, so each segment crosses several cells.
- Each case runs 10 times in one request; the table shows the first run (cold code), the
  median and the maximum of wall time in milliseconds.

## Results (milliseconds per evaluation, Deno edge runtime)

| Track | Samples | Cells found | First | Median | Max |
| --- | ---: | ---: | ---: | ---: | ---: |
| typical | 1,000 | 103 | 62.8 | 24.9 | 62.8 |
| typical | 2,000 | 210 | 44.0 | 36.8 | 44.0 |
| turns | 1,000 | 83 | 15.8 | 15.6 | 15.8 |
| turns | 2,000 | 166 | 31.8 | 31.1 | 31.8 |
| hz1 | 1,000 | 37 | 25.5 | 5.7 | 25.5 |
| hz1 | 2,000 | 72 | 10.6 | 10.2 | 10.6 |
| worst | 1,000 | 1,487 | 31.4 | 26.3 | 31.4 |
| worst | 2,000 | 2,982 | 52.8 | 53.3 | 54.4 |

- Slowest 1,000-sample case: 62.8 ms (a cold first run), about **16 times** under the
  1 s target. The slowest 2,000-sample case: 54.4 ms.
- Node gives the same order (median 5 to 25 ms for 1,000 samples, 10 to 51 ms for 2,000).
- Heap in use was 9 to 15 MB, against a 256 MB limit.
- End to end through the local gateway: about 50 ms warm and 180 ms right after the function
  reloaded, including generating the track and the response.
- Chunk request overhead (Node): a 2,000-sample body is 90 KB, parsing 0.6 ms, building the
  canonical form and its SHA-256 1.6 ms. So 1,000 samples is about 45 KB and the 256 KB
  byte limit is not the binding one; the 2,000-sample limit is.
- **Parity:** for all eight cases the sorted cell list has the same SHA-256 on Deno and on
  Node (for example `worst`, 1,000 samples: `768e63282e...`). The same rules code gives the
  same cells in both runtimes.

## Caveats

1. **CPU time was not measured directly.** This runtime has no `Deno.cpuUsage`, so the
   figures are wall time of synchronous code in one thread, which is an upper bound on CPU
   time. The platform's own CPU accounting was not exercised.
2. **Local, not hosted.** A hosted runtime is shared and may be slower. Even a ten-fold
   slowdown would leave 1,000-sample chunks under 1 s. Deploying a throwaway function to the
   hosted project would verify this; it needs Ismar's approval and is not done.
3. **Synthetic tracks.** Real device samples may differ. Re-run the spike with traces from
   the GEO-06 field walks.
4. **Only evaluation, not the whole request.** Not measured: database writes and finalizing a
   maximum-size expedition (100,000 samples) in one transaction. That is D06 measurement 2 and
   belongs to the backend migration work.
5. **Chunk-aware evaluator not measured.** Carrying state across chunks may change the cost
   slightly.

## Decision input

- The 1 s per 1,000-sample target is met by a wide margin, so decision 7 (Edge Function running
  the shared rules module) stands. It is still subject to Hanan's approval, to a hosted-runtime
  check, and to re-measuring the merged evaluator.
- The D06 trial limits (1,000-sample client chunks, 2,000 per request) are not constrained by
  evaluation cost. They are constrained by the 2,000-sample cap itself, not by CPU.

## Import compatibility between the app (Expo) and Deno

Verified by experiment on the real files (reverted afterwards; nothing was changed in the app):

| Check | Extensionless `from "./geo"` (today) | Explicit `from "./geo.ts"` |
| --- | --- | --- |
| Deno edge runtime | **Fails to boot**: `Module not found ".../geo"` | Works; imports the real file from outside `supabase/functions/`, no copying |
| `tsc --noEmit` | Passes | **Fails** (`TS5097`) unless `allowImportingTsExtensions` is enabled, and passes with it |
| ESLint | Passes | Passes |
| tsx unit tests (52) | Pass | Pass |
| Metro web build and iOS bundle | Pass | Pass |
| Cell results | n/a | Identical to Node (digest match) |

Consequences for shared rules code (owned by Hanan under `prototype/map/src/rules/`):

1. Relative imports use explicit `.ts` extensions, and `allowImportingTsExtensions` is enabled
   in `prototype/map/tsconfig.json` (a one-line shared change; tell Ismar when it lands).
   Use `import type` for type-only imports.
2. Third-party imports stay bare (`h3-js`). Deno resolves them through the function's
   `deno.json` import map (`"h3-js": "npm:h3-js@4.5.0"`). **The version in that file must equal
   the one in `package-lock.json`**; a mismatch would break app/server parity. A CI check for
   this is a follow-up.
3. Rules code must not import `react-native`, `expo-*` or Node built-ins.
4. Existing app files that import the rules without extensions keep working as long as they
   are not imported from the server.

## Reproduce

```sh
# from the repository root, local Supabase running with the edge runtime
sh supabase/spikes/runtime/prepare.sh
npx supabase functions serve spike-runtime --no-verify-jwt
curl "http://127.0.0.1:54321/functions/v1/spike-runtime?profile=worst&n=1000&reps=10"
# Node comparison
cd prototype/map && npx tsx ../../supabase/spikes/runtime/node.ts
```

The default CI setup excludes the edge runtime, so this is not run in CI.
