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
| First beta round | Round 1 of the preseason: Monday 21 December 2026 00:00 UTC to Monday 28 December 2026 00:00 UTC, scheduled with `competition_schedule_beta`; review ends 29 December 00:00 UTC |
| Merge | #55 merged into `dev`; #54 was marked merged by GitHub because #55 contains its commit |

Not verified: anything on a physical iPhone, a real round with live players, official-season awards.

## Operator reminders

- Never insert `competition_settings.test_controls` on the hosted project and never run `season_launch_official` without the owner's approval.
- Stop the scheduler with `select cron.unschedule('wayborn-competition-tick');`.
- Check it with `select status, return_message, start_time from cron.job_run_details order by start_time desc limit 5;`.
