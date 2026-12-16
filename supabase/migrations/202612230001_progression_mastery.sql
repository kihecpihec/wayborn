-- M10.1 progression and mastery (decision D30, contract docs/m10-1-progression.md, rules progression-v1).
--
-- Additive on the applied chain: level rewards, the three mastery paths, the Triple compass trial, permanent honors,
-- backdrops and the private objective pin. Every grant is keyed per account, so live settlement, the retroactive
-- reconciliation and a retried request can never pay or grant twice.
--
-- Nothing here grants anything until `progression_activate()` is run by an operator (service role). Before that the
-- client view answers {status: 'inactive'} and every older behaviour is unchanged.
--
-- Older clients keep working: `economy_state` shows them only the items they can draw, a new item worn by the player
-- reads as that slot's starter item, and saving that starter back never removes the new item.

-- Catalog -----------------------------------------------------------------------------------------

alter table public.cosmetic_items drop constraint cosmetic_items_source_check;
alter table public.cosmetic_items add constraint cosmetic_items_source_check
  check (source in ('starter', 'shop', 'achievement', 'founder', 'season', 'level', 'mastery'));
alter table public.inventory drop constraint inventory_source_check;
alter table public.inventory add constraint inventory_source_check
  check (source in ('starter', 'shop', 'achievement', 'founder', 'season', 'level', 'mastery'));
alter table public.coin_ledger drop constraint coin_ledger_reason_check;
alter table public.coin_ledger add constraint coin_ledger_reason_check
  check (reason in ('goal_reward', 'achievement_reward', 'purchase', 'competition_reward', 'competition_beta_reward',
    'level_reward'));

alter table public.cosmetic_items
  add column unlock_level integer check (unlock_level between 2 and 100),
  add column mastery_path text check (mastery_path in ('loopkeeper', 'pathfinder', 'wayfarer'));

insert into public.cosmetic_items (id, slot, name, description, price, source, unlock_hint, sort_order, unlock_level, mastery_path) values
  ('field_satchel', 'pack', 'Field satchel', 'Leather field bag with a cream map roll.', null, 'level', 'Reach level 5', 405, 5, null),
  ('ridgeline_hat', 'head', 'Ridgeline hat', 'Moss alpine hat with a red feather and brass buckle.', null, 'level', 'Reach level 15', 415, 15, null),
  ('ridgeline_jacket', 'outfit', 'Ridgeline jacket', 'Pine green shell with a bright orange neckerchief.', null, 'level', 'Reach level 20', 420, 20, null),
  ('ridgeline_pack', 'pack', 'Ridgeline pack', 'Green hiking pack with a tangerine bedroll.', null, 'level', 'Reach level 25', 425, 25, null),
  ('surveyor_visor', 'head', 'Surveyor visor', 'Ochre sun visor with a wide blue glass lens.', null, 'level', 'Reach level 30', 430, 30, null),
  ('surveyor_vest', 'outfit', 'Surveyor vest', 'Sand canvas vest with twin pockets and a steel zip.', null, 'level', 'Reach level 40', 440, 40, null),
  ('surveyor_frame_pack', 'pack', 'Surveyor frame pack', 'Brass field frame with a blue survey scope.', null, 'level', 'Reach level 50', 450, 50, null),
  ('nightfall_hood', 'head', 'Nightfall hood', 'Pointed indigo hood with a crescent clasp.', null, 'level', 'Reach level 60', 460, 60, null),
  ('nightfall_cloak', 'outfit', 'Nightfall cloak', 'Indigo split cape with violet lining and a silver moon.', null, 'level', 'Reach level 75', 475, 75, null),
  ('nightfall_pack', 'pack', 'Nightfall pack', 'Purple travel pack with a silver crescent.', null, 'level', 'Reach level 90', 490, 90, null),
  ('atlas_mantle', 'outfit', 'Atlas mantle', 'Midnight mantle with star charts on the trailing hem.', null, 'level', 'Reach level 100', 499, 100, null),
  ('meridian_mantle', 'outfit', 'Meridian mantle', 'Gold compass rose on a midnight blue mantle.', null, 'mastery', '20 Loopkeeper days', 510, null, 'loopkeeper'),
  ('northlight_pack', 'pack', 'Northlight pack', 'Night-blue pack with a luminous four-point star.', null, 'mastery', '20 Pathfinder days', 520, null, 'pathfinder'),
  ('windrunner_hood', 'head', 'Windrunner hood', 'Turquoise flight hood with wind-swept fins.', null, 'mastery', '20 Wayfarer days', 530, null, 'wayfarer');

-- Saved appearance -------------------------------------------------------------------------------

alter table public.appearance
  add column backdrop text not null default 'sunward'
    check (backdrop in ('sunward', 'beacon', 'frost', 'bloom', 'harvest', 'hollow')),
  -- Per signature item: {"palette": "solstice", "entrance": true, "entranceAt": 123}. Only server code writes it.
  add column styles jsonb not null default '{}'::jsonb,
  add column title text,
  add column frame text,
  -- When each slot's item last changed: the most recently equipped eligible entrance leads.
  add column head_at bigint not null default 0,
  add column outfit_at bigint not null default 0,
  add column pack_at bigint not null default 0;

create function public.appearance_slot_times() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.head is distinct from old.head then new.head_at := public.economy_now_ms(); end if;
  if new.outfit is distinct from old.outfit then new.outfit_at := public.economy_now_ms(); end if;
  if new.pack is distinct from old.pack then new.pack_at := public.economy_now_ms(); end if;
  return new;
end;
$$;
revoke all on function public.appearance_slot_times() from public, anon, authenticated;
create trigger appearance_slot_times before update on public.appearance
  for each row execute function public.appearance_slot_times();

-- Progression state -------------------------------------------------------------------------------

create table public.progression_config (
  singleton boolean primary key default true check (singleton),
  activated_at bigint not null
);

-- Every permanent right and every level payment, once per account and key.
create table public.reward_grants (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null check (key <> ''),
  kind text not null check (kind in ('coins', 'item', 'patch', 'backdrop', 'emblem', 'title', 'palette', 'entrance',
    'veteran', 'frame', 'crest')),
  ref text not null,
  coins integer not null default 0 check (coins >= 0),
  -- 'history' (retroactive), 'adventure:<id>', 'goal:<goal>:<window>' or 'sync'.
  origin text not null,
  rules_version text not null,
  granted_at bigint not null,
  seq bigint generated always as identity,
  primary key (user_id, key)
);
create index reward_grants_seq on public.reward_grants (user_id, seq);

create table public.reward_cursor (
  user_id uuid primary key references auth.users(id) on delete cascade,
  through bigint not null
);

-- One qualifying day per path and UTC finish date. `day` is finished_at / 86400000.
create table public.mastery_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  path text not null check (path in ('loopkeeper', 'pathfinder', 'wayfarer')),
  day integer not null check (day >= 0),
  expedition_id uuid not null,
  primary key (user_id, path, day)
);

create table public.objective_pins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  objective text not null check (objective ~ '^(trial:triple_compass|(loopkeeper|pathfinder|wayfarer):[0-9]{1,5})$'),
  pinned_at bigint not null
);

alter table public.progression_config enable row level security;
alter table public.reward_grants enable row level security;
alter table public.reward_cursor enable row level security;
alter table public.mastery_days enable row level security;
alter table public.objective_pins enable row level security;
revoke all on public.progression_config, public.reward_grants, public.reward_cursor, public.mastery_days,
  public.objective_pins from public, anon, authenticated;

-- Rules (progression-v1) --------------------------------------------------------------------------

create function public.progression_active() returns boolean
language sql stable set search_path = '' as $$ select exists (select 1 from public.progression_config); $$;

-- Levels 5 and 10 pay only their existing achievements (15 and 50 coins).
create function public.progression_level_coins(p_level integer) returns integer
language sql immutable set search_path = '' as $$
  select case when p_level < 2 or p_level in (5, 10) then 0 when p_level < 25 then 5 when p_level < 50 then 8
    else 10 end;
$$;

-- A new grant. `p_pay` posts the coins with it; otherwise they were already posted and are only reported.
create function public.progression_grant(
  p_user uuid, p_key text, p_kind text, p_ref text, p_origin text, p_coins integer default 0, p_pay boolean default false
) returns boolean
language plpgsql volatile set search_path = '' as $$
declare v_balance bigint;
begin
  insert into public.reward_grants(user_id, key, kind, ref, coins, origin, rules_version, granted_at)
    values (p_user, p_key, p_kind, p_ref, p_coins, p_origin, 'progression-v1', public.economy_now_ms())
    on conflict (user_id, key) do nothing;
  if not found then return false; end if;
  if p_pay and p_coins > 0 then
    update public.wallets set balance = balance + p_coins where user_id = p_user returning balance into v_balance;
    insert into public.coin_ledger(user_id, delta, reason, key, ref, balance_after, economy_version, created_at)
      values (p_user, p_coins, 'level_reward', 'level:' || p_ref, p_ref, v_balance, 'progression-v1',
        public.economy_now_ms());
  end if;
  return true;
end;
$$;

-- One achievement unlock, shared by achievements_view and level settlement so neither can pay twice.
create function public.progression_unlock_achievement(p_user uuid, p_id text) returns boolean
language plpgsql volatile set search_path = '' as $$
declare v_definition public.achievement_definitions%rowtype; v_now bigint := public.economy_now_ms();
begin
  select * into v_definition from public.achievement_definitions where id = p_id and active;
  if not found then return false; end if;
  insert into public.achievements(user_id, achievement_id, unlocked_at) values (p_user, p_id, v_now)
    on conflict do nothing;
  if not found then return false; end if;
  if v_definition.coins > 0 then
    perform public.economy_post(p_user, v_definition.coins, 'achievement_reward', p_id, p_id);
  end if;
  if v_definition.unlock_item is not null then
    insert into public.inventory(user_id, item_id, source, acquired_at)
      values (p_user, v_definition.unlock_item, 'achievement', v_now) on conflict do nothing;
  end if;
  return true;
end;
$$;

-- Settlement. Each function derives what the account has earned from confirmed server state and grants what is
-- missing. Call only while holding the player's advisory lock.

create function public.progression_settle_levels(p_user uuid, p_origin text) returns void
language plpgsql volatile set search_path = '' as $$
declare v_level integer; r record; v_owned boolean;
begin
  v_level := public.level_for_xp(coalesce((select xp from public.progress where user_id = p_user), 0));
  perform public.economy_ensure(p_user);
  for r in select d.id, d.coins, d.unlock_item from public.achievement_definitions d
    where d.id in ('level_5', 'level_10') and d.active and d.target <= v_level order by d.target
  loop
    v_owned := r.unlock_item is not null and exists (
      select 1 from public.inventory v where v.user_id = p_user and v.item_id = r.unlock_item);
    if public.progression_unlock_achievement(p_user, r.id) then
      perform public.progression_grant(p_user, 'achievement:' || r.id, 'coins', r.id, p_origin, r.coins);
      if r.unlock_item is not null and not v_owned then
        perform public.progression_grant(p_user, 'item:' || r.unlock_item, 'item', r.unlock_item, p_origin);
      end if;
    end if;
  end loop;
  for r in select g.n from generate_series(2, v_level) g(n)
    where public.progression_level_coins(g.n) > 0 and not exists (
      select 1 from public.reward_grants x where x.user_id = p_user and x.key = 'level:' || g.n || ':coins')
    order by g.n
  loop
    perform public.progression_grant(p_user, 'level:' || r.n || ':coins', 'coins', r.n::text, p_origin,
      public.progression_level_coins(r.n), true);
  end loop;
  for r in select i.id from public.cosmetic_items i
    where i.source = 'level' and i.unlock_level <= v_level order by i.unlock_level
  loop
    insert into public.inventory(user_id, item_id, source, acquired_at)
      values (p_user, r.id, 'level', public.economy_now_ms()) on conflict do nothing;
    if found then perform public.progression_grant(p_user, 'item:' || r.id, 'item', r.id, p_origin); end if;
  end loop;
  -- A numbered Expedition patch at 125 and every further 25 levels.
  for r in select g.n from generate_series(125, v_level, 25) g(n) loop
    perform public.progression_grant(p_user, 'patch:' || r.n, 'patch', r.n::text, p_origin);
  end loop;
  if v_level >= 10 then perform public.progression_grant(p_user, 'backdrop:beacon', 'backdrop', 'beacon', p_origin); end if;
  if v_level >= 50 then perform public.progression_grant(p_user, 'backdrop:frost', 'backdrop', 'frost', p_origin); end if;
end;
$$;

-- The day's confirmed totals. Places: new cells plus whole groups of five revisits. Effort: walking-equivalent metres,
-- floored after summing across modes. Loop: any confirmed captured enclosure, even one that changed no ground.
create function public.progression_day(
  p_user uuid, p_day integer, out places bigint, out effort bigint, out loop_closed boolean, out adventures integer
) language sql stable set search_path = '' as $$
  select
    coalesce(sum((x.result ->> 'newCellCount')::bigint), 0)
      + floor(coalesce(sum((x.result ->> 'revisitedCellCount')::bigint), 0) / 5)::bigint,
    floor(coalesce(sum((x.result ->> 'distanceM')::numeric
      * case x.mode when 'walk' then 1 when 'run' then 0.75 when 'cycle' then 0.3 else 0 end), 0))::bigint,
    coalesce(bool_or(x.result -> 'capture' ->> 'status' = 'captured'), false),
    count(*)::integer
  from public.expeditions x
  where x.user_id = p_user and x.finished_at >= p_day * 86400000::bigint
    and x.finished_at < (p_day + 1) * 86400000::bigint;
$$;

create function public.progression_settle_day(p_user uuid, p_day integer, p_expedition uuid) returns void
language plpgsql volatile set search_path = '' as $$
declare v record;
begin
  select * into v from public.progression_day(p_user, p_day);
  insert into public.mastery_days(user_id, path, day, expedition_id)
    select p_user, q.path, p_day, p_expedition
    from (values ('pathfinder', v.places >= 20), ('wayfarer', v.effort >= 3000), ('loopkeeper', v.loop_closed)) q(path, ok)
    where q.ok
    on conflict do nothing;
end;
$$;

-- Honors at 1, 5, 20, 50, 100 and 200 days, then a numbered frame every 365.
create function public.progression_settle_paths(p_user uuid, p_origin text) returns void
language plpgsql volatile set search_path = '' as $$
declare r record; v_item text; v_backdrop text; k integer;
begin
  for r in select p.path, (select count(*) from public.mastery_days d
      where d.user_id = p_user and d.path = p.path)::integer as days
    from (values ('loopkeeper'), ('pathfinder'), ('wayfarer')) p(path)
  loop
    if r.days >= 1 then
      perform public.progression_grant(p_user, r.path || ':1', 'emblem', r.path, p_origin);
    end if;
    if r.days >= 5 then
      perform public.progression_grant(p_user, r.path || ':5', 'title', r.path, p_origin);
    end if;
    if r.days >= 20 then
      select i.id into v_item from public.cosmetic_items i where i.source = 'mastery' and i.mastery_path = r.path;
      perform public.economy_ensure(p_user);
      insert into public.inventory(user_id, item_id, source, acquired_at)
        values (p_user, v_item, 'mastery', public.economy_now_ms()) on conflict do nothing;
      perform public.progression_grant(p_user, r.path || ':20', 'item', v_item, p_origin);
      v_backdrop := case r.path when 'pathfinder' then 'bloom' when 'wayfarer' then 'harvest' else 'hollow' end;
      perform public.progression_grant(p_user, 'backdrop:' || v_backdrop, 'backdrop', v_backdrop, p_origin);
    end if;
    if r.days >= 50 then
      perform public.progression_grant(p_user, r.path || ':50', 'palette', r.path, p_origin);
    end if;
    if r.days >= 100 then
      perform public.progression_grant(p_user, r.path || ':100', 'entrance', r.path, p_origin);
    end if;
    if r.days >= 200 then
      perform public.progression_grant(p_user, r.path || ':200', 'veteran', r.path, p_origin);
    end if;
    for k in 1 .. r.days / 365 loop
      perform public.progression_grant(p_user, r.path || ':' || (365 * k), 'frame', r.path, p_origin);
    end loop;
  end loop;
end;
$$;

-- Triple compass: distance, 20 places and a valid loop, all from one adventure, by that adventure's own mode.
create function public.progression_trial_met(p_mode text, p_result jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(
    (p_result ->> 'distanceM')::numeric >= case p_mode when 'walk' then 3000 when 'run' then 4000 when 'cycle' then 10000 end
    and (p_result ->> 'newCellCount')::bigint + floor((p_result ->> 'revisitedCellCount')::bigint / 5) >= 20
    and p_result -> 'capture' ->> 'status' = 'captured', false);
$$;

-- Everything an account has earned from its history. Idempotent; used by activation and by operator repair.
create function public.progression_reconcile(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r record; v_before bigint; v_balance bigint; v_result jsonb;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 1));
  if not exists (select 1 from auth.users where id = p_user) then return jsonb_build_object('status', 'not_found'); end if;
  perform public.economy_ensure(p_user);
  select coalesce(max(seq), 0) into v_before from public.reward_grants where user_id = p_user;
  select balance into v_balance from public.wallets where user_id = p_user;
  for r in select (x.finished_at / 86400000)::integer as day,
      (array_agg(x.id order by x.finished_at desc, x.id))[1] as expedition
    from public.expeditions x where x.user_id = p_user group by 1 order by 1
  loop
    perform public.progression_settle_day(p_user, r.day, r.expedition);
  end loop;
  if exists (select 1 from public.expeditions x where x.user_id = p_user and public.progression_trial_met(x.mode, x.result)) then
    perform public.progression_grant(p_user, 'trial:triple_compass', 'crest', 'triple_compass', 'history');
  end if;
  perform public.progression_settle_levels(p_user, 'history');
  perform public.progression_settle_paths(p_user, 'history');
  select jsonb_build_object('status', 'ok',
      'grants', count(*),
      'items', count(*) filter (where kind = 'item'),
      'backdrops', count(*) filter (where kind = 'backdrop'),
      'coins', (select balance from public.wallets where user_id = p_user) - v_balance)
    into v_result from public.reward_grants where user_id = p_user and seq > v_before;
  return v_result;
end;
$$;

-- What activation would add, per account, with nothing written.
create function public.progression_dry_run() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r record; v_out jsonb := '[]'::jsonb; v_one jsonb;
begin
  for r in select user_id from public.progress union select user_id from public.expeditions order by 1 loop
    begin
      v_one := public.progression_reconcile(r.user_id) || jsonb_build_object('userId', r.user_id);
      raise exception sqlstate 'WBDRY';
    exception when sqlstate 'WBDRY' then
      v_out := v_out || jsonb_build_array(v_one);
    end;
  end loop;
  return v_out;
end;
$$;

-- Turns progression on and gives every existing account what its own history in this environment proves.
create function public.progression_activate() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r record; v_one jsonb; v_accounts integer := 0; v_grants bigint := 0; v_coins bigint := 0;
begin
  insert into public.progression_config(activated_at) values (public.economy_now_ms()) on conflict do nothing;
  for r in select user_id from public.progress union select user_id from public.expeditions order by 1 loop
    v_one := public.progression_reconcile(r.user_id);
    if v_one ->> 'status' = 'ok' then
      v_accounts := v_accounts + 1;
      v_grants := v_grants + (v_one ->> 'grants')::bigint;
      v_coins := v_coins + (v_one ->> 'coins')::bigint;
    end if;
  end loop;
  return jsonb_build_object('status', 'ok', 'accounts', v_accounts, 'grants', v_grants, 'coins', v_coins);
end;
$$;

-- Live settlement -----------------------------------------------------------------------------------
-- Triggers rather than edits to the finalizer: every writer of XP or of an accepted adventure (finalize, goal claim,
-- capture recovery) settles in its own transaction, so a failure rolls both back together and a replay writes nothing.

create function public.progression_on_expedition() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_origin text := 'adventure:' || new.id;
begin
  if not public.progression_active() then return null; end if;
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 1));
  -- The XP written after this row belongs to this adventure.
  perform set_config('wayborn.reward_origin', v_origin, true);
  perform public.economy_ensure(new.user_id);
  perform public.progression_settle_day(new.user_id, (new.finished_at / 86400000)::integer, new.id);
  if public.progression_trial_met(new.mode, new.result) then
    perform public.progression_grant(new.user_id, 'trial:triple_compass', 'crest', 'triple_compass', v_origin);
  end if;
  perform public.progression_settle_paths(new.user_id, v_origin);
  return null;
end;
$$;

create function public.progression_on_claim() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('wayborn.reward_origin', 'goal:' || new.goal_id || ':' || new.window_start, true);
  return null;
end;
$$;

create function public.progression_on_xp() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.progression_active() then return null; end if;
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 1));
  perform public.progression_settle_levels(new.user_id,
    coalesce(nullif(current_setting('wayborn.reward_origin', true), ''), 'sync'));
  return null;
end;
$$;

revoke all on function public.progression_on_expedition(), public.progression_on_claim(), public.progression_on_xp()
  from public, anon, authenticated;
create trigger progression_expedition after insert or update of result on public.expeditions
  for each row execute function public.progression_on_expedition();
create trigger progression_claim after insert on public.goal_claims
  for each row execute function public.progression_on_claim();
create trigger progression_xp after insert or update of xp on public.progress
  for each row execute function public.progression_on_xp();

create or replace function public.achievements_view() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.economy_lock_user();
  v_metrics jsonb;
  v_definition record;
  v_new text[] := '{}';
  v_list jsonb;
begin
  perform public.economy_ensure(v_user);
  select jsonb_build_object(
      'adventures', count(*),
      'distance_m', floor(coalesce(sum((result ->> 'distanceM')::double precision), 0))::bigint,
      'adventures_run', count(*) filter (where mode = 'run'),
      'adventures_cycle', count(*) filter (where mode = 'cycle'),
      'places', coalesce((select discovered_cells from public.progress where user_id = v_user), 0),
      'level', public.level_for_xp(coalesce((select xp from public.progress where user_id = v_user), 0)),
      'captures', (select count(*) from public.captures where user_id = v_user))
    into v_metrics
    from public.expeditions where user_id = v_user;

  for v_definition in
    select d.id from public.achievement_definitions d
    where d.active and (v_metrics ->> d.metric)::bigint >= d.target
      and not exists (select 1 from public.achievements a where a.user_id = v_user and a.achievement_id = d.id)
    order by d.sort_order, d.id
  loop
    if public.progression_unlock_achievement(v_user, v_definition.id) then v_new := v_new || v_definition.id; end if;
  end loop;

  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'title', d.title, 'description', d.description,
      'metric', d.metric, 'target', d.target, 'progress', (v_metrics ->> d.metric)::bigint, 'coins', d.coins,
      'unlockItem', d.unlock_item, 'icon', d.icon, 'unlockedAt', a.unlocked_at) order by d.sort_order, d.id),
      '[]'::jsonb)
    into v_list
    from public.achievement_definitions d
    left join public.achievements a on a.user_id = v_user and a.achievement_id = d.id
    where d.active or a.achievement_id is not null;
  return jsonb_build_object('version', 'economy-v1', 'newlyUnlocked', to_jsonb(v_new), 'achievements', v_list);
end;
$$;

-- Appearance ----------------------------------------------------------------------------------------

create function public.progression_new_item(p_item text) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.cosmetic_items where id = p_item and source in ('level', 'mastery'));
$$;

-- Other players see the worn items, the character and the palette of a worn signature item. The player's own legacy
-- view reads a newer item as that slot's starter, which an older app can draw.
create or replace function public.economy_appearance_json(p_user uuid, p_public boolean default false) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
      'head', case when not p_public and public.progression_new_item(a.head) then 'gold_cap' else a.head end,
      'outfit', case when not p_public and public.progression_new_item(a.outfit) then 'trail_jacket' else a.outfit end,
      'pack', case when not p_public and public.progression_new_item(a.pack) then 'daypack' else a.pack end,
      'base', a.base, 'skin', a.skin, 'hair', a.hair, 'hairColour', a.hair_colour, 'eyes', a.eyes,
      'facialHair', a.facial_hair, 'detail', a.detail)
    || case when p_public
      then coalesce((select jsonb_build_object('palettes', jsonb_object_agg(s.key, s.value ->> 'palette'))
             from jsonb_each(a.styles) s
             where s.key in (a.head, a.outfit, a.pack) and s.value ->> 'palette' is not null
             having count(*) > 0), '{}'::jsonb)
      else jsonb_build_object('updatedAt', a.updated_at) end
  from public.appearance a where a.user_id = p_user;
$$;

-- The one writer of the worn items and character, after the caller has resolved what to write.
create function public.appearance_write(p_user uuid, p_head text, p_outfit text, p_pack text, p_character jsonb)
returns jsonb
language plpgsql volatile set search_path = '' as $$
declare
  v_wanted record;
  v_slot text;
  v_current public.appearance%rowtype;
  v_next public.appearance%rowtype;
  v_key text;
begin
  for v_wanted in select * from (values ('head', p_head), ('outfit', p_outfit), ('pack', p_pack)) w(slot, item) loop
    select slot into v_slot from public.cosmetic_items where id = v_wanted.item;
    if not found then
      return jsonb_build_object('status', 'unknown_item', 'itemId', v_wanted.item);
    end if;
    if v_slot <> v_wanted.slot then
      return jsonb_build_object('status', 'wrong_slot', 'itemId', v_wanted.item);
    end if;
    if not exists (select 1 from public.inventory where user_id = p_user and item_id = v_wanted.item) then
      return jsonb_build_object('status', 'not_owned', 'itemId', v_wanted.item);
    end if;
  end loop;

  select * into v_current from public.appearance where user_id = p_user;
  v_next := v_current;
  v_next.head := p_head;
  v_next.outfit := p_outfit;
  v_next.pack := p_pack;
  if p_character is not null then
    if jsonb_typeof(p_character) <> 'object' then
      return jsonb_build_object('status', 'invalid_character');
    end if;
    for v_key in select jsonb_object_keys(p_character) loop
      if v_key not in ('base', 'skin', 'hair', 'hairColour', 'eyes', 'facialHair', 'detail') then
        return jsonb_build_object('status', 'invalid_character', 'field', v_key);
      end if;
      if jsonb_typeof(p_character -> v_key) <> 'string' then
        return jsonb_build_object('status', 'invalid_character', 'field', v_key);
      end if;
    end loop;
    v_next.base := coalesce(p_character ->> 'base', v_current.base);
    v_next.skin := coalesce(p_character ->> 'skin', v_current.skin);
    v_next.hair := coalesce(p_character ->> 'hair', v_current.hair);
    v_next.hair_colour := coalesce(p_character ->> 'hairColour', v_current.hair_colour);
    v_next.eyes := coalesce(p_character ->> 'eyes', v_current.eyes);
    v_next.facial_hair := coalesce(p_character ->> 'facialHair', v_current.facial_hair);
    v_next.detail := coalesce(p_character ->> 'detail', v_current.detail);
    if v_next.base not in ('masculine', 'feminine')
       or v_next.skin not in ('porcelain', 'peach', 'honey', 'tan', 'brown', 'deep')
       or v_next.hair not in ('crop', 'buzz', 'sweep', 'curls', 'long', 'ponytail', 'bun', 'braids')
       or v_next.hair_colour not in ('ink', 'brown', 'chestnut', 'auburn', 'ginger', 'blond', 'silver', 'ocean')
       or v_next.eyes not in ('umber', 'hazel', 'green', 'blue', 'grey')
       or v_next.facial_hair not in ('none', 'stubble', 'moustache', 'beard')
       or v_next.detail not in ('none', 'glasses', 'freckles', 'blush') then
      return jsonb_build_object('status', 'invalid_character');
    end if;
  end if;
  -- Saving the look already worn changes nothing, including its timestamp.
  update public.appearance set head = v_next.head, outfit = v_next.outfit, pack = v_next.pack, base = v_next.base,
      skin = v_next.skin, hair = v_next.hair, hair_colour = v_next.hair_colour, eyes = v_next.eyes,
      facial_hair = v_next.facial_hair, detail = v_next.detail, updated_at = public.economy_now_ms()
    where user_id = p_user
      and (head, outfit, pack, base, skin, hair, hair_colour, eyes, facial_hair, detail)
        is distinct from (v_next.head, v_next.outfit, v_next.pack, v_next.base, v_next.skin, v_next.hair,
          v_next.hair_colour, v_next.eyes, v_next.facial_hair, v_next.detail);
  return jsonb_build_object('status', 'ok');
end;
$$;

-- The save of older apps. They cannot draw a newer item, so they read it as the slot's starter and send that back with
-- any change: keeping the newer item in that case is what preserves it. Backdrop and styles are never touched here.
create or replace function public.equip_appearance(p_head text, p_outfit text, p_pack text, p_character jsonb default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.economy_lock_user();
  v_current public.appearance%rowtype;
  v_result jsonb;
begin
  perform public.economy_ensure(v_user);
  select * into v_current from public.appearance where user_id = v_user;
  v_result := public.appearance_write(v_user,
    case when p_head = 'gold_cap' and public.progression_new_item(v_current.head) then v_current.head else p_head end,
    case when p_outfit = 'trail_jacket' and public.progression_new_item(v_current.outfit) then v_current.outfit else p_outfit end,
    case when p_pack = 'daypack' and public.progression_new_item(v_current.pack) then v_current.pack else p_pack end,
    p_character);
  if v_result ->> 'status' <> 'ok' then return v_result; end if;
  return jsonb_build_object('status', 'ok', 'appearance', public.economy_appearance_json(v_user));
end;
$$;

-- The player's own complete appearance, for apps that draw everything.
create function public.progression_appearance(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('head', a.head, 'outfit', a.outfit, 'pack', a.pack, 'base', a.base, 'skin', a.skin,
      'hair', a.hair, 'hairColour', a.hair_colour, 'eyes', a.eyes, 'facialHair', a.facial_hair, 'detail', a.detail,
      'updatedAt', a.updated_at, 'backdrop', a.backdrop, 'styles', a.styles, 'title', a.title, 'frame', a.frame,
      'headAt', a.head_at, 'outfitAt', a.outfit_at, 'packAt', a.pack_at)
  from public.appearance a where a.user_id = p_user;
$$;

-- One atomic save of anything the player changes. Fields that are not sent keep their saved value.
create function public.appearance_save(p_appearance jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.economy_lock_user();
  v_current public.appearance%rowtype;
  v_styles jsonb;
  v_character jsonb;
  v_backdrop text;
  v_title text;
  v_frame text;
  v_item record;
  v_style jsonb;
  v_entry jsonb;
  v_key text;
  v_result jsonb;
begin
  perform public.economy_ensure(v_user);
  if p_appearance is null or jsonb_typeof(p_appearance) <> 'object' then
    return jsonb_build_object('status', 'invalid_request');
  end if;
  for v_key in select jsonb_object_keys(p_appearance) loop
    if v_key not in ('head', 'outfit', 'pack', 'base', 'skin', 'hair', 'hairColour', 'eyes', 'facialHair', 'detail',
        'backdrop', 'styles', 'title', 'frame') then
      return jsonb_build_object('status', 'invalid_request', 'field', v_key);
    end if;
    if v_key <> 'styles' and jsonb_typeof(p_appearance -> v_key) <> 'string'
       and not (v_key in ('title', 'frame') and jsonb_typeof(p_appearance -> v_key) = 'null') then
      return jsonb_build_object('status', 'invalid_request', 'field', v_key);
    end if;
  end loop;
  select * into v_current from public.appearance where user_id = v_user;

  v_backdrop := coalesce(p_appearance ->> 'backdrop', v_current.backdrop);
  if v_backdrop <> v_current.backdrop and v_backdrop <> 'sunward' and not exists (
      select 1 from public.reward_grants where user_id = v_user and key = 'backdrop:' || v_backdrop) then
    return jsonb_build_object('status', 'not_owned', 'itemId', v_backdrop);
  end if;
  v_title := case when p_appearance ? 'title' then p_appearance ->> 'title' else v_current.title end;
  if v_title is distinct from v_current.title and v_title is not null and not exists (
      select 1 from public.reward_grants where user_id = v_user and key = v_title and kind in ('title', 'veteran')) then
    return jsonb_build_object('status', 'not_owned', 'itemId', v_title);
  end if;
  v_frame := case when p_appearance ? 'frame' then p_appearance ->> 'frame' else v_current.frame end;
  if v_frame is distinct from v_current.frame and v_frame is not null and not exists (
      select 1 from public.reward_grants where user_id = v_user and key = v_frame and kind = 'frame') then
    return jsonb_build_object('status', 'not_owned', 'itemId', v_frame);
  end if;

  v_styles := v_current.styles;
  if p_appearance ? 'styles' then
    if jsonb_typeof(p_appearance -> 'styles') <> 'object' then return jsonb_build_object('status', 'invalid_request', 'field', 'styles'); end if;
    for v_key, v_style in select key, value from jsonb_each(p_appearance -> 'styles') loop
      select i.id, i.mastery_path into v_item from public.cosmetic_items i where i.id = v_key and i.source = 'mastery';
      if not found or jsonb_typeof(v_style) <> 'object'
         or exists (select 1 from jsonb_object_keys(v_style) k where k not in ('palette', 'entrance')) then
        return jsonb_build_object('status', 'invalid_request', 'field', 'styles');
      end if;
      v_entry := coalesce(v_styles -> v_key, '{}'::jsonb);
      if v_style ? 'palette' then
        if v_style -> 'palette' = 'null'::jsonb then v_entry := v_entry - 'palette';
        else
          if v_style ->> 'palette' is distinct from
             (case v_item.mastery_path when 'loopkeeper' then 'solstice' when 'pathfinder' then 'aurora' else 'jetstream' end) then
            return jsonb_build_object('status', 'invalid_request', 'field', 'styles');
          end if;
          if not exists (select 1 from public.reward_grants where user_id = v_user and key = v_item.mastery_path || ':50') then
            return jsonb_build_object('status', 'not_owned', 'itemId', v_style ->> 'palette');
          end if;
          v_entry := v_entry || jsonb_build_object('palette', v_style ->> 'palette');
        end if;
      end if;
      if v_style ? 'entrance' then
        if jsonb_typeof(v_style -> 'entrance') <> 'boolean' then
          return jsonb_build_object('status', 'invalid_request', 'field', 'styles');
        end if;
        if (v_style ->> 'entrance')::boolean then
          if not exists (select 1 from public.reward_grants where user_id = v_user and key = v_item.mastery_path || ':100') then
            return jsonb_build_object('status', 'not_owned', 'itemId', v_key);
          end if;
          -- The time it was switched on, not the time of a later unrelated save.
          if coalesce((v_entry ->> 'entrance')::boolean, false) is false then
            v_entry := v_entry || jsonb_build_object('entrance', true, 'entranceAt', public.economy_now_ms());
          end if;
        else
          v_entry := v_entry - 'entrance' - 'entranceAt';
        end if;
      end if;
      v_styles := v_styles || jsonb_build_object(v_key, v_entry);
    end loop;
  end if;

  select coalesce(jsonb_object_agg(k, p_appearance -> k), '{}'::jsonb) into v_character
    from unnest(array['base', 'skin', 'hair', 'hairColour', 'eyes', 'facialHair', 'detail']) k where p_appearance ? k;
  v_result := public.appearance_write(v_user, coalesce(p_appearance ->> 'head', v_current.head),
    coalesce(p_appearance ->> 'outfit', v_current.outfit), coalesce(p_appearance ->> 'pack', v_current.pack), v_character);
  if v_result ->> 'status' <> 'ok' then return v_result; end if;
  update public.appearance set backdrop = v_backdrop, styles = v_styles, title = v_title, frame = v_frame,
      updated_at = public.economy_now_ms()
    where user_id = v_user and (backdrop, styles, title, frame) is distinct from (v_backdrop, v_styles, v_title, v_frame);
  return jsonb_build_object('status', 'ok', 'appearance', public.progression_appearance(v_user));
end;
$$;

-- Older apps see only the catalog and inventory they can draw.
create or replace function public.economy_state() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.economy_lock_user();
begin
  perform public.economy_ensure(v_user);
  return jsonb_build_object(
    'version', 'economy-v1', 'serverNow', public.economy_now_ms(),
    'wallet', (select jsonb_build_object('balance', balance) from public.wallets where user_id = v_user),
    'appearance', public.economy_appearance_json(v_user),
    -- A founder item is in the catalog only for the accounts that own it: nobody else ever sees it.
    'catalog', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'slot', i.slot, 'name', i.name,
        'description', i.description, 'price', i.price, 'source', i.source, 'unlockHint', i.unlock_hint,
        'sortOrder', i.sort_order) order by i.sort_order, i.id), '[]'::jsonb)
      from public.cosmetic_items i
      where i.source not in ('level', 'mastery') and case when i.source = 'founder'
          then exists (select 1 from public.inventory v where v.user_id = v_user and v.item_id = i.id)
          else i.available or exists (select 1 from public.inventory v where v.user_id = v_user and v.item_id = i.id)
        end),
    'inventory', (select coalesce(jsonb_agg(jsonb_build_object('itemId', v.item_id, 'source', v.source,
        'acquiredAt', v.acquired_at) order by v.acquired_at, v.item_id), '[]'::jsonb)
      from public.inventory v where v.user_id = v_user and v.source not in ('level', 'mastery')));
end;
$$;

-- Client contract -----------------------------------------------------------------------------------

-- A grant paid by an adventure also says when that adventure finished, so a late confirmation can be worded honestly.
create function public.progression_grant_json(g public.reward_grants) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('seq', g.seq, 'key', g.key, 'kind', g.kind, 'ref', g.ref, 'coins', g.coins,
    'origin', g.origin, 'grantedAt', g.granted_at)
    || coalesce((select jsonb_build_object('finishedAt', x.finished_at, 'mode', x.mode) from public.expeditions x
      where x.user_id = g.user_id
        and x.id = case when g.origin like 'adventure:%' then substr(g.origin, 11)::uuid end), '{}'::jsonb);
$$;

-- The signed-in player's own progression. A read never grants anything.
create function public.progression_view() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid;
  v_now bigint;
  v_xp bigint;
  v_day integer;
  v_today record;
  v_through bigint;
  v_pin public.objective_pins%rowtype;
begin
  v_user := public.economy_lock_user();
  if not public.progression_active() then return jsonb_build_object('status', 'inactive'); end if;
  perform public.economy_ensure(v_user);
  v_now := public.economy_now_ms();
  v_day := (v_now / 86400000)::integer;
  v_xp := coalesce((select xp from public.progress where user_id = v_user), 0);
  select * into v_today from public.progression_day(v_user, v_day);
  select coalesce((select through from public.reward_cursor where user_id = v_user), 0) into v_through;
  select * into v_pin from public.objective_pins where user_id = v_user;
  return jsonb_build_object(
    'status', 'ok', 'version', 'progression-v1', 'serverNow', v_now,
    'xp', v_xp, 'level', public.level_for_xp(v_xp),
    'items', (select jsonb_agg(jsonb_build_object('id', i.id, 'slot', i.slot, 'name', i.name, 'description', i.description,
        'price', null, 'source', i.source, 'unlockHint', i.unlock_hint, 'sortOrder', i.sort_order) order by i.sort_order)
      from public.cosmetic_items i where i.source in ('level', 'mastery')),
    'inventory', (select coalesce(jsonb_agg(jsonb_build_object('itemId', v.item_id, 'source', v.source,
        'acquiredAt', v.acquired_at) order by v.acquired_at, v.item_id), '[]'::jsonb)
      from public.inventory v where v.user_id = v_user and v.source in ('level', 'mastery')),
    'appearance', public.progression_appearance(v_user),
    'days', (select jsonb_build_object(
        'loopkeeper', count(*) filter (where path = 'loopkeeper'),
        'pathfinder', count(*) filter (where path = 'pathfinder'),
        'wayfarer', count(*) filter (where path = 'wayfarer'))
      from public.mastery_days where user_id = v_user),
    'today', jsonb_build_object('day', v_day, 'places', v_today.places, 'effortM', v_today.effort, 'loop', v_today.loop_closed,
      'paths', (select coalesce(jsonb_agg(path order by path), '[]'::jsonb) from public.mastery_days
        where user_id = v_user and day = v_day),
      'adventures', (select coalesce(jsonb_agg(jsonb_build_object('mode', x.mode, 'finishedAt', x.finished_at,
            'distanceM', (x.result ->> 'distanceM')::numeric,
            'places', (x.result ->> 'newCellCount')::bigint + floor((x.result ->> 'revisitedCellCount')::bigint / 5),
            'loop', coalesce(x.result -> 'capture' ->> 'status' = 'captured', false),
            'trialMet', public.progression_trial_met(x.mode, x.result)) order by x.finished_at), '[]'::jsonb)
        from public.expeditions x where x.user_id = v_user and x.finished_at >= v_day * 86400000::bigint
          and x.finished_at < (v_day + 1) * 86400000::bigint)),
    'honors', (select coalesce(jsonb_agg(key order by key), '[]'::jsonb) from public.reward_grants
      where user_id = v_user and kind not in ('coins', 'item')),
    'pin', case when v_pin.user_id is null then null else jsonb_build_object('objective', v_pin.objective, 'pinnedAt', v_pin.pinned_at) end,
    'receipts', (select coalesce(jsonb_agg(public.progression_grant_json(g) order by g.seq), '[]'::jsonb)
      from public.reward_grants g where g.user_id = v_user and g.seq > v_through),
    'history', (select coalesce(jsonb_agg(public.progression_grant_json(g) order by g.seq), '[]'::jsonb)
      from public.reward_grants g where g.user_id = v_user and g.origin = 'history'),
    -- How each piece of equipment and patch arrived, for the level replay.
    'unlocks', (select coalesce(jsonb_agg(public.progression_grant_json(g) order by g.seq), '[]'::jsonb)
      from public.reward_grants g where g.user_id = v_user and g.kind in ('item', 'patch')),
    -- The adventure that shows the earned crest: the one that paid it, else the earliest that meets the trial.
    'crest', (select jsonb_build_object('mode', x.mode, 'finishedAt', x.finished_at,
          'distanceM', (x.result ->> 'distanceM')::numeric,
          'newPlaces', (x.result ->> 'newCellCount')::bigint,
          'revisits', (x.result ->> 'revisitedCellCount')::bigint,
          'takenCells', coalesce((x.result -> 'capture' ->> 'takenCells')::integer, 0),
          'guildProtected', coalesce((x.result -> 'capture' ->> 'guildProtected')::integer, 0))
      from public.reward_grants g join public.expeditions x on x.user_id = g.user_id
      where g.user_id = v_user and g.key = 'trial:triple_compass' and public.progression_trial_met(x.mode, x.result)
      order by (g.origin = 'adventure:' || x.id) desc, x.finished_at, x.id limit 1),
    -- Adventures recorded before loops were captured: whether they closed one cannot be known.
    'unknownLoops', exists (select 1 from public.expeditions x where x.user_id = v_user and not x.result ? 'capture'));
end;
$$;

-- What one confirmed adventure added, whether or not it has been acknowledged.
create function public.progression_adventure(p_expedition uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid; v_row public.expeditions%rowtype; v_day integer;
begin
  v_user := public.economy_lock_user();
  if not public.progression_active() then return jsonb_build_object('status', 'inactive'); end if;
  select * into v_row from public.expeditions where user_id = v_user and id = p_expedition;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  v_day := (v_row.finished_at / 86400000)::integer;
  return jsonb_build_object('status', 'ok', 'day', v_day,
    'grants', (select coalesce(jsonb_agg(public.progression_grant_json(g) order by g.seq), '[]'::jsonb)
      from public.reward_grants g where g.user_id = v_user and g.origin = 'adventure:' || p_expedition),
    'paths', (select coalesce(jsonb_agg(path order by path), '[]'::jsonb) from public.mastery_days
      where user_id = v_user and expedition_id = p_expedition),
    'trialMet', public.progression_trial_met(v_row.mode, v_row.result));
end;
$$;

-- Acknowledges receipts up to a sequence number the client was given. Presentation only; it never moves back.
create function public.reward_ack(p_through bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.economy_lock_user(); v_max bigint; v_through bigint;
begin
  select coalesce(max(seq), 0) into v_max from public.reward_grants where user_id = v_user;
  insert into public.reward_cursor as c (user_id, through)
    values (v_user, least(greatest(coalesce(p_through, 0), 0), v_max))
    on conflict (user_id) do update set through = greatest(c.through, excluded.through)
    returning through into v_through;
  return jsonb_build_object('status', 'ok', 'through', v_through);
end;
$$;

-- One private pin. A finished objective stays pinned until it is removed or replaced.
create function public.objective_pin(p_objective text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.economy_lock_user(); v_days integer;
begin
  if p_objective is null then
    delete from public.objective_pins where user_id = v_user;
    return jsonb_build_object('status', 'ok', 'pin', null);
  end if;
  if p_objective <> 'trial:triple_compass' then
    if p_objective !~ '^(loopkeeper|pathfinder|wayfarer):[0-9]{1,5}$' then
      return jsonb_build_object('status', 'unknown_objective');
    end if;
    v_days := split_part(p_objective, ':', 2)::integer;
    if not (v_days in (1, 5, 20, 50, 100, 200) or (v_days > 0 and v_days % 365 = 0)) then
      return jsonb_build_object('status', 'unknown_objective');
    end if;
  end if;
  insert into public.objective_pins as p (user_id, objective, pinned_at)
    values (v_user, p_objective, public.economy_now_ms())
    on conflict (user_id) do update set objective = excluded.objective, pinned_at = excluded.pinned_at
      where p.objective <> excluded.objective;
  return jsonb_build_object('status', 'ok',
    'pin', (select jsonb_build_object('objective', objective, 'pinnedAt', pinned_at) from public.objective_pins where user_id = v_user));
end;
$$;

-- D30: the equipped backdrop is part of the showcase an authorized viewer already receives. Nothing else is added:
-- no inventory, no unlock date, no progress.
create or replace function public.player_profile(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_target uuid; v_row public.friendships%rowtype; v_friend boolean; v_out jsonb; v_guild public.guilds%rowtype;
begin
  select id into v_target from public.profiles where lower(display_name) = lower(coalesce(p_name, ''));
  if v_target is null or public.social_blocked(v_user, v_target) then return jsonb_build_object('status', 'not_found'); end if;
  if v_target = v_user then return jsonb_build_object('status', 'self'); end if;
  select * into v_row from public.friendships where user_low = least(v_user, v_target) and user_high = greatest(v_user, v_target);
  v_friend := found and v_row.status = 'accepted';
  v_out := jsonb_build_object('status', 'ok', 'name', public.social_name(v_target), 'look', public.social_look(v_target),
    'backdrop', coalesce((select backdrop from public.appearance where user_id = v_target), 'sunward'),
    'friendshipId', case when found and v_row.status in ('accepted', 'pending') then v_row.id end,
    'relation', case when v_friend then 'friend' when found and v_row.status = 'pending' and v_row.requester = v_user then 'requested'
                     when found and v_row.status = 'pending' then 'incoming' else 'none' end);
  if v_friend then
    v_out := v_out || jsonb_build_object(
      'level', public.level_for_xp(coalesce((select xp from public.progress where user_id = v_target), 0)),
      'since', (select extract(year from created_at)::integer from auth.users where id = v_target),
      'cards', coalesce((select jsonb_agg(public.social_card(s.user_id, s.expedition_id) order by s.shared_at desc, s.expedition_id desc)
                from (select * from public.capture_shares where user_id = v_target and audience = 'friends'
                      order by shared_at desc, expedition_id desc limit 12) s), '[]'::jsonb),
      'sharedCount', (select count(*) from public.capture_shares where user_id = v_target and audience = 'friends'));
  end if;
  if v_friend or (public.guild_of(v_user) is not null and public.guild_of(v_user) = public.guild_of(v_target)) then
    select g.* into v_guild from public.guilds g where g.id = public.guild_of(v_target) and g.disbanded_at is null;
    if found then v_out := v_out || jsonb_build_object('guild', jsonb_build_object('id', v_guild.id, 'name', v_guild.name, 'emblem', v_guild.emblem)); end if;
  end if;
  return v_out;
end;
$$;

revoke all on function public.progression_active(), public.progression_level_coins(integer),
  public.progression_grant(uuid, text, text, text, text, integer, boolean),
  public.progression_unlock_achievement(uuid, text), public.progression_settle_levels(uuid, text),
  public.progression_day(uuid, integer), public.progression_settle_day(uuid, integer, uuid),
  public.progression_settle_paths(uuid, text), public.progression_trial_met(text, jsonb),
  public.progression_new_item(text), public.appearance_write(uuid, text, text, text, jsonb),
  public.progression_appearance(uuid), public.progression_grant_json(public.reward_grants)
  from public, anon, authenticated;
revoke all on function public.progression_reconcile(uuid), public.progression_dry_run(), public.progression_activate()
  from public, anon, authenticated;
grant execute on function public.progression_reconcile(uuid), public.progression_dry_run(), public.progression_activate()
  to service_role;
revoke all on function public.appearance_save(jsonb), public.progression_view(), public.progression_adventure(uuid),
  public.reward_ack(bigint), public.objective_pin(text) from public, anon, service_role;
grant execute on function public.appearance_save(jsonb), public.progression_view(), public.progression_adventure(uuid),
  public.reward_ack(bigint), public.objective_pin(text) to authenticated;
