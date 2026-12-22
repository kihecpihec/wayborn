-- Pet trips and growth (PET_CAPTURE and PET_GROWTH, change 0050, approved by Ismar on 22 December 2026).
--
-- A capture is now a 30-minute trip. The unicorn stays where it was sent, the player walks on, and the places become
-- the player's when the trip ends. Walkers win: a place somebody took after the trip was sent stays with them. The
-- confirmed distance of adventures with the equipped pet widens its reach from 20 to 30 m.
--
-- Older apps: `pet_view.capture` is null from here on, so an app that only knows instant captures shows no capture
-- button. Its ground, ranks and receipts stay. Inbox filters it already sends never return the new kind.
-- Before applying, deploy the `pets` function that serves /pets/trip. After applying, schedule pet_trips_tick()
-- (supabase/operations/pet-trips.sql). Without the schedule a trip ends when its player next opens the app.
-- Rollback: stop trips with `update pet_config set capture_activated_at = null`. Trips already out still come back.

-- Trips ----------------------------------------------------------------------------------------------

-- One row per trip. The place it was sent from is never stored: only the places it was sent for.
create table public.pet_trip (
  user_id uuid not null references auth.users(id) on delete cascade,
  key uuid not null,
  -- Stands in for the adventure id on territory, in transfers and in the previous owner's alert.
  id uuid not null unique default gen_random_uuid(),
  pet_id text not null references public.pet_definition(id),
  rules_version text not null,
  reach_m integer not null check (reach_m between 20 and 30),
  cells text[] not null check (cardinality(cells) between 1 and 12),
  -- The UTC day it counts for.
  day date not null,
  sent_at bigint not null,
  due_at bigint not null check (due_at > sent_at),
  settled_at bigint,
  receipt jsonb,
  seen_at bigint,
  primary key (user_id, key),
  check ((settled_at is null) = (receipt is null)),
  check (seen_at is null or settled_at is not null)
);
create unique index pet_trip_one_away on public.pet_trip (user_id) where settled_at is null;
create index pet_trip_due on public.pet_trip (due_at) where settled_at is null;
create index pet_trip_unseen on public.pet_trip (user_id, settled_at) where settled_at is not null and seen_at is null;

-- Growth ---------------------------------------------------------------------------------------------

-- What each confirmed adventure added, once, and the running total per pet.
create table public.pet_bond_walk (
  user_id uuid not null references auth.users(id) on delete cascade,
  expedition_id uuid not null,
  pet_id text not null references public.pet_definition(id),
  metres double precision not null check (metres >= 0),
  primary key (user_id, expedition_id)
);
create table public.pet_bond (
  user_id uuid not null references auth.users(id) on delete cascade,
  pet_id text not null references public.pet_definition(id),
  metres double precision not null default 0 check (metres >= 0),
  -- The widest reach the player has been shown.
  seen_reach_m integer not null default 20,
  primary key (user_id, pet_id)
);
-- Growth counts from here on, never backwards.
alter table public.pet_config add column growth_from bigint not null default public.economy_now_ms();

alter table public.pet_trip enable row level security;
alter table public.pet_bond_walk enable row level security;
alter table public.pet_bond enable row level security;
revoke all on public.pet_trip, public.pet_bond_walk, public.pet_bond from public, anon, authenticated;

-- One metre more after 5, 10, 20, 30, 40, 50, 65, 80, 95 and 105 further kilometres: 500 km in all.
create function public.pet_growth(p_metres double precision) returns jsonb
language sql immutable set search_path = '' as $$
  with s as (select array[0, 5000, 15000, 35000, 65000, 105000, 155000, 220000, 300000, 395000, 500000] as at),
  r as (select s.at, (select count(*)::integer from unnest(s.at) x(m) where x.m <= coalesce(p_metres, 0)) as n from s)
  select jsonb_build_object('metres', floor(coalesce(p_metres, 0)), 'reachM', 19 + r.n, 'fromMetres', r.at[r.n],
    'nextMetres', r.at[r.n + 1], 'maxReachM', 30) from r;
$$;
create function public.pet_reach(p_user uuid, p_pet text) returns integer
language sql stable set search_path = '' as $$
  select (public.pet_growth((select b.metres from public.pet_bond b where b.user_id = p_user and b.pet_id = p_pet)) ->> 'reachM')::integer;
$$;

-- A trigger, like progression_expedition: whoever writes an accepted adventure or corrects its result settles growth in
-- the same transaction. The pet that is with the player when the server confirms the adventure gets the distance.
create function public.pet_bond_on_expedition() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_pet text; v_metres double precision; v_before double precision;
begin
  v_metres := greatest(0, coalesce((new.result ->> 'distanceM')::double precision, 0)) / case new.mode when 'cycle' then 3 else 1 end;
  if tg_op = 'UPDATE' then
    select pet_id, metres into v_pet, v_before from public.pet_bond_walk
      where user_id = new.user_id and expedition_id = new.id for update;
    if not found or v_before = v_metres then return null; end if;
    update public.pet_bond_walk set metres = v_metres where user_id = new.user_id and expedition_id = new.id;
    update public.pet_bond set metres = greatest(0, metres - v_before + v_metres) where user_id = new.user_id and pet_id = v_pet;
    return null;
  end if;
  v_pet := public.pet_equipped(new.user_id);
  if v_pet is null or v_metres = 0 or not public.pet_capture_active()
     or new.finished_at < (select growth_from from public.pet_config) then return null; end if;
  insert into public.pet_bond_walk(user_id, expedition_id, pet_id, metres)
    values (new.user_id, new.id, v_pet, v_metres) on conflict do nothing;
  if found then
    insert into public.pet_bond as b (user_id, pet_id, metres) values (new.user_id, v_pet, v_metres)
      on conflict (user_id, pet_id) do update set metres = b.metres + excluded.metres;
  end if;
  return null;
end;
$$;
create trigger pet_bond_expedition after insert or update of result on public.expeditions
  for each row execute function public.pet_bond_on_expedition();

-- State ----------------------------------------------------------------------------------------------

-- Everything the phone shows about trips. `away` and `back` name only the player's own places.
create function public.pet_trip_state(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('rules', 'pet-trip-v1', 'lastsMs', 1800000, 'maxAccuracyM', 10, 'maxAgeMs', 10000,
    'limit', p.free, 'left', greatest(0, p.free - coalesce((select d.free_used from public.pet_use_day d
      where d.user_id = p_user and d.day = t.today), 0)),
    'resetsAt', floor(extract(epoch from (t.today + 1)::timestamp at time zone 'UTC') * 1000),
    'reachM', public.pet_reach(p_user, (select l.pet_id from public.pet_loadout l where l.user_id = p_user)),
    'away', (select jsonb_build_object('id', a.id, 'pet', a.pet_id, 'sentAt', a.sent_at, 'dueAt', a.due_at,
        'reachM', a.reach_m, 'cells', to_jsonb(a.cells))
      from public.pet_trip a where a.user_id = p_user and a.settled_at is null),
    'back', (select a.receipt from public.pet_trip a where a.user_id = p_user and a.settled_at is not null and a.seen_at is null
      order by a.settled_at desc limit 1))
  from (select (now() at time zone 'UTC')::date as today) t
  cross join lateral (select free from public.pet_use_policy where effective_day <= t.today order by effective_day desc limit 1) p;
$$;

-- Sending --------------------------------------------------------------------------------------------

-- The reach the `pets` function must use for this player.
create function public.pet_trip_reach(p_user uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select public.pet_reach(p_user, (select pet_id from public.pet_loadout where user_id = p_user));
$$;

-- One confirmed send, called only by the `pets` Edge function, which turned the position into places and judged the
-- fix. `p_refuse` carries that verdict, so a retry of a trip that already left still finds it first. The trip and the
-- day's count commit together, and every other answer changes nothing.
create function public.pet_trip_send(p_user uuid, p_key uuid, p_pet text, p_reach integer, p_cells text[], p_refuse text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c_rules constant text := 'pet-trip-v1';
  c_lasts constant bigint := 1800000;
  v_state jsonb;
  v_now bigint;
  v_guild uuid;
  v_targets text[];
  v_today date := (now() at time zone 'UTC')::date;
begin
  if p_user is null or p_key is null then raise exception 'invalid_payload'; end if;
  -- Before the player's lock: settling takes the territory first.
  perform public.pet_trip_settle(p_user);
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 1));
  if exists (select 1 from public.pet_trip where user_id = p_user and key = p_key) then
    return jsonb_build_object('status', 'ok', 'replayed', true, 'trip', public.pet_trip_state(p_user));
  end if;

  if not public.pet_capture_active() then return jsonb_build_object('status', 'inactive'); end if;
  if not public.social_take(p_user, 'pet_trip', 30, interval '1 minute') then raise exception 'rate_limited'; end if;
  v_state := public.pet_trip_state(p_user);
  if v_state -> 'away' <> 'null'::jsonb then return jsonb_build_object('status', 'away', 'trip', v_state); end if;
  if p_refuse is not null then
    if p_refuse not in ('weak_fix', 'stale_fix') then raise exception 'invalid_payload'; end if;
    return jsonb_build_object('status', p_refuse);
  end if;
  if p_pet is null or public.pet_equipped(p_user) is distinct from p_pet then return jsonb_build_object('status', 'not_equipped'); end if;
  -- Territory always shows a display name (D15), so nobody holds ground without one.
  if public.social_name(p_user) is null then return jsonb_build_object('status', 'no_username'); end if;
  if p_reach is null or p_reach not between 20 and public.pet_reach(p_user, p_pet)
     or p_cells is null or cardinality(p_cells) not between 1 and 12
     or exists (select 1 from unnest(p_cells) c(cell) where c.cell is null or c.cell !~ '^8b[0-9a-f]{13}$') then
    raise exception 'invalid_payload';
  end if;
  if (v_state ->> 'left')::integer < 1 then return jsonb_build_object('status', 'limit', 'trip', v_state); end if;

  -- Own ground and ground a guild mate holds are no reason to go.
  v_guild := public.guild_of(p_user);
  select coalesce(array_agg(c.cell order by c.cell), '{}'::text[]) into v_targets
    from (select distinct unnest(p_cells) as cell) c left join public.territory t on t.cell = c.cell
    where t.cell is null or (t.owner_id <> p_user and (v_guild is null or public.guild_of(t.owner_id) is distinct from v_guild));
  if cardinality(v_targets) = 0 then return jsonb_build_object('status', 'nothing', 'trip', v_state); end if;

  v_now := public.economy_now_ms();
  insert into public.pet_trip(user_id, key, pet_id, rules_version, reach_m, cells, day, sent_at, due_at)
    values (p_user, p_key, p_pet, c_rules, p_reach, v_targets, v_today, v_now, v_now + c_lasts);
  insert into public.pet_use_day as d (user_id, day, free_used) values (p_user, v_today, 1)
    on conflict (user_id, day) do update set free_used = d.free_used + 1;
  return jsonb_build_object('status', 'ok', 'replayed', false, 'trip', public.pet_trip_state(p_user));
end;
$$;

-- Coming back ----------------------------------------------------------------------------------------

-- Ends one player's trip if its time is over. Locks territory, then player, in the finalizer's order, so never call it
-- while holding a player's lock.
-- The claim is as old as the send. Any loop closed after it therefore wins, even one that is uploaded later, while the
-- places themselves count from now, in the round that is running.
create function public.pet_trip_settle(p_user uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  t public.pet_trip%rowtype;
  v_instant timestamptz;
  v_now bigint;
  v_guild uuid;
  v_taken text[];
  v_rivals jsonb;
  v_faster jsonb;
  v_cursor bigint;
  v_receipt jsonb;
begin
  if not exists (select 1 from public.pet_trip where user_id = p_user and settled_at is null and due_at <= public.economy_now_ms()) then
    return false;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('wayborn-territory', 2));
  v_instant := clock_timestamp();
  -- Close a season or round whose end the scheduler has not reached yet, as the finalizer does.
  if exists (select from public.seasons where status = 'active' and ends_at <= v_instant)
     or exists (select from public.competitions where status = 'active' and ends_at <= v_instant) then
    perform public.competition_advance(v_instant, null);
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 1));
  v_now := floor(extract(epoch from v_instant) * 1000)::bigint;
  select * into t from public.pet_trip where user_id = p_user and settled_at is null and due_at <= v_now for update;
  if not found then return false; end if;

  v_guild := public.guild_of(p_user);
  select coalesce(array_agg(c.cell order by c.cell), '{}'::text[]) into v_taken
    from unnest(t.cells) c(cell) left join public.territory g on g.cell = c.cell
    where g.cell is null or (g.owner_id <> p_user and g.captured_at < t.sent_at
      and (v_guild is null or public.guild_of(g.owner_id) is distinct from v_guild)
      -- Another pet that came back meanwhile was faster too, although its claim is as old as its own send.
      and not public.pet_back_since(g.origin, g.expedition_id, t.sent_at));
  select coalesce(jsonb_agg(jsonb_build_object('name', r.name, 'cells', r.cells) order by r.cells desc, r.name), '[]'::jsonb)
    into v_rivals from (select f.display_name as name, count(*) as cells
      from public.territory g join public.profiles f on f.id = g.owner_id
      where g.cell = any (v_taken) and f.display_name is not null group by f.display_name) r;
  -- Who has the other places now. A name is given only where the player sees owners: on revealed ground.
  select coalesce(jsonb_agg(jsonb_build_object('by', r.by, 'name', r.name, 'cells', r.cells) order by r.cells desc, r.by, r.name), '[]'::jsonb)
    into v_faster from (
      select x.by, x.name, count(*) as cells from (
        select w.by, case when w.by in ('player', 'pet') and not public.social_blocked(p_user, w.owner_id)
            and (exists (select 1 from public.discoveries d where d.user_id = p_user and d.cell = w.cell)
              or exists (select 1 from public.capture_reveals v where v.user_id = p_user and v.cell = w.cell))
          then public.social_name(w.owner_id) end as name
        from (select g.cell, g.owner_id, case when g.owner_id = p_user then 'you'
                  when v_guild is not null and public.guild_of(g.owner_id) = v_guild then 'guild'
                  when g.origin = 'pet' then 'pet' else 'player' end as by
                from public.territory g where g.cell = any (t.cells) and not g.cell = any (v_taken)) w) x
      group by x.by, x.name) r;

  v_receipt := jsonb_build_object('id', t.id, 'rules', t.rules_version, 'pet', t.pet_id, 'sentAt', t.sent_at, 'at', v_now,
    'cells', to_jsonb(v_taken), 'asked', to_jsonb(t.cells), 'fromRivals', v_rivals, 'faster', v_faster, 'returned', false);
  if cardinality(v_taken) > 0 then
    perform set_config('wayborn.capture_instant', v_instant::text, true);
    perform set_config('wayborn.capture_origin', 'pet', true);
    insert into public.territory as g (cell, owner_id, captured_at, expedition_id)
      select c.cell, p_user, t.sent_at, t.id from unnest(v_taken) c(cell) order by c.cell
      on conflict (cell) do update
        set owner_id = excluded.owner_id, captured_at = excluded.captured_at, expedition_id = excluded.expedition_id;
    perform set_config('wayborn.capture_origin', '', true);
    perform set_config('wayborn.capture_instant', '', true);
    -- Revealed for good (D15 rule 8), never a discovery.
    insert into public.capture_reveals(user_id, cell) select p_user, c.cell from unnest(v_taken) c(cell) on conflict do nothing;
    insert into public.progress(user_id) values (p_user) on conflict do nothing;
    update public.progress set cursor = cursor + 1 where user_id = p_user returning cursor into v_cursor;
    insert into public.pet_use(user_id, key, id, day, ordinal, pet_id, effect, rules_version, cursor, cells, receipt, used_at)
      select p_user, t.key, t.id, t.day, 1 + coalesce(max(u.ordinal), 0), t.pet_id, 'capture', t.rules_version, v_cursor, v_taken, v_receipt, v_now
      from public.pet_use u where u.user_id = p_user and u.day = t.day;
  else
    -- Nothing to bring home: the trip is given back to the day it was sent on. Yesterday's is no use today.
    update public.pet_use_day set free_used = greatest(0, free_used - 1) where user_id = p_user and day = t.day;
    v_receipt := v_receipt || jsonb_build_object('returned', t.day = (v_instant at time zone 'UTC')::date);
  end if;
  update public.pet_trip set settled_at = v_now, receipt = v_receipt where user_id = p_user and key = t.key;
  -- No place, no position, not even the ground's area: only how many.
  insert into public.inbox_events(user_id, kind, dedupe_key, payload)
    values (p_user, 'pet_back', 'pet:' || t.id, jsonb_build_object('count', cardinality(v_taken)))
    on conflict do nothing;
  return true;
end;
$$;

-- Whether ground of this origin was brought home by a trip that ended at or after an instant.
create function public.pet_back_since(p_origin text, p_trip uuid, p_since bigint) returns boolean
language sql stable set search_path = '' as $$
  select p_origin = 'pet' and exists (select 1 from public.pet_trip a where a.id = p_trip and a.settled_at >= p_since);
$$;

-- Every minute. A trip that fails to settle stays out and is tried again; it never holds up the others.
create function public.pet_trips_tick(p_limit integer default 200) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r record; v_back integer := 0; v_failed integer := 0;
begin
  for r in select a.user_id from public.pet_trip a where a.settled_at is null and a.due_at <= public.economy_now_ms()
           order by a.due_at, a.user_id limit least(greatest(coalesce(p_limit, 200), 1), 1000) loop
    begin
      if public.pet_trip_settle(r.user_id) then v_back := v_back + 1; end if;
    exception when others then
      v_failed := v_failed + 1;
      raise warning 'pet trip not settled (%)', sqlstate;
    end;
  end loop;
  return jsonb_build_object('back', v_back, 'failed', v_failed);
end;
$$;

-- The player has seen the result: it is not shown or announced again.
create function public.pet_trip_seen(p_trip uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.economy_lock_user(); v_at bigint;
begin
  select settled_at into v_at from public.pet_trip where user_id = v_user and id = p_trip;
  if v_at is null then return jsonb_build_object('status', 'not_found'); end if;
  update public.pet_trip set seen_at = public.economy_now_ms() where user_id = v_user and settled_at <= v_at and seen_at is null;
  update public.inbox_events set read_at = now() where user_id = v_user and dedupe_key = 'pet:' || p_trip and read_at is null;
  return jsonb_build_object('status', 'ok');
end;
$$;
create function public.pet_growth_seen(p_pet text, p_reach integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.economy_lock_user();
begin
  update public.pet_bond b set seen_reach_m = p_reach where b.user_id = v_user and b.pet_id = p_pet
    and p_reach > b.seen_reach_m and p_reach <= (public.pet_growth(b.metres) ->> 'reachM')::integer;
  return jsonb_build_object('status', 'ok');
end;
$$;

-- Edits to functions that other migrations own ---------------------------------------------------------
-- In place, as in 202612290001: each text must match exactly once or the migration stops without changing anything.

create function pg_temp.patch(p_name text, p_old text, p_new text) returns void
language plpgsql as $$
declare v_oid oid; v_def text;
begin
  select p.oid into strict v_oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_name;
  v_def := pg_get_functiondef(v_oid);
  if (length(v_def) - length(replace(v_def, p_old, ''))) / length(p_old) <> 1 then
    raise exception 'pet trips: % does not contain the expected text exactly once: %', p_name, p_old;
  end if;
  execute replace(v_def, p_old, p_new);
end;
$$;

-- A due trip ends before the player's lock is taken, so the view always tells the truth without the schedule.
select pg_temp.patch('pet_view', $$  v_user := public.economy_lock_user();$$,
  $$  if auth.uid() is not null then perform public.pet_trip_settle(auth.uid()); end if;
  v_user := public.economy_lock_user();$$);
select pg_temp.patch('pet_view', $$'capture', case when public.pet_capture_active() then public.pet_capture_state(v_user) end);$$,
  $$'capture', null, 'trip', case when public.pet_capture_active() then public.pet_trip_state(v_user) end);$$);
-- Growth belongs to each owned pet. `seenReachM` is the widest reach the player has been shown.
select pg_temp.patch('pet_view', $$'owned', r.pet_id is not null)$$,
  $$'owned', r.pet_id is not null, 'growth', case when r.pet_id is not null and public.pet_capture_active()
          then (select public.pet_growth(max(b.metres)) || jsonb_build_object('seenReachM', coalesce(max(b.seen_reach_m), 20))
            from public.pet_bond b where b.user_id = v_user and b.pet_id = d.id) end)$$);

-- A loop the player closed before their pet came home took that ground first, although it is uploaded later. It is paid
-- like any other loop. Without this the pet would cost the player the loop's XP.
select pg_temp.patch('finalize_expedition',
  $$select coalesce(array_agg(t.cell) filter (where t.owner_id = p_user), '{}'::text[]),$$,
  $$select coalesce(array_agg(t.cell) filter (where t.owner_id = p_user
               and not public.pet_back_since(t.origin, t.expedition_id, v_claimed)), '{}'::text[]),$$);
select pg_temp.patch('finalize_expedition', $$where p.display_name is not null group by p.display_name) r;$$,
  $$where p.display_name is not null and p.id <> p_user group by p.display_name) r;$$);

-- Notifications: one per trip, with its own words and without a place. It follows Allow notifications and quiet hours.
-- Older apps ignore the link and open where they were.
alter table public.inbox_events drop constraint inbox_events_kind_check;
alter table public.inbox_events add constraint inbox_events_kind_check check (kind in
  ('territory_loss', 'territory_reset', 'friend_request', 'friend_accepted', 'friend_share',
   'guild_invite', 'guild_request', 'guild_accepted', 'guild_removed', 'guild_result', 'guild_disqualified',
   'season_start', 'pet_back'));
select pg_temp.patch('social_event_json', $$         else '{}'::jsonb end;$$,
  $$         when 'pet_back' then jsonb_build_object('count', (e.payload ->> 'count')::integer)
         else '{}'::jsonb end;$$);
-- Installed apps can't name the new kind, so only the new filter returns it.
select pg_temp.patch('inbox_view', $$                                when 'all_kinds' then$$,
  $$                                when 'all_with_pets' then array['territory_loss', 'territory_reset', 'friend_request', 'friend_accepted', 'friend_share',
                                                        'guild_invite', 'guild_request', 'guild_accepted', 'guild_removed', 'guild_result', 'guild_disqualified',
                                                        'season_start', 'pet_back']
                                when 'all_kinds' then$$);
select pg_temp.patch('push_claim', $$when r.kind = 'season_start' then 'frontier'$$,
  $$when r.kind = 'season_start' then 'frontier'
                  when r.kind = 'pet_back' then 'pet'$$);
select pg_temp.patch('push_claim', $$when 'frontier' then 'The Frontier is open' else 'Wayborn' end$$,
  $$when 'frontier' then 'The Frontier is open' when 'pet' then 'Your unicorn is back' else 'Wayborn' end$$);
select pg_temp.patch('push_claim', $$when 'frontier' then 'New season has started. Climb the leaderboard!'$$,
  $$when 'frontier' then 'New season has started. Climb the leaderboard!'
                                          when 'pet' then (select case (e.payload ->> 'count')::integer when 0 then 'No places this time.'
                                              when 1 then 'It captured 1 place for you.'
                                              else 'It captured ' || (e.payload ->> 'count') || ' places for you.' end
                                            from public.inbox_events e where e.id = (g.value -> 'events' ->> -1)::uuid)$$);
select pg_temp.patch('push_claim', $$when g.value ->> 'category' = 'frontier' then '/inbox'$$,
  $$when g.value ->> 'category' = 'frontier' then '/inbox'
                   when g.value ->> 'category' = 'pet' then '/pet-trip'$$);
drop function pg_temp.patch(text, text, text);

-- The instant capture is over. Receipts, ground and ranks it earned stay.
drop function public.pet_capture_commit(uuid, uuid, text, text[], text);
drop function public.pet_capture_state(uuid);

revoke all on function public.pet_growth(double precision), public.pet_reach(uuid, text), public.pet_bond_on_expedition(),
  public.pet_trip_state(uuid), public.pet_trip_settle(uuid), public.pet_back_since(text, uuid, bigint)
  from public, anon, authenticated;
revoke all on function public.pet_trip_reach(uuid), public.pet_trip_send(uuid, uuid, text, integer, text[], text),
  public.pet_trips_tick(integer) from public, anon, authenticated;
grant execute on function public.pet_trip_reach(uuid), public.pet_trip_send(uuid, uuid, text, integer, text[], text),
  public.pet_trips_tick(integer) to service_role;
revoke all on function public.pet_trip_seen(uuid), public.pet_growth_seen(text, integer) from public, anon, service_role;
grant execute on function public.pet_trip_seen(uuid), public.pet_growth_seen(text, integer) to authenticated;
