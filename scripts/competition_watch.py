#!/usr/bin/env python3
"""Read-only checks for a competition round's finalization and reward settlement.

Runs SELECT statements only, through `supabase db query` (Management API for --target linked, or the
local stack). Nothing is created, changed or deleted, and no player identifier is printed: only counts,
timestamps and pass/fail. Expected values come from D27 (competition-rules-v1), not from the production
functions, so a wrong implementation cannot make a check pass by agreeing with itself.

  python3 scripts/competition_watch.py preflight               # before the round ends
  python3 scripts/competition_watch.py finalized --round 1      # after the round end + 10 minutes
  python3 scripts/competition_watch.py released  --round 1      # after the release time + 10 minutes

preflight also saves a baseline of permanent progress; the later phases fail if any of it went down.
Exit code: 0 all checks pass, 1 a check failed, 2 the query could not run.
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

PROJECT_REF = "hltnlqwlfswepktnkcvp"
CLI = ["npx", "--yes", "supabase@2.122.1"]
BASELINE = Path(tempfile.gettempdir()) / "wayborn-competition-baseline.json"

# Each query returns rows of (check text, ok boolean or null for information, detail text).
CRON = """
with t as (select j.jobid, j.active, j.schedule from cron.job j where j.jobname = 'wayborn-competition-tick'),
last as (select d.status, d.start_time from cron.job_run_details d join t using (jobid) order by d.start_time desc limit 1),
p as (select j.jobid, j.active from cron.job j where j.jobname = 'wayborn-push-worker'),
plast as (select d.status, d.start_time from cron.job_run_details d join p using (jobid) order by d.start_time desc limit 1)
select 'scheduler job is active every 5 minutes' as check,
       coalesce((select active and schedule = '*/5 * * * *' from t), false) as ok,
       coalesce((select schedule from t), 'missing') as detail
union all select 'last scheduler run succeeded within 10 minutes',
       coalesce((select status = 'succeeded' and start_time > now() - interval '10 minutes' from last), false),
       coalesce((select status || ' ' || to_char(start_time, 'MM-DD HH24:MI:SS "UTC"') from last), 'no run')
union all select 'no failed scheduler run in the last 24 hours',
       not exists (select 1 from cron.job_run_details d join t using (jobid) where d.status <> 'succeeded' and d.start_time > now() - interval '24 hours'),
       (select count(*)::text || ' failed' from cron.job_run_details d join t using (jobid) where d.status <> 'succeeded' and d.start_time > now() - interval '24 hours')
union all select 'push worker active and ran within 5 minutes',
       coalesce((select active from p), false) and coalesce((select status = 'succeeded' and start_time > now() - interval '5 minutes' from plast), false),
       coalesce((select status || ' ' || to_char(start_time, 'MM-DD HH24:MI "UTC"') from plast), 'no run')
union all select 'staged chunk cleanup job exists',
       exists (select 1 from cron.job where jobname = 'wayborn-expire-staged-chunks' and active), ''
"""

PREFLIGHT = """
with a as (select * from public.competitions where status = 'active' order by ends_at limit 1),
n as (select * from public.competitions where status = 'scheduled' order by starts_at limit 1)
select 'test controls are off (competition_settings is empty)' as check,
       not exists (select 1 from public.competition_settings) as ok, (select count(*)::text from public.competition_settings) || ' rows' as detail
union all select 'one open-ended beta preseason is active',
       (select count(*) = 1 from public.seasons where kind = 'beta' and status = 'active' and ends_at is null), ''
union all select 'no official season exists yet (Season 1 is not launched)',
       not exists (select 1 from public.seasons where kind = 'official'), (select count(*)::text from public.seasons where kind = 'official') || ' official'
union all select 'an active round ends on a Monday at 00:00 UTC',
       coalesce((select extract(isodow from ends_at at time zone 'UTC') = 1 and (ends_at at time zone 'UTC')::time = '00:00' from a), false),
       coalesce((select 'round ' || round || ' ends ' || to_char(ends_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI "UTC"') from a), 'none')
union all select 'the next round is scheduled and starts exactly when the active one ends',
       coalesce((select n.starts_at = a.ends_at from n, a), false),
       coalesce((select 'round ' || n.round || ' starts ' || to_char(n.starts_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI "UTC"') from n), 'none')
union all select 'the active round has a locked roster', coalesce((select count(*) >= 1 from public.competition_rosters r, a where r.competition_id = a.id), false),
       coalesce((select count(*)::text || ' guild(s)' from public.competition_rosters r, a where r.competition_id = a.id), '0')
union all select 'info: players and active round time left', null,
       (select count(*) from public.profiles)::text || ' profiles; ' || coalesce((select (ends_at - now())::text from a), '-') || ' left'
union all select 'info: captures scored so far in the active round (transfers since it started)', null,
       coalesce((select count(*)::text from public.capture_transfers t, a where t.at >= a.starts_at), '0')
"""

FINALIZED = """
with r as (select * from public.competitions where round = {round}
             and season_id = (select id from public.seasons where status = 'active' order by id desc limit 1)),
s as (select s.* from public.competition_scores s join r on r.id = s.competition_id),
nxt as (select * from public.competitions where round = {round} + 1
          and season_id = (select season_id from r)),
nxt2 as (select * from public.competitions where round = {round} + 2
          and season_id = (select season_id from r))
select 'round {round} exists and has ended' as check, coalesce((select ends_at <= now() from r), false) as ok,
       coalesce((select 'ended ' || to_char(ends_at at time zone 'UTC', 'MM-DD HH24:MI "UTC"') from r), 'missing') as detail
union all select 'round {round} is final (or already released)', coalesce((select status in ('final', 'released') from r), false),
       coalesce((select status from r), 'missing')
union all select 'finalized within 10 minutes of the end (scheduler on time)',
       coalesce((select finalized_at >= ends_at and finalized_at < ends_at + interval '10 minutes' from r), false),
       coalesce((select (finalized_at - ends_at)::text from r), '-')
union all select 'release is held exactly 24 hours after finalization',
       coalesce((select release_at = finalized_at + interval '24 hours' from r), false),
       coalesce((select to_char(release_at at time zone 'UTC', 'MM-DD HH24:MI "UTC"') from r), '-')
union all select 'every score row follows D27 (min(n,200) + floor((n-200)/4) for n > 200)',
       not exists (select 1 from s where s.points <> least(s.cells, 200) + floor(greatest(s.cells - 200, 0) / 4.0)),
       (select count(*)::text from s) || ' score rows'
union all select 'only players with a capture transfer in the window have an individual score',
       not exists (select 1 from s, r where s.track = 'individual' and s.cells > 0 and not exists (
         select 1 from public.capture_transfers t where t.to_owner = s.user_id and t.at >= r.starts_at and t.at < r.ends_at)), ''
union all select 'nothing is paid or ranked before release', coalesce((select status = 'released' from r), false)
       or (not exists (select 1 from public.competition_rewards w join r on r.id = w.competition_id)
           and not exists (select 1 from public.competition_results x join r on r.id = x.competition_id)), ''
union all select 'the next round started on time with a locked roster',
       coalesce((select status in ('active', 'final', 'released') and locked_at >= starts_at and locked_at < starts_at + interval '10 minutes' from nxt), false),
       coalesce((select 'round ' || round || ' ' || status || ' locked ' || coalesce(to_char(locked_at at time zone 'UTC', 'HH24:MI:SS'), '-') from nxt), 'missing')
union all select 'weekly continuity: the round after next is already published',
       coalesce((select starts_at = (select ends_at from nxt) from nxt2), false),
       coalesce((select 'round ' || round || ' starts ' || to_char(starts_at at time zone 'UTC', 'MM-DD HH24:MI') from nxt2), 'missing')
union all select 'info: guild rosters frozen for round {round} / for the next round', null,
       (select count(*) from public.competition_rosters x join r on r.id = x.competition_id)::text || ' / '
       || coalesce((select count(*)::text from public.competition_rosters x join nxt on nxt.id = x.competition_id), '-')
"""

RELEASED = """
with r as (select * from public.competitions where round = {round}
             and season_id = (select id from public.seasons where status = 'active' order by id desc limit 1)),
v as (select s.kind = 'beta' as beta from public.seasons s where s.id = (select season_id from r)),
w as (select w.* from public.competition_rewards w join r on r.id = w.competition_id),
l as (select l.* from public.coin_ledger l join r on l.key like r.id::text || ':%' where l.reason in ('competition_reward', 'competition_beta_reward')),
res as (select x.* from public.competition_results x join r on r.id = x.competition_id),
sc as (select s.* from public.competition_scores s join r on r.id = s.competition_id)
select 'round {round} is released' as check, coalesce((select status = 'released' from r), false) as ok,
       coalesce((select status from r), 'missing') as detail
union all select 'released within 10 minutes of its release time',
       coalesce((select released_at >= release_at and released_at < release_at + interval '10 minutes' from r), false),
       coalesce((select (released_at - release_at)::text from r), '-')
union all select 'every guild that scored has a result row',
       not exists (select 1 from sc where sc.track = 'member' and sc.points > 0 and not exists (
         select 1 from res where res.track = 'guild' and res.guild_id = sc.guild_id)),
       (select count(*)::text from res) || ' result rows'
union all select 'ranks follow points (more points never ranks lower, ranks start at 1)',
       not exists (select 1 from res a join res b on a.track = b.track and a.board = b.board and a.points > b.points and a.rank > b.rank)
       and not exists (select 1 from res x where x.rank < 1), ''
union all select 'rewards use only the D27 amounts (guild 100/60/40, participation 15, board 60/40/25)',
       not exists (select 1 from w where not ((kind = 'guild' and coins in (100, 60, 40)) or (kind = 'participation' and coins = 15)
                                              or (kind = 'board' and coins in (60, 40, 25)))),
       (select count(*)::text || ' rewards, ' || coalesce(sum(coins), 0)::text || ' coins' from w)
union all select 'a player has at most one guild-or-participation reward',
       not exists (select 1 from w where kind in ('guild', 'participation') group by user_id having count(*) > 1), ''
union all select 'every reward has exactly one ledger entry of the same amount (nothing missing or doubled)',
       (select count(*) from w where coins > 0) = (select count(*) from l)
       and coalesce((select sum(coins) from w), 0) = coalesce((select sum(delta) from l), 0),
       (select count(*)::text from l) || ' ledger entries, ' || coalesce((select sum(delta) from l), 0)::text || ' coins'
union all select 'beta rounds pay only beta rewards, no season coins or items',
       coalesce((select beta from v), false) = not exists (select 1 from w where not beta)
       and (not coalesce((select beta from v), false) or not exists (select 1 from w where kind in ('season_coins', 'season_item'))), ''
union all select 'guild and participation recipients scored at least 10 cells',
       not exists (select 1 from w where kind in ('guild', 'participation') and coalesce((
         select sum(s.cells) from sc s where s.user_id = w.user_id and s.track = 'individual'), 0) < 10
         and coalesce((select max(s.cells) from sc s where s.user_id = w.user_id and s.track = 'member'), 0) < 10), ''
union all select 'no wallet is negative', not exists (select 1 from public.wallets where balance < 0), ''
union all select 'one result notice per player who scored, no duplicates',
       (select count(*) from public.inbox_events e where e.kind = 'guild_result' and e.dedupe_key = 'result:' || (select id::text from r))
       = (select count(distinct user_id) from sc where cells > 0 and user_id is not null), ''
union all select 'info: queued push notifications not yet sent', null,
       coalesce((select count(*)::text from public.push_outbox where status = 'pending'), 'unknown')
"""

SNAPSHOT = """
select 'profiles' as k, count(*)::bigint as v from public.profiles
union all select 'xp', coalesce(sum(xp), 0) from public.progress
union all select 'discovered_cells', coalesce(sum(discovered_cells), 0) from public.progress
union all select 'territory_cells', count(*) from public.territory
union all select 'expeditions', count(*) from public.expeditions
union all select 'inventory_items', count(*) from public.inventory
union all select 'ledger_entries', count(*) from public.coin_ledger
union all select 'coins_in_wallets', coalesce(sum(balance), 0) from public.wallets
"""
# Permanent progress only grows (a cell changes owner but stays owned; nothing is removed by a beta round).
MONOTONIC = ("profiles", "xp", "discovered_cells", "territory_cells", "expeditions", "inventory_items", "ledger_entries")


def query_psql(sql: str, url: str) -> list[dict]:
    """Read-only connection through psql: used where only a database role, not an account token, is wanted."""
    wrapped = "select coalesce(json_agg(t), '[]'::json) from (" + sql.strip().rstrip(";") + ") t"
    env = {**os.environ, "PGOPTIONS": "-c default_transaction_read_only=on -c statement_timeout=60000"}
    done = subprocess.run(["psql", url, "-X", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-c", wrapped],
                          capture_output=True, text=True, timeout=180, env=env)
    if done.returncode != 0:
        # psql never echoes the connection string, only the server's complaint.
        raise RuntimeError(done.stderr.strip()[-500:])
    return json.loads(done.stdout.strip() or "[]")


def query(sql: str, args: argparse.Namespace) -> list[dict]:
    if args.db_url_env:
        url = os.environ.get(args.db_url_env)
        if not url:
            raise RuntimeError(f"environment variable {args.db_url_env} is not set")
        return query_psql(sql, url)
    with tempfile.NamedTemporaryFile("w", suffix=".sql", delete=False) as handle:
        handle.write(sql)
    where = ["--linked", "--project-ref", args.project_ref] if args.target == "linked" else ["--local"]
    done = subprocess.run([*CLI, "db", "query", *where, "-o", "json", "-f", handle.name], capture_output=True, text=True, timeout=180)
    Path(handle.name).unlink(missing_ok=True)
    out = done.stdout
    # The CLI answers with a bare list, or with an object holding "rows" when it detects an agent session.
    starts = [i for i in (out.find("["), out.find("{")) if i >= 0]
    start = min(starts) if starts else -1
    if done.returncode != 0 or start < 0:
        raise RuntimeError((done.stderr or out).strip()[-500:])
    # The CLI may append notices after the JSON document.
    doc = json.JSONDecoder().raw_decode(out[start:])[0]
    rows = doc.get("rows") if isinstance(doc, dict) else doc
    if not isinstance(rows, list) or not rows:
        # Every query of this monitor returns at least one row: an empty answer is a failure, never a pass.
        raise RuntimeError("the query returned no rows")
    return rows


def show(title: str, rows: list[dict]) -> bool:
    print(f"\n== {title}")
    good = True
    for row in rows:
        ok = row["ok"]
        mark = "INFO" if ok is None else ("PASS" if ok else "FAIL")
        good &= ok is not False
        print(f"  {mark:<4}  {row['check']}" + (f"  [{row['detail']}]" if row.get("detail") else ""))
    return good


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("phase", choices=["preflight", "finalized", "released"])
    parser.add_argument("--round", type=int, default=1)
    parser.add_argument("--target", choices=["linked", "local"], default="linked")
    parser.add_argument("--project-ref", default=PROJECT_REF)
    parser.add_argument("--baseline", type=Path, default=BASELINE)
    parser.add_argument("--db-url-env", metavar="NAME",
                        help="read the connection string of a read-only database role from this environment variable "
                             "and use psql instead of the Supabase CLI (the account token is then not needed)")
    parser.add_argument("--skip-cron", action="store_true", help="the local stack has no pg_cron")
    args = parser.parse_args()
    results: list[bool] = []
    try:
        if not args.skip_cron and (args.target == "linked" or args.db_url_env):
            results.append(show("scheduler and workers", query(CRON, args)))
        sql = {"preflight": PREFLIGHT, "finalized": FINALIZED, "released": RELEASED}[args.phase]
        results.append(show(f"{args.phase}" + ("" if args.phase == "preflight" else f" (round {args.round})"),
                            query(sql.format(round=int(args.round)), args)))
        now = {row["k"]: int(row["v"]) for row in query(SNAPSHOT, args)}
    except (RuntimeError, subprocess.TimeoutExpired) as error:
        print(f"query failed: {error}", file=sys.stderr)
        return 2
    if args.phase == "preflight":
        args.baseline.write_text(json.dumps(now))
        print(f"\nbaseline saved to {args.baseline}: {now}")
    elif args.baseline.exists():
        before = json.loads(args.baseline.read_text())
        rows = [{"check": f"{k} did not decrease since the baseline", "ok": now[k] >= before[k], "detail": f"{before[k]} -> {now[k]}"}
                for k in MONOTONIC if k in before]
        results.append(show("permanent progress (lifetime XP, discovery, ownership, history, wallet ledger)", rows))
    else:
        print(f"\nno baseline at {args.baseline}: run preflight first to compare permanent progress")
    verdict = all(results)
    print("\nRESULT:", "all checks passed" if verdict else "A CHECK FAILED: see docs/testing/m9a-competition-monitoring.md")
    return 0 if verdict else 1


if __name__ == "__main__":
    sys.exit(main())
