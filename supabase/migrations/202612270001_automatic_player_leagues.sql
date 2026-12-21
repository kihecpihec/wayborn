-- D31, 21 December 2026. A player seat is automatic. It grants no publication consent.
-- Use the same transaction lock for first grouping, new accounts and the active-round repair.
create function public.league_add_players(p_round uuid, p_player uuid default null)
returns void language plpgsql set search_path = '' as $$
declare
  c public.competitions%rowtype;
  r public.league_rounds%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended('league-choices',0));
  select * into r from public.league_rounds where competition_id=p_round for update;
  select * into c from public.competitions where id=p_round;
  if r.locked_at is null or r.settled_at is not null or c.status <> 'active'
     or clock_timestamp() < c.starts_at or clock_timestamp() >= c.ends_at then return; end if;

  -- Allocate missing players in one pass. Each existing group offers its open
  -- positions up to 30. Add just enough groups for the remaining players, then
  -- fill the least occupied positions first. No existing seat is rewritten.
  with missing as (
    select a.user_id, coalesce((
      select s.next_tier from public.league_seats s join public.competitions k on k.id=s.competition_id
      where s.player=a.user_id and k.starts_at<c.starts_at and s.next_tier is not null
      order by k.starts_at desc limit 1
    ),1) tier
    from public.account_classes a
    where a.class='player' and (p_player is null or a.user_id=p_player)
      and not exists (select 1 from public.league_seats s where s.competition_id=p_round and s.player=a.user_id)
  ), entrants as (
    select *, row_number() over (partition by tier order by md5(r.seed::text||user_id::text),user_id) n
    from missing
  ), occupied as (
    select tier,pool,count(*)::int size from public.league_seats
    where competition_id=p_round and player is not null and tier in (select tier from missing)
    group by tier,pool
  ), demand as (
    select m.tier,coalesce(max(o.pool),0) last_pool,
      greatest(0,m.total-coalesce(sum(30-o.size),0)) overflow_count
    from (select tier,count(*) total from missing group by tier) m
    left join occupied o on o.tier=m.tier group by m.tier,m.total
  ), pools as (
    select * from occupied
    union all
    select tier,last_pool+i,0 from demand
      cross join lateral generate_series(1,((overflow_count+29)/30)::int) i
  ), slots as (
    select tier,pool,row_number() over (partition by tier order by pos,pool) n
    from pools cross join lateral generate_series(size+1,30) pos
  )
  insert into public.league_seats(competition_id,player,tier,pool)
    select p_round,user_id,tier,pool from entrants join slots using(tier,n)
    on conflict (competition_id,player) do nothing;
end;
$$;
revoke all on function public.league_add_players(uuid,uuid) from public, anon, authenticated, service_role;

create or replace function public.league_lock(p_round uuid) returns text
language plpgsql security definer set search_path='' as $$
declare r public.league_rounds%rowtype; c public.competitions%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended('league-choices',0));
  select * into r from public.league_rounds where competition_id=p_round for update;
  if not found then return 'missing'; end if;
  if r.locked_at is not null then
    perform public.league_add_players(p_round);
    return 'locked';
  end if;
  select * into c from public.competitions where id=p_round;
  if c.status not in ('active','final') or c.starts_at>clock_timestamp() or exists (
    select 1 from public.league_rounds l join public.competitions k on k.id=l.competition_id
    where k.starts_at<c.starts_at and k.status<>'cancelled' and l.settled_at is null
  ) then return 'pending'; end if;
  with entrants as (
    select user_id player, null::uuid guild from public.account_classes
      where class='player' and recorded_at<c.ends_at
    union all
    select null,guild_id from public.competition_rosters where competition_id=p_round
  ), seeded as (
    select e.*,coalesce((select s.next_tier from public.league_seats s join public.competitions k on k.id=s.competition_id
      where (s.player=e.player or s.guild=e.guild) and k.starts_at<c.starts_at and s.next_tier is not null
      order by k.starts_at desc limit 1),1) tier from entrants e
  )
  insert into public.league_seats(competition_id,player,guild,tier,pool)
  select p_round,player,guild,tier,1+mod(row_number() over (w order by md5(r.seed::text||coalesce(player,guild)::text),coalesce(player,guild))-1,
    (count(*) over w+29)/30) from seeded window w as (partition by tier,(guild is null));
  update public.league_rounds set locked_at=clock_timestamp() where competition_id=p_round;
  return 'locked';
end;
$$;

create function public.league_on_player() returns trigger
language plpgsql security definer set search_path='' as $$
declare active_round uuid;
begin
  -- Lock before reading locked_at so a concurrent first grouping cannot miss this player.
  perform pg_advisory_xact_lock(hashtextextended('league-choices',0));
  for active_round in
    select c.id from public.competitions c join public.league_rounds r on r.competition_id=c.id
    where c.status='active' and r.locked_at is not null and r.settled_at is null
      and c.starts_at<=clock_timestamp() and clock_timestamp()<c.ends_at
    order by c.starts_at
  loop
    perform public.league_add_players(active_round,new.user_id);
  end loop;
  return new;
end;
$$;
revoke all on function public.league_on_player() from public, anon, authenticated, service_role;
create trigger league_on_player after insert or update of class on public.account_classes
  for each row when (new.class='player') execute function public.league_on_player();

-- Older clients can still request privacy by leaving. No client can opt out of scoring.
create or replace function public.league_enroll(p_enabled boolean, p_revision bigint) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=public.social_user(); last_choice public.league_choices%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended('league-choices',0));
  select * into last_choice from public.league_choices where player=u order by id desc limit 1;
  if p_enabled is null or (coalesce(last_choice.id,0) is distinct from p_revision
     and last_choice.enabled is distinct from p_enabled) then return jsonb_build_object('status','stale'); end if;
  if coalesce(last_choice.enabled,true) <> p_enabled then
    insert into public.league_choices(player,enabled) values(u,p_enabled) returning * into last_choice;
  end if;
  return jsonb_build_object('status','ok','enabled',true,'revision',coalesce(last_choice.id,0));
end;
$$;

create or replace function public.league_view(p_guild boolean default false,p_competition uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=public.social_user(); c public.competitions%rowtype; r public.league_rounds%rowtype;
  seat public.league_seats%rowtype; header jsonb; entries jsonb; contribution jsonb; choice public.league_choices%rowtype;
begin
  select k.* into c from public.competitions k join public.league_rounds l on l.competition_id=k.id
    where (p_competition is null or k.id=p_competition) and k.status in ('active','final','released')
    order by k.starts_at desc limit 1;
  if c.id is null then return jsonb_build_object('status','disabled'); end if;
  select * into r from public.league_rounds where competition_id=c.id;
  select * into choice from public.league_choices where player=u order by id desc limit 1;
  header:=jsonb_build_object('round',(select season_round from public.scoreboard_rounds where competition_id=c.id),
    'rounds',8,'endsAt',public.competition_ms(c.ends_at),'serverNow',public.competition_ms(clock_timestamp()),
    'phase',c.status,'enabled',true,'revision',coalesce(choice.id,0));
  if r.locked_at is null or (c.status='released' and r.settled_at is null) then
    return header||jsonb_build_object('status','pending'); end if;
  select s.* into seat from public.league_seats s where s.competition_id=c.id and
    (case when p_guild then s.guild=public.guild_of(u) and exists(select 1 from public.competition_roster_members m
      where m.competition_id=c.id and m.user_id=u and m.guild_id=s.guild) else s.player=u end);
  if not found or (p_guild is not true and not exists (
    select 1 from public.account_classes where user_id=u and class='player'
  )) then
    return header||jsonb_build_object('status',case when p_guild and public.guild_of(u) is null then 'no_guild' else 'unseated' end);
  end if;
  if c.status='released' then
    return header||jsonb_build_object('status','released','tier',seat.tier,'place',seat.place,'points',seat.points,
      'settledTier',seat.settled_tier,'nextTier',seat.next_tier,'name',case when p_guild then (select name from public.guilds where id=seat.guild) else public.social_name(u) end);
  end if;
  if public.scoreboard_unmapped(c.id)>0 then return header||jsonb_build_object('status','pending'); end if;
  with peers as (
    select p.*,coalesce(p.player=u or p.guild=seat.guild,false) mine,
      (p.guild is not null or p.player=u or (v.national and not public.social_blocked(u,p.player)
        and coalesce((select enabled from public.league_choices where player=p.player order by id desc limit 1),true))) visible
    from public.league_positions(c.id) p left join public.scoreboard_visibility v on v.user_id=p.player
    where p.tier=seat.tier and p.pool=seat.pool and (p.guild is not null)=p_guild
  )
  select coalesce(jsonb_agg(jsonb_build_object('mine',p.mine,'rank',p.place,'toTier',p.destination,
    'points',case when visible then p.points end,'name',case when visible then coalesce(g.name,public.social_name(p.player)) end,
    'emblem',g.emblem,'look',case when visible and p.player is not null then public.social_look(p.player) end)
    order by p.place nulls last) filter(where p.place is not null or p.mine),'[]'::jsonb) into entries
    from peers p left join public.guilds g on p.guild=g.id;
  if p_guild then
    select jsonb_build_object('points',a.points,'renewals',a.renewals,'counted',a.counted)
      into contribution from public.league_contributions(c.id) a where a.player=u and a.guild=seat.guild;
  end if;
  return header||jsonb_build_object('status','ok','tier',seat.tier,'rows',entries,'contribution',contribution);
end;
$$;
-- The scheduler skips locked rounds. Repair those already in play on upgrade.
select public.league_add_players(c.id)
from public.competitions c join public.league_rounds r on r.competition_id=c.id
where c.status='active' and r.locked_at is not null and r.settled_at is null;
