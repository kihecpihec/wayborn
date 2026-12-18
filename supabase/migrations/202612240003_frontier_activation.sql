-- Frontier activation (D31 revision 10, owner decision 18 December 2026).
--   * Municipal attribution on the server: sealed boundary polygons live in PostGIS, and the expeditions function maps
--     every captured cell centre (computed from the cell id on the server, never from the phone) before it commits.
--   * Every account is a player unless an operator reclassifies it (existing accounts are backfilled).
--   * Official seasons on the D31 calendar: eight 14-day rounds, launched once with an explicit confirmation.
--   * A service job registers upcoming official rounds, seeds their leagues before the start, locks them once the round
--     is active and settles them after release. D27's competition_tick is unchanged.
--   * A lone qualifying guild keeps its tier (trial rule pending review), so settlement never stalls the next round.

create extension if not exists postgis with schema extensions;

-- Boundary geometry ---------------------------------------------------------------------------------------------------
create table public.boundary_shapes (
  version text not null,
  code text not null,
  geom extensions.geometry(MultiPolygon, 4326) not null,
  primary key (version, code),
  foreign key (version, code) references public.municipalities(version, code)
);
create index boundary_shapes_geom on public.boundary_shapes using gist (geom);
create table public.boundary_masks (
  version text primary key references public.boundary_releases(version),
  geom extensions.geometry(MultiPolygon, 4326) not null
);
alter table public.boundary_shapes enable row level security;
alter table public.boundary_masks enable row level security;
revoke all on public.boundary_shapes, public.boundary_masks from public, anon, authenticated;
-- Geometry is part of the sealed release: insert before sealing, never change afterwards.
create trigger boundary_shapes_sealed before insert or update or delete on public.boundary_shapes
  for each row execute function public.boundary_sealed_guard();
create trigger boundary_masks_sealed before insert or update or delete on public.boundary_masks
  for each row execute function public.boundary_sealed_guard();

-- Maps cell centres into every sealed, non-fixture release with geometry. Centre-inclusive; the lower code wins on a
-- shared border; a centre outside every municipality is outside. Insert-only, so a retry never changes a mapping.
create function public.scoreboard_map_cells(p_cells text[], p_lng double precision[], p_lat double precision[])
returns integer language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  if cardinality(p_cells) is distinct from cardinality(p_lng) or cardinality(p_cells) is distinct from cardinality(p_lat)
     or cardinality(p_cells) > 20000 then
    raise exception 'invalid_payload';
  end if;
  insert into public.cell_regions (version, cell, code, outside)
  select b.version, p.cell, m.code, m.code is null
  from unnest(p_cells, p_lng, p_lat) as p(cell, lng, lat)
  cross join public.boundary_releases b
  cross join lateral (
    select min(s.code) as code from public.boundary_shapes s
    where s.version = b.version
      and extensions.st_covers(s.geom, extensions.st_setsrid(extensions.st_makepoint(p.lng, p.lat), 4326))
  ) m
  where b.sealed_at is not null and not b.fixture
    and exists (select 1 from public.boundary_masks k where k.version = b.version)
    and p.cell ~ '^8b[0-9a-f]{13}$' and p.lng between -180 and 180 and p.lat between -90 and 90
  on conflict (version, cell) do nothing;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.scoreboard_map_cells(text[], double precision[], double precision[]) from public, anon, authenticated;
grant execute on function public.scoreboard_map_cells(text[], double precision[], double precision[]) to service_role;

-- Every account is a player by default -------------------------------------------------------------------------------
create function public.account_class_default() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.account_classes (user_id, class, note) values (new.id, 'player', 'default at sign-up')
    on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke all on function public.account_class_default() from public, anon, authenticated;
create trigger account_class_default after insert on auth.users
  for each row execute function public.account_class_default();
insert into public.account_classes (user_id, class, note)
  select id, 'player', 'owner decision 18 Dec 2026: every beta account plays' from auth.users
  on conflict (user_id) do nothing;

-- Official season on the D31 calendar ---------------------------------------------------------------------------------
-- Same guarantees as season_launch_official (explicit confirmation, at least 24 hours' notice, Monday 00:00 UTC, the beta
-- preseason ends and resets when the first round starts), but eight rounds of 14 days.
create function public.season_launch_frontier(p_first_round timestamptz, p_confirm text, p_name text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_beta public.seasons%rowtype; v_id integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('wayborn-territory', 2));
  if p_confirm is distinct from 'LAUNCH OFFICIAL SEASON' then raise exception 'confirmation_required'; end if;
  if p_first_round is null or p_first_round < now() + interval '24 hours' then raise exception 'invalid_schedule: announce at least 24 hours ahead'; end if;
  if exists (select 1 from public.seasons where kind = 'official') then raise exception 'official_season_exists'; end if;
  select * into v_beta from public.seasons where status = 'active' for update;
  if not found or v_beta.kind <> 'beta' then raise exception 'no_beta_season'; end if;
  if exists (select 1 from public.competitions where season_id = v_beta.id and status in ('active', 'final') and ends_at > p_first_round) then
    raise exception 'beta_round_overlaps_launch';
  end if;
  update public.competitions set status = 'cancelled' where season_id = v_beta.id and status = 'scheduled' and ends_at > p_first_round;
  delete from public.competitions where season_id in (select id from public.seasons where kind = 'beta' and status = 'scheduled');
  delete from public.seasons where kind = 'beta' and status = 'scheduled';
  v_id := public.season_create('official', p_name, p_first_round, p_first_round, 8, 1209600);
  update public.seasons set ends_at = least(coalesce(ends_at, p_first_round), p_first_round) where id = v_beta.id;
  return jsonb_build_object('status', 'scheduled', 'season', v_id, 'firstRound', p_first_round, 'rounds', 8, 'roundDays', 14);
end;
$$;
revoke all on function public.season_launch_frontier(timestamptz, text, text) from public, anon, authenticated;
grant execute on function public.season_launch_frontier(timestamptz, text, text) to service_role;

-- A lone qualifying guild keeps its tier (trial rule; the solo point targets stay for players) -----------------------
create or replace function public.league_positions(p_round uuid)
returns table(player uuid,guild uuid,tier integer,pool integer,points integer,place integer,destination integer)
language sql stable set search_path='' as $$
  with scores as (
    select s.user_id subject,false team,s.points pts,s.attained_at stamp,s.attained_seq seq
      from public.scoreboard_live_scores(p_round) s join public.scoreboard_rounds r on r.competition_id=p_round and s.scope=r.country
    union all
    select g.guild,true,sum(g.points)::int,max(g.attained),(array_agg(g.seq order by g.attained desc,g.seq desc))[1]
      from public.league_contributions(p_round) g where g.counted group by g.guild
  ), qualified as (
    select s.*,coalesce(v.pts,0) score,v.stamp,v.seq,
      coalesce(v.pts>=case when s.player is null then 1 else 10 end,false) active
    from public.league_seats s left join scores v on v.subject=coalesce(s.player,s.guild) and v.team=(s.guild is not null)
    where s.competition_id=p_round and not exists(select 1 from public.competition_disqualifications d
      where d.competition_id=p_round and not d.after_release and (d.user_id=s.player or d.guild_id=s.guild))
  ), ranked as (
    select q.*,count(*) filter(where active) over w n,
      case when active then (row_number() over(w order by active desc,score desc,stamp,seq))::int end pos
      from qualified q window w as (partition by q.tier,q.pool,(q.guild is null))
  )
  select a.player,a.guild,a.tier,a.pool,a.score,a.pos,
    case when not a.active then a.tier
      when n=1 and a.guild is not null then a.tier
      when n=1 then case when a.score>=(array[25,50,100,200,1000,1500])[a.tier] then a.tier+1 else a.tier end
      when pos<=greatest(1,(n+2)/5) then least(7,a.tier+1)
      when pos>n-greatest(1,(n+2)/5) then greatest(1,a.tier-1)
      else a.tier end
  from ranked a;
$$;

-- Frontier service pass -----------------------------------------------------------------------------------------------
create function public.frontier_tick() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k record; v_boundary text; v_registered integer := 0; v_seeded integer := 0; v_locked integer := 0; v_settled integer := 0;
begin
  perform pg_advisory_xact_lock(hashtextextended('wayborn-frontier', 0));
  select b.version into v_boundary from public.boundary_releases b
    where b.sealed_at is not null and not b.fixture and exists (select 1 from public.boundary_masks m where m.version = b.version)
    order by b.sealed_at desc, b.version desc limit 1;
  if v_boundary is not null then
    for k in select c.id from public.competitions c join public.seasons z on z.id = c.season_id
             where z.kind = 'official' and c.status = 'scheduled' and c.starts_at > clock_timestamp()
               and not exists (select 1 from public.scoreboard_rounds r where r.competition_id = c.id)
             order by c.starts_at loop
      if (public.scoreboard_register_round(k.id, v_boundary) ->> 'status') = 'registered' then v_registered := v_registered + 1; end if;
    end loop;
  end if;
  insert into public.league_rounds (competition_id)
    select r.competition_id from public.scoreboard_rounds r join public.competitions c on c.id = r.competition_id
    where r.season_round is not null and c.status = 'scheduled' and c.starts_at > clock_timestamp()
      and not exists (select 1 from public.league_rounds l where l.competition_id = r.competition_id);
  get diagnostics v_seeded = row_count;
  for k in select l.competition_id id from public.league_rounds l join public.competitions c on c.id = l.competition_id
           where l.locked_at is null and c.status in ('active', 'final') order by c.starts_at loop
    if public.league_lock(k.id) = 'locked' then v_locked := v_locked + 1; end if;
  end loop;
  for k in select l.competition_id id from public.league_rounds l join public.competitions c on c.id = l.competition_id
           where l.settled_at is null and c.status = 'released' order by c.starts_at loop
    if public.league_settle(k.id) = 'settled' then v_settled := v_settled + 1; end if;
  end loop;
  return jsonb_build_object('registered', v_registered, 'seeded', v_seeded, 'locked', v_locked, 'settled', v_settled);
end;
$$;
revoke all on function public.frontier_tick() from public, anon, authenticated;
grant execute on function public.frontier_tick() to service_role;
