-- D22 amendment (capture across short interruptions): apply what the corrected evaluator finds in an
-- already committed adventure. Operator only (service role); the app never calls it. Additive: the commit
-- functions are unchanged. The rules of a normal commit apply again, as of the adventure's own times:
-- the later activity keeps the ground, one capture reward per cell and 24 hours, a username fixed at the
-- start. Nothing is ever taken away from the player's earlier capture.

create table public.capture_recoveries (
  user_id uuid not null references auth.users(id) on delete cascade,
  expedition_id uuid not null,
  revision text not null,
  applied_at bigint not null,
  outcome jsonb not null,
  primary key (user_id, expedition_id, revision)
);
alter table public.capture_recoveries enable row level security;
revoke all on public.capture_recoveries from public, anon, authenticated;

create function public.recover_capture(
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
    perform pg_advisory_xact_lock(hashtextextended('wayborn-territory', 2));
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
revoke all on function public.recover_capture(uuid, uuid, text, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.recover_capture(uuid, uuid, text, jsonb, boolean) to service_role;
