-- Upgrade the inactive SCOREBOARD draft in place. Never mutate a live projection.
do $$ begin
  if exists (select 1 from public.scoreboard_rounds) then
    raise exception 'Frontier upgrade requires a clean pre-registration boundary';
  end if;
end $$;
alter table public.scoreboard_rounds add column season_round integer check (season_round between 1 and 8);

create or replace function public.scoreboard_live_scores(p_competition uuid)
returns table(scope text, user_id uuid, points integer, attained_at timestamptz, attained_seq bigint)
language sql stable set search_path = '' as $$
  with f as (select * from public.scoreboard_first_claims(p_competition) where mapped and not outside),
  scoped as (
    select (select r.country from public.scoreboard_rounds r where r.competition_id = p_competition) as scope, f.* from f
    union all
    select f.code, f.* from f
  )
  select k.key, s.user_id, count(*)::integer, max(s.at), (array_agg(s.seq order by s.at desc, s.seq desc))[1]
  from scoped s cross join lateral (values (s.scope), (s.scope || ':' || s.mode)) k(key)
  group by k.key, s.user_id;
$$;

create or replace function public.scoreboard_publish_results(p_competition uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.scoreboard_rounds%rowtype; sc record; v_n integer;
begin
  select * into r from public.scoreboard_rounds where competition_id = p_competition for update;
  if not found or r.state <> 'projected' or r.results_at is not null then return; end if;
  for sc in select distinct s.scope from public.scoreboard_scores s where s.competition_id = p_competition loop
    select count(*) into v_n from public.scoreboard_published(p_competition, sc.scope, split_part(sc.scope, ':', 1) <> r.country);
    insert into public.scoreboard_results(competition_id, scope, user_id, points, rank, place, published)
      select p_competition, sc.scope, s.user_id, s.points,
             case when v_n >= 5 then p.rank end,
             case when v_n >= 5 and s.points >= 10 then coalesce(p.rank, 1 + (
               select count(*) from public.scoreboard_published(p_competition, sc.scope, split_part(sc.scope, ':', 1) <> r.country) q
               where q.points > s.points
                  or (q.points = s.points and (q.attained_at, q.attained_seq) < (s.attained_at, s.attained_seq)))::integer) end,
             p.user_id is not null
      from public.scoreboard_scores s
      left join public.scoreboard_published(p_competition, sc.scope, split_part(sc.scope, ':', 1) <> r.country) p on p.user_id = s.user_id
      where s.competition_id = p_competition and s.scope = sc.scope
        and not exists (select 1 from public.competition_disqualifications d where d.competition_id = p_competition
                        and d.kind = 'user' and d.user_id = s.user_id and not d.after_release)
      on conflict do nothing;
  end loop;
  update public.scoreboard_rounds set results_at = now() where competition_id = p_competition;
end;
$$;

create or replace function public.scoreboard_register_round(p_competition uuid, p_boundary text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.competitions%rowtype; b public.boundary_releases%rowtype; v_test boolean; r public.scoreboard_rounds%rowtype;
begin
  v_test := exists (select 1 from public.competition_settings where key = 'test_controls' and value = 'on');
  select * into c from public.competitions where id = p_competition for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  select * into b from public.boundary_releases where version = p_boundary;
  if not found or b.sealed_at is null then return jsonb_build_object('status', 'boundary_not_sealed'); end if;
  select * into r from public.scoreboard_rounds where competition_id = p_competition;
  if found then
    return jsonb_build_object('status', case when r.boundary_version = p_boundary then 'registered' else 'already_registered' end);
  end if;
  if c.status <> 'scheduled' then return jsonb_build_object('status', 'not_scheduled'); end if;
  if not v_test then
    if b.fixture then return jsonb_build_object('status', 'fixture_boundary'); end if;
    if c.starts_at <= now() then return jsonb_build_object('status', 'started'); end if;
    if c.starts_at <> date_trunc('week', c.starts_at at time zone 'UTC') at time zone 'UTC'
       or c.ends_at - c.starts_at <> interval '14 days' then
      return jsonb_build_object('status', 'invalid_calendar');
    end if;
  end if;
  if not v_test and (c.round > 8 or not exists (
    select 1 from public.seasons z where z.id=c.season_id and z.kind='official' and z.rounds=8
      and z.round_seconds=1209600 and c.starts_at=z.first_round_at + (c.round-1)*interval '336 hours'
  )) then return jsonb_build_object('status','invalid_calendar'); end if;
  insert into public.scoreboard_rounds(competition_id, boundary_version, country, season_round)
    values (p_competition, b.version, b.country, case when c.round <= 8 then c.round end);
  return jsonb_build_object('status', 'registered');
end;
$$;

create or replace function public.scoreboard_settings_json(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'agreement', 'scoreboard-disclosure-v1',
    'agreed', v.user_id is not null, 'local', coalesce(v.local, false), 'national', coalesce(v.national, false),
    'revision', coalesce(v.revision, 0),
    'country', s.country,
    'municipality', (select h.code from public.scoreboard_homes h where h.user_id = p_user and h.country = s.country),
    'municipalityLabel', (select m.label from public.scoreboard_homes h
      join public.municipalities m on m.code = h.code and m.version = (public.boundary_latest(s.country)).version
      where h.user_id = p_user and h.country = s.country),
    'homes', coalesce((select jsonb_object_agg(h.country, h.code) from public.scoreboard_homes h where h.user_id = p_user), '{}'::jsonb),
    'supported', coalesce((select jsonb_agg(distinct b.country) from public.boundary_releases b where public.boundary_usable(b)), '[]'::jsonb))
  from (select p_user as id) u
  left join public.scoreboard_visibility v on v.user_id = u.id
  left join public.scoreboard_selection s on s.user_id = u.id;
$$;

-- Preserve calls from clients omitting mode. Only the signature changes.
drop function public.scoreboard_view(uuid,text,text,integer);
create or replace function public.scoreboard_view(p_competition uuid default null, p_scope text default null, p_cursor text default null,
  p_limit integer default 25, p_mode text default 'all') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.social_user();
  r public.scoreboard_rounds%rowtype;
  c public.competitions%rowtype;
  b public.boundary_releases%rowtype;
  v_scope text; v_local boolean; v_label text; v_offset integer := 0; v_n integer; v_suppressed boolean;
  v_own record; v_pub record; v_ahead record; v_rows jsonb := '[]'::jsonb; v_podium jsonb := '[]'::jsonb;
  v_rank integer; v_place integer; v_gap integer; v_points integer := 0; v_head jsonb; v_res public.scoreboard_results%rowtype;
begin
  if p_mode is null or p_mode not in ('all','walk','run','cycle') or p_limit is null or p_limit < 1 or p_limit > 25 then return jsonb_build_object('status', 'invalid'); end if;
  if p_competition is null then
    select s.* into r from public.scoreboard_rounds s join public.competitions k on k.id = s.competition_id
      where k.status in ('active', 'final') order by k.starts_at desc, k.id limit 1;
  else
    select * into r from public.scoreboard_rounds where competition_id = p_competition;
  end if;
  if r.competition_id is null then
    return jsonb_build_object('status', 'no_round', 'serverNow', public.competition_ms(clock_timestamp()));
  end if;
  select * into c from public.competitions where id = r.competition_id;
  select * into b from public.boundary_releases where version = r.boundary_version;
  v_scope := coalesce(p_scope,
    (select h.code from public.scoreboard_homes h where h.user_id = v_user and h.country = r.country), r.country);
  v_local := v_scope <> r.country;
  if v_local then
    select m.label into v_label from public.municipalities m where m.version = r.boundary_version and m.code = v_scope;
    if v_label is null then return jsonb_build_object('status', 'invalid'); end if;
  end if;
  v_head := jsonb_build_object('serverNow', public.competition_ms(clock_timestamp()),
    'competition', public.competition_round_json(c) || jsonb_build_object('round',r.season_round,'rounds',8),
    'mode', p_mode,
    'phase', case c.status when 'active' then 'active' when 'final' then 'review' else c.status end,
    'scope', jsonb_build_object('country', r.country, 'code', case when v_local then v_scope end, 'label', v_label, 'local', v_local),
    'boundaryVersion', r.boundary_version, 'rulesVersion', r.rules_version, 'attribution', b.attribution,
    'projectionRevision', r.projection_revision, 'provisional', c.status in ('scheduled', 'active'));
  if c.status in ('scheduled', 'cancelled') then return jsonb_build_object('status', c.status) || v_head; end if;

  if p_mode <> 'all' then v_scope := v_scope || ':' || p_mode; end if;
  if c.status = 'released' then
    if r.state <> 'projected' then return jsonb_build_object('status', 'unavailable') || v_head; end if;
    select * into v_res from public.scoreboard_results where competition_id = r.competition_id and scope = v_scope and user_id = v_user;
    return jsonb_build_object('status', 'ok') || v_head || jsonb_build_object('suppressed', true, 'podium', '[]'::jsonb,
      'rows', '[]'::jsonb, 'next', null, 'own', jsonb_build_object('name', public.social_name(v_user), 'look', public.social_look(v_user), 'points', coalesce(v_res.points, 0),
      'qualified', coalesce(v_res.points, 0) >= 10, 'neededCells', greatest(0, 10 - coalesce(v_res.points, 0)),
      'published', coalesce(v_res.published, false), 'rank', v_res.rank,
      'place', case when v_res.rank is null then v_res.place end, 'private', v_res.rank is null and v_res.place is not null,
      'gap', null));
  end if;

  -- Active rounds read live evidence; rounds in review read the frozen projection. Both rank the same way.
  if c.status = 'active' then
    if public.scoreboard_unmapped(r.competition_id) > 0 then return jsonb_build_object('status', 'unavailable') || v_head; end if;
  elsif r.state <> 'projected' then
    return jsonb_build_object('status', 'unavailable') || v_head;
  end if;
  create temporary table if not exists pg_temp.sb_scores (user_id uuid, points integer, attained_at timestamptz, attained_seq bigint) on commit drop;
  truncate pg_temp.sb_scores;
  if c.status = 'active' then
    insert into pg_temp.sb_scores select s.user_id, s.points, s.attained_at, s.attained_seq
      from public.scoreboard_live_scores(r.competition_id) s where s.scope = v_scope;
  else
    insert into pg_temp.sb_scores select s.user_id, s.points, s.attained_at, s.attained_seq
      from public.scoreboard_scores s where s.competition_id = r.competition_id and s.scope = v_scope
        and not exists (select 1 from public.competition_disqualifications d where d.competition_id = r.competition_id
                        and d.kind = 'user' and d.user_id = s.user_id and not d.after_release);
  end if;
  create temporary table if not exists pg_temp.sb_pub (user_id uuid, points integer, attained_at timestamptz, attained_seq bigint, rank integer) on commit drop;
  truncate pg_temp.sb_pub;
  insert into pg_temp.sb_pub
    select s.user_id, s.points, s.attained_at, s.attained_seq,
           row_number() over (order by s.points desc, s.attained_at, s.attained_seq)::integer
    from pg_temp.sb_scores s
    join public.scoreboard_visibility v on v.user_id = s.user_id and (case when v_local then v.local else v.national end)
    where s.points >= 10;
  select count(*) into v_n from pg_temp.sb_pub;
  v_suppressed := v_n < 5;
  select * into v_own from pg_temp.sb_scores where user_id = v_user;
  v_points := coalesce(v_own.points, 0);

  if p_cursor is not null then
    if p_cursor !~ '^[0-9]{1,6}\.[0-9a-f]{64}$' then return jsonb_build_object('status', 'invalid'); end if;
    v_offset := split_part(p_cursor, '.', 1)::integer;
    if split_part(p_cursor, '.', 2) <> public.scoreboard_cursor_sig(v_user, r.competition_id, v_scope, v_offset, r.projection_revision) then
      return jsonb_build_object('status', 'stale') || v_head;
    end if;
  end if;

  if not v_suppressed then
    select rank into v_rank from pg_temp.sb_pub where user_id = v_user;
    if v_rank is null and v_points >= 10 then
      select count(*) + 1 into v_place from pg_temp.sb_pub p
        where p.points > v_points or (p.points = v_points and (p.attained_at, p.attained_seq) < (v_own.attained_at, v_own.attained_seq));
    end if;
    if coalesce(v_rank, v_place) > 1 then
      select * into v_ahead from pg_temp.sb_pub where rank = coalesce(v_rank, v_place) - 1;
      v_gap := v_ahead.points - v_points + 1;
    end if;
    select coalesce(jsonb_agg(public.scoreboard_row(p.rank, p.user_id, p.points, v_user) order by p.rank), '[]'::jsonb) into v_podium
      from pg_temp.sb_pub p where p.rank <= 3;
    select coalesce(jsonb_agg(public.scoreboard_row(p.rank, p.user_id, p.points, v_user) order by p.rank), '[]'::jsonb) into v_rows
      from (select * from pg_temp.sb_pub order by rank offset v_offset limit p_limit) p;
  end if;
  return jsonb_build_object('status', 'ok') || v_head || jsonb_build_object(
    'suppressed', v_suppressed, 'total', case when v_suppressed then null else v_n end,
    'podium', v_podium, 'rows', v_rows,
    'next', case when not v_suppressed and v_offset + p_limit < v_n then (v_offset + p_limit)::text || '.'
      || public.scoreboard_cursor_sig(v_user, r.competition_id, v_scope, v_offset + p_limit, r.projection_revision) end,
    'own', jsonb_build_object('name', public.social_name(v_user), 'look', public.social_look(v_user), 'points', v_points, 'qualified', v_points >= 10, 'neededCells', greatest(0, 10 - v_points),
      'published', v_rank is not null, 'rank', v_rank, 'place', v_place, 'private', v_place is not null, 'gap', v_gap));
end;
$$;

revoke all on function public.scoreboard_view(uuid,text,text,integer,text) from public,anon,authenticated,service_role;
grant execute on function public.scoreboard_view(uuid,text,text,integer,text) to authenticated;

-- Return only the authenticated player's own current result for a scope this receipt actually scored.
create function public.scoreboard_outcome(p_expedition uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := public.social_user(); k uuid; region text; board jsonb;
begin
  with evidence as (
    select t.id, t.season_id, t.at from public.capture_transfers t where t.to_owner=u and t.expedition_id=p_expedition
    union all
    select w.id, w.season_id, w.at from public.capture_renewals w where w.owner_id=u and w.expedition_id=p_expedition
  )
  select c.id,f.code into k,region
  from evidence e join public.competitions c on c.season_id=e.season_id and e.at>=c.starts_at and e.at<c.ends_at
  join public.scoreboard_rounds r on r.competition_id=c.id
  join lateral public.scoreboard_first_claims(c.id) f on f.seq=e.id and f.user_id=u
  where f.code is not null and c.status in ('active','final','released')
  -- Official rounds are contiguous. Overlapping test windows must resolve to the latest
  -- eligible start before comparing municipalities, never to an arbitrary frozen round.
  group by c.id,f.code order by c.starts_at desc,c.round desc,count(*) desc,f.code,c.id limit 1;
  if k is null then return jsonb_build_object('status','none'); end if;
  board := public.scoreboard_view(k,region);
  return board - array['podium','rows','next','total'];
end;
$$;
revoke all on function public.scoreboard_outcome(uuid) from public, anon, authenticated, service_role;
grant execute on function public.scoreboard_outcome(uuid) to authenticated;

-- Permit the D31 calendar without touching any existing row or changing the D27 launcher.
alter table public.seasons drop constraint seasons_check2,
  add constraint seasons_calendar check (kind = 'beta' or (
    first_round_at is not null and first_round_at >= starts_at and (
      (rounds between 1 and 26 and round_seconds=604800 and ends_at=first_round_at + rounds * interval '7 days')
      or (rounds=8 and round_seconds=1209600 and ends_at is not null
        and first_round_at=date_trunc('week',first_round_at at time zone 'UTC') at time zone 'UTC'
        and ends_at=first_round_at + interval '2688 hours'))));

-- No league exists until a service-provisioned seed is committed before the start.
create table public.league_rounds (
  competition_id uuid primary key references public.scoreboard_rounds on delete cascade,
  seed uuid not null default gen_random_uuid(),
  locked_at timestamptz,
  settled_at timestamptz
);
create table public.league_choices (
  id bigint generated always as identity primary key,
  player uuid not null references auth.users on delete cascade,
  enabled boolean not null,
  recorded_at timestamptz not null default clock_timestamp()
);
create index league_choice_history on public.league_choices(player, recorded_at desc, id desc);
create table public.league_seats (
  competition_id uuid not null references public.league_rounds on delete cascade,
  player uuid references auth.users on delete cascade,
  guild uuid references public.guilds on delete cascade,
  tier integer not null check (tier between 1 and 7),
  pool integer not null check (pool>0),
  check (num_nonnulls(player,guild)=1),
  unique (competition_id,player), unique (competition_id,guild),
  -- Only the service settlement transaction writes these fields.
  points integer, place integer, settled_tier integer check (settled_tier between 1 and 7),
  next_tier integer check (next_tier between 1 and 7)
);
alter table public.league_rounds enable row level security;
alter table public.league_choices enable row level security;
alter table public.league_seats enable row level security;
revoke all on public.league_rounds, public.league_choices, public.league_seats from public, anon, authenticated;

create function public.league_enroll(p_enabled boolean, p_revision bigint) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=public.social_user(); last_choice public.league_choices%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended('league-choices',0));
  select * into last_choice from public.league_choices where player=u order by id desc limit 1;
  if p_enabled is null or (coalesce(last_choice.id,0) is distinct from p_revision
     and last_choice.enabled is distinct from p_enabled) then return jsonb_build_object('status','stale'); end if;
  if coalesce(last_choice.enabled,false) <> p_enabled then
    insert into public.league_choices(player,enabled) values(u,p_enabled) returning * into last_choice;
  end if;
  return jsonb_build_object('status','ok','enabled',p_enabled,'revision',coalesce(last_choice.id,0));
end;
$$;

create function public.league_lock(p_round uuid) returns text
language plpgsql security definer set search_path='' as $$
declare r public.league_rounds%rowtype; c public.competitions%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended('league-choices',0));
  select * into r from public.league_rounds where competition_id=p_round for update;
  if not found then return 'missing'; end if;
  if r.locked_at is not null then return 'locked'; end if;
  select * into c from public.competitions where id=p_round;
  if c.status not in ('active','final') or c.starts_at>clock_timestamp() or exists (
    select 1 from public.league_rounds l join public.competitions k on k.id=l.competition_id
    where k.starts_at<c.starts_at and k.status<>'cancelled' and l.settled_at is null
  ) then return 'pending'; end if;
  with choices as (
    select distinct on (player) player,enabled from public.league_choices where recorded_at<c.starts_at
    order by player,recorded_at desc,id desc
  ), entrants as (
    select player, null::uuid guild from choices
    join public.account_classes a on a.user_id=player and a.class='player' where enabled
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

-- Deduplicate across all roster members before selecting the top fifteen. Return no raw cells to the app.
create function public.league_contributions(p_round uuid)
returns table(guild uuid, player uuid, points integer, renewals integer, counted boolean, attained timestamptz, seq bigint)
language sql stable set search_path='' as $$
  with firsts as (
    select distinct on (m.guild_id,f.cell) m.guild_id,f.user_id,f.cell,f.at,f.seq
    from public.scoreboard_first_claims(p_round) f
    join public.competition_roster_members m on m.user_id=f.user_id and m.competition_id=p_round
    where f.mapped and not f.outside and not exists (
      select 1 from public.competition_disqualifications d where d.competition_id=p_round
      and not d.after_release and (d.user_id=f.user_id or d.guild_id=m.guild_id))
    order by m.guild_id,f.cell,f.at,f.seq
  ), totals as (
    select f.guild_id,f.user_id,count(*)::int pts,count(w.id)::int refreshed,max(f.at) last_at,
      (array_agg(f.seq order by f.at desc,f.seq desc))[1] last_seq
    from firsts f left join public.capture_renewals w on w.id=f.seq group by f.guild_id,f.user_id
  )
  select guild_id,user_id,pts,refreshed,row_number() over(partition by guild_id order by pts desc,last_at,last_seq)<=15,
    last_at,last_seq from totals;
$$;

create function public.league_positions(p_round uuid)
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
      when n=1 and a.guild is not null then null
      when n=1 then case when a.score>=(array[25,50,100,200,1000,1500])[a.tier] then a.tier+1 else a.tier end
      when pos<=greatest(1,(n+2)/5) then least(7,a.tier+1)
      when pos>n-greatest(1,(n+2)/5) then greatest(1,a.tier-1)
      else a.tier end
  from ranked a;
$$;

create function public.league_settle(p_round uuid) returns text
language plpgsql security definer set search_path='' as $$
declare r public.league_rounds%rowtype; ordinal integer;
begin
  select * into r from public.league_rounds where competition_id=p_round for update;
  if r.settled_at is not null then return 'settled'; end if;
  select s.season_round into ordinal from public.scoreboard_rounds s join public.competitions c on c.id=s.competition_id
    where c.id=p_round and c.status='released' and s.results_at is not null;
  if ordinal is null or r.locked_at is null then return 'pending'; end if;
  if exists(select 1 from public.league_positions(p_round) where destination is null) then return 'policy_pending'; end if;
  update public.league_seats s set points=p.points,place=p.place,settled_tier=p.destination,
    next_tier=case when ordinal=8 then greatest(1,p.destination-2) else p.destination end
    from public.league_positions(p_round) p where s.competition_id=p_round and (s.player=p.player or s.guild=p.guild);
  update public.league_rounds set settled_at=clock_timestamp() where competition_id=p_round;
  return 'settled';
end;
$$;

create function public.league_view(p_guild boolean default false,p_competition uuid default null)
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
    'phase',c.status,'enabled',coalesce(choice.enabled,false),'revision',coalesce(choice.id,0));
  if r.locked_at is null or (c.status='released' and r.settled_at is null) then
    return header||jsonb_build_object('status','pending'); end if;
  select s.* into seat from public.league_seats s where s.competition_id=c.id and
    (case when p_guild then s.guild=public.guild_of(u) and exists(select 1 from public.competition_roster_members m
      where m.competition_id=c.id and m.user_id=u and m.guild_id=s.guild) else s.player=u end);
  if not found then return header||jsonb_build_object('status',case when p_guild and public.guild_of(u) is null then 'no_guild' else 'unseated' end); end if;
  if c.status='released' then
    return header||jsonb_build_object('status','released','tier',seat.tier,'place',seat.place,'points',seat.points,
      'settledTier',seat.settled_tier,'nextTier',seat.next_tier,'name',case when p_guild then (select name from public.guilds where id=seat.guild) else public.social_name(u) end);
  end if;
  if public.scoreboard_unmapped(c.id)>0 then return header||jsonb_build_object('status','pending'); end if;
  with peers as (
    select p.*,coalesce(p.player=u or p.guild=seat.guild,false) mine,
      (p.guild is not null or p.player=u or (v.national and not public.social_blocked(u,p.player)
        and coalesce((select enabled from public.league_choices where player=p.player order by id desc limit 1),false))) visible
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
revoke all on function public.league_positions(uuid),public.league_contributions(uuid),public.league_lock(uuid),
  public.league_settle(uuid),public.league_view(boolean,uuid),public.league_enroll(boolean,bigint) from public,anon,authenticated,service_role;
grant execute on function public.league_lock(uuid),public.league_settle(uuid) to service_role;
grant execute on function public.league_view(boolean,uuid),public.league_enroll(boolean,bigint) to authenticated;

-- No retroactive seed or mutable shuffle. Synthetic time is confined to disposable test controls.
create function public.league_seed_guard() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_op='UPDATE' and (old.seed,old.competition_id) is distinct from (new.seed,new.competition_id) then
    raise exception 'league seed is immutable';
  end if;
  if tg_op='INSERT' and not exists(select 1 from public.competition_settings where key='test_controls' and value='on')
    and not exists(select 1 from public.competitions where id=new.competition_id and status='scheduled' and starts_at>clock_timestamp()) then
    raise exception 'league must be scheduled before round start';
  end if;
  return new;
end;
$$;
create trigger league_seed_guard before insert or update on public.league_rounds
  for each row execute function public.league_seed_guard();
revoke all on function public.league_seed_guard() from public, anon, authenticated;
