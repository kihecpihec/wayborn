# M8 hosted deployment (14 December 2026)

Owner approval to deploy was given on 14 December 2026 after PR #55 passed CI (documentation, map-prototype). PRs target `dev`;
`main` was not touched. Season 1 was not launched and no test control was enabled.

| Step | Result |
| --- | --- |
| Baseline | Recorded before the push: users 5, profiles 5, progress 4 (XP 20,930, 333 discovered cells), expeditions 21, territory 1,752, discoveries 333, captures 4, capture rewards 1,752, wallets 2 (85 coins), ledger 6, inventory 8, appearance 2, friendships 1, guilds 1, guild members 2, inbox events 5; content checksums for profiles, expeditions, territory, discoveries, inventory, appearance and guild members |
| Migration | `db push --linked` applied `202612170001_competitions.sql` (the only pending one) |
| Preservation | Every count and checksum above identical after the push (ownership, discoveries, XP, coins, cosmetics, adventures, friendships, guilds) |
| Access model | RLS on the new tables; `anon` and `authenticated` cannot call `competition_tick`; `service_role` cannot call release, reset or the other internal lifecycle functions; `authenticated` can call the client RPCs, `anon` cannot; `competition_settings` has no rows and `service_role` has no table access (test controls are off) |
| Seasons | One season: the open-ended beta preseason (`kind beta`, no end, active). Season items `s1_cap`, `s1_pennant`, `s1_laurel` exist with `available = false`. Capture season rewards backfilled: 1,752 rows |
| Scheduler | pg_cron job `wayborn-competition-tick`, every 5 minutes, `select public.competition_tick()`; a manual run returned `{started 0, finalized 0, released 0, reset 0}` and the first scheduled run (14 December 09:40 UTC) is `succeeded` in `cron.job_run_details` |
| First beta round (as first scheduled) | Monday 21 December 2026 00:00 UTC to Monday 28 December 2026 00:00 UTC, scheduled with `competition_schedule_beta` (superseded by the immediate start below: it is now Round 2) |
| Immediate beta start (14 December, 10:17:50 UTC) | Migration `202612180001_competition_start_beta.sql` (PR #57) added the service-only `competition_start_beta_now()`. Run on hosted without test controls: Round 1 started at the server time and ends Monday 21 December 2026 00:00 UTC; the scheduled round became Round 2 (21 to 28 December 00:00 UTC, dates unchanged, no overlap); rosters locked at once from the membership log (1 guild, 2 members); nothing backdated; the scheduler's next pass left the round active |
| Weekly continuity | Migration `202612190001_competition_beta_weekly.sql` (PR #57) makes `competition_tick()` publish the next weekly round whenever none is scheduled: contiguous with the last round (a Monday 00:00 UTC), or the next Monday after a gap; it stops once Season 1 is scheduled. Round 3 (28 December to 4 January) is published when Round 2 starts, and so on; no manual weekly step. Review of Round 1 ends 22 December 00:00 UTC |
| Hosted verification after the start | `competition_state`, board and `competition_mine` as a guild member: round 1 `active`, `rostered` true, guild standing rank 1 with 0 points (scoring counts captures after the start only); territory 1,752 (same checksum), discoveries 333, XP 20,930, coins 85, expeditions 21 unchanged; one season (the open-ended beta preseason); `competition_settings` empty |
| Merge | #55 merged into `dev`; #54 was marked merged by GitHub because #55 contains its commit |

Hosted migrations and the repository agree after PR #57 (`migration list --linked` shows 202612170001, 202612180001 and 202612190001 on both sides).

Not verified: anything on a physical iPhone, a real round with live players, official-season awards.

## Operator reminders

- Never insert `competition_settings.test_controls` on the hosted project and never run `season_launch_official` without the owner's approval.
- Stop the scheduler with `select cron.unschedule('wayborn-competition-tick');`.
- Check it with `select status, return_message, start_time from cron.job_run_details order by start_time desc limit 5;`.
