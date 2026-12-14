-- M8 follow-up: start an ordinary beta Weekly Frontier immediately (service role only, no test controls).
-- The round starts at the server's current time and ends at the next Monday 00:00 UTC, so later rounds stay on the weekly
-- grid. A scheduled round that follows is kept and renumbered after it. Rosters lock at once from the membership log as of
-- the start; scoring only counts captures stamped after the start (nothing is backdated); ownership is never touched.
create function public.competition_start_beta_now() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s integer; v_start timestamptz := now(); v_end timestamptz; v_id uuid; v_n integer; v_locked integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('wayborn-territory', 2));
  select id into s from public.seasons where status = 'active' and kind = 'beta' and ends_at is null for update;
  if s is null then raise exception 'no_open_beta_season'; end if;
  v_end := date_trunc('week', v_start at time zone 'UTC') at time zone 'UTC' + interval '7 days';
  if v_end - v_start < interval '1 hour' then raise exception 'too_close_to_the_next_round'; end if;
  if exists (select 1 from public.competitions where season_id = s and status in ('active', 'final')
             and (status = 'active' or ends_at > v_start)) then raise exception 'round_running'; end if;
  if exists (select 1 from public.competitions where season_id = s and status <> 'cancelled' and starts_at < v_end and ends_at > v_start) then
    raise exception 'overlapping_round';
  end if;
  -- Chronological numbering: earlier rounds keep their numbers, later ones follow the new round.
  v_n := coalesce((select max(round) from public.competitions where season_id = s and starts_at < v_start), 0) + 1;
  update public.competitions set round = round + 1000 where season_id = s and starts_at >= v_end;
  insert into public.competitions(season_id, round, starts_at, ends_at) values (s, v_n, v_start, v_end) returning id into v_id;
  update public.competitions c set round = v_n + r.rn
    from (select id, row_number() over (order by starts_at, id) as rn from public.competitions where season_id = s and round > 1000) r
    where c.id = r.id;
  perform public.competition_advance(v_start, v_id);
  v_locked := (select count(*) from public.competition_rosters where competition_id = v_id);
  return jsonb_build_object('competition', v_id, 'round', v_n, 'startsAt', v_start, 'endsAt', v_end, 'rosters', v_locked,
    'status', (select status from public.competitions where id = v_id));
end $$;
revoke all on function public.competition_start_beta_now() from public, anon, authenticated;
grant execute on function public.competition_start_beta_now() to service_role;
