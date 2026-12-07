# M2 Edge submission and SQLite integration

Scope: M2 work-plan submission endpoints, mobile transport and confirmed discovery cache.
Dependencies: local SQLite sync at `60a6c50`, dev geography at `4561766`, existing
staging/finalization migrations and the unchanged M2 submission contract.
Owned files: `supabase/functions/expeditions`, one submission-support migration,
mobile transport/provider/store integration, acceptance cases and this evidence record.
Hanan's evaluator and DiscoveryView remain the shared interfaces. No UI redesign or design files.

Acceptance follows API-01..06, GEO-01, SYNC-01/02/03/05 and RECONCILE-01:

- Given an authenticated player, uploading ordered hashed chunks stages the shared evaluator
  checkpoint without granting progress; committing validates the whole trace and awards once.
- Given malformed input, impersonation, missing chunks, changed IDs or invalid times,
  return the existing stable errors without granting progress or exposing private data.
- Given retries, response loss or concurrent commits, recover the immutable result and one reward.
- Given offline/restart and another account, retain samples and send only the original account's queue.
- Given a second device, page real progress into SQLite, retain confirmed cells after reopening,
  and remove confirmed/rejected walks from provisional discovery replay.

Tests must use the real local Supabase HTTP function and SQLite. Hosted and physical-device
verification remain separate gates; no M2 status promotion is authorized by this slice.

Execution on 7 December 2026 in the separate `t3/m2-edge-sync-integration` worktree:

- Source sync branch remains at `60a6c50`; local integration commit `809fb53` has both
  that branch and dev `4561766` as ancestors. Recording callback/replay behavior and
  SQLite sync state coexist; no source branch was rewritten.
- `npm ci`, typecheck, lint and web export passed. The full test run passed (148 unit
  cases at that run, 99 acceptance cases, 86 TODO); final unit rerun after the account-switch
  and interrupted-progress regression additions passed all 150 cases. Focused HTTP
  acceptance reruns cover the final endpoint guards and cache integration.
- All six repository checks passed: documentation, specifications, frozen baseline,
  baseline test suite, contract fixtures and runtime compatibility. Deno 2.1.4 checks
  the actual function and transitive shared imports successfully; h3-js is pinned to 4.5.0.
- The real local Supabase Edge runtime (1.77.8), Auth, Postgres migrations/RLS and SQLite
  were used. Tests exercise server error codes, independent GEO-05 three-cell expectations
  (30 XP), checkpoint carry, no reward during staging, conflicts, simultaneous HTTP commits,
  response loss, one-row progress pagination, account isolation, service-only RPC privileges,
  terminal geography cleanup and durable rate-limit recovery.
- Offline and response-loss faults are injected at the HTTP transport boundary; the
  successful submission/recovery uses the actual function and database. SQLite is closed
  and reopened for restart cases. Clock tests include a real three-hour-ahead hold and
  real skew-boundary recovery without modifying server time. Worker backoff time advances
  in the test; physical-device timing/UI evidence is not implied.
- New tests first failed against the missing transport. Additional regressions caught
  empty successful RPC responses and confirmed previews disappearing before the progress
  page became durable; both pass after their fixes.

Changed contracts and migration:

- No schema string, evaluator interface, numeric rule or frozen feature expectation changed.
  Feature statuses remain planned; no baseline manifest or change record was needed.
- `202612070001_submission_support.sql` adds the RLS-protected per-user rate counter,
  bounded service-only staged snapshot, locked snapshot-to-finalizer wrapper and terminal
  geography cleanup. Existing pending mobile plans, samples and account partitions remain
  compatible. Mobile storage remains version 2; no additional SQLite migration is needed.
- `MapHome` now reads `walks.confirmed`. Rejected previews disappear; confirmed previews
  remain provisional until their result cursor is downloaded. Existing overlays and layout
  are retained. The transport resolves a fresh matching account session before every request.
- CI now serves the actual Edge function and runs its Deno typecheck before app tests.
  Local setup is documented in the app README. No hosted migrations/functions were deployed.

Remaining gates and next task:

Deploy the reviewed migration and function together to the development backend, then record
physical-phone offline finish/restart/reconnect, revoked-session recovery, account switching,
and two-device convergence. Recheck hosted CPU/memory and maximum-size submissions before
freezing D06 limits. Server time skew and the maximum-size guard remain trial limits.
The near-cap recording continuation (SYNC-04), remaining M2 UI/summary/Profile scenarios,
GEO-06 field review and complete two-device demo remain separate work; do not mark M2 done.
Rollback can stop the function/client transport while retaining all SQLite queues and the
additive database tables. Do not remove committed discoveries or raw samples to roll back.

No `.pen` documents, design directory or design-specific documentation were edited.
No remote push, deployment, PR creation or PR merge was performed.


Review follow-up on 7 December 2026:

- Fixed lost finish/sign-in triggers during an active pass, automatic retry when only a
  progress pull fails, same-account session-restoration notifications, stalled HTTP requests,
  and equal-cursor stale responses lowering permanent totals. Regression cases fail before
  the respective fixes and use real SQLite for controller/cache behavior.
- A request now has a trial 30-second deadline covering session resolution and response reads.
  Requests abort on deadline; immutable IDs allow a timed-out commit to be recovered safely.
- Added the [hosted deployment and iPhone runbook](m2-hosted-deployment.md). Read-only
  hosted checks found three pending M2 migrations and no functions. Deployment still requires
  the user's explicit approval. No feature contract/status or UI layout changed.
