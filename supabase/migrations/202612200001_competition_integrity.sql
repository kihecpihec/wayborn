-- Preserve existing function grants. A capture must wait for territory before
-- acquiring the player lock, including the outer chunk check and operator repair.
create or replace function public.commit_submission(
  p_user uuid, p_id uuid, p_hashes jsonb, p_commit jsonb,
  p_distance_m double precision, p_accepted_samples integer, p_rejected_samples jsonb,
  p_cells text[], p_received_at bigint, p_capture jsonb default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_hashes jsonb; v_result jsonb;
begin
  if p_capture is not null then perform pg_advisory_xact_lock(hashtextextended('wayborn-territory', 2)); end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 1));
  if not exists (select 1 from public.expeditions where user_id = p_user and id = p_id) then
    select coalesce(jsonb_agg(sha256 order by chunk_index), '[]'::jsonb) into v_hashes
      from public.expedition_chunks where user_id = p_user and expedition_id = p_id and expires_at > now();
    if v_hashes <> p_hashes then raise exception 'chunk_missing'; end if;
  end if;
  v_result := public.finalize_expedition(p_user, p_id, p_commit ->> 'contentHash',
    p_commit ->> 'mode', p_commit ->> 'rulesVersion', (p_commit ->> 'startedAt')::bigint,
    (p_commit ->> 'finishedAt')::bigint, p_distance_m, p_accepted_samples, p_rejected_samples,
    p_cells, p_received_at, p_capture);
  return v_result;
end;
$$;

create or replace function public.recover_capture(
  p_user uuid, p_id uuid, p_revision text, p_capture jsonb,
  -- Runs everything and then rolls it back, to report what applying would do.
  p_dry_run boolean default true
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c_xp_per_cell constant integer := 10;
  c_cooldown_ms constant bigint := 86400000;
  v_now bigint := floor(extract(epoch from clock_timestamp()) * 1000)::bigint;
  v_progress public.progress%rowtype;
  v_expedition public.expeditions%rowtype;
  v_capture public.captures%rowtype;
  v_old jsonb;
  v_cells text[];
  v_added text[];
  v_all text[];
  v_mine text[];
  v_prior jsonb;
  v_held text[];
  v_taken text[];
  v_paid text[];
  v_rivals jsonb;
  v_claimed bigint;
  v_cursor bigint;
  v_xp_gain integer;
  v_xp bigint;
  v_result jsonb;
  v_outcome jsonb;
begin
  if p_revision is null or p_revision = '' then raise exception 'invalid_payload'; end if;
  -- The same locks, in the same order, as a commit.
  perform pg_advisory_xact_lock(hashtextextended('wayborn-territory', 2));
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 1));
  select * into v_progress from public.progress where user_id = p_user for update;
  select outcome into v_outcome from public.capture_recoveries
    where user_id = p_user and expedition_id = p_id and revision = p_revision;
  if found then return v_outcome || jsonb_build_object('status', 'already_applied'); end if;
  select * into v_expedition from public.expeditions where user_id = p_user and id = p_id;
  if not found then raise exception 'not_found'; end if;
  v_old := v_expedition.result -> 'capture';
  -- Only adventures that asked for capture, by a player who had a username then and has one now.
  if v_old is null or v_old ->> 'status' = 'no_display_name'
     or not exists (select 1 from public.profiles where id = p_user and display_name is not null) then
    return jsonb_build_object('status', 'not_eligible');
  end if;

  select coalesce(array_agg(c.cell order by c.cell), '{}'::text[]) into v_cells
    from (select distinct value as cell from jsonb_array_elements_text(coalesce(p_capture -> 'cells', '[]'::jsonb))) c;
  if cardinality(v_cells) > 10000 or exists (select 1 from unnest(v_cells) c(cell) where c.cell !~ '^8b[0-9a-f]{13}$') then
    raise exception 'invalid_payload';
  end if;
  select * into v_capture from public.captures where user_id = p_user and expedition_id = p_id;
  select coalesce(array_agg(c.cell order by c.cell), '{}'::text[]) into v_added
    from unnest(v_cells) c(cell) where not c.cell = any (coalesce(v_capture.cells, '{}'::text[]));
  if cardinality(v_added) = 0 then return jsonb_build_object('status', 'nothing_to_recover'); end if;

  begin
    v_claimed := least(coalesce((p_capture ->> 'claimedAt')::bigint, v_expedition.finished_at),
      v_expedition.finished_at, v_expedition.received_at);
    select coalesce(array_agg(t.cell) filter (where t.owner_id = p_user), '{}'::text[]),
           coalesce(jsonb_object_agg(t.cell, t.owner_id), '{}'::jsonb)
      into v_mine, v_prior
      from public.territory t where t.cell = any (v_added);
    with held as (
      insert into public.territory as t (cell, owner_id, captured_at, expedition_id)
        select c.cell, p_user, v_claimed, p_id from unnest(v_added) c(cell) order by c.cell
      on conflict (cell) do update
        set owner_id = excluded.owner_id, captured_at = excluded.captured_at, expedition_id = excluded.expedition_id
        where (t.captured_at, t.expedition_id) < (excluded.captured_at, excluded.expedition_id)
      returning t.cell
    )
    select coalesce(array_agg(h.cell order by h.cell), '{}'::text[]) into v_held from held h;
    select coalesce(array_agg(h.cell order by h.cell), '{}'::text[]) into v_taken
      from unnest(v_held) h(cell) where not h.cell = any (v_mine);
    select coalesce(jsonb_agg(jsonb_build_object('name', r.name, 'cells', r.cells) order by r.cells desc, r.name), '[]'::jsonb)
      into v_rivals from (
        select name, sum(cells)::integer as cells from (
          select p.display_name as name, count(*) as cells
            from unnest(v_taken) k(cell) join public.profiles p on p.id = (v_prior ->> k.cell)::uuid
            where p.display_name is not null group by p.display_name
          union all
          select o ->> 'name', (o ->> 'cells')::bigint from jsonb_array_elements(v_old -> 'fromRivals') o
        ) both_parts group by name) r;
    insert into public.capture_reveals(user_id, cell) select p_user, c.cell from unnest(v_added) c(cell)
      on conflict do nothing;
    -- The reward is dated when the adventure was first confirmed, so a cell rewarded since then, or in
    -- the 24 hours before it, is not paid again.
    with paid as (
      insert into public.capture_rewards as r (user_id, cell, rewarded_at)
        select p_user, k.cell, v_expedition.finalized_at from unnest(v_taken) k(cell) order by k.cell
      on conflict (user_id, cell) do update set rewarded_at = excluded.rewarded_at
        where r.rewarded_at <= excluded.rewarded_at - c_cooldown_ms
      returning r.cell
    )
    select coalesce(array_agg(p.cell order by p.cell), '{}'::text[]) into v_paid from paid p;
    v_xp_gain := cardinality(v_paid) * c_xp_per_cell;

    v_cursor := v_progress.cursor;
    insert into public.xp_events(user_id, expedition_id, reason, reward_key, amount, xp_rules_version, cursor)
      select p_user, p_id, 'capture_area', k.cell || ':' || v_expedition.finalized_at, c_xp_per_cell, 'capture-xp-v1',
        v_cursor + k.ord
      from unnest(v_paid) with ordinality as k(cell, ord);
    v_cursor := v_cursor + cardinality(v_paid) + 1;

    -- The phone replaces its stored capture with this row, so it carries the whole of it.
    select array_agg(c.cell order by c.cell) into v_all
      from (select distinct cell from unnest(coalesce(v_capture.cells, '{}'::text[]) || v_added) u(cell)) c;
    insert into public.captures as k (user_id, expedition_id, cursor, rules_version, loops, cells, taken)
      values (p_user, p_id, v_cursor, 'capture-rules-v1', coalesce((p_capture ->> 'loops')::integer, 0), v_all, v_taken)
      on conflict (user_id, expedition_id) do update set cursor = excluded.cursor,
        loops = greatest(k.loops, excluded.loops), cells = excluded.cells, taken = k.taken || excluded.taken;

    v_cursor := v_cursor + 1;
    v_xp := v_progress.xp + v_xp_gain;
    v_result := v_expedition.result || jsonb_build_object(
      'capture', jsonb_build_object('rules', 'capture-rules-v1', 'status', 'captured',
        'loops', greatest((v_old ->> 'loops')::integer, coalesce((p_capture ->> 'loops')::integer, 0)),
        'cells', cardinality(v_all), 'takenCells', (v_old ->> 'takenCells')::integer + cardinality(v_taken),
        'fromRivals', v_rivals, 'rejected', coalesce(p_capture -> 'rejected', '{}'::jsonb),
        'xp', (v_old ->> 'xp')::integer + v_xp_gain),
      'xpAwarded', (v_expedition.result ->> 'xpAwarded')::integer + v_xp_gain,
      'totals', (v_expedition.result -> 'totals') || jsonb_build_object('xp', v_xp, 'level', public.level_for_xp(v_xp)),
      'cursor', v_cursor);
    update public.expeditions set result = v_result, cursor = v_cursor where user_id = p_user and id = p_id;
    update public.progress set xp = v_xp, cursor = v_cursor where user_id = p_user;

    v_outcome := jsonb_build_object('status', 'recovered', 'addedCells', cardinality(v_added),
      'takenCells', cardinality(v_taken), 'xp', v_xp_gain, 'dryRun', p_dry_run);
    insert into public.capture_recoveries(user_id, expedition_id, revision, applied_at, outcome)
      values (p_user, p_id, p_revision, v_now, v_outcome);
    if p_dry_run then raise exception sqlstate 'WBDRY'; end if;
  exception when sqlstate 'WBDRY' then
    -- Leaving the block this way undoes every write in it; the variables keep the report.
    null;
  end;
  return v_outcome;
end;
$$;

-- Keep each released rank after account erasure. An anonymous row has no
-- subject to deduplicate. Guild results remain unique independently.
drop index public.competition_results_subject;
create unique index competition_results_player on public.competition_results
  (competition_id, board, user_id) where track = 'individual' and user_id is not null;
create unique index competition_results_guild on public.competition_results
  (competition_id, board, guild_id) where track = 'guild';

-- Keep the anonymous moderation record when the user FK is set null.
alter table public.competition_disqualifications
  drop constraint competition_disqualifications_check,
  add constraint competition_disqualifications_subject check (
    (kind = 'user' and guild_id is null) or
    (kind = 'guild' and guild_id is not null and user_id is null));

-- Never pay or pool anonymous scores. The season queries already exclude them.
-- Before release only eligible, existing players occupy prize positions.
-- In particular, anonymizing a disqualified player cannot restore that score.
-- Published standings are read from competition_results and never reranked.
create or replace function public.competition_ranked(p_competition uuid)
returns table(track text, board text, rank integer, guild_id uuid, user_id uuid, points integer, cells integer,
              held_cells integer, last_at timestamptz, counted boolean, members integer, modes jsonb)
language sql stable set search_path = '' as $$
  with c as (select status from public.competitions where id = p_competition),
  src as (
    select s.track, s.board, s.guild_id, s.user_id, s.cells, s.points, s.held_cells, s.last_at, s.modes
    from public.competition_live_scores(p_competition) s where (select status from c) in ('scheduled', 'active')
    union all
    select s.track, s.board, s.guild_id, s.user_id, s.cells, s.points, s.held_cells, s.last_at, s.modes
    from public.competition_scores s where s.competition_id = p_competition and (select status from c) in ('final', 'released')
  ),
  dq as (select * from public.competition_disqualifications where competition_id = p_competition and not after_release),
  ok as (
    select s.* from src s
    where s.user_id is not null
      and not exists (select 1 from dq where dq.kind = 'user' and dq.user_id = s.user_id)
      and not exists (select 1 from dq where dq.kind = 'guild' and dq.guild_id = s.guild_id)
  ),
  m as (select o.*, row_number() over (partition by o.guild_id order by o.points desc, o.user_id) as rn
        from ok o where o.track = 'member'),
  g as (
    select r.guild_id, coalesce(sum(m.points) filter (where m.rn <= 15), 0)::integer as points,
           coalesce(sum(m.cells), 0)::integer as cells, coalesce(sum(m.held_cells), 0)::integer as held,
           max(m.last_at) as last_at, r.members
    from public.competition_rosters r left join m on m.guild_id = r.guild_id
    where r.competition_id = p_competition
      and not exists (select 1 from dq where dq.kind = 'guild' and dq.guild_id = r.guild_id)
    group by r.guild_id, r.members
  ),
  i as (select o.* from ok o where o.track = 'individual' and o.cells >= 10)
  select 'guild', 'guild', rank() over (order by g.points desc, g.held desc, g.last_at asc nulls last)::integer,
         g.guild_id, null::uuid, g.points, g.cells, g.held, g.last_at, null::boolean, g.members, '{}'::jsonb from g
  union all
  select 'member', 'guild', null::integer, m.guild_id, m.user_id, m.points, m.cells, m.held_cells, m.last_at,
         m.rn <= 15, null::integer, m.modes from m
  union all
  select 'individual', i.board, rank() over (partition by i.board order by i.points desc, i.last_at asc)::integer,
         null::uuid, i.user_id, i.points, i.cells, 0, i.last_at, null::boolean, null::integer, '{}'::jsonb from i;
$$;

create or replace function public.competition_release(p_competition uuid, p_now timestamptz default now()) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.competitions%rowtype;
  r record;
  v_paid integer := 0;
  v_beta boolean;
begin
  select * into c from public.competitions where id = p_competition for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if c.status = 'released' then return jsonb_build_object('status', 'already'); end if;
  if c.status <> 'final' then return jsonb_build_object('status', 'not_final'); end if;
  if c.release_at > p_now then return jsonb_build_object('status', 'held'); end if;
  v_beta := (select z.kind = 'beta' from public.seasons z where z.id = c.season_id);

  drop table if exists pg_temp.m8_rank;
  create temporary table m8_rank on commit drop as select * from public.competition_ranked(p_competition);

  insert into public.competition_results(competition_id, track, board, rank, guild_id, user_id, points, cells, extra)
    select p_competition, case when k.track = 'guild' then 'guild' else 'individual' end, k.board, k.rank, k.guild_id, k.user_id,
           k.points, k.cells, case when k.track = 'guild' then jsonb_build_object('members', k.members, 'held', k.held_cells) else '{}'::jsonb end
    from pg_temp.m8_rank k where k.track in ('guild', 'individual') on conflict do nothing;

  -- Rewards (D27 stacking): one guild-or-participation reward and the best single board reward per player and round.
  for r in
    with guild_pay as (
      select m.user_id, 'guild'::text as kind, 'round'::text as key,
             case gr.rank when 1 then 100 when 2 then 60 when 3 then 40 else 0 end as coins
      from pg_temp.m8_rank gr join pg_temp.m8_rank m on m.track = 'member' and m.guild_id = gr.guild_id
      where gr.track = 'guild' and gr.points > 0 and gr.rank <= 3 and m.user_id is not null and m.cells >= 10
        and (v_beta or (select count(*) from pg_temp.m8_rank where track='guild' and points>0)>=2)
    ),
    participants as (
      select i.user_id, sum(i.cells) as n from (
        select s.user_id, s.cells from public.competition_scores s where s.competition_id = p_competition and s.track = 'individual' and s.user_id is not null) i
      where not exists (select 1 from public.competition_disqualifications d
                        where d.competition_id = p_competition and not d.after_release and d.kind = 'user' and d.user_id = i.user_id)
      group by i.user_id having sum(i.cells) >= 10
    ),
    first_pay as (
      select p.user_id, case when g.coins is not null then 'guild' else 'participation' end as kind, 'round' as key,
             greatest(coalesce(g.coins, 0), 15) as coins
      from participants p left join (select user_id, max(coins) as coins from guild_pay group by user_id) g on g.user_id = p.user_id
      union
      select g.user_id, 'guild', 'round', max(g.coins) from guild_pay g
        where not exists (select 1 from participants p where p.user_id = g.user_id) group by g.user_id
    ),
    board_pay as (
      select b.user_id, 'board'::text as kind, 'round'::text as key, max(case b.rank when 1 then 60 when 2 then 40 when 3 then 25 else 0 end) as coins
      from pg_temp.m8_rank b where b.track = 'individual' and b.user_id is not null and b.rank <= 3 and b.points > 0 group by b.user_id
    )
    select user_id, kind, key, coins from first_pay where coins > 0
    union all select user_id, kind, key, coins from board_pay where coins > 0
    order by user_id, kind
  loop
    insert into public.competition_rewards(competition_id, user_id, kind, key, coins, beta) values (p_competition, r.user_id, r.kind, r.key, r.coins, v_beta)
      on conflict do nothing;
    if found then
      perform pg_advisory_xact_lock(hashtextextended(r.user_id::text, 1));
      perform public.economy_ensure(r.user_id);
      perform public.economy_post(r.user_id, r.coins, case when v_beta then 'competition_beta_reward' else 'competition_reward' end, p_competition::text || ':' || r.kind || ':' || r.key, p_competition::text);
      v_paid := v_paid + 1;
    end if;
  end loop;

  -- One inbox event per player that took part (the inbox is the source of truth; push only says there is news).
  insert into public.inbox_events(user_id, kind, dedupe_key, payload)
    select distinct u.user_id, 'guild_result', 'result:' || p_competition::text, jsonb_build_object('competitionId', p_competition, 'beta', v_beta)
    from (select user_id from public.competition_scores where competition_id = p_competition and cells > 0 and user_id is not null) u
    on conflict do nothing;

  update public.competitions set status = 'released', released_at = p_now where id = p_competition;
  perform public.competition_season_rewards(c.season_id);
  return jsonb_build_object('status', 'released', 'rewards', v_paid);
end;
$$;
