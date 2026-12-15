# M8 competitions and seasons: backend contract

Rules: D27 (`competition-rules-v1`, `docs/decisions/README.md`). Backend: `supabase/migrations/202612170001_competitions.sql`.
Tests: `prototype/map/acceptance/competition.suite.ts` (real local Supabase), `src/competitionModel.test.ts`.
Scenarios: COMPETITION-05..14, EVENT-03..07, CLAIM-07, CAPTURE-17 (status stays `planned` until hosted and device
evidence exists). Client data layer: `src/competition/{types,api,model}.ts`. Production screens use `src/competition/Frontier.tsx` and shared Summit artwork.

## Payout and deletion

Migration `202612200001_competition_integrity.sql` orders all combined capture and payout
locks by territory first, then player. Discovery-only uploads still take the player lock alone.
Players deleted during review no longer occupy prize positions or contribute to a guild score.
After release, each archived rank survives as a distinct anonymous row. Removing an account
also anonymizes its moderation record. Releasing the round again never repays surviving players.

## Seasons

| Kind | When | Rewards |
| --- | --- | --- |
| `beta` preseason | Created by the migration. Open-ended (`open: true`, no end, no reset) and holds today's ownership. Service-only `competition_schedule_beta(p_start)` schedules a future Monday UTC week without test controls. | Round coins, ledger reason `competition_beta_reward`, `beta: true`. No season items, no champion coins. |
| `beta` immediate start | Service-only `competition_start_beta_now()`: starts a round at the server time, ends it at the next Monday 00:00 UTC, locks rosters at once, renumbers a following scheduled round (it keeps its dates), refuses while a round runs or on overlap. Nothing is backdated and ownership is untouched. | As above. |
| `beta` test season | `season_test_schedule` (accelerated rounds, any length of at least 60 s). Local or opted-in databases only. | As above. |
| `official` Season 1 | Only `season_launch_official` (explicit, once). Eight weekly Monday rounds by default. | Round coins (`competition_reward`), champion coins, items `s<number>_cap/pennant/laurel`. |

Later official seasons are created automatically (eight weeks) a week before the current one ends.
Nothing in the migration contains a calendar date.

## Client RPCs (authenticated; all additive)

Times are milliseconds since the epoch (UTC). `null` means "not applicable". Any call can return `null` from
`competitionApi` when offline; nothing is assumed then.

| RPC (`competitionApi(accountId)`) | Arguments | Returns |
| --- | --- | --- |
| `competition_rules()` (`rules()`) | none | `{version, scoring{fullPointCells:200, cellsPerExtraPoint:4, minimumCells:10, countedMembers:15, minimumRoster:2, unit}, rounds{lengthDays:7, startsAt, officialSeasonRounds:8}, beta, reviewHours:24, rewards{guildCoins:[100,60,40], participationCoins:15, boardCoins:[60,40,25], championCoins:300, seasonItemRounds:2}, ties, visibility}` |
| `competition_state()` (`state()`) | none | `{now, season{id,name,kind,number,open,startsAt,firstRoundAt,endsAt,resetsAt,rounds}\|null, current{round, rostered, guildRostered}\|null, latest, upcoming[≤2], nextSeason{id,name,kind,number,startsAt,rounds}\|null}`. A round is `{id, round, status, startsAt, endsAt, releaseAt, season, seasonId, seasonKind, seasonNumber, rounds}`; `status` is `scheduled\|active\|final\|released\|cancelled` (`final` = 24 h review). `now` is the server clock. |
| `competition_board(p_competition, p_board)` (`board(id, 'guild'\|'walk'\|'run'\|'cycle')`) | round id, board | `{status: ok\|invalid\|not_available, competition, board, provisional, inReview, total, myRank, rows[]}`. Guild rows `{rank, guildId, name, emblem, points, cells, members, mine}`; player rows `{rank, name, look, points, cells, mine, via: you\|friend\|guild\|public}`. Scheduled and cancelled rounds are `not_available`. |
| `competition_mine(p_competition)` (`mine(id)`) | round id | `{status, competition, provisional, inReview, rostered, mine{cells, points, modes, qualified, boards{mode:{cells,points}}}, guild{id,name,rank,points,cells,contributions[{name,look,cells,points,modes,mine,counted}]}\|null, rewards[{kind,coins,item,beta}]}`. `counted: false` marks members outside the 15 best (they still earn the place reward). Member detail is withheld when the caller is not on the round's roster. |
| `competition_history(p_offset)` (`history(offset)`) | offset, 20 per page | `{rounds[]}` of the caller's released rounds, newest first: round fields plus `guild{name,emblem,rank,points}\|null`, `boards[{board,rank,points}]`, `coins`, `items[]`, `beta`, `flagged`. Season coins and items are attached to the season's last round. |
| `competition_season(p_season)` (`season(id?)`) | optional season id (default: active) | Season-wide results: `{status, season{...}, final, standings[{rank,guildId,name,emblem,points,rounds,mine}], myGuild{rank,points}\|null, rewards[{kind,coins,item,beta,round}], flagged}`. `final` is true once the season ended and every round is released or cancelled. |
| `competition_visibility_get/set` (`visibility()`, `setVisibility(boolean)`) | boolean | `{publicBoards}` (default `false`); `set` returns `{status:'ok', publicBoards}`. Confirm from the response. |

Other changes seen by the app: `territory_view` returns `season` and `seasonEndsAt` (null for the open preseason; the client
drops its territory cache when the season differs or `seasonEndsAt + 2 h` has passed). `inbox_view` returns the new
kinds `guild_result` and `guild_disqualified` only for the filter `'everything'`, so build 5 (which never sends it)
sees no unknown kind. `finalize_expedition` results gain `capture.guildProtected` and `capture.seasonEnded`.
Disqualifications appear in history as `flagged: true` and in the inbox as a generic notice (no evidence).

## Migration instructions

1. Apply `202612170001_competitions.sql` to the hosted project (`supabase db push`, reviewed) **before** publishing a
   client that calls these RPCs. It is additive; build 5 keeps working. It is one transaction.
2. Do **not** set `competition_settings.test_controls` on the hosted project. A development database enables the
   test controls with `insert into competition_settings values ('test_controls', 'on');` (run as the database owner).
3. Schedule `select public.competition_tick();` with the service role every 5 minutes (pg_cron or an external
   scheduler). It locks rosters, freezes ended rounds, releases after the 24 h review, creates the next official season and
   resets ownership at a season's end. It is idempotent and serialised.
4. Launch Season 1 when ready:
   `select public.season_launch_official('2027-MM-DDT00:00:00Z', 'LAUNCH OFFICIAL SEASON');` (a Monday, at least 24 hours
   ahead, once). The beta preseason ends and ground resets when that round starts. Seed `s1_*` cosmetics availability
   with the design package before then.
5. Service-role operator functions: `competition_tick`, `season_launch_official`, `competition_disqualify`,
   `competition_cancel`; `season_test_schedule`, `competition_test_round` and `season_test_reset` additionally need the
   database opt-in and refuse official seasons. Every other lifecycle function is internal (no API role can call it).

## Trial rules, worked

- A cell scores once per player and guild per round across modes; the first claim's mode decides its board.
- 250 cells score 200 + 12 = 212; a 17-member guild scores its 15 best members; members 16 and 17 with 10+ cells still
  get the guild's place reward.
- Place 1 with the guild and place 2 on the Walk board pay 100 + 40; never two guild-level rewards.
- Disqualified before release: removed and re-ranked. After release: flagged, nothing clawed back.
- Capture XP: 10 first time, 5 if paid in an earlier season (the preseason counts), then 5, 2, 0 within a season.
