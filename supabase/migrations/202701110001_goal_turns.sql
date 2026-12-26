-- Goals that take turns (GOALS, change 0070, approved by Ismar on 25 December 2026; design/places/goals/week).
-- Every day still has one goal to move, one to explore and one to close loops, and every week one goal, for the rewards
-- D23 set. Which one it is follows from the date alone, so everyone has the same goals and nothing has to run at midnight.
-- The turns start on the first Monday after this migration; until then, and for every window before it, the goals are the
-- ones that were always there. Older apps show the new goals by their title and subtitle.

alter table public.goal_definitions drop constraint goal_definitions_metric_check;
alter table public.goal_definitions add constraint goal_definitions_metric_check check (metric in ('distance_m', 'new_cells',
  'captures', 'active_days', 'effort_distance', 'effort_places', 'longest_effort', 'outings', 'places_passed', 'best_places',
  'loops', 'looped_places'));

-- One row for each kind of goal: how many take turns and when that starts. `shift` moves the turn on by one more after that
-- many windows, so all 27 combinations of a day come by before one returns.
create table public.goal_rotations (
  slot text primary key,
  goals integer not null check (goals > 0),
  shift integer check (shift > 0),
  starts_at bigint not null check (starts_at >= 0)
);
alter table public.goal_rotations enable row level security;
revoke all on public.goal_rotations from public, anon, authenticated;
insert into public.goal_rotations(slot, goals, shift, starts_at)
  select v.slot, v.goals, v.shift, public.economy_window_start('weekly', public.economy_now_ms()) + 604800000
  from (values ('move', 3, null::integer), ('explore', 3, 3), ('loop', 3, 9), ('week', 4, null)) v(slot, goals, shift);

-- A goal without a slot is offered in every window.
alter table public.goal_definitions
  add column slot text references public.goal_rotations(slot),
  add column turn integer not null default 0 check (turn >= 0);
update public.goal_definitions set slot = case id when 'daily_distance' then 'move' when 'daily_places' then 'explore'
    when 'daily_close_loop' then 'loop' when 'weekly_explore_5_days' then 'week' end
  where id in ('daily_distance', 'daily_places', 'daily_close_loop', 'weekly_explore_5_days');

insert into public.goal_definitions
  (id, cadence, title, subtitle, metric, target, modes, xp, coins, icon, sort_order, slot, turn) values
  ('daily_distance_twice', 'daily', 'Walk 1.5 km twice', 'Or run 2 km or ride 5 km, each time.', 'outings', 2, null, 40, 10, 'steps', 10, 'move', 1),
  ('daily_distance_once', 'daily', '2.4 km in one go', 'Walk 2.4 km, run 3.2 km or ride 8 km in one adventure.', 'longest_effort', 2400, null, 40, 10, 'signpost', 10, 'move', 2),
  ('daily_places_passed', 'daily', 'Pass 60 places', 'New or old. Each place counts once in every adventure.', 'places_passed', 60, null, 60, 18, 'map', 20, 'explore', 1),
  ('daily_places_once', 'daily', '12 places in one go', 'In one adventure. 5 revisited places count as 1 new.', 'best_places', 12, null, 60, 18, 'binoculars', 20, 'explore', 2),
  ('daily_two_loops', 'daily', 'Close 2 loops', 'In one adventure or in two.', 'loops', 2, null, 80, 10, 'loops', 30, 'loop', 1),
  ('daily_loop_places', 'daily', 'Loop 15 places', 'Places inside your loops, also ones you already own.', 'looped_places', 15, null, 80, 10, 'land', 30, 'loop', 2),
  ('weekly_distance', 'weekly', 'Walk 15 km', 'Or run 20 km or ride 50 km. Mixed activities add up.', 'effort_distance', 15000, null, 180, 40, 'boot', 40, 'week', 1),
  ('weekly_places', 'weekly', 'Explore 100 places', '5 revisited places count as 1 new.', 'effort_places', 100, null, 180, 40, 'compass', 40, 'week', 2),
  ('weekly_loops', 'weekly', 'Close 5 loops', 'In as many adventures as you like.', 'loops', 5, null, 180, 40, 'loop', 40, 'week', 3);

-- Whether a goal belongs to the window that starts at p_start.
create function public.economy_goal_due(p_goal public.goal_definitions, p_start bigint) returns boolean
language sql stable set search_path = '' as $$
  select p_goal.active and (p_goal.slot is null or exists (
    select 1 from public.goal_rotations r
    cross join lateral (
      select (p_start - r.starts_at) / case p_goal.cadence when 'daily' then 86400000 else 604800000 end as n
    ) w
    where r.slot = p_goal.slot and p_goal.turn = case when p_start < r.starts_at then 0
      else (w.n + coalesce(w.n / r.shift, 0)) % r.goals end));
$$;
revoke all on function public.economy_goal_due(public.goal_definitions, bigint) from public, anon, authenticated;

-- The six new ways to count, beside the ones that were there. An outing is an adventure of at least 1,500 walking metres:
-- 1.5 km walking, 2 km running or 5 km cycling (D23).
create or replace function public.economy_goal_progress(
  p_user uuid, p_metric text, p_modes text[], p_start bigint, p_end bigint, p_grace bigint,
  out eligible bigint, out reached bigint
) language sql stable set search_path = '' as $$
  with e as (
    select x.finished_at, x.result, x.received_at < p_end + p_grace as in_time,
      -- Effort towards a shared distance goal, in walking metres (D23): 3 km walking = 4 km running = 10 km cycling.
      (x.result ->> 'distanceM')::numeric * case x.mode when 'walk' then 1 when 'run' then 0.75
        when 'cycle' then 0.3 else 0 end as effort,
      coalesce((x.result ->> 'newCellCount')::bigint, 0) as fresh,
      coalesce((x.result ->> 'revisitedCellCount')::bigint, 0) as again,
      x.result -> 'capture' as capture
    from public.expeditions x
    where x.user_id = p_user and x.finished_at >= p_start and x.finished_at < p_end
      and (p_modes is null or x.mode = any (p_modes))
  )
  select
    case p_metric
      when 'distance_m' then floor(coalesce(sum((result ->> 'distanceM')::double precision) filter (where in_time), 0))
      when 'effort_distance' then floor(coalesce(sum(effort) filter (where in_time), 0))
      when 'new_cells' then coalesce(sum((result ->> 'newCellCount')::bigint) filter (where in_time), 0)
      when 'effort_places' then coalesce(sum((result ->> 'newCellCount')::bigint) filter (where in_time), 0)
        + floor(coalesce(sum(coalesce((result ->> 'revisitedCellCount')::bigint, 0)) filter (where in_time), 0) / 5)
      when 'captures' then count(*) filter (where in_time and result -> 'capture' ->> 'status' = 'captured')
      when 'active_days' then count(distinct finished_at / 86400000) filter (where in_time)
      when 'longest_effort' then floor(coalesce(max(effort) filter (where in_time), 0))
      when 'outings' then count(*) filter (where in_time and effort >= 1500)
      when 'places_passed' then coalesce(sum(fresh + again) filter (where in_time), 0)
      when 'best_places' then coalesce(max(fresh + again / 5) filter (where in_time), 0)
      when 'loops' then coalesce(sum((capture ->> 'loops')::bigint) filter (where in_time and capture ->> 'status' = 'captured'), 0)
      when 'looped_places' then coalesce(sum((capture ->> 'cells')::bigint) filter (where in_time and capture ->> 'status' = 'captured'), 0)
    end::bigint,
    case p_metric
      when 'distance_m' then floor(coalesce(sum((result ->> 'distanceM')::double precision), 0))
      when 'effort_distance' then floor(coalesce(sum(effort), 0))
      when 'effort_places' then coalesce(sum((result ->> 'newCellCount')::bigint), 0)
        + floor(coalesce(sum(coalesce((result ->> 'revisitedCellCount')::bigint, 0)), 0) / 5)
      when 'new_cells' then coalesce(sum((result ->> 'newCellCount')::bigint), 0)
      when 'captures' then count(*) filter (where result -> 'capture' ->> 'status' = 'captured')
      when 'active_days' then count(distinct finished_at / 86400000)
      when 'longest_effort' then floor(coalesce(max(effort), 0))
      when 'outings' then count(*) filter (where effort >= 1500)
      when 'places_passed' then coalesce(sum(fresh + again), 0)
      when 'best_places' then coalesce(max(fresh + again / 5), 0)
      when 'loops' then coalesce(sum((capture ->> 'loops')::bigint) filter (where capture ->> 'status' = 'captured'), 0)
      when 'looped_places' then coalesce(sum((capture ->> 'cells')::bigint) filter (where capture ->> 'status' = 'captured'), 0)
    end::bigint
  from e;
$$;

-- As before, for the goals of the window.
create or replace function public.goals_view() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  c_grace constant bigint := 86400000; -- 24 h
  v_user uuid := (select auth.uid());
  v_now bigint := public.economy_now_ms();
  v_window record;
  v_goals jsonb;
  v_windows jsonb := '[]'::jsonb;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  for v_window in
    select c.cadence, s.start, s.start + c.length as "end", s.back = 0 as current
    from (values ('daily', 86400000::bigint, 1), ('weekly', 604800000::bigint, 2)) c(cadence, length, ord)
    cross join lateral (
      select b.back, public.economy_window_start(c.cadence, v_now) - b.back * c.length as start
      from (values (0), (1)) b(back)
    ) s
    where s.back = 0 or v_now < s.start + c.length + c_grace
    order by c.ord, s.back
  loop
    select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'title', g.title, 'subtitle', g.subtitle,
        'metric', g.metric, 'target', g.target, 'modes', g.modes, 'xp', coalesce(k.xp, g.xp),
        'coins', coalesce(k.coins, g.coins), 'icon', g.icon, 'progress', p.eligible,
        'status', case when k.goal_id is not null then 'claimed' when p.eligible >= g.target then 'complete'
          else 'in_progress' end,
        'claimedAt', k.claimed_at) order by g.sort_order, g.id), '[]'::jsonb)
      into v_goals
    from public.goal_definitions g
    cross join lateral public.economy_goal_progress(v_user, g.metric, g.modes, v_window.start, v_window."end", c_grace) p
    left join public.goal_claims k on k.user_id = v_user and k.goal_id = g.id and k.window_start = v_window.start
    where g.cadence = v_window.cadence and public.economy_goal_due(g, v_window.start);
    v_windows := v_windows || jsonb_build_array(jsonb_build_object('cadence', v_window.cadence,
      'start', v_window.start, 'end', v_window."end", 'claimUntil', v_window."end" + c_grace,
      'current', v_window.current, 'goals', v_goals));
  end loop;
  return jsonb_build_object('version', 'economy-v1', 'serverNow', v_now, 'graceMs', c_grace, 'windows', v_windows);
end;
$$;

create or replace function public.goal_claim(p_goal text, p_window_start bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c_grace constant bigint := 86400000;
  v_user uuid;
  v_now bigint;
  v_goal public.goal_definitions%rowtype;
  v_claim public.goal_claims%rowtype;
  v_end bigint;
  v_progress bigint;
  v_replayed boolean := false;
  v_totals jsonb;
begin
  v_user := public.economy_lock_user();
  perform public.economy_ensure(v_user);
  v_now := public.economy_now_ms(); -- read after the lock: a wait never extends a window

  -- A retry returns the stored claim, even after its window closed or the goal was retired.
  select * into v_claim from public.goal_claims
    where user_id = v_user and goal_id = p_goal and window_start = p_window_start;
  if found then
    v_replayed := true;
  else
    select * into v_goal from public.goal_definitions where id = p_goal and active;
    if not found then return jsonb_build_object('status', 'unknown_goal'); end if;
    if p_window_start is null or p_window_start < 0 or p_window_start > v_now
       or public.economy_window_start(v_goal.cadence, p_window_start) <> p_window_start then
      return jsonb_build_object('status', 'invalid_window');
    end if;
    -- Another day's goal is as unknown as one that never existed.
    if not public.economy_goal_due(v_goal, p_window_start) then return jsonb_build_object('status', 'unknown_goal'); end if;
    v_end := p_window_start + case v_goal.cadence when 'daily' then 86400000 else 604800000 end;
    if v_now >= v_end + c_grace then return jsonb_build_object('status', 'window_closed'); end if;
    select p.eligible into v_progress
      from public.economy_goal_progress(v_user, v_goal.metric, v_goal.modes, p_window_start, v_end, c_grace) p;
    if v_progress < v_goal.target then
      return jsonb_build_object('status', 'not_complete', 'progress', v_progress, 'target', v_goal.target);
    end if;
    insert into public.goal_claims(user_id, goal_id, window_start, xp, coins, claimed_at, economy_version)
      values (v_user, p_goal, p_window_start, v_goal.xp, v_goal.coins, v_now, 'economy-v2')
      returning * into v_claim;
    -- finalize_expedition takes the same progress row lock, so neither write loses the other's XP.
    insert into public.progress(user_id) values (v_user) on conflict do nothing;
    update public.progress set xp = xp + v_goal.xp where user_id = v_user;
    if v_goal.coins > 0 then
      perform public.economy_post(v_user, v_goal.coins, 'goal_reward', p_goal || ':' || p_window_start, p_goal);
    end if;
  end if;

  select jsonb_build_object('xp', coalesce(p.xp, 0), 'level', public.level_for_xp(coalesce(p.xp, 0)),
      'balance', w.balance) into v_totals
    from public.wallets w left join public.progress p on p.user_id = w.user_id
    where w.user_id = v_user;
  return jsonb_build_object('status', 'ok', 'goalId', v_claim.goal_id, 'windowStart', v_claim.window_start,
    'xp', v_claim.xp, 'coins', v_claim.coins, 'totals', v_totals, 'replayed', v_replayed);
end;
$$;

-- Also says what each goal counts and its icon, because yesterday's goals may not be today's.
create or replace function public.goals_history(p_days integer default 14) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  c_grace constant bigint := 86400000;
  v_user uuid := (select auth.uid());
  v_now bigint := public.economy_now_ms();
  v_since bigint;
  v_entries jsonb;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  v_since := v_now - least(greatest(coalesce(p_days, 14), 1), 90) * 86400000::bigint;
  with windows as (
    select c.cadence, s.start, s.start + c.length as "end"
    from (values ('daily', 86400000::bigint), ('weekly', 604800000::bigint)) c(cadence, length)
    cross join lateral (
      select public.economy_window_start(c.cadence, v_now) - n.back * c.length as start
      from generate_series(0, 91) n(back)
    ) s
    where s.start + c.length > v_since
  ), entries as (
    select g.id, g.sort_order, g.metric, g.icon, w.cadence, w.start, w."end", g.title, g.target, p.eligible, p.reached,
      k.claimed_at, coalesce(k.xp, g.xp) as xp, coalesce(k.coins, g.coins) as coins,
      case
        when k.goal_id is not null then 'claimed'
        when p.eligible >= g.target then case when v_now < w."end" + c_grace then 'complete' else 'lapsed' end
        when p.reached >= g.target then 'late'
        when v_now < w."end" + c_grace then 'in_progress'
        else 'missed'
      end as status
    from windows w
    join public.goal_definitions g on g.cadence = w.cadence
    left join public.goal_claims k on k.user_id = v_user and k.goal_id = g.id and k.window_start = w.start
    cross join lateral public.economy_goal_progress(v_user, g.metric, g.modes, w.start, w."end", c_grace) p
    where public.economy_goal_due(g, w.start) or k.goal_id is not null
  )
  select coalesce(jsonb_agg(jsonb_build_object('goalId', e.id, 'cadence', e.cadence, 'windowStart', e.start,
      'windowEnd', e."end", 'title', e.title, 'status', e.status, 'xp', e.xp, 'coins', e.coins,
      'progress', case when e.status = 'late' then e.reached else e.eligible end, 'target', e.target,
      'claimedAt', e.claimed_at, 'metric', e.metric, 'icon', e.icon) order by e.start desc, e.cadence, e.sort_order, e.id), '[]'::jsonb)
    into v_entries from entries e;
  return jsonb_build_object('entries', v_entries);
end;
$$;
