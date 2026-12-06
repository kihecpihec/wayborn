-- M2 expedition finalization (contract: docs/m2-submission-contract.md; decisions D06, D07, D16).
-- Players may read their own rows. Nothing here can be written by a client: every effect goes
-- through finalize_expedition, which only the service role (the submission endpoint) can run.

-- D07 xp-rules-v1 (trial): cumulative XP to reach level n is 50 x n x (n - 1); level 1 starts at 0.
create function public.level_for_xp(p_xp bigint) returns integer
language plpgsql immutable set search_path = '' as $$
declare
  n integer;
begin
  if p_xp is null or p_xp < 0 then
    raise exception 'invalid_xp';
  end if;
  n := floor((1 + sqrt(1 + p_xp / 12.5)) / 2)::integer;
  while 50::bigint * (n + 1) * n <= p_xp loop n := n + 1; end loop;
  while n > 1 and 50::bigint * n * (n - 1) > p_xp loop n := n - 1; end loop;
  return n;
end;
$$;

-- One row per player: confirmed XP, discovered cell count and the change cursor.
create table public.progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  xp bigint not null default 0 check (xp >= 0),
  discovered_cells integer not null default 0 check (discovered_cells >= 0),
  cursor bigint not null default 0 check (cursor >= 0)
);

-- Immutable result of an accepted expedition. Counts and times only, no coordinates.
create table public.expeditions (
  user_id uuid not null references auth.users(id) on delete cascade,
  id uuid not null,
  content_hash text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  mode text not null check (mode = 'walk'),
  rules_version text not null check (rules_version <> ''),
  xp_rules_version text not null,
  started_at bigint not null check (started_at >= 0),
  finished_at bigint not null check (finished_at >= started_at),
  received_at bigint not null,
  finalized_at bigint not null,
  cursor bigint not null,
  result jsonb not null,
  primary key (user_id, id),
  unique (user_id, cursor)
);

-- Personal, permanent discovery of a cell by movement (D15). The first expedition is kept
-- for history; ownership is a separate, later concept.
create table public.discoveries (
  user_id uuid not null references auth.users(id) on delete cascade,
  cell text not null check (cell ~ '^8b[0-9a-f]{13}$'), -- H3 resolution 11 index as a string (D02)
  first_expedition_id uuid not null,
  cursor bigint not null,
  primary key (user_id, cell),
  unique (user_id, cursor),
  foreign key (user_id, first_expedition_id) references public.expeditions(user_id, id)
    deferrable initially deferred
);

-- Reward ledger. One row per reason and key; D07: every XP source is its own reason.
-- Rows keep the amount and rules version they were written with and are never rewritten.
create table public.xp_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  expedition_id uuid not null,
  reason text not null check (reason ~ '^[a-z][a-z_]*$'),
  reward_key text not null check (reward_key <> ''),
  amount integer not null check (amount > 0),
  xp_rules_version text not null,
  cursor bigint not null,
  unique (user_id, reason, reward_key),
  unique (user_id, cursor),
  foreign key (user_id, expedition_id) references public.expeditions(user_id, id)
    deferrable initially deferred
);

-- Staged and kept raw samples (decision 5: private, owner-only). Staged chunks carry an expiry;
-- committed ones keep their samples with a null expiry. Written only by the submission endpoint.
create table public.expedition_chunks (
  user_id uuid not null references auth.users(id) on delete cascade,
  expedition_id uuid not null,
  chunk_index integer not null check (chunk_index >= 0),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  sample_count integer not null check (sample_count >= 0),
  first_sequence integer not null check (first_sequence >= 0),
  samples jsonb not null,
  evaluator_state jsonb not null,
  cells text[] not null default '{}',
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  primary key (user_id, expedition_id, chunk_index)
);

alter table public.progress enable row level security;
alter table public.expeditions enable row level security;
alter table public.discoveries enable row level security;
alter table public.xp_events enable row level security;
alter table public.expedition_chunks enable row level security;
revoke all on public.progress, public.expeditions, public.discoveries, public.xp_events,
  public.expedition_chunks from public, anon, authenticated;
grant select on public.progress, public.expeditions, public.discoveries, public.xp_events,
  public.expedition_chunks to authenticated;
create policy own_progress on public.progress for select to authenticated using (user_id = (select auth.uid()));
create policy own_expeditions on public.expeditions for select to authenticated using (user_id = (select auth.uid()));
create policy own_discoveries on public.discoveries for select to authenticated using (user_id = (select auth.uid()));
create policy own_xp_events on public.xp_events for select to authenticated using (user_id = (select auth.uid()));
create policy own_expedition_chunks on public.expedition_chunks for select to authenticated using (user_id = (select auth.uid()));

-- The only way an expedition, discovery, reward or total changes. One transaction:
-- either everything below commits or nothing does.
create function public.finalize_expedition(
  p_user uuid, p_id uuid, p_content_hash text, p_mode text, p_rules_version text,
  p_started_at bigint, p_finished_at bigint, p_distance_m double precision,
  p_accepted_samples integer, p_rejected_samples jsonb, p_cells text[],
  p_received_at bigint default null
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
begin
  if p_mode <> 'walk' then raise exception 'unsupported_mode'; end if;
  if p_content_hash is null or p_content_hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid_payload'; end if;
  if p_finished_at < p_started_at then raise exception 'invalid_time'; end if;
  -- These land in the immutable result, so reject values that could never be corrected later.
  if p_distance_m is null or p_distance_m < 0 or p_distance_m = 'NaN'::double precision
     or p_distance_m = 'Infinity'::double precision then raise exception 'invalid_payload'; end if;
  if p_accepted_samples is null or p_accepted_samples < 0 then raise exception 'invalid_payload'; end if;
  if p_rejected_samples is not null and jsonb_typeof(p_rejected_samples) <> 'object' then
    raise exception 'invalid_payload';
  end if;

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

  select count(distinct t.c) into v_distinct from unnest(coalesce(p_cells, '{}'::text[])) as t(c);
  select coalesce(array_agg(n.c order by n.c), '{}'::text[]) into v_new
  from (
    select distinct t.c from unnest(coalesce(p_cells, '{}'::text[])) as t(c)
    where not exists (select 1 from public.discoveries d where d.user_id = p_user and d.cell = t.c)
  ) n;

  v_awarded := cardinality(v_new) * c_xp_per_cell;
  v_xp := v_progress.xp + v_awarded;
  v_received := coalesce(p_received_at, v_now);
  v_cursor := v_progress.cursor;

  insert into public.discoveries(user_id, cell, first_expedition_id, cursor)
    select p_user, n.cell, p_id, v_cursor + n.ord from unnest(v_new) with ordinality as n(cell, ord);
  v_cursor := v_cursor + cardinality(v_new);
  insert into public.xp_events(user_id, expedition_id, reason, reward_key, amount, xp_rules_version, cursor)
    select p_user, p_id, 'first_discovery', n.cell, c_xp_per_cell, c_xp_rules, v_cursor + n.ord
    from unnest(v_new) with ordinality as n(cell, ord);
  v_cursor := v_cursor + cardinality(v_new) + 1; -- the expedition's own change is the last one

  v_result := jsonb_build_object(
    'id', p_id, 'status', 'accepted', 'schema', 'wayborn.expedition.v1', 'mode', p_mode,
    'rulesVersion', p_rules_version, 'xpRulesVersion', c_xp_rules,
    'distanceM', p_distance_m, 'acceptedSamples', p_accepted_samples,
    'rejectedSamples', coalesce(p_rejected_samples, '{}'::jsonb),
    'newCellCount', cardinality(v_new), 'revisitedCellCount', v_distinct - cardinality(v_new),
    'xpAwarded', v_awarded,
    'totals', jsonb_build_object('xp', v_xp, 'level', public.level_for_xp(v_xp),
      'discoveredCells', v_progress.discovered_cells + cardinality(v_new)),
    'startedAt', p_started_at, 'finishedAt', p_finished_at,
    'receivedAt', v_received, 'finalizedAt', v_now, 'cursor', v_cursor);

  insert into public.expeditions(user_id, id, content_hash, mode, rules_version, xp_rules_version,
    started_at, finished_at, received_at, finalized_at, cursor, result)
  values (p_user, p_id, p_content_hash, p_mode, p_rules_version, c_xp_rules,
    p_started_at, p_finished_at, v_received, v_now, v_cursor, v_result);
  update public.progress
    set xp = v_xp, discovered_cells = v_progress.discovered_cells + cardinality(v_new), cursor = v_cursor
    where user_id = p_user;
  return v_result;
end;
$$;
revoke all on function public.finalize_expedition(uuid, uuid, text, text, text, bigint, bigint,
  double precision, integer, jsonb, text[], bigint) from public, anon, authenticated;
grant execute on function public.finalize_expedition(uuid, uuid, text, text, text, bigint, bigint,
  double precision, integer, jsonb, text[], bigint) to service_role;

revoke all on function public.level_for_xp(bigint) from public, anon;
grant execute on function public.level_for_xp(bigint) to authenticated, service_role;

-- Changes after a cursor, oldest first, for the signed-in player only (second devices and
-- recovery). A page ends at page_size changes (default 500, at most 1,000).
create function public.progress_changes(after_cursor bigint default 0, page_size integer default 500)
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
revoke all on function public.progress_changes(bigint, integer) from public, anon;
grant execute on function public.progress_changes(bigint, integer) to authenticated;
