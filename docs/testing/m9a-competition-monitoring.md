# Competition monitoring: round 1 finalization (21 December) and reward settlement (22 December)

Prepared 14 December 2026 for the hosted beta preseason. Round 1 is the first real finalization, payout and weekly publish on the hosted
project. Everything below is read-only. Nothing in this document changes hosted data, enables a test control, launches Season 1 or touches `main`.

## What will happen

Times are UTC (Ljubljana is UTC+1 in December).

| When | Expected event | Mechanism |
| --- | --- | --- |
| Mon 21 Dec 00:00 to 00:05 | Round 1 ends: scores freeze, status `final`, release set to finalization + 24 h. Round 2 starts: rosters lock. Round 3 (28 Dec to 4 Jan) is published. | `competition_tick()` from the pg_cron job `wayborn-competition-tick`, every 5 minutes |
| Tue 22 Dec 00:00 to 00:05 | Round 1 released: results ranked, coins paid once as `competition_beta_reward`, one inbox notice per player who scored. | the same job |
| Any time | The beta preseason has no end date, so there is **no ownership reset** on these dates. Discovery, XP, wallet and cosmetics are untouched by design. | D27 points 2 and 13 |

Hosted state on 14 December 13:30 UTC (checked read-only): three cron jobs active and succeeding every run, round 1 `active` (14 Dec 10:17 to 21 Dec 00:00), round 2 `scheduled` (21 to 28 Dec),
one guild with 2 members rostered, 0 captures scored so far, no test controls, no official season, 5 profiles.

## Tool

`scripts/competition_watch.py` (standard library only). It runs SELECT statements through `supabase db query --linked` on the machine where the Supabase CLI is logged in, prints PASS/FAIL/INFO lines, and exits 0 only if every check passes (1 on a failed check, 2 if a query could not run). It prints no player identifiers or coordinates. Expected values are written from D27, not computed with the production functions.
Checked on 14 December against a fixture round on the local database: all checks pass on a correct round and each one fails when its fault is injected (missing ledger row, wrong amount, wrong score formula, late finalization, late roster lock, missing next round, recipient under 10 cells). Pre-flight was run against hosted and passes.

```
python3 scripts/competition_watch.py preflight                 # now, and again on 20 Dec; saves a baseline in /tmp
python3 scripts/competition_watch.py finalized --round 1        # 21 Dec 00:10 UTC (01:10 Ljubljana)
python3 scripts/competition_watch.py released  --round 1        # 22 Dec 00:10 UTC (01:10 Ljubljana)
```

Keep the baseline file between phases (it lives in `/tmp/wayborn-competition-baseline.json`; use `--baseline <path>` to keep it elsewhere). It records lifetime progress (profiles, XP, discovered cells, territory, expeditions, inventory, ledger entries) and the later phases fail if any of those went down. The baseline taken on 14 December: 5 profiles, 20,930 XP, 333 discovered cells, 1,752 territory cells, 21 expeditions, 8 inventory items, 6 ledger entries, 85 coins in wallets; run `preflight` again on 20 December to refresh it.

## Checks and what a failure means

| Phase | Checks | If it fails |
| --- | --- | --- |
| scheduler (every phase) | job active every 5 minutes, last run succeeded in the last 10 minutes, no failed run in 24 h, push worker ran in 5 minutes, cleanup job present | See "Scheduler problems" |
| preflight | test controls off; one open beta preseason, no official season; active round ends Monday 00:00 UTC; next round starts exactly then; the active round has a roster | A broken schedule must be repaired before 21 Dec; do not improvise with test controls |
| finalized | round ended and is `final`; finalized within 10 minutes of the end; release is exactly 24 h later; every score row equals `min(n,200) + floor((n-200)/4)`; only players with a transfer in the window have a score; nothing paid or ranked yet; round 2 started with a roster locked within 10 minutes; round 3 already published | Late or missing steps: "Scheduler problems". A wrong score: stop, see "Wrong results" |
| released | released within 10 minutes of its time; every scoring guild has a result; ranks follow points; only D27 amounts (guild 100/60/40, participation 15, board 60/40/25); at most one guild-or-participation reward per player; each reward has exactly one ledger entry of the same amount; beta rounds pay only beta rewards; recipients scored at least 10 cells; no negative wallet; one result notice per scoring player | "Wrong results" |
| after both | permanent progress did not decrease | Treat as a data-loss incident: stop, "Wrong results" |

Expected for round 1 with today's data: one guild (2 members). Points only come from captures after 14 December 10:17 UTC, so zero points is possible. In that case the guild earns nothing (`points > 0` is required), no coins are paid, and the checks pass with 0 rewards. Ask the two players to capture some ground this week if you want a visible settlement.

## Operator notes

- Look at the scheduler every morning from now: `python3 scripts/competition_watch.py preflight` takes under a minute. For a one-off look at the job history:
  `select status, return_message, start_time from cron.job_run_details order by start_time desc limit 5;`
- The tick is idempotent and serialises behind the global territory lock, so a late or repeated run is harmless. Running `select public.competition_tick();` by hand in the SQL editor as the project owner is the supported recovery for a missed run. It cannot start, end or reset an official season, and it does not need (or accept) test controls.
- Never insert into `competition_settings`, never run `season_launch_official`, never call the rehearsal functions on hosted.
- Stopping everything: `select cron.unschedule('wayborn-competition-tick');`. Players keep playing; rounds simply stop advancing until it is recreated with `select cron.schedule('wayborn-competition-tick', '*/5 * * * *', 'select public.competition_tick()');` (it is not yet in `supabase/operations/`; add it there with the environment work).

### Scheduler problems
1. Read the last runs (above). If a run `failed`, record `return_message` before anything else.
2. If a run is simply late (cron paused, project paused), run the tick by hand once and re-run the phase. Late finalization is allowed by design: captures after the end never count, rosters are rebuilt from the membership log, and the release moment follows the real finalization time.
3. If the tick fails repeatedly, do **not** loop it. Unschedule the job, keep the error, and escalate. No player data is at risk: nothing can be half-finalized because each step is one transaction.

### Wrong results
1. Stop the job (command above) so nothing further is paid or published.
2. Do not edit or delete ledger, reward or result rows: the ledger is append-only and the reward table is the idempotency key. Save the failing check output and the affected competition id.
3. Before release a mistaken round can be held back with `competition_disqualify` (re-ranks) or `competition_cancel` (pays nothing); after release a result can only be flagged. Any correction of coins already paid is an owner decision recorded as a dated amendment (no silent fix).
4. Resume the job only after the cause is understood and a test reproduces it.

## Manual and decisions needed from the owner

- Run the three commands at the times above, or approve scheduling them (see below). The machine needs the Supabase CLI logged in to the project (it is today).
- Choose who is notified. There is no alerting today (P1-5): this runbook is the stopgap, not the long-term answer.
- Optional: ask the two guild members to capture ground before the 21st so that finalization and payout exercise real scores.

**Scheduling option (not enabled).** With approval, a scheduled task can run `preflight` daily until 21 December and the other phases at 00:10 UTC on the 21st and 22nd, reporting only PASS/FAIL counts. It uses read-only queries through the already logged-in CLI and needs the computer to be awake at those times. A hosted alternative is a small scheduled workflow with a read-only database role, which needs a secret you would create; it is described in the environment plan.

## Deployment ordering with the open pull requests

Round 1 ends on 21 December 00:00 UTC and its release comes 24 hours after finalization. #59 changes `competition_ranked` and `competition_release` (migration `202612200001`), so it must either be fully deployed before 21 December 00:00 UTC or wait until after the release on 22 December. A deployment during the window between finalization and release is the risky choice: do not make one then.

1. Run `scripts/staging_backup.sh` with the two migrations as arguments (restore rehearsal), then deploy: migrations first, then the `expeditions` Edge Function with the shared evaluator.
2. Run `python3 scripts/competition_watch.py preflight` straight afterwards. It reads only tables and functions that #59 keeps, and must still pass.
3. Do not deploy anything between 21 December 00:00 and 22 December 01:00 UTC except to fix the settlement itself.

### Shared evaluator: OTA alone is not enough (#60)

The `expeditions` Edge Function imports `prototype/map/src/rules/evaluator.ts` and `rules/capture.ts` from the app source and recomputes every capture on the server (`evaluateCapture`). #60 changes `rules/capture.ts` (poor readings after a break wait for a settled fix), so it changes server behaviour, not only the client preview.

- **OTA first, function later** is now a hard failure, not only a preview mismatch: #60 moves the capture rules id to `capture-rules-v2`, and a function or database that predates it refuses that id (`unsupported_rules_version`), so every capture adventure committed from the updated app would be rejected. Never publish the OTA containing #60 (merging #60 to `dev` does it automatically) before the migration `202612210001_capture_rules_v2.sql` and the function are live.
- **Function first, OTA later** is safe: the function and the database accept both `capture-rules-v1` (installed apps, and walks queued offline before the update) and `-v2`. The server is authoritative and the preview provisional.
- Order: **migrations (including 202612210001) → function (once) → merge #60 (OTA)**. Records computed before and after the function carry different ids from then on: `capture-rules-v1` for confirmed captures stored before, `-v2` after.
- **Rollback caution:** once the OTA is out, phones queue v2. Rolling the function back to the pre-#60 source would reject those commits. Roll back by redeploying a build that still accepts both ids (the pre-change evaluator with the new id handling), or ship a corrective OTA first.
- #59 also needs a function deployment (shared evaluator). If both are going out, deploy the function **once**, from a `dev` that contains both, after #59's migrations. Two separate deployments in the window around 21 December would be avoidable risk.
- Before the function deployment run `scripts/staging_backup.sh`; afterwards run `competition_watch.py preflight`.

## Automated runs

Two mechanisms run the same read-only checks on fixed dates. Neither writes to the hosted project.

### 1. This computer (active now)

`scripts/competition_watch_timers.sh install` registers systemd user timers (UTC): `preflight` daily 15 to 20 December 06:30, `finalized --round 1` on 21 December 00:10 and 00:40, `released --round 1` on 22 December 00:10 and 00:40. Timers are persistent and run from a copy of the script in `~/.local/share/wayborn-monitor/` (re-run `install` after changing the script), so a computer that was asleep runs a missed check on wake. Logs: `~/.local/state/wayborn-monitor/<name>.log`; a failed check also raises a desktop notification. `list` shows them, `remove` deletes them. The checks use the Supabase CLI login of this user, which is full account access: that is why the GitHub variant below uses a read-only role instead.

### 2. GitHub Actions (prepared, cannot run yet)

`.github/workflows/competition-watch.yml` has `permissions: contents read`, one job, and a protected environment `competition-monitor`. It restores the baseline of the last preflight from the cache and connects as a read-only database role. **GitHub runs `schedule` triggers and lists manual runs only for workflow files on the default branch, which is `main`.** The file therefore does nothing until a release carries it to `main`, which needs the owner's authorization. Do not rely on it for 21 and 22 December unless that release happens first.

Secrets to configure privately (repository settings, Environments, `competition-monitor`; restrict deployment branches to `dev` and `main`):

| Secret | Value | Where it comes from |
| --- | --- | --- |
| `WAYBORN_MONITOR_DB_URL` | `postgresql://wayborn_monitor.<project-ref>:<password>@<pooler host>:5432/postgres?sslmode=require` | Create the role with `scripts/competition_monitor_role.sql` in the Supabase SQL editor (a hosted write: approve first, replace the placeholder password with a generated one there), then copy the session-pooler connection string from the dashboard (Connect), substituting the role and password |

No other secret is needed. Do **not** use a Supabase access token for this: it grants account-wide access, including deleting projects. The role can only `select` the tables the monitor counts and the `pg_cron` job tables; it cannot read `auth.users`, tokens or tracks, and sessions are read-only with a 60 second statement timeout. Set it with `gh secret set WAYBORN_MONITOR_DB_URL --env competition-monitor` (the value is prompted, never typed on a command line), or in the browser.

A silent pass is not possible: a query that returns no rows is reported as a failed query (exit code 2), and any failed check turns the run red, which e-mails the person who last edited the schedule.

