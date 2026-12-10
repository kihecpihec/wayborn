-- M3: running and cycling (D13, D20). An expedition keeps the mode and rules version it was recorded with.
-- Only the mode check and the finalizer's mode validation change; XP (D07), discovery, the ledger, idempotency
-- and the transaction boundary are those of migrations 202612060001 and 202612060002.
-- Existing rows are all 'walk' and stay valid.

alter table public.expeditions drop constraint if exists expeditions_mode_check;
alter table public.expeditions drop constraint if exists expeditions_rules_version_matches_mode;
alter table public.expeditions add constraint expeditions_mode_check check (mode in ('walk', 'run', 'cycle'));
alter table public.expeditions add constraint expeditions_rules_version_matches_mode check (
  (mode = 'walk' and rules_version = 'h3-walk-segments-v1') or
  (mode = 'run' and rules_version = 'h3-run-segments-v1') or
  (mode = 'cycle' and rules_version = 'h3-cycle-segments-v1'));

create or replace function public.finalize_expedition(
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
  -- Committed samples are kept (decision 5): clear the expiry in the same transaction so a
  -- committed expedition's raw samples can never expire.
  update public.expedition_chunks set expires_at = null where user_id = p_user and expedition_id = p_id;
  return v_result;
end;
$$;
