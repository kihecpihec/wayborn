# Capture rules v2 and #59 hosted deployment (15 December 2026)

Owner approval was given on 15 December 2026 after PRs #59 and #60 passed CI. Scope: #59 (competition, privacy and sync fixes) and #60 (capture rules v2, GPS warm-up join). #64 (retention, migration `202612220001`) was excluded. PRs target `dev`; `main` was not touched. Season 1 was not launched and no test control was enabled. Record style follows [M8](m8-hosted-deployment.md).

| Step | Result |
| --- | --- |
| Backup | Encrypted logical backup `wayborn-staging-20261215T1547Z` taken immediately before (outside the repository). A restore rehearsal of the three migrations on a copy (`…T1541Z`) applied them without error. |
| Pre-flight | `migration list --linked` and `db push --dry-run` showed exactly three pending: `202612200001`, `202612200002`, `202612210001`. Hosted function `expeditions` was version 5. |
| Baseline | Before the push: users 6, profiles 6, progress 4 (XP 21,400), expeditions 24, territory 1,752, discoveries 374, captures 4, capture rewards 1,752, wallets 3 (133 coins), friendships 1, guilds 1, guild members 2, inbox events 8, XP events 2,126; content checksums for profiles, expeditions (id, hash, result), territory, discoveries and captures (id, rules version). |
| Migrations | `db push --linked` applied the three. `202612210001` patches `finalize_expedition` in place to accept `capture-rules-v1` and `-v2` and to record the rules it evaluated with. |
| Preservation | Every count and checksum above identical after the push. All 24 adventures have `active_ms`. Scheduled jobs `wayborn-competition-tick`, `wayborn-push-worker` and `wayborn-expire-staged-chunks` active, last runs succeeded. |
| Function | `expeditions` deployed once from `ada6aa2` (#60's tip, containing #59 and #60): version 6, ACTIVE, `verify_jwt` false. `OPTIONS` returns 204; an unauthenticated commit returns 401 `session_expired`. |
| Hosted verification | `competition_watch.py preflight`: all checks passed (round 1 active, ends 21 December 00:00 UTC, round 2 scheduled, roster locked, no test controls). No adventure was committed on the hosted project; v1/v2 commits, retry and refusal of unknown ids were verified locally (CAPTURE-19). |
| Merge and OTA | #60 merged into `dev` as `ef5f565` after the backend steps. Workflow run `49580928594`: iOS update to `beta`, group `39e376c7-a24f-44a6-a302-c2c7f1696d03`, runtime `59c2d309a9c4` (update, no native build). #59's merge had already published group `1528805c-96ed-47f2-9ede-91d5a2d19d1b` at 15:38 UTC, before its migrations; compatible because they add no RPC. |

## Rules id compatibility

- Installed apps and walks queued before the update send `capture-rules-v1`; accepted. Apps on the #60 OTA send `-v2` for new walks; a walk keeps the id it was started with and sends it unchanged on retries.
- The server evaluates with the current rules and records `-v2`. Confirmed captures stored before keep `-v1` and are never re-evaluated.

## Rollback

- Do **not** redeploy function version 5 now that the OTA is out: phones queue v2 and it would refuse them. Redeploy a function that accepts both ids, or publish a corrective OTA first.
- Migrations are forward-only; `202612210001` only widens a check.
- OTA: republish group `1528805c-96ed-47f2-9ede-91d5a2d19d1b` (#59) to `beta`.

## Open

- Physical-device capture walk (owner): confirms a real v2 commit on hosted, the pause note and the warm-up join. Not verified by this record.
- #64 and its migration `202612220001` are not deployed. The window rule stands: no deployment between 21 December 00:00 and 22 December 01:00 UTC.
