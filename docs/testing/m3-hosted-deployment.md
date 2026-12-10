# M3 hosted deployment

Prepared 10 December 2026. **Not applied.** Same project and rules as the
[M2 runbook](m2-hosted-deployment.md): `hltnlqwlfswepktnkcvp`, the development project that Wayborn
Beta uses.

## Order matters

**Do both steps before merging to `dev`.** A merge that passes CI publishes the app to beta testers
over the air by itself ([beta distribution](../beta-distribution.md)). An M3 app against the M2
function would have its Run and Cycle adventures rejected for good.

Migration first, then the function. The M2 function works on the new schema (33 of 33 M2 backend tests
pass), so the app keeps working in between.

## Preflight, read-only (run 10 December 2026)

| Check | Result |
| --- | --- |
| `migration list --linked` | Remote has the four M2 migrations; only `202612100001` is missing |
| `db push --linked --dry-run` | Would push `202612100001_activity_modes.sql` only |
| `functions list` | `expeditions` version 1, active, `verify_jwt: false` |
| `db lint --linked` | No schema errors |

The migration widens one check constraint, adds the mode and rules-version pairing constraint and
replaces `finalize_expedition`. It changes no rows. Every stored expedition is a walk with
`h3-walk-segments-v1`, so the new constraint holds for them.

## Deployment

From the reviewed commit at the repository root:

```sh
npx --yes supabase@2.122.1 link --project-ref hltnlqwlfswepktnkcvp
npx --yes supabase@2.122.1 db push --linked --dry-run   # expect exactly 202612100001
npx --yes supabase@2.122.1 db push --linked
npx --yes supabase@2.122.1 functions deploy expeditions --project-ref hltnlqwlfswepktnkcvp --no-verify-jwt
npx --yes supabase@2.122.1 db lint --linked
npx --yes supabase@2.122.1 migration list --linked
npx --yes supabase@2.122.1 functions list --project-ref hltnlqwlfswepktnkcvp   # version 2, verify_jwt false
```

Smoke test with the dedicated test account: sync one walk from the current beta build, and confirm an
unauthenticated request returns 401 `session_expired`.

## Rollback

Redeploy `expeditions` from the previous `dev` commit only if no M3 app has been distributed. Keep the
migration: it accepts everything M2 sends. Once M3 apps exist, fix forward, because the M2 function
rejects Run and Cycle permanently. Never reset the hosted database.
