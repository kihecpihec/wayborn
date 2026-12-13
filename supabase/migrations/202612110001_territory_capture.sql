-- M4: territory capture (D15, D22). Additive and compatible: the functions keep their old arguments and
-- gain a defaulted p_capture, so the previously deployed Edge function and installed apps keep working.
-- Apply this migration before deploying the function that sends captures.

-- Display names (D15, D22): the only identity shown on territory. Never the email or a Google name.
alter table public.profiles add column display_name text,
  add column display_name_changed_at timestamptz,
  add constraint profiles_display_name_format
    check (display_name is null or display_name ~ '^[A-Za-z][A-Za-z0-9_]{2,19}$');
create unique index profiles_display_name_unique on public.profiles (lower(display_name));

-- The only way a player writes a display name. Moderation: reserved and blocked words here; an
-- operator replaces a bad name later with `update public.profiles set display_name = null where ...`,
-- which also hides that player's territory until a new name is chosen.
create function public.set_display_name(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_current public.profiles%rowtype;
  v_flat text := regexp_replace(lower(coalesce(p_name, '')), '[_0-9]', '', 'g');
  c_wait constant interval := interval '7 days';
begin
  if v_user is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  insert into public.profiles(id) values (v_user) on conflict do nothing;
  select * into v_current from public.profiles where id = v_user for update;
  if p_name is null or p_name !~ '^[A-Za-z][A-Za-z0-9_]{2,19}$' then
    return jsonb_build_object('status', 'invalid');
  end if;
  if v_current.display_name = p_name then
    return jsonb_build_object('status', 'ok', 'displayName', p_name);
  end if;
  if v_flat in ('admin', 'administrator', 'wayborn', 'support', 'moderator', 'mod', 'system', 'official', 'you', 'unknown', 'deleted')
     or v_flat ~ '(fuck|shit|cunt|nigger|faggot|rapist|nazi|hitler|porn|kurac|picka|pizda|jebem)' then
    return jsonb_build_object('status', 'not_allowed');
  end if;
  -- Changing only the capitals is free; a different name can be chosen once a week.
  if v_current.display_name is not null and lower(v_current.display_name) <> lower(p_name)
     and v_current.display_name_changed_at > now() - c_wait then
    return jsonb_build_object('status', 'too_soon',
      'nextChangeAt', floor(extract(epoch from v_current.display_name_changed_at + c_wait) * 1000));
  end if;
  begin
    update public.profiles set display_name = p_name,
      display_name_changed_at = case when lower(coalesce(display_name, '')) = lower(p_name)
        then display_name_changed_at else now() end
      where id = v_user;
  exception when unique_violation then
    return jsonb_build_object('status', 'taken');
  end;
  return jsonb_build_object('status', 'ok', 'displayName', p_name);
end;
$$;
revoke all on function public.set_display_name(text) from public, anon;
grant execute on function public.set_display_name(text) to authenticated;

-- Current ownership: one owner per cell. Mutable, and separate from discovery.
create table public.territory (
  cell text primary key check (cell ~ '^8b[0-9a-f]{13}$'),
  owner_id uuid not null references auth.users(id) on delete cascade,
  captured_at bigint not null,
  expedition_id uuid not null
);
create index territory_owner on public.territory (owner_id);
-- Ground a capture revealed to its capturer, permanently (D15 rule 8).
create table public.capture_reveals (
  user_id uuid not null references auth.users(id) on delete cascade,
  cell text not null check (cell ~ '^8b[0-9a-f]{13}$'),
  primary key (user_id, cell)
);
-- Immutable history of what one adventure captured.
create table public.captures (
  user_id uuid not null references auth.users(id) on delete cascade,
  expedition_id uuid not null,
  cursor bigint not null,
  rules_version text not null,
  loops integer not null check (loops >= 0),
  cells text[] not null,
  taken text[] not null,
  primary key (user_id, expedition_id),
  unique (user_id, cursor),
  foreign key (user_id, expedition_id) references public.expeditions(user_id, id) deferrable initially deferred
);
-- When each player was last rewarded for capturing a cell (the rolling cooldown).
create table public.capture_rewards (
  user_id uuid not null references auth.users(id) on delete cascade,
  cell text not null check (cell ~ '^8b[0-9a-f]{13}$'),
  rewarded_at bigint not null,
  primary key (user_id, cell)
);
alter table public.capture_rewards enable row level security;
revoke all on public.capture_rewards from public, anon, authenticated;
alter table public.territory enable row level security;
alter table public.capture_reveals enable row level security;
alter table public.captures enable row level security;
revoke all on public.territory, public.capture_reveals, public.captures from public, anon, authenticated;
-- Territory has no client policy at all: it is read only through the revealed-area projection below.
grant select on public.capture_reveals, public.captures to authenticated;
create policy own_capture_reveals on public.capture_reveals for select to authenticated using (user_id = (select auth.uid()));
create policy own_captures on public.captures for select to authenticated using (user_id = (select auth.uid()));

create table public.territory_rate (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_start timestamptz not null,
  requests integer not null
);
alter table public.territory_rate enable row level security;
revoke all on public.territory_rate from public, anon, authenticated;

-- D04/D15: current territory inside the caller's own revealed map only, labelled with display names.
-- No account identifiers; a capture time only for the caller's own cells. Paged by cell and rate limited.
create function public.territory_view(p_after text default '', p_limit integer default 2000) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_size integer := least(greatest(coalesce(p_limit, 2000), 1), 2000);
  v_requests integer;
  v_cells jsonb;
  v_count integer;
  v_next text;
begin
  if v_user is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  insert into public.territory_rate as r(user_id, window_start, requests)
    values (v_user, date_trunc('minute', clock_timestamp()), 1)
    on conflict (user_id) do update set window_start = date_trunc('minute', clock_timestamp()),
      requests = case when r.window_start = date_trunc('minute', clock_timestamp()) then r.requests + 1 else 1 end
    returning requests into v_requests;
  if v_requests > 120 then raise exception 'rate_limited'; end if;
  select coalesce(jsonb_agg(jsonb_build_array(v.cell, v.name, v.mine, v.since) order by v.cell), '[]'::jsonb),
         count(*), max(v.cell) into v_cells, v_count, v_next
  from (
    select t.cell, p.display_name as name, t.owner_id = v_user as mine,
           case when t.owner_id = v_user then t.captured_at end as since
    from public.territory t join public.profiles p on p.id = t.owner_id
    where p.display_name is not null and t.cell > coalesce(p_after, '')
      and (exists (select 1 from public.discoveries d where d.user_id = v_user and d.cell = t.cell)
        or exists (select 1 from public.capture_reveals c where c.user_id = v_user and c.cell = t.cell))
    order by t.cell limit v_size
  ) v;
  return jsonb_build_object('cells', v_cells, 'next', case when v_count = v_size then v_next end,
    'asOf', floor(extract(epoch from clock_timestamp()) * 1000));
end;
$$;
revoke all on function public.territory_view(text, integer) from public, anon;
grant execute on function public.territory_view(text, integer) to authenticated;

drop function public.commit_submission(uuid, uuid, jsonb, jsonb, double precision, integer, jsonb, text[], bigint);
drop function public.finalize_expedition(uuid, uuid, text, text, text, bigint, bigint,
  double precision, integer, jsonb, text[], bigint);

create function public.finalize_expedition(
  p_user uuid, p_id uuid, p_content_hash text, p_mode text, p_rules_version text,
  p_started_at bigint, p_finished_at bigint, p_distance_m double precision,
  p_accepted_samples integer, p_rejected_samples jsonb, p_cells text[],
  p_received_at bigint default null,
  -- D22: null for adventures recorded without capture (and for older clients): nothing changes for them.
  p_capture jsonb default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c_xp_per_cell constant integer := 10;
  c_xp_rules constant text := 'xp-rules-v1';
  v_progress public.progress%rowtype;
  v_existing public.expeditions%rowtype;
  v_new text[];
  v_distinct integer;
  v_cursor bigint;
  v_now bigint := floor(extract(epoch from clock_timestamp()) * 1000)::bigint;
  v_received bigint;
  v_xp bigint;
  v_awarded integer;
  v_result jsonb;
  c_capture_xp_per_cell constant integer := 10;
  c_capture_cooldown_ms constant bigint := 86400000;
  c_capture_xp_rules constant text := 'capture-xp-v1';
  v_name text;
  v_cells text[] := '{}'::text[];
  v_mine text[] := '{}'::text[];
  v_prior jsonb := '{}'::jsonb;
  v_held text[] := '{}'::text[];
  v_taken text[] := '{}'::text[];
  v_paid text[] := '{}'::text[];
  v_rivals jsonb := '[]'::jsonb;
  v_status text;
  v_capture_xp integer := 0;
  v_claimed bigint;
begin
  -- D13/D20: three modes. Anything else is refused without rewards.
  if p_mode is null or p_mode not in ('walk', 'run', 'cycle') then raise exception 'unsupported_mode'; end if;
  if p_content_hash is null or p_content_hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid_payload'; end if;
  if p_finished_at < p_started_at then raise exception 'invalid_time'; end if;
  -- These land in the immutable result, so reject values that could never be corrected later.
  if p_distance_m is null or p_distance_m < 0 or p_distance_m = 'NaN'::double precision
     or p_distance_m = 'Infinity'::double precision then raise exception 'invalid_payload'; end if;
  if p_accepted_samples is null or p_accepted_samples < 0 then raise exception 'invalid_payload'; end if;
  if p_rejected_samples is not null and jsonb_typeof(p_rejected_samples) <> 'object' then
    raise exception 'invalid_payload';
  end if;

  -- The same per-player lock stage_chunk takes: a chunk can never be staged while its expedition
  -- commits, so committed chunks never carry an expiry.
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 1));
  -- Locking the player's progress row serializes this player's finalizations: a new cell is
  -- rewarded once, a duplicate request waits and then finds the stored result, and the cursor
  -- is handed out without gaps.
  insert into public.progress(user_id) values (p_user) on conflict do nothing;
  select * into v_progress from public.progress where user_id = p_user for update;

  select * into v_existing from public.expeditions where user_id = p_user and id = p_id;
  if found then
    -- The same id is a retry only if everything the phone declared is the same: the samples (by
    -- hash) and the commit's own fields. Anything else is a changed payload under a used id.
    if v_existing.content_hash <> p_content_hash or v_existing.started_at <> p_started_at
       or v_existing.finished_at <> p_finished_at or v_existing.rules_version <> p_rules_version
       or v_existing.mode <> p_mode then
      raise exception 'id_conflict';
    end if;
    return v_existing.result;
  end if;

  -- A new expedition must pair its mode with that mode's own rules version. A retry is judged above, so a
  -- changed rules version under a used id stays an id_conflict.
  if p_rules_version is distinct from (case p_mode
       when 'walk' then 'h3-walk-segments-v1' when 'run' then 'h3-run-segments-v1' else 'h3-cycle-segments-v1' end)
  then raise exception 'unsupported_rules_version'; end if;

  select count(distinct t.c) into v_distinct from unnest(coalesce(p_cells, '{}'::text[])) as t(c);
  select coalesce(array_agg(n.c order by n.c), '{}'::text[]) into v_new
  from (
    select distinct t.c from unnest(coalesce(p_cells, '{}'::text[])) as t(c)
    where not exists (select 1 from public.discoveries d where d.user_id = p_user and d.cell = t.c)
  ) n;

  v_awarded := cardinality(v_new) * c_xp_per_cell;
  v_received := coalesce(p_received_at, v_now);
  v_cursor := v_progress.cursor;

  insert into public.discoveries(user_id, cell, first_expedition_id, cursor)
    select p_user, n.cell, p_id, v_cursor + n.ord from unnest(v_new) with ordinality as n(cell, ord);
  v_cursor := v_cursor + cardinality(v_new);
  insert into public.xp_events(user_id, expedition_id, reason, reward_key, amount, xp_rules_version, cursor)
    select p_user, p_id, 'first_discovery', n.cell, c_xp_per_cell, c_xp_rules, v_cursor + n.ord
    from unnest(v_new) with ordinality as n(cell, ord);
  v_cursor := v_cursor + cardinality(v_new);

  if p_capture is not null then
    if p_capture ->> 'rules' is distinct from 'capture-rules-v1' then raise exception 'unsupported_rules_version'; end if;
    select coalesce(array_agg(c.cell order by c.cell), '{}'::text[]) into v_cells
      from (select distinct value as cell from jsonb_array_elements_text(coalesce(p_capture -> 'cells', '[]'::jsonb))) c;
    if cardinality(v_cells) > 10000 or exists (select 1 from unnest(v_cells) c(cell) where c.cell !~ '^8b[0-9a-f]{13}$') then
      raise exception 'invalid_payload';
    end if;
    select display_name into v_name from public.profiles where id = p_user;
    -- Territory always shows a display name (D15), so nobody holds ground without one.
    if v_name is null then
      v_status := 'no_display_name';
      v_cells := '{}';
    elsif cardinality(v_cells) = 0 then
      v_status := 'none';
    else
      v_status := 'captured';
    end if;
  end if;

  if v_status = 'captured' then
    -- One capture is applied at a time: simple, and no two commits can lock cells in opposite orders.
    perform pg_advisory_xact_lock(hashtextextended('wayborn-territory', 2));
    -- The claim is as old as the activity: the time of its last recorded fix (read by the server from the
    -- uploaded samples), never after the finish or its arrival. A late upload of an old adventure cannot
    -- take ground somebody claimed after it was recorded.
    v_claimed := least(coalesce((p_capture ->> 'claimedAt')::bigint, p_finished_at), p_finished_at, v_received);
    select coalesce(array_agg(t.cell) filter (where t.owner_id = p_user), '{}'::text[]),
           coalesce(jsonb_object_agg(t.cell, t.owner_id), '{}'::jsonb)
      into v_mine, v_prior
      from public.territory t where t.cell = any (v_cells);
    with held as (
      insert into public.territory as t (cell, owner_id, captured_at, expedition_id)
        select c.cell, p_user, v_claimed, p_id from unnest(v_cells) c(cell) order by c.cell
      on conflict (cell) do update
        set owner_id = excluded.owner_id, captured_at = excluded.captured_at, expedition_id = excluded.expedition_id
        -- Equal times are settled by the adventure's id, so the owner never depends on commit order.
        where (t.captured_at, t.expedition_id) < (excluded.captured_at, excluded.expedition_id)
      returning t.cell
    )
    select coalesce(array_agg(h.cell order by h.cell), '{}'::text[]) into v_held from held h;
    -- Only ground that was not already mine counts: recapturing pays nothing.
    select coalesce(array_agg(h.cell order by h.cell), '{}'::text[]) into v_taken
      from unnest(v_held) h(cell) where not h.cell = any (v_mine);
    select coalesce(jsonb_agg(jsonb_build_object('name', r.name, 'cells', r.cells) order by r.cells desc, r.name), '[]'::jsonb)
      into v_rivals from (
        select p.display_name as name, count(*) as cells
        from unnest(v_taken) k(cell) join public.profiles p on p.id = (v_prior ->> k.cell)::uuid
        where p.display_name is not null group by p.display_name) r;
    -- The interior stays revealed to the capturer for good (D15 rule 8), separate from discovery.
    insert into public.capture_reveals(user_id, cell) select p_user, c.cell from unnest(v_cells) c(cell)
      on conflict do nothing;
    -- One capture reward per player and cell in any 24 hours of server time. Ownership still moves freely.
    with paid as (
      insert into public.capture_rewards as r (user_id, cell, rewarded_at)
        select p_user, k.cell, v_now from unnest(v_taken) k(cell) order by k.cell
      on conflict (user_id, cell) do update set rewarded_at = excluded.rewarded_at
        where r.rewarded_at <= excluded.rewarded_at - c_capture_cooldown_ms
      returning r.cell
    )
    select coalesce(array_agg(p.cell order by p.cell), '{}'::text[]) into v_paid from paid p;
    v_capture_xp := cardinality(v_paid) * c_capture_xp_per_cell;
    insert into public.xp_events(user_id, expedition_id, reason, reward_key, amount, xp_rules_version, cursor)
      select p_user, p_id, 'capture_area', k.cell || ':' || v_now, c_capture_xp_per_cell, c_capture_xp_rules, v_cursor + k.ord
      from unnest(v_paid) with ordinality as k(cell, ord);
    v_cursor := v_cursor + cardinality(v_paid) + 1;
    -- The historical record of this adventure's capture. Later takeovers never rewrite it.
    insert into public.captures(user_id, expedition_id, cursor, rules_version, loops, cells, taken)
      values (p_user, p_id, v_cursor, 'capture-rules-v1', coalesce((p_capture ->> 'loops')::integer, 0), v_cells, v_taken);
  end if;

  v_xp := v_progress.xp + v_awarded + v_capture_xp;
  v_cursor := v_cursor + 1; -- the expedition's own change is the last one

  v_result := jsonb_build_object(
    'id', p_id, 'status', 'accepted', 'schema', 'wayborn.expedition.v1', 'mode', p_mode,
    'rulesVersion', p_rules_version, 'xpRulesVersion', c_xp_rules,
    'distanceM', p_distance_m, 'acceptedSamples', p_accepted_samples,
    'rejectedSamples', coalesce(p_rejected_samples, '{}'::jsonb),
    'newCellCount', cardinality(v_new), 'revisitedCellCount', v_distinct - cardinality(v_new),
    'xpAwarded', v_awarded + v_capture_xp,
    'totals', jsonb_build_object('xp', v_xp, 'level', public.level_for_xp(v_xp),
      'discoveredCells', v_progress.discovered_cells + cardinality(v_new)),
    'startedAt', p_started_at, 'finishedAt', p_finished_at,
    'receivedAt', v_received, 'finalizedAt', v_now, 'cursor', v_cursor);
  if v_status is not null then
    v_result := v_result || jsonb_build_object('capture', jsonb_build_object(
      'rules', 'capture-rules-v1', 'status', v_status,
      'loops', case when v_status = 'captured' then coalesce((p_capture ->> 'loops')::integer, 0) else 0 end,
      'cells', cardinality(v_cells), 'takenCells', cardinality(v_taken), 'fromRivals', v_rivals,
      'rejected', coalesce(p_capture -> 'rejected', '{}'::jsonb), 'xp', v_capture_xp));
  end if;

  insert into public.expeditions(user_id, id, content_hash, mode, rules_version, xp_rules_version,
    started_at, finished_at, received_at, finalized_at, cursor, result)
  values (p_user, p_id, p_content_hash, p_mode, p_rules_version, c_xp_rules,
    p_started_at, p_finished_at, v_received, v_now, v_cursor, v_result);
  update public.progress
    set xp = v_xp, discovered_cells = v_progress.discovered_cells + cardinality(v_new), cursor = v_cursor
    where user_id = p_user;
  -- Committed samples are kept (decision 5): clear the expiry in the same transaction so a
  -- committed expedition's raw samples can never expire.
  update public.expedition_chunks set expires_at = null where user_id = p_user and expedition_id = p_id;
  return v_result;
end;
$$;

create function public.commit_submission(
  p_user uuid, p_id uuid, p_hashes jsonb, p_commit jsonb,
  p_distance_m double precision, p_accepted_samples integer, p_rejected_samples jsonb,
  p_cells text[], p_received_at bigint, p_capture jsonb default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_hashes jsonb; v_result jsonb;
begin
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

revoke all on function public.finalize_expedition(uuid, uuid, text, text, text, bigint, bigint,
  double precision, integer, jsonb, text[], bigint, jsonb) from public, anon, authenticated;
grant execute on function public.finalize_expedition(uuid, uuid, text, text, text, bigint, bigint,
  double precision, integer, jsonb, text[], bigint, jsonb) to service_role;
revoke all on function public.commit_submission(uuid, uuid, jsonb, jsonb, double precision, integer, jsonb, text[], bigint, jsonb) from public, anon, authenticated;
grant execute on function public.commit_submission(uuid, uuid, jsonb, jsonb, double precision, integer, jsonb, text[], bigint, jsonb) to service_role;

create or replace function public.progress_changes(after_cursor bigint default 0, page_size integer default 500)
returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_size integer;
  v_all jsonb;
  v_count integer;
  v_rows jsonb;
  v_more boolean := false;
  v_next bigint;
  v_totals jsonb;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  v_size := least(greatest(coalesce(nullif(page_size, 0), 500), 1), 1000);

  select coalesce(jsonb_agg(s.body order by s.cursor), '[]'::jsonb), count(*) into v_all, v_count
  from (
    select c.cursor, c.body from (
      select d.cursor, jsonb_build_object('cursor', d.cursor, 'type', 'discovery', 'cell', d.cell,
        'expeditionId', d.first_expedition_id) as body
      from public.discoveries d where d.user_id = v_user and d.cursor > after_cursor
      union all
      select x.cursor, jsonb_build_object('cursor', x.cursor, 'type', 'xp', 'reason', x.reason,
        'key', x.reward_key, 'amount', x.amount, 'xpRulesVersion', x.xp_rules_version,
        'expeditionId', x.expedition_id)
      from public.xp_events x where x.user_id = v_user and x.cursor > after_cursor
      union all
      select k.cursor, jsonb_build_object('cursor', k.cursor, 'type', 'capture', 'expeditionId', k.expedition_id,
        'cells', to_jsonb(k.cells), 'takenCells', cardinality(k.taken))
      from public.captures k where k.user_id = v_user and k.cursor > after_cursor
      union all
      select e.cursor, jsonb_build_object('cursor', e.cursor, 'type', 'expedition', 'result', e.result)
      from public.expeditions e where e.user_id = v_user and e.cursor > after_cursor
    ) c order by c.cursor limit v_size + 1
  ) s;

  if v_count > v_size then
    v_more := true;
    v_rows := v_all - v_size; -- drop the extra row that only proved there is another page
  else
    v_rows := v_all;
  end if;
  v_next := coalesce((v_rows -> (jsonb_array_length(v_rows) - 1) ->> 'cursor')::bigint, after_cursor);

  select jsonb_build_object('xp', coalesce(p.xp, 0), 'level', public.level_for_xp(coalesce(p.xp, 0)),
    'discoveredCells', coalesce(p.discovered_cells, 0)) into v_totals
  from (select 1) one left join public.progress p on p.user_id = v_user;

  return jsonb_build_object('changes', v_rows, 'nextCursor', v_next, 'hasMore', v_more, 'totals', v_totals);
end;
$$;
