-- Players pick what stands on their shelf (design/places/profile 29 to 34, approved by Ismar on 24 December 2026, change
-- 0056): crests, emblems, patches, achievements and the league badges of finished seasons, in four spots.
--
--  * Only earned things, each once. A spot may stay empty. Until a player chooses, the shelf shows their emblems and
--    crest in the order they were earned, as before.
--  * An achievement, a patch or a league badge reaches others only while its owner has it on the shelf. Keys only: no
--    date, no count and nothing that was earned but not picked.
--  * `shelf` keeps its meaning for older apps: the emblems and the crest among what is shown. `shelfSpots` is the shelf
--    itself, four entries with null for an empty spot.
-- Rollback: set `player_profile` and `progression_view` back, then drop the functions and the table. Nothing else changes.

create table public.shelf_choices (
  user_id uuid primary key references auth.users(id) on delete cascade,
  spots text[] not null check (array_ndims(spots) = 1 and cardinality(spots) = 4),
  updated_at timestamptz not null default now()
);
alter table public.shelf_choices enable row level security;
revoke all on public.shelf_choices from public, anon, authenticated;

-- The highest league a player reached in each finished official season, from reviewed results only. A season counts once
-- all of its results are out, and only for someone who took a place in at least one of its rounds: a seat alone is nothing
-- anyone earned. The league they played in counts as well as the one a result sent them to, so whoever starts a season in
-- Gold and drops at once still reached Gold.
create function public.league_badges(p_user uuid) returns table(season integer, tier integer)
language sql stable set search_path = '' as $$
  select z.number, max(greatest(s.tier, s.settled_tier))
  from public.league_seats s
  join public.competitions c on c.id = s.competition_id
  join public.seasons z on z.id = c.season_id
  where s.player = p_user and s.settled_tier is not null and z.kind = 'official' and z.status = 'ended'
    and not exists (select 1 from public.competitions k left join public.league_rounds l on l.competition_id = k.id
      where k.season_id = z.id and k.status <> 'cancelled'
        and (k.status <> 'released' or (l.competition_id is not null and l.settled_at is null)))
  group by z.number
  having bool_or(s.place is not null);
$$;

-- Everything a player may put on the shelf, in the order the app offers it: emblems and the crest as they were earned,
-- patches, league badges from the latest season back, achievements from the latest back.
create function public.shelf_earned(p_user uuid) returns table(key text, place bigint)
language sql stable set search_path = '' as $$
  select e.key, row_number() over (order by e.part, e.nth, e.key)
  from (
    select g.key, case g.kind when 'patch' then 2 else 1 end as part, g.seq as nth
      from public.reward_grants g where g.user_id = p_user and g.kind in ('emblem', 'crest', 'patch')
    union all
    select 'league:' || b.season || ':' || b.tier, 3, -b.season from public.league_badges(p_user) b
    union all
    select 'achievement:' || a.achievement_id, 4, -a.unlocked_at from public.achievements a where a.user_id = p_user
  ) e
  where public.progression_active();
$$;

-- The shelf as its owner and every visitor see it: always four entries. A saved thing that is no longer earned (a
-- corrected result) leaves its spot empty.
create function public.shelf_spots(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  with earned as materialized (select e.key, e.place from public.shelf_earned(p_user) e),
  shown as (
    select n.i, coalesce(
      case when c.user_id is not null then (select e.key from earned e where e.key = c.spots[n.i]) end,
      case when c.user_id is null then (select e.key from earned e where e.place = n.i and e.key !~ '^(patch|league|achievement):') end) as key
    from generate_series(1, 4) n(i) left join public.shelf_choices c on c.user_id = p_user
  )
  select jsonb_agg(s.key order by s.i) from shown s;
$$;

create or replace function public.honor_shelf(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(s.key order by s.i), '[]'::jsonb)
  from jsonb_array_elements_text(public.shelf_spots(p_user)) with ordinality s(key, i)
  where s.key is not null and s.key !~ '^(patch|league|achievement):';
$$;

-- Replaces the whole shelf, or nothing: one thing that is unknown, not earned or there twice refuses all of it.
create function public.shelf_set(p_spots text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.economy_lock_user();
begin
  if not public.progression_active() then return jsonb_build_object('status', 'inactive'); end if;
  if p_spots is null or array_ndims(p_spots) is distinct from 1 or cardinality(p_spots) <> 4 or array_lower(p_spots, 1) <> 1
     or (select count(k) <> count(distinct k) from unnest(p_spots) k) then
    return jsonb_build_object('status', 'invalid');
  end if;
  if exists (select 1 from unnest(p_spots) k where k is not null and not exists
      (select 1 from public.shelf_earned(v_user) e where e.key = k)) then
    return jsonb_build_object('status', 'not_owned');
  end if;
  if not exists (select 1 from public.shelf_choices c where c.user_id = v_user and c.spots = p_spots) then
    if not public.social_take(v_user, 'shelf', 30, interval '1 hour') then raise exception 'rate_limited'; end if;
    insert into public.shelf_choices as c (user_id, spots) values (v_user, p_spots)
      on conflict (user_id) do update set spots = excluded.spots, updated_at = now();
  end if;
  return jsonb_build_object('status', 'ok', 'spots', public.shelf_spots(v_user));
end;
$$;

-- In place, as in 202612290001: each text must match exactly once or the migration stops without changing anything.
-- "or replace", because 202701020001 leaves its helper behind when one session applies both.
create or replace function pg_temp.patch(p_name text, p_old text, p_new text) returns void
language plpgsql as $$
declare v_oid oid; v_def text;
begin
  select p.oid into strict v_oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_name;
  v_def := pg_get_functiondef(v_oid);
  if (length(v_def) - length(replace(v_def, p_old, ''))) / length(p_old) <> 1 then
    raise exception 'shelf: % does not contain the expected text exactly once: %', p_name, p_old;
  end if;
  execute replace(v_def, p_old, p_new);
end;
$$;
select pg_temp.patch('player_profile', $$    'shelf', public.honor_shelf(v_target),$$,
  $$    'shelf', public.honor_shelf(v_target),
    'shelfSpots', public.shelf_spots(v_target),$$);
select pg_temp.patch('progression_view', $$    'shelf', public.honor_shelf(v_user),$$,
  $$    'shelf', public.honor_shelf(v_user),
    'shelfSpots', public.shelf_spots(v_user),
    -- What the player can pick from. Only they ever see this list.
    'shelfEarned', (select coalesce(jsonb_agg(e.key order by e.place), '[]'::jsonb) from public.shelf_earned(v_user) e),$$);
drop function pg_temp.patch(text, text, text);

revoke all on function public.league_badges(uuid), public.shelf_earned(uuid), public.shelf_spots(uuid), public.honor_shelf(uuid)
  from public, anon, authenticated;
revoke all on function public.shelf_set(text[]) from public, anon, service_role;
grant execute on function public.shelf_set(text[]) to authenticated;
