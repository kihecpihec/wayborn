-- M2 chunk staging (contract section 3; D06, D16). Staging is the only way chunks enter
-- expedition_chunks and only the submission endpoint (service role) may call these functions.
-- The evaluator is not involved: the endpoint passes in whatever evaluator state and cells it
-- computed, and reads back the tail of the previous chunk for the next evaluation.

-- Stages chunk p_index of an upload. Idempotent for the same hash. Errors (as the exception text):
--   id_conflict   a different hash for an existing index, or a new chunk for a committed expedition
--   chunk_missing the index is beyond the next expected one
--   out_of_order  the first sequence does not continue the previous chunk
--   rate_limited  more than 5 open uploads for this player
-- All chunks of an upload share one expiry, 7 days after its last activity, so numbering can
-- never be left with a hole. Committed chunks have no expiry.
create function public.stage_chunk(
  p_user uuid, p_expedition uuid, p_index integer, p_sha256 text, p_first_sequence integer,
  p_samples jsonb, p_state jsonb, p_cells text[]
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_existing public.expedition_chunks%rowtype;
  v_previous public.expedition_chunks%rowtype;
  v_count integer;
  v_open integer;
  v_last jsonb;
  v_first jsonb;
  v_expiry timestamptz := now() + interval '7 days';
begin
  if p_index is null or p_index < 0 or p_first_sequence is null or p_first_sequence < 0
     or p_sha256 is null or p_sha256 !~ '^[0-9a-f]{64}$'
     or p_samples is null or jsonb_typeof(p_samples) <> 'array' or jsonb_array_length(p_samples) = 0
     or jsonb_typeof(p_samples -> 0) <> 'array' or (p_samples -> 0 ->> 0) !~ '^[0-9]+$'
     or (p_samples -> 0 ->> 0)::bigint <> p_first_sequence then
    raise exception 'invalid_payload';
  end if;
  -- One player's uploads are staged one at a time, so numbering and the open-upload limit are exact.
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 1));
  delete from public.expedition_chunks
    where user_id = p_user and expedition_id = p_expedition and expires_at is not null and expires_at <= now();

  select count(*) into v_count from public.expedition_chunks where user_id = p_user and expedition_id = p_expedition;
  select * into v_existing from public.expedition_chunks
    where user_id = p_user and expedition_id = p_expedition and chunk_index = p_index;
  if found then
    if v_existing.sha256 <> p_sha256 then raise exception 'id_conflict'; end if;
    return jsonb_build_object('index', p_index, 'sampleCount', v_existing.sample_count, 'nextIndex', v_count);
  end if;
  if exists (select 1 from public.expeditions where user_id = p_user and id = p_expedition) then
    raise exception 'id_conflict';
  end if;
  if p_index > v_count then raise exception 'chunk_missing'; end if;

  if v_count = 0 then
    if p_first_sequence <> 0 then raise exception 'out_of_order'; end if;
    select count(distinct c.expedition_id) into v_open from public.expedition_chunks c
      where c.user_id = p_user and c.expires_at > now()
        and not exists (select 1 from public.expeditions e where e.user_id = c.user_id and e.id = c.expedition_id);
    if v_open >= 5 then raise exception 'rate_limited'; end if;
  else
    select * into v_previous from public.expedition_chunks
      where user_id = p_user and expedition_id = p_expedition and chunk_index = v_count - 1;
    if p_first_sequence <> v_previous.first_sequence + v_previous.sample_count then raise exception 'out_of_order'; end if;
    -- Time and segment order hold across the boundary too, so the evaluator never sees them go back.
    v_last := v_previous.samples -> (v_previous.sample_count - 1);
    v_first := p_samples -> 0;
    if (v_first ->> 1)::bigint < (v_last ->> 1)::bigint or (v_first ->> 5)::bigint <= (v_last ->> 5)::bigint then
      raise exception 'out_of_order';
    end if;
  end if;

  insert into public.expedition_chunks(user_id, expedition_id, chunk_index, sha256, sample_count,
    first_sequence, samples, evaluator_state, cells, expires_at)
  values (p_user, p_expedition, p_index, p_sha256, jsonb_array_length(p_samples), p_first_sequence,
    p_samples, p_state, coalesce(p_cells, '{}'::text[]), v_expiry);
  update public.expedition_chunks set expires_at = v_expiry
    where user_id = p_user and expedition_id = p_expedition and expires_at is not null;
  return jsonb_build_object('index', p_index, 'sampleCount', jsonb_array_length(p_samples), 'nextIndex', v_count + 1);
end;
$$;

-- What the endpoint needs next: the stored result for an accepted expedition, the staged chunks and
-- the tail of the last one for an open upload, or null when there is nothing (or it expired).
create function public.staged_expedition(p_user uuid, p_expedition uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_result jsonb;
  v_chunks jsonb;
  v_last public.expedition_chunks%rowtype;
begin
  select e.result into v_result from public.expeditions e where e.user_id = p_user and e.id = p_expedition;
  if found then
    return jsonb_build_object('status', 'accepted', 'result', v_result);
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('index', c.chunk_index, 'sha256', c.sha256,
    'sampleCount', c.sample_count) order by c.chunk_index), '[]'::jsonb) into v_chunks
  from public.expedition_chunks c
  where c.user_id = p_user and c.expedition_id = p_expedition and (c.expires_at is null or c.expires_at > now());
  if jsonb_array_length(v_chunks) = 0 then return null; end if;
  select * into v_last from public.expedition_chunks c
    where c.user_id = p_user and c.expedition_id = p_expedition and (c.expires_at is null or c.expires_at > now())
    order by c.chunk_index desc limit 1;
  return jsonb_build_object('status', 'open', 'chunks', v_chunks, 'nextIndex', jsonb_array_length(v_chunks),
    'nextSequence', v_last.first_sequence + v_last.sample_count, 'lastState', v_last.evaluator_state);
end;
$$;

-- Housekeeping for a scheduled job: removes expired uploads. Committed samples have no expiry.
create function public.expire_staged_chunks() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_deleted integer;
begin
  delete from public.expedition_chunks where expires_at is not null and expires_at <= now();
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.stage_chunk(uuid, uuid, integer, text, integer, jsonb, jsonb, text[]) from public, anon, authenticated;
revoke all on function public.staged_expedition(uuid, uuid) from public, anon, authenticated;
revoke all on function public.expire_staged_chunks() from public, anon, authenticated;
grant execute on function public.stage_chunk(uuid, uuid, integer, text, integer, jsonb, jsonb, text[]) to service_role;
grant execute on function public.staged_expedition(uuid, uuid) to service_role;
grant execute on function public.expire_staged_chunks() to service_role;

-- finalize_expedition is replaced below only to clear the expiry of committed chunks; its
-- behavior, signature and privileges are otherwise those of migration 202612060001.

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
