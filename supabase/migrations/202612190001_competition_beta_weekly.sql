-- M8 follow-up: ordinary beta Weekly Frontier rounds follow each other without manual work. While the open-ended beta
-- preseason is active and no round is scheduled, the scheduler's pass publishes the next weekly round: it starts where the
-- last round ends (a Monday 00:00 UTC), or at the next Monday after now when there is a gap. Once official Season 1 is
-- scheduled the preseason has an end date and nothing more is published for it.
create function public.competition_beta_ensure_next(p_now timestamptz default now()) returns uuid
language plpgsql security definer set search_path = '' as $$
declare s integer; v_start timestamptz;
begin
  select id into s from public.seasons where status = 'active' and kind = 'beta' and ends_at is null;
  if s is null or exists (select 1 from public.competitions where season_id = s and status = 'scheduled') then return null; end if;
  v_start := greatest(coalesce((select max(ends_at) from public.competitions where season_id = s and status <> 'cancelled'), '-infinity'::timestamptz),
                      date_trunc('week', p_now at time zone 'UTC') at time zone 'UTC' + interval '7 days');
  return public.competition_schedule_beta(v_start);
end $$;
revoke all on function public.competition_beta_ensure_next(timestamptz) from public, anon, authenticated, service_role;

create or replace function public.competition_tick(p_now timestamptz default now(), p_competition uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare result jsonb; c record; s record; v_started integer := 0; v_final integer := 0; v_released integer := 0; v_reset integer := 0;
begin
  perform pg_advisory_xact_lock(hashtextextended('wayborn-territory',2));
  -- A clock that is not the database's own (or a single-round run) is a rehearsal: it needs the test opt-in and may
  -- only run while a beta season is active, so no test control can start, finish or reset an official season.
  if p_competition is not null or p_now is distinct from now() then
    perform public.competition_test_controls();
    if (select z.kind from public.seasons z where z.status = 'active') is distinct from 'beta' then raise exception 'official_season_protected'; end if;
  end if;

  result:=public.competition_advance(p_now,p_competition);
  if p_competition is null then perform public.competition_beta_ensure_next(p_now); end if;
  for c in select * from public.competitions where status = 'final' and release_at <= p_now
           and (p_competition is null or id = p_competition) order by release_at, id loop
    if (public.competition_release(c.id, p_now) ->> 'status') = 'released' then v_released := v_released + 1; end if;
  end loop;
  -- A season whose last round was cancelled (or released before the season ended) is settled by the next pass.
  if p_competition is null then
    for s in select z.id from public.seasons z where z.kind = 'official' and z.status = 'ended' and z.rewards_paid_at is null order by z.id loop
      perform public.competition_season_rewards(s.id);
    end loop;
  end if;
  return result||jsonb_build_object('released',v_released);
end;
$$;
