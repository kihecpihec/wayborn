# Capture rules v3 hosted deployment (25 December 2026)

Ismar approved [D22 amendment 3](../decisions/README.md) and asked for the server to be updated before the merge into `dev`
(PR #119). `main` was not touched.

| Step | Result |
| --- | --- |
| Checks first | Every job of the PR passed on `f89aee8`, including CAPTURE-14, -18, -19 and -20 and the migration on a fresh database |
| Dry run | `202701090001_capture_rules_v3.sql` was the only pending migration |
| Backup | Encrypted, `wayborn-staging-20261225T1157Z.tar.gpg`. Restored into a throwaway local database, where the migration applied without error |
| Migration | `db push --linked` applied `202701090001` alone. `finalize_expedition` now accepts `capture-rules-v3` next to v1 and v2 |
| Preservation | Count and content checksum identical before and after: expeditions 61, territory 34, discoveries 698, captures 4 |
| Edge function | `expeditions` version 8 from `f89aee8`, ACTIVE, `verify_jwt` off. `OPTIONS` answers 204, a request without a session 401 `session_expired`. `pets` does not use these rules and was not deployed |
| Monitoring | `competition_watch.py preflight`: scheduler, workers and rounds pass. Two checks fail, before and after alike, because they expect Season 1 not to be launched |

Not verified: a signed-in v3 commit on the hosted project, and anything on a physical phone
([device test](background-gps-device-test.md), row 11).

## Rollback

- Once the app update is out, phones queue walks with v3. Do **not** redeploy `expeditions` version 7: it refuses them for
  good. To undo the wider joining, deploy a function that accepts all three ids with the old distance.
- The migration only widens a check and stays.

## Backup script

`scripts/staging_backup.sh` could no longer rehearse a restore, because the hosted schema now needs PostGIS and pgcrypto.
It creates them first, prints why a dump failed, and no longer ends with an error when no backup has expired.
