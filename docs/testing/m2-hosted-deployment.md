# M2 hosted deployment and iPhone handoff

Prepared 7 December 2026. **Awaiting deployment approval.** This runbook is for the
existing Wayborn development project only. It does not mark M2 complete or authorize M3.
No design files, auth templates, OAuth configuration or application layout are changed.

## Target and read-only preflight

- Project: `Wayborn`, reference `hltnlqwlfswepktnkcvp`, region `eu-west-1`.
- API: `https://hltnlqwlfswepktnkcvp.supabase.co`.
- CLI access is working; the project reported `ACTIVE_HEALTHY`.
- Hosted migration history contains only `202611220001_private_profiles.sql`.
- Hosted Edge Function list is empty; `expeditions` has not been deployed.
- `db push --linked --dry-run` lists exactly these pending migrations, in order:
  `202612060001_expedition_finalization.sql`,
  `202612060002_expedition_staging.sql`,
  `202612070001_submission_support.sql`.
- Local database lint (with the M2 migrations) and hosted database lint (existing profile
  schema only) both reported no schema errors. The prepared Cron SQL was executed in a
  local transaction with pg_cron, returned the expected named hourly job, and was rolled
  back. No hosted migrations or jobs were applied.
- The real local Edge runtime imports the shared evaluator from the app directory. Deno
  typecheck and the lockfile pin h3-js to 4.5.0. No database H3 extension is required.

Re-run the read-only migration dry run against the reviewed merged commit immediately
before deploying. Stop if it lists unexpected migrations or a different project.

## Environment and dashboard configuration

The phone uses the existing development profile in `prototype/map/eas.json`:

- `EXPO_PUBLIC_SUPABASE_URL`: the target API URL above.
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: this project's public publishable key, already
  configured in that profile. A Metro session needs the matching local public environment
  values too; EAS profile variables do not automatically configure a separate local shell.
- Do not enable `EXPO_PUBLIC_LOCATION_SPIKE`; use the regular walking app.

The Edge function reads only `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Both names
were present in the hosted secrets inventory. Supabase supplies these reserved variables;
no new custom secret or app-side service key is needed. Never print their values or copy
service credentials into `EXPO_PUBLIC_*`. See the
[official environment reference](https://supabase.com/docs/guides/functions/secrets).

The function's `[functions.expeditions]` config sets `verify_jwt = false`. This is deliberate:
the handler validates every non-OPTIONS request with Auth `/user` and returns the stable
`session_expired` body. Keep that handler check and the per-function setting together.
Do not disable authentication globally or weaken database RLS. See
[function configuration](https://supabase.com/docs/guides/functions/function-configuration).

No SMTP, OAuth provider, redirect URL, storage bucket or realtime change is needed for this
slice. Existing phone sign-in configuration remains in place. Enable Supabase Cron if needed
and schedule the approved hourly cleanup SQL below: expired uncommitted uploads should be
physically deleted, while committed chunks have no expiry and are preserved.

## Exact deployment sequence — only after approval

From the reviewed merged commit at the repository root:

```sh
npx --yes supabase@2.122.1 link --project-ref hltnlqwlfswepktnkcvp
npx --yes supabase@2.122.1 migration list --linked
npx --yes supabase@2.122.1 db push --linked --dry-run
```

Confirm the three migrations above are the entire pending set, then apply:

```sh
npx --yes supabase@2.122.1 db push --linked
npx --yes supabase@2.122.1 db lint --linked
npx --yes supabase@2.122.1 functions deploy expeditions --project-ref hltnlqwlfswepktnkcvp --no-verify-jwt
npx --yes supabase@2.122.1 migration list --linked
npx --yes supabase@2.122.1 functions list --project-ref hltnlqwlfswepktnkcvp
```

Deploy only `expeditions`, never the throwaway runtime spike. Then enable Cron if absent and
execute [the prepared cleanup SQL](../../supabase/operations/m2_staged_cleanup.sql) in the
project SQL editor as the database administrator. It registers one named hourly job at
minute 17 and selects its resulting schedule. Supabase Cron replaces a same-named job;
see the [official quickstart](https://supabase.com/docs/guides/cron/quickstart).

Verify the hosted function reports `verify_jwt: false`, boots with the pinned dependency,
and returns HTTP 401 with `error.code = session_expired` for missing/invalid authorization.
Use dedicated synthetic accounts for the authenticated smoke test: ordered upload, commit,
repeat commit, result lookup, progress pagination, and a second account denied access to
that result. Confirm one reward and private raw samples. Inspect counts/codes only in logs.
Remove only the synthetic test users/data afterward. Never reset this hosted database.

Check the Cron job's next run and result; its SQL must call only `expire_staged_chunks()`.
Test maximum-size requests and hosted CPU/memory separately before freezing D06 trial limits.
A passing deployment/list command is not evidence that the full gameplay loop works.

If validation fails, stop phone testing and disable/remove the newly deployed function as
appropriate. Keep additive migrations, saved phone queues, discoveries and rewards intact.
Revert service behavior through a reviewed follow-up; do not reset or delete player progress.

## Physical iPhone exploration loop

Use the existing compatible development client and this commit's JS bundle for the first
foreground test. No native dependency was added by this integration. A full offline cold-start
claim requires an embedded bundle; a Metro-dependent launch is not that evidence. Keep the
initial test build and its network limitations explicit.

Record device model, iOS version, native build ID, JS commit, tester/reviewer, date,
`h3-walk-segments-v1` and `xp-rules-v1`. Record observations; leave untested rows pending.

1. Sign in to the intended account. Map home loads confirmed cells from its local cache;
   Activity shows confirmed totals when available. Start explicitly and obtain a valid fix.
2. Walk a short safe route with the app foreground. Check the trail, distance and provisional
   reveal. Pause/resume; a gap or poor fix must not reveal intervening geography.
3. Lose backend connectivity while retaining whatever local launch path the build needs.
   Finish the walk. Activity must say saved/held, retain samples and give an actionable reason.
   Do not expect offline basemap tiles to be available.
4. Close/reopen the app and then reconnect. The same saved expedition must confirm once;
   Activity shows authoritative XP/new cells and the map replaces provisional with confirmed
   reveal. If using Metro, distinguish backend offline recovery from fully offline cold start.
5. Revisit the same route. Previously discovered cells must earn no second discovery XP.
   Restart again and verify cells and confirmed totals remain.
6. Sign out/switch accounts with pending work. The other account must not send or display
   the first account's queue/cache. Sign back in and verify the original work can resume.
7. Refresh/restore the same account's session after connectivity returns. A held sync should
   resume without needing to remount the app. Retry manually if investigating an error.
8. Check another device/account install later for cursor-based progress convergence. The
   iPhone run alone is not the complete two-device M2 exit evidence.

Current Activity text exposes confirmed XP and sync outcomes. Rich activity summaries,
Profile progression presentation, cap continuation (SYNC-04), remaining M2 scenarios and
GEO-06 field review remain open; do not report those as completed by this deployment.
Screen-lock/background tracking is M3 and is not part of this test or implementation.
