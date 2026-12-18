# Frontier hosted activation (18 December 2026)

The owner asked on 18 December 2026 for a working scoreboard shipped over OTA, chose the
official season starting 21 December (Season 1, 8 × 14-day rounds) and made every account a
player. PRs #71, #73, #74 and #75 target `dev`; `main` was not touched. No
`competition_settings.test_controls` row was inserted.

| Step | Result |
| --- | --- |
| Baseline | Before the push: users 6, territory 1,752 (md5 `47e0d7eeb88bbd2f16795f897e9991df`), discoveries 432, expeditions 30, guilds 1, competitions 2 |
| Migrations | `db push --linked` applied `202612240001_scoreboard.sql`, `202612240002_frontier_leagues.sql` and `202612240003_frontier_activation.sql` (the three pending ones) |
| Preservation | After the push: territory 1,752 with the same md5, discoveries 432, expeditions 30 |
| Boundary release | `scripts/frontier_release.py` (digest-checked `data/si/municipalities.json.gz`) loaded `osm-si-20261217`: not a fixture, 212 municipalities, 212 shapes, one valid mask, sealed |
| Accounts | All 6 accounts have class `player`; new sign-ups default to `player` (trigger on `auth.users`) |
| Season | `season_launch_frontier('2026-12-21 00:00:00+00', 'LAUNCH OFFICIAL SEASON')` created season 2 (official, scheduled): 8 rounds of 14 days, 21 December 2026 to 12 April 2027. Beta round 2 (21 to 28 December) was cancelled; beta round 1 ends 21 December 00:00 UTC as planned, and territory resets then (D27) |
| Scheduler | pg_cron `wayborn-frontier-tick` (job 7), every 5 minutes, `select public.frontier_tick()`. A manual run returned `{registered 8, seeded 8, locked 0, settled 0}`; the next runs return zeros until the first round starts. Scheduled runs show `succeeded` in `cron.job_run_details` |
| Edge function | `expeditions` redeployed (version 7, `verify_jwt` off as before). It maps captured cells to municipalities with `scoreboard_map_cells` before `commit_submission`; a mapping failure is logged and never blocks a capture |
| Player view | As the first account (rolled-back transaction): settings `ok`, supported `SI`; `scoreboard_view(null, 'SI')` returns `no_round` until 21 December |
| OTA | Merging #75 (`a226b36`) published beta update group `68ede116-03f8-4f01-8884-6e26df4caba8` (iOS update `01a289eb-bc0e-7117-9082-ff9ec588f039`, runtime `59c2d309a9c4…`). The earlier #74 merge published `044d4203-25c4-49da-b308-d3b266ae787b` |

Local evidence before the hosted steps: isolated stack, `npm test` unit 350/350 and acceptance
332 pass / 0 fail / 159 TODO; Playwright 44 pass including the map chip and standing peek;
a real capture through the local edge function mapped 1,677 cells.

Not verified: anything on a physical iPhone, a live round with real players, the first
league lock (21 December) and settlement (after round 1 is released), an independent review of
the municipal borders.

## Operator reminders

- Stop Frontier scheduling with `select cron.unschedule('wayborn-frontier-tick');`. Season and round rows stay; standings stop advancing.
- Check it with `select status, return_message, start_time from cron.job_run_details where jobid = 7 order by start_time desc limit 5;`.
- Reload a release only as a new version; sealed shapes and `cell_regions` are insert-only.
- No deployment between 21 December 00:00 and 22 December 01:00 UTC.
