-- PETS and PET_CAPTURE (D31, 22 December 2026, contract change 0048, rules pet-capture-v1).
--
-- Additive on the applied chain. Nothing changes for anyone until an operator (service role) runs `pets_activate()`,
-- and captures stay off until `pet_capture_activate()`. Before that `pet_view` answers {status: 'inactive'} and the
-- app shows no pet surface.
--
-- Older apps are unaffected: pet grants never appear in the progression views they read, the profile gains one
-- optional field, and ground revealed by a pet reaches them as an ordinary 'capture' change.

-- Catalog, ownership and what is equipped ----------------------------------------------------------

create table public.pet_definition (
  id text primary key check (id ~ '^[a-z][a-z0-9_]{1,23}$'),
  revision integer not null check (revision > 0),
  name text not null,
  art text not null,
  unlock_level integer not null check (unlock_level between 2 and 100),
  active boolean not null default true
);
insert into public.pet_definition (id, revision, name, art, unlock_level) values ('unicorn', 1, 'Unicorn', 'unicorn-v1', 5);

create table public.pet_right (
  user_id uuid not null references auth.users(id) on delete cascade,
  pet_id text not null references public.pet_definition(id),
  source text not null check (source in ('level')),
  grant_key text not null,
  granted_at bigint not null,
  primary key (user_id, pet_id)
);
create table public.pet_loadout (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pet_id text,
  revision integer not null default 0 check (revision >= 0),
  -- The last save, so a retry after a lost answer reads as the same save instead of a conflict.
  saved_key uuid,
  foreign key (user_id, pet_id) references public.pet_right(user_id, pet_id) on delete cascade
);
create table public.pet_config (
  singleton boolean primary key default true check (singleton),
  activated_at bigint not null,
  capture_activated_at bigint
);

-- Uses. PET_CAPTURE needs only the free part; PET_USES adds prices and the ledger reference later.
create table public.pet_use_policy (
  version text primary key,
  effective_day date not null unique,
  free integer not null check (free between 0 and 10)
);
-- From a day before any use, so there is always a policy whatever the clock says.
insert into public.pet_use_policy (version, effective_day, free) values ('pet-use-v1', '2026-01-01', 3);
create table public.pet_use_day (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  free_used integer not null check (free_used >= 0),
  primary key (user_id, day)
);
-- One confirmed use. The submitted position is never stored: only the cells it changed, the time and the receipt.
-- `id` stands in for the adventure id on territory and in the previous owner's alert.
create table public.pet_use (
  user_id uuid not null references auth.users(id) on delete cascade,
  key uuid not null,
  id uuid not null unique default gen_random_uuid(),
  day date not null,
  ordinal integer not null check (ordinal > 0),
  pet_id text not null references public.pet_definition(id),
  effect text not null check (effect in ('capture')),
  rules_version text not null,
  cursor bigint not null,
  cells text[] not null check (cardinality(cells) > 0),
  receipt jsonb not null,
  used_at bigint not null,
  primary key (user_id, key),
  unique (user_id, cursor),
  unique (user_id, day, ordinal)
);

alter table public.pet_definition enable row level security;
alter table public.pet_right enable row level security;
alter table public.pet_loadout enable row level security;
alter table public.pet_config enable row level security;
alter table public.pet_use_policy enable row level security;
alter table public.pet_use_day enable row level security;
alter table public.pet_use enable row level security;
revoke all on public.pet_definition, public.pet_right, public.pet_loadout, public.pet_config, public.pet_use_policy,
  public.pet_use_day, public.pet_use from public, anon, authenticated;
-- progress_changes reads as the caller, so the owner may read exactly what that page returns.
grant select (user_id, id, cursor, cells) on public.pet_use to authenticated;
create policy own_pet_use on public.pet_use for select to authenticated using (user_id = (select auth.uid()));

-- Where ground came from ---------------------------------------------------------------------------

alter table public.territory add column origin text not null default 'adventure' check (origin in ('adventure', 'pet'));
alter table public.capture_transfers add column origin text not null default 'adventure' check (origin in ('adventure', 'pet'));
-- A loop around ground its owner had taken with a pet: the first scored claim of that cell.
alter table public.capture_renewals add column after_pet boolean not null default false;

-- Every write names its origin through one transaction setting, so no other writer of territory needs to know of pets.
create function public.territory_origin() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.origin := coalesce(nullif(current_setting('wayborn.capture_origin', true), ''), 'adventure');
  return new;
end;
$$;
revoke all on function public.territory_origin() from public, anon, authenticated;
create trigger territory_origin before insert or update on public.territory
  for each row execute function public.territory_origin();

create or replace function public.territory_transfer_from_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.capture_transfers(season_id, cell, from_owner, to_owner, expedition_id, mode, origin)
  select coalesce(public.season_current(), 0), n.cell, null, n.owner_id, n.expedition_id,
         coalesce(nullif(current_setting('wayborn.capture_mode', true), ''), 'walk'), n.origin
  from new_rows n;
  return null;
end;
$$;
create or replace function public.territory_transfer_from_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.capture_transfers(season_id, cell, from_owner, to_owner, expedition_id, mode, origin)
  select coalesce(public.season_current(), 0), n.cell, o.owner_id, n.owner_id, n.expedition_id,
         coalesce(nullif(current_setting('wayborn.capture_mode', true), ''), 'walk'), n.origin
  from old_rows o join new_rows n on n.cell = o.cell
  where o.owner_id <> n.owner_id and coalesce(current_setting('wayborn.territory_reset', true), '') <> 'on';
  return null;
end;
$$;
create or replace function public.territory_renewal_from_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.capture_renewals(season_id, cell, owner_id, expedition_id, mode, held_since, after_pet)
  select coalesce(public.season_current(), 0), n.cell, n.owner_id, n.expedition_id,
         coalesce(nullif(current_setting('wayborn.capture_mode', true), ''), 'walk'), o.captured_at,
         o.origin = 'pet' and n.origin = 'adventure'
  from old_rows o join new_rows n on n.cell = o.cell
  where o.owner_id = n.owner_id and n.expedition_id is distinct from o.expedition_id
    and coalesce(current_setting('wayborn.territory_reset', true), '') <> 'on'
  order by n.cell;
  return null;
end;
$$;

-- Guild rounds count transfers only, so a loop around the player's own pet ground counts here as that cell's claim.
create or replace function public.competition_claims(p_competition uuid, p_track text)
returns table(guild_id uuid, user_id uuid, cell text, mode text, at timestamptz)
language sql stable set search_path = '' as $$
  with c as (select * from public.competitions where id = p_competition),
  t as (
    select t.id, t.cell, t.from_owner, t.to_owner, t.mode, t.at from c join public.capture_transfers t
      on t.season_id = c.season_id and t.at >= c.starts_at and t.at < c.ends_at and t.origin = 'adventure'
    union all
    select w.id, w.cell, null::uuid, w.owner_id, w.mode, w.at from c join public.capture_renewals w
      on w.season_id = c.season_id and w.at >= c.starts_at and w.at < c.ends_at and w.after_pet
  )
  select * from (
    select distinct on (r.guild_id, t.cell) r.guild_id, t.to_owner, t.cell, t.mode, t.at
    from t join public.competition_roster_members r on r.competition_id = p_competition and r.user_id = t.to_owner
    where p_track = 'member'
      and not exists (select 1 from public.competition_roster_members f
                      where f.competition_id = p_competition and f.user_id = t.from_owner and f.guild_id = r.guild_id)
    order by r.guild_id, t.cell, t.at, t.id) g
  union all
  select * from (
    select distinct on (t.to_owner, t.cell) null::uuid, t.to_owner, t.cell, t.mode, t.at
    from t where p_track = 'individual'
    order by t.to_owner, t.cell, t.at, t.id) i;
$$;

-- Ownership of pets ----------------------------------------------------------------------------------

create function public.pets_active() returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.pet_config) and public.progression_active();
$$;
create function public.pet_capture_active() returns boolean
language sql stable set search_path = '' as $$
  select public.pets_active() and exists (select 1 from public.pet_config where capture_activated_at is not null);
$$;

-- Grants every pet of a confirmed level once. Never equips anything. Call while holding the player's lock.
create function public.pet_settle(p_user uuid, p_level integer, p_origin text) returns void
language plpgsql volatile set search_path = '' as $$
declare r record;
begin
  if not public.pets_active() then return; end if;
  for r in select d.id from public.pet_definition d where d.active and d.unlock_level <= p_level order by d.unlock_level, d.id loop
    insert into public.pet_right(user_id, pet_id, source, grant_key, granted_at)
      values (p_user, r.id, 'level', 'pet:' || r.id, public.economy_now_ms()) on conflict do nothing;
    if found then perform public.progression_grant(p_user, 'pet:' || r.id, 'pet', r.id, p_origin); end if;
  end loop;
end;
$$;

-- The equipped pet anyone may see beside the character, or null. Retired art is hidden, the right stays.
create function public.pet_equipped(p_user uuid) returns text
language sql stable set search_path = '' as $$
  select l.pet_id from public.pet_loadout l join public.pet_definition d on d.id = l.pet_id and d.active
  where l.user_id = p_user and public.pets_active();
$$;

-- Turns pets on and gives the unicorn once to everyone whose confirmed level already earned it.
create function public.pets_activate() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r record; v_before bigint; v_after bigint;
begin
  if not public.progression_active() then return jsonb_build_object('status', 'progression_inactive'); end if;
  insert into public.pet_config(activated_at) values (public.economy_now_ms()) on conflict do nothing;
  select count(*) into v_before from public.pet_right;
  for r in select p.user_id, public.level_for_xp(p.xp) as level from public.progress p order by p.user_id loop
    perform pg_advisory_xact_lock(hashtextextended(r.user_id::text, 1));
    perform public.pet_settle(r.user_id, r.level, 'history');
  end loop;
  select count(*) into v_after from public.pet_right;
  return jsonb_build_object('status', 'ok', 'granted', v_after - v_before);
end;
$$;
create function public.pet_capture_activate() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.pets_active() then return jsonb_build_object('status', 'pets_inactive'); end if;
  update public.pet_config set capture_activated_at = coalesce(capture_activated_at, public.economy_now_ms()) where singleton;
  return jsonb_build_object('status', 'ok');
end;
$$;

-- Today's captures by the server's UTC date. A new day always starts with the full number.
create function public.pet_capture_state(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('rules', 'pet-capture-v1', 'reachM', 20, 'maxAccuracyM', 10, 'maxAgeMs', 10000,
    'limit', p.free, 'left', greatest(0, p.free - coalesce((select d.free_used from public.pet_use_day d
      where d.user_id = p_user and d.day = t.today), 0)),
    'resetsAt', floor(extract(epoch from (t.today + 1)::timestamp at time zone 'UTC') * 1000))
  from (select (now() at time zone 'UTC')::date as today) t
  cross join lateral (select free from public.pet_use_policy where effective_day <= t.today order by effective_day desc limit 1) p;
$$;

create function public.pet_view() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid; v_xp bigint; v_through bigint;
begin
  v_user := public.economy_lock_user();
  if not public.pets_active() then return jsonb_build_object('status', 'inactive'); end if;
  v_xp := coalesce((select xp from public.progress where user_id = v_user), 0);
  select coalesce((select through from public.reward_cursor where user_id = v_user), 0) into v_through;
  return jsonb_build_object('status', 'ok', 'version', 'pets-v1', 'serverNow', public.economy_now_ms(),
    'xp', v_xp, 'level', public.level_for_xp(v_xp),
    'pets', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'revision', d.revision, 'name', d.name, 'art', d.art,
        'unlockLevel', d.unlock_level, 'owned', r.pet_id is not null) order by d.unlock_level, d.id), '[]'::jsonb)
      from public.pet_definition d left join public.pet_right r on r.user_id = v_user and r.pet_id = d.id
      where d.active or r.pet_id is not null),
    'equipped', (select pet_id from public.pet_loadout where user_id = v_user),
    'revision', coalesce((select revision from public.pet_loadout where user_id = v_user), 0),
    -- Newly granted pets not yet shown. Older apps never see them: progression_view leaves them out.
    'receipts', (select coalesce(jsonb_agg(public.progression_grant_json(g) order by g.seq), '[]'::jsonb)
      from public.reward_grants g where g.user_id = v_user and g.kind = 'pet' and g.seq > v_through),
    'capture', case when public.pet_capture_active() then public.pet_capture_state(v_user) end);
end;
$$;

-- Equips one owned pet, or none with an explicit null. A stale revision changes nothing.
create function public.pet_save(p_pet text, p_revision integer, p_key uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.economy_lock_user(); v_now public.pet_loadout%rowtype;
begin
  if not public.pets_active() then return jsonb_build_object('status', 'inactive'); end if;
  if p_key is null or p_revision is null then return jsonb_build_object('status', 'invalid_request'); end if;
  insert into public.pet_loadout(user_id) values (v_user) on conflict do nothing;
  select * into v_now from public.pet_loadout where user_id = v_user for update;
  if v_now.saved_key = p_key and v_now.pet_id is not distinct from p_pet then
    return jsonb_build_object('status', 'ok', 'equipped', v_now.pet_id, 'revision', v_now.revision);
  end if;
  if p_pet is not null and not exists (select 1 from public.pet_right where user_id = v_user and pet_id = p_pet) then
    return jsonb_build_object('status', 'not_owned', 'equipped', v_now.pet_id, 'revision', v_now.revision);
  end if;
  if v_now.revision <> p_revision or v_now.saved_key = p_key then
    return jsonb_build_object('status', 'conflict', 'equipped', v_now.pet_id, 'revision', v_now.revision);
  end if;
  update public.pet_loadout set pet_id = p_pet, revision = v_now.revision + 1, saved_key = p_key where user_id = v_user;
  return jsonb_build_object('status', 'ok', 'equipped', p_pet, 'revision', v_now.revision + 1);
end;
$$;

-- The capture ----------------------------------------------------------------------------------------

-- One confirmed capture, called only by the `pets` Edge function, which turned the position into cells and judged the
-- fix. `p_refuse` carries that verdict so a retry of a capture that already happened still finds its receipt first.
-- Ownership, reveal, counter and receipt commit together; every other answer changes nothing.
create function public.pet_capture_commit(p_user uuid, p_key uuid, p_pet text, p_cells text[], p_refuse text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c_rules constant text := 'pet-capture-v1';
  v_receipt jsonb;
  v_state jsonb;
  v_today date := (now() at time zone 'UTC')::date;
  v_now bigint;
  v_id uuid := gen_random_uuid();
  v_targets text[];
  v_rivals jsonb;
  v_guild uuid;
  v_used integer;
  v_cursor bigint;
begin
  if p_user is null or p_key is null then raise exception 'invalid_payload'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 1));
  select receipt into v_receipt from public.pet_use where user_id = p_user and key = p_key;
  if found then return jsonb_build_object('status', 'ok', 'receipt', v_receipt, 'replayed', true); end if;

  if not public.pet_capture_active() then return jsonb_build_object('status', 'inactive'); end if;
  if not public.social_take(p_user, 'pet_capture', 30, interval '1 minute') then raise exception 'rate_limited'; end if;
  if p_refuse is not null then
    if p_refuse not in ('weak_fix', 'stale_fix') then raise exception 'invalid_payload'; end if;
    return jsonb_build_object('status', p_refuse);
  end if;
  if p_pet is null or public.pet_equipped(p_user) is distinct from p_pet then return jsonb_build_object('status', 'not_equipped'); end if;
  -- Territory always shows a display name (D15), so nobody holds ground without one.
  if public.social_name(p_user) is null then return jsonb_build_object('status', 'no_username'); end if;
  if p_cells is null or cardinality(p_cells) not between 1 and 7
     or exists (select 1 from unnest(p_cells) c(cell) where c.cell is null or c.cell !~ '^8b[0-9a-f]{13}$') then
    raise exception 'invalid_payload';
  end if;
  v_state := public.pet_capture_state(p_user);
  if (v_state ->> 'left')::integer < 1 then return jsonb_build_object('status', 'limit', 'capture', v_state); end if;

  -- One capture is applied at a time, in the finalizer's own order: player, then territory.
  perform pg_advisory_xact_lock(hashtextextended('wayborn-territory', 2));
  -- CLAIM with the server's receipt as the activity time. Own ground and ground a guild mate holds stay as they are.
  v_now := floor(extract(epoch from clock_timestamp()) * 1000)::bigint;
  v_guild := public.guild_of(p_user);
  select coalesce(array_agg(c.cell order by c.cell), '{}'::text[]) into v_targets
    from (select distinct unnest(p_cells) as cell) c left join public.territory t on t.cell = c.cell
    where t.cell is null or (t.owner_id <> p_user and t.captured_at < v_now
      and (v_guild is null or public.guild_of(t.owner_id) is distinct from v_guild));
  if cardinality(v_targets) = 0 then return jsonb_build_object('status', 'nothing', 'capture', v_state); end if;
  select coalesce(jsonb_agg(jsonb_build_object('name', r.name, 'cells', r.cells) order by r.cells desc, r.name), '[]'::jsonb)
    into v_rivals from (
      select p.display_name as name, count(*) as cells
      from public.territory t join public.profiles p on p.id = t.owner_id
      where t.cell = any (v_targets) and p.display_name is not null group by p.display_name) r;

  perform set_config('wayborn.capture_origin', 'pet', true);
  insert into public.territory as t (cell, owner_id, captured_at, expedition_id)
    select c.cell, p_user, v_now, v_id from unnest(v_targets) c(cell) order by c.cell
    on conflict (cell) do update
      set owner_id = excluded.owner_id, captured_at = excluded.captured_at, expedition_id = excluded.expedition_id;
  perform set_config('wayborn.capture_origin', '', true);
  -- Revealed for good (D15 rule 8), never a discovery.
  insert into public.capture_reveals(user_id, cell) select p_user, c.cell from unnest(v_targets) c(cell) on conflict do nothing;

  insert into public.pet_use_day as d (user_id, day, free_used) values (p_user, v_today, 1)
    on conflict (user_id, day) do update set free_used = d.free_used + 1 returning free_used into v_used;
  insert into public.progress(user_id) values (p_user) on conflict do nothing;
  update public.progress set cursor = cursor + 1 where user_id = p_user returning cursor into v_cursor;
  v_receipt := jsonb_build_object('id', v_id, 'rules', c_rules, 'pet', p_pet, 'at', v_now, 'cells', to_jsonb(v_targets),
    'fromRivals', v_rivals, 'capture', public.pet_capture_state(p_user));
  insert into public.pet_use(user_id, key, id, day, ordinal, pet_id, effect, rules_version, cursor, cells, receipt, used_at)
    values (p_user, p_key, v_id, v_today, v_used, p_pet, 'capture', c_rules, v_cursor, v_targets, v_receipt, v_now);
  return jsonb_build_object('status', 'ok', 'receipt', v_receipt, 'replayed', false);
end;
$$;

-- Edits to functions that other migrations own ---------------------------------------------------------
-- Patched in place, like 202612210001, so nothing else in them can be overwritten. Each text must match exactly once
-- or the migration stops without changing anything.

create function pg_temp.patch(p_name text, p_old text, p_new text) returns void
language plpgsql as $$
declare v_oid oid; v_def text;
begin
  select p.oid into strict v_oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_name;
  v_def := pg_get_functiondef(v_oid);
  if (length(v_def) - length(replace(v_def, p_old, ''))) / length(p_old) <> 1 then
    raise exception 'pets: % does not contain the expected text exactly once: %', p_name, p_old;
  end if;
  execute replace(v_def, p_old, p_new);
end;
$$;

alter table public.reward_grants drop constraint reward_grants_kind_check;
alter table public.reward_grants add constraint reward_grants_kind_check
  check (kind in ('coins', 'item', 'patch', 'backdrop', 'emblem', 'title', 'palette', 'entrance', 'veteran', 'frame', 'crest', 'pet'));

select pg_temp.patch('progression_settle_levels',
  $$  if v_level >= 10 then perform$$,
  $$  perform public.pet_settle(p_user, v_level, p_origin);
  if v_level >= 10 then perform$$);
select pg_temp.patch('progression_view', $$kind not in ('coins', 'item')$$, $$kind not in ('coins', 'item', 'pet')$$);
select pg_temp.patch('progression_view', $$g.seq > v_through)$$, $$g.seq > v_through and g.kind <> 'pet')$$);
select pg_temp.patch('progression_view', $$g.origin = 'history')$$, $$g.origin = 'history' and g.kind <> 'pet')$$);
select pg_temp.patch('progression_adventure', $$g.origin = 'adventure:' || p_expedition)$$,
  $$g.origin = 'adventure:' || p_expedition and g.kind <> 'pet')$$);
select pg_temp.patch('player_profile', $$    'friendshipId', case when found and v_row.status in$$,
  $$    'pet', public.pet_equipped(v_target),
    'friendshipId', case when found and v_row.status in$$);

-- Pet ground is no evidence for any ranking: not a first claim, not a held-ground tie-break.
select pg_temp.patch('scoreboard_first_claims',
  $$on t.season_id = c.season_id and t.at >= c.starts_at and t.at < c.ends_at$$,
  $$on t.season_id = c.season_id and t.at >= c.starts_at and t.at < c.ends_at and t.origin = 'adventure'$$);
select pg_temp.patch('competition_live_scores', $$where x.owner_id = r.user_id)$$,
  $$where x.owner_id = r.user_id and x.origin = 'adventure')$$);

-- A capture in the middle of an adventure is newer than the last recorded point of a loop closed just before it.
-- That loop still renews the player's own pet ground, so the pet never costs a cell its scored claim. The time of the
-- hold never moves back, so rivals keep the usual order.
select pg_temp.patch('finalize_expedition', $$captured_at = excluded.captured_at,$$,
  $$captured_at = greatest(t.captured_at, excluded.captured_at),$$);
select pg_temp.patch('finalize_expedition',
  $$where (t.captured_at, t.expedition_id) < (excluded.captured_at, excluded.expedition_id)$$,
  $$where (t.captured_at, t.expedition_id) < (excluded.captured_at, excluded.expedition_id)
          or (t.origin = 'pet' and t.owner_id = excluded.owner_id and t.captured_at <= p_finished_at)$$);

-- Ground a pet revealed reaches every device through the same ordered page as an adventure's capture.
select pg_temp.patch('progress_changes',
  $$from public.captures k where k.user_id = v_user and k.cursor > after_cursor$$,
  $$from public.captures k where k.user_id = v_user and k.cursor > after_cursor
      union all
      select u.cursor, jsonb_build_object('cursor', u.cursor, 'type', 'capture', 'expeditionId', u.id,
        'cells', to_jsonb(u.cells), 'takenCells', cardinality(u.cells))
      from public.pet_use u where u.user_id = v_user and u.cursor > after_cursor$$);
drop function pg_temp.patch(text, text, text);

revoke all on function public.pets_active(), public.pet_capture_active(), public.pet_settle(uuid, integer, text),
  public.pet_equipped(uuid), public.pet_capture_state(uuid) from public, anon, authenticated;
revoke all on function public.pets_activate(), public.pet_capture_activate(),
  public.pet_capture_commit(uuid, uuid, text, text[], text) from public, anon, authenticated;
grant execute on function public.pets_activate(), public.pet_capture_activate(),
  public.pet_capture_commit(uuid, uuid, text, text[], text) to service_role;
revoke all on function public.pet_view(), public.pet_save(text, integer, uuid) from public, anon, service_role;
grant execute on function public.pet_view(), public.pet_save(text, integer, uuid) to authenticated;
