-- Shared, durable rate limit across Edge workers, not an in-memory per-isolate counter.
create table public.submission_rate (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_start timestamptz not null,
  requests integer not null
);
alter table public.submission_rate enable row level security;
revoke all on public.submission_rate from anon, authenticated;

create function public.take_submission_slot(p_user uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_requests integer;
begin
  insert into public.submission_rate as r(user_id, window_start, requests)
    values (p_user, date_trunc('minute', clock_timestamp()), 1)
    on conflict (user_id) do update set
      window_start = date_trunc('minute', clock_timestamp()),
      requests = case when r.window_start = date_trunc('minute', clock_timestamp()) then r.requests + 1 else 1 end
    returning requests into v_requests;
  return v_requests <= 60;
end;
$$;

-- Fetch a consistent, bounded commit snapshot. Raw data is never exposed to the caller.
create function public.submission_chunks(p_user uuid, p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_count bigint; v_chunks jsonb;
begin
  select coalesce(sum(sample_count), 0) into v_count from public.expedition_chunks
    where user_id = p_user and expedition_id = p_id and (expires_at is null or expires_at > now());
  if v_count > 100000 then raise exception 'too_many_samples'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('index', chunk_index, 'sha256', sha256,
    'samples', samples, 'state', evaluator_state, 'cells', cells) order by chunk_index), '[]'::jsonb)
    into v_chunks from public.expedition_chunks
    where user_id = p_user and expedition_id = p_id and (expires_at is null or expires_at > now());
  return v_chunks;
end;
$$;

-- Check that the exact snapshot validated by the Edge function is still current while
-- holding staging's lock, then award atomically through the existing finalizer.
create function public.commit_submission(
  p_user uuid, p_id uuid, p_hashes jsonb, p_commit jsonb,
  p_distance_m double precision, p_accepted_samples integer, p_rejected_samples jsonb,
  p_cells text[], p_received_at bigint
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
    p_cells, p_received_at);
  return v_result;
end;
$$;

-- A terminal geography failure discards only this uncommitted upload, never a result.
create function public.reject_submission(p_user uuid, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 1));
  delete from public.expedition_chunks where user_id = p_user and expedition_id = p_id
    and not exists (select 1 from public.expeditions where user_id = p_user and id = p_id);
end;
$$;

revoke all on function public.take_submission_slot(uuid) from public, anon, authenticated;
revoke all on function public.submission_chunks(uuid, uuid) from public, anon, authenticated;
revoke all on function public.commit_submission(uuid, uuid, jsonb, jsonb, double precision, integer, jsonb, text[], bigint) from public, anon, authenticated;
revoke all on function public.reject_submission(uuid, uuid) from public, anon, authenticated;
grant execute on function public.take_submission_slot(uuid) to service_role;
grant execute on function public.submission_chunks(uuid, uuid) to service_role;
grant execute on function public.commit_submission(uuid, uuid, jsonb, jsonb, double precision, integer, jsonb, text[], bigint) to service_role;
grant execute on function public.reject_submission(uuid, uuid) to service_role;
