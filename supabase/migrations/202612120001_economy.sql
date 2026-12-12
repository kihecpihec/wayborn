-- M5 progression, coins, store, cosmetics and goals (contract: docs/m5-economy.md, trial values economy-v1;
-- D07, D09, D13, D14). Additive only: no existing table, function or progress-change type is altered.
-- Coins, ownership, goal windows, progress and rewards are the server's. Every mutation goes through a
-- security definer function that takes auth.uid(), and holds the per-player advisory lock.

-- Catalogs -----------------------------------------------------------------------------------------

create table public.cosmetic_items (
  id text primary key check (id ~ '^[a-z][a-z0-9_]*$'),
  slot text not null check (slot in ('head', 'outfit', 'pack')),
  name text not null check (name <> ''),
  description text not null,
  price integer check (price between 1 and 1000000),
  source text not null check (source in ('starter', 'shop', 'achievement')),
  unlock_hint text,
  sort_order integer not null,
  available boolean not null default true,
  check ((source = 'shop') = (price is not null))
);

create table public.goal_definitions (
  id text primary key check (id ~ '^[a-z][a-z0-9_]*$'),
  cadence text not null check (cadence in ('daily', 'weekly')),
  title text not null,
  subtitle text not null,
  metric text not null check (metric in ('distance_m', 'new_cells', 'captures', 'active_days', 'effort_distance',
    'effort_places')),
  target bigint not null check (target between 1 and 1000000000),
  modes text[] check (modes is null or (cardinality(modes) > 0 and modes <@ array['walk', 'run', 'cycle'])),
  xp integer not null check (xp between 0 and 1000000),
  coins integer not null check (coins between 0 and 1000000),
  icon text not null,
  sort_order integer not null,
  active boolean not null default true
);

create table public.achievement_definitions (
  id text primary key check (id ~ '^[a-z][a-z0-9_]*$'),
  title text not null,
  description text not null,
  metric text not null check (metric in ('adventures', 'places', 'level', 'captures', 'distance_m',
    'adventures_run', 'adventures_cycle')),
  target bigint not null check (target between 1 and 1000000000),
  coins integer not null check (coins between 0 and 1000000),
  unlock_item text references public.cosmetic_items(id),
  icon text not null,
  sort_order integer not null,
  active boolean not null default true
);

-- Per-player state ----------------------------------------------------------------------------------

create table public.wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance bigint not null default 0 check (balance >= 0)
);

create table public.coin_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  delta bigint not null check (delta <> 0),
  reason text not null check (reason in ('goal_reward', 'achievement_reward', 'purchase')),
  key text not null check (key <> ''),
  ref text not null,
  balance_after bigint not null check (balance_after >= 0),
  economy_version text not null,
  created_at bigint not null,
  unique (user_id, reason, key)
);
create index coin_ledger_user on public.coin_ledger (user_id, id);

create table public.inventory (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null references public.cosmetic_items(id),
  source text not null check (source in ('starter', 'shop', 'achievement')),
  acquired_at bigint not null,
  ledger_id bigint references public.coin_ledger(id) deferrable initially deferred,
  primary key (user_id, item_id)
);

create table public.appearance (
  user_id uuid primary key references auth.users(id) on delete cascade,
  head text not null references public.cosmetic_items(id),
  outfit text not null references public.cosmetic_items(id),
  pack text not null references public.cosmetic_items(id),
  updated_at bigint not null
);

-- No foreign key to the definition: a claim is history and outlives catalog changes.
create table public.goal_claims (
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id text not null,
  window_start bigint not null check (window_start >= 0),
  xp integer not null check (xp >= 0),
  coins integer not null check (coins >= 0),
  claimed_at bigint not null,
  economy_version text not null,
  primary key (user_id, goal_id, window_start)
);

create table public.achievements (
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_id text not null references public.achievement_definitions(id),
  unlocked_at bigint not null,
  primary key (user_id, achievement_id)
);

-- The ledger is append-only for every role. The one removal allowed is the cascade of an account
-- deletion, recognisable because the account row is already gone.
create function public.coin_ledger_append_only() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if not exists (select 1 from auth.users where id = old.user_id) then
      return old;
    end if;
  end if;
  raise exception 'coin_ledger_append_only';
end;
$$;
revoke all on function public.coin_ledger_append_only() from public, anon, authenticated;
create trigger coin_ledger_append_only before update or delete on public.coin_ledger
  for each row execute function public.coin_ledger_append_only();
create trigger coin_ledger_no_truncate before truncate on public.coin_ledger
  for each statement execute function public.coin_ledger_append_only();

-- Row-level security ---------------------------------------------------------------------------------

alter table public.cosmetic_items enable row level security;
alter table public.goal_definitions enable row level security;
alter table public.achievement_definitions enable row level security;
alter table public.wallets enable row level security;
alter table public.coin_ledger enable row level security;
alter table public.inventory enable row level security;
alter table public.appearance enable row level security;
alter table public.goal_claims enable row level security;
alter table public.achievements enable row level security;
revoke all on public.cosmetic_items, public.goal_definitions, public.achievement_definitions, public.wallets,
  public.coin_ledger, public.inventory, public.appearance, public.goal_claims, public.achievements
  from public, anon, authenticated;
grant select on public.cosmetic_items, public.goal_definitions, public.achievement_definitions, public.wallets,
  public.coin_ledger, public.inventory, public.appearance, public.goal_claims, public.achievements
  to authenticated;
create policy catalog_cosmetics on public.cosmetic_items for select to authenticated using (true);
create policy catalog_goals on public.goal_definitions for select to authenticated using (true);
create policy catalog_achievements on public.achievement_definitions for select to authenticated using (true);
create policy own_wallet on public.wallets for select to authenticated using (user_id = (select auth.uid()));
create policy own_coin_ledger on public.coin_ledger for select to authenticated using (user_id = (select auth.uid()));
create policy own_inventory on public.inventory for select to authenticated using (user_id = (select auth.uid()));
create policy own_appearance on public.appearance for select to authenticated using (user_id = (select auth.uid()));
create policy own_goal_claims on public.goal_claims for select to authenticated using (user_id = (select auth.uid()));
create policy own_achievements on public.achievements for select to authenticated using (user_id = (select auth.uid()));

-- Trial catalog economy-v1 ---------------------------------------------------------------------------

insert into public.cosmetic_items (id, slot, name, description, price, source, unlock_hint, sort_order) values
  ('gold_cap', 'head', 'Gold cap', 'The cap every explorer sets out with.', null, 'starter', null, 10),
  ('straw_hat', 'head', 'Straw hat', 'A wide brim for sunny paths.', 90, 'shop', null, 20),
  ('star_beanie', 'head', 'Star beanie', 'A warm knit with a star.', 120, 'shop', null, 30),
  ('goggle_cap', 'head', 'Goggle cap', 'A cap with goggles ready.', 150, 'shop', null, 40),
  ('ranger_hat', 'head', 'Ranger hat', 'Worn by those who have been far and wide.', null, 'achievement',
    'Discover 1,000 places', 50),
  ('trail_jacket', 'outfit', 'Trail jacket', 'The dependable starting jacket.', null, 'starter', null, 110),
  ('rain_slicker', 'outfit', 'Rain slicker', 'Bright and dry in any weather.', 160, 'shop', null, 120),
  ('rust_poncho', 'outfit', 'Rust poncho', 'A roomy layer in warm rust.', 220, 'shop', null, 130),
  ('star_coat', 'outfit', 'Star coat', 'A coat for night walkers.', 300, 'shop', null, 140),
  ('ranger_coat', 'outfit', 'Ranger coat', 'The coat of a seasoned explorer.', null, 'achievement',
    'Reach level 10', 150),
  ('daypack', 'pack', 'Daypack', 'Room for the essentials.', null, 'starter', null, 210),
  ('map_tube_pack', 'pack', 'Map tube pack', 'Keeps your maps rolled and safe.', 260, 'shop', null, 220),
  ('lantern_pack', 'pack', 'Lantern pack', 'A light that travels with you.', 480, 'shop', null, 230),
  ('bedroll', 'pack', 'Bedroll', 'For the longest journeys.', null, 'achievement', 'Cover 100 km', 240);

insert into public.goal_definitions
  (id, cadence, title, subtitle, metric, target, modes, xp, coins, icon, sort_order) values
  ('daily_distance', 'daily', 'Daily distance', 'Walk 3 km, run 4 km or ride 10 km. Mixed activities add up.',
    'effort_distance', 3000, null, 40, 10, 'boot', 10),
  ('daily_places', 'daily', 'Discover 20 new places', 'Or revisit known ground: 5 revisited places count as 1 new.',
    'effort_places', 20, null, 60, 18, 'compass', 20),
  ('daily_close_loop', 'daily', 'Close one loop', 'Capture ground with a closed route', 'captures', 1,
    null, 80, 10, 'loop', 30),
  ('weekly_explore_5_days', 'weekly', 'Explore on 5 days', 'One adventure a day is enough', 'active_days', 5,
    null, 180, 40, 'calendar', 40);

insert into public.achievement_definitions
  (id, title, description, metric, target, coins, unlock_item, icon, sort_order) values
  ('first_steps', 'First steps', 'Finish your first adventure.', 'adventures', 1, 10, null, 'boot', 10),
  ('regular', 'Regular', 'Finish 10 adventures.', 'adventures', 10, 30, null, 'calendar', 20),
  ('veteran', 'Veteran', 'Finish 50 adventures.', 'adventures', 50, 100, null, 'calendar', 30),
  ('trailblazer', 'Trailblazer', 'Discover 1,000 places.', 'places', 1000, 40, 'ranger_hat', 'compass', 40),
  ('cartographer', 'Cartographer', 'Discover 5,000 places.', 'places', 5000, 100, null, 'compass', 50),
  ('level_5', 'Level 5', 'Reach level 5.', 'level', 5, 15, null, 'xp', 60),
  ('level_10', 'Level 10', 'Reach level 10.', 'level', 10, 50, 'ranger_coat', 'xp', 70),
  ('first_loop', 'First loop', 'Capture ground with a closed loop.', 'captures', 1, 20, null, 'loop', 80),
  ('ten_km', 'Ten kilometres', 'Cover 10 km in total.', 'distance_m', 10000, 15, null, 'boot', 90),
  ('hundred_km', 'Hundred kilometres', 'Cover 100 km in total.', 'distance_m', 100000, 80, 'bedroll', 'boot', 100),
  ('first_run', 'First run', 'Finish your first run.', 'adventures_run', 1, 10, null, 'boot', 110),
  ('first_ride', 'First ride', 'Finish your first ride.', 'adventures_cycle', 1, 10, null, 'boot', 120);

-- Internal helpers (no client privilege) --------------------------------------------------------------

create function public.economy_now_ms() returns bigint
language sql volatile set search_path = '' as $$
  select floor(extract(epoch from clock_timestamp()) * 1000)::bigint;
$$;

-- The signed-in player, holding the per-player lock until the transaction ends.
create function public.economy_lock_user() returns uuid
language plpgsql volatile set search_path = '' as $$
declare v_user uuid := (select auth.uid());
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 1));
  return v_user;
end;
$$;

-- Wallet, starter items and appearance, created on first use. Call only while holding the player lock.
create function public.economy_ensure(p_user uuid) returns void
language plpgsql volatile set search_path = '' as $$
declare v_now bigint := public.economy_now_ms();
begin
  insert into public.wallets(user_id) values (p_user) on conflict do nothing;
  insert into public.inventory(user_id, item_id, source, acquired_at)
    select p_user, i.id, 'starter', v_now from public.cosmetic_items i where i.source = 'starter'
    on conflict do nothing;
  insert into public.appearance(user_id, head, outfit, pack, updated_at)
    values (p_user, 'gold_cap', 'trail_jacket', 'daypack', v_now) on conflict do nothing;
end;
$$;

-- One wallet movement and its ledger row. The (user, reason, key) constraint makes a second one impossible,
-- and the balance constraint makes an overdraft impossible.
create function public.economy_post(p_user uuid, p_delta bigint, p_reason text, p_key text, p_ref text)
returns bigint
language plpgsql volatile set search_path = '' as $$
declare v_balance bigint; v_id bigint;
begin
  update public.wallets set balance = balance + p_delta where user_id = p_user returning balance into v_balance;
  insert into public.coin_ledger(user_id, delta, reason, key, ref, balance_after, economy_version, created_at)
    values (p_user, p_delta, p_reason, p_key, p_ref, v_balance, 'economy-v1', public.economy_now_ms())
    returning id into v_id;
  return v_id;
end;
$$;

-- A goal's progress inside [p_start, p_end), from confirmed expeditions only. `eligible` counts those the
-- server received before the end of the grace period; `reached` also counts the late ones.
create function public.economy_goal_progress(
  p_user uuid, p_metric text, p_modes text[], p_start bigint, p_end bigint, p_grace bigint,
  out eligible bigint, out reached bigint
) language sql stable set search_path = '' as $$
  with e as (
    select x.finished_at, x.result, x.received_at < p_end + p_grace as in_time,
      -- Effort towards a shared distance goal, in walking metres (D23): 3 km walking = 4 km running = 10 km cycling.
      (x.result ->> 'distanceM')::numeric * case x.mode when 'walk' then 1 when 'run' then 0.75
        when 'cycle' then 0.3 else 0 end as effort
    from public.expeditions x
    where x.user_id = p_user and x.finished_at >= p_start and x.finished_at < p_end
      and (p_modes is null or x.mode = any (p_modes))
  )
  select
    case p_metric
      when 'distance_m' then floor(coalesce(sum((result ->> 'distanceM')::double precision) filter (where in_time), 0))
      when 'effort_distance' then floor(coalesce(sum(effort) filter (where in_time), 0))
      when 'new_cells' then coalesce(sum((result ->> 'newCellCount')::bigint) filter (where in_time), 0)
      when 'effort_places' then coalesce(sum((result ->> 'newCellCount')::bigint) filter (where in_time), 0)
        + floor(coalesce(sum(coalesce((result ->> 'revisitedCellCount')::bigint, 0)) filter (where in_time), 0) / 5)
      when 'captures' then count(*) filter (where in_time and result -> 'capture' ->> 'status' = 'captured')
      when 'active_days' then count(distinct finished_at / 86400000) filter (where in_time)
    end::bigint,
    case p_metric
      when 'distance_m' then floor(coalesce(sum((result ->> 'distanceM')::double precision), 0))
      when 'effort_distance' then floor(coalesce(sum(effort), 0))
      when 'effort_places' then coalesce(sum((result ->> 'newCellCount')::bigint), 0)
        + floor(coalesce(sum(coalesce((result ->> 'revisitedCellCount')::bigint, 0)), 0) / 5)
      when 'new_cells' then coalesce(sum((result ->> 'newCellCount')::bigint), 0)
      when 'captures' then count(*) filter (where result -> 'capture' ->> 'status' = 'captured')
      when 'active_days' then count(distinct finished_at / 86400000)
    end::bigint
  from e;
$$;

-- Start of the UTC window containing p_at. Weeks start on Monday; 1970-01-01 was a Thursday.
create function public.economy_window_start(p_cadence text, p_at bigint) returns bigint
language sql immutable set search_path = '' as $$
  select case p_cadence
    when 'daily' then p_at - p_at % 86400000
    else p_at - (p_at + 3 * 86400000) % 604800000
  end;
$$;

revoke all on function public.economy_now_ms(), public.economy_lock_user(), public.economy_ensure(uuid),
  public.economy_post(uuid, bigint, text, text, text),
  public.economy_goal_progress(uuid, text, text[], bigint, bigint, bigint),
  public.economy_window_start(text, bigint)
  from public, anon, authenticated;

-- Client RPCs -----------------------------------------------------------------------------------------

create function public.economy_state() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.economy_lock_user();
begin
  perform public.economy_ensure(v_user);
  return jsonb_build_object(
    'version', 'economy-v1', 'serverNow', public.economy_now_ms(),
    'wallet', (select jsonb_build_object('balance', balance) from public.wallets where user_id = v_user),
    'appearance', (select jsonb_build_object('head', head, 'outfit', outfit, 'pack', pack, 'updatedAt', updated_at)
      from public.appearance where user_id = v_user),
    'catalog', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'slot', i.slot, 'name', i.name,
        'description', i.description, 'price', i.price, 'source', i.source, 'unlockHint', i.unlock_hint,
        'sortOrder', i.sort_order) order by i.sort_order, i.id), '[]'::jsonb)
      from public.cosmetic_items i
      where i.available or exists (select 1 from public.inventory v where v.user_id = v_user and v.item_id = i.id)),
    'inventory', (select coalesce(jsonb_agg(jsonb_build_object('itemId', v.item_id, 'source', v.source,
        'acquiredAt', v.acquired_at) order by v.acquired_at, v.item_id), '[]'::jsonb)
      from public.inventory v where v.user_id = v_user));
end;
$$;

create function public.wallet_history(p_before bigint default null, p_limit integer default 30) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_size integer := least(greatest(coalesce(p_limit, 30), 1), 100);
  v_all jsonb;
  v_next bigint;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'delta', s.delta, 'reason', s.reason, 'key', s.key,
      'ref', s.ref, 'balanceAfter', s.balance_after, 'createdAt', s.created_at) order by s.id desc), '[]'::jsonb)
    into v_all
  from (
    select * from public.coin_ledger l
    where l.user_id = v_user and (p_before is null or l.id < p_before)
    order by l.id desc limit v_size + 1
  ) s;
  if jsonb_array_length(v_all) > v_size then
    v_all := v_all - v_size; -- the extra row only proved there is another page
    v_next := (v_all -> (v_size - 1) ->> 'id')::bigint;
  end if;
  return jsonb_build_object('entries', v_all, 'next', v_next);
end;
$$;

create function public.purchase_item(p_item text, p_key text, p_expected_price integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid;
  v_item public.cosmetic_items%rowtype;
  v_entry public.coin_ledger%rowtype;
  v_balance bigint;
  v_ledger bigint;
begin
  v_user := public.economy_lock_user();
  if p_key is null or p_key !~ '^[A-Za-z0-9_-]{8,64}$' or p_expected_price is null or p_expected_price < 0 then
    return jsonb_build_object('status', 'invalid_request');
  end if;
  perform public.economy_ensure(v_user);

  select * into v_entry from public.coin_ledger where user_id = v_user and reason = 'purchase' and key = p_key;
  if found then
    if v_entry.ref is distinct from p_item then
      return jsonb_build_object('status', 'key_conflict');
    end if;
    return jsonb_build_object('status', 'ok', 'itemId', v_entry.ref, 'price', -v_entry.delta,
      'balance', v_entry.balance_after, 'replayed', true);
  end if;

  select * into v_item from public.cosmetic_items where id = p_item;
  if not found then return jsonb_build_object('status', 'unknown_item'); end if;
  if v_item.source <> 'shop' or not v_item.available then return jsonb_build_object('status', 'not_for_sale'); end if;
  if exists (select 1 from public.inventory where user_id = v_user and item_id = p_item) then
    return jsonb_build_object('status', 'already_owned');
  end if;
  select balance into v_balance from public.wallets where user_id = v_user for update;
  if p_expected_price <> v_item.price then
    return jsonb_build_object('status', 'price_changed', 'price', v_item.price, 'balance', v_balance);
  end if;
  if v_balance < v_item.price then
    return jsonb_build_object('status', 'insufficient_funds', 'price', v_item.price, 'balance', v_balance,
      'shortfall', v_item.price - v_balance);
  end if;

  v_ledger := public.economy_post(v_user, -v_item.price, 'purchase', p_key, p_item);
  insert into public.inventory(user_id, item_id, source, acquired_at, ledger_id)
    values (v_user, p_item, 'shop', public.economy_now_ms(), v_ledger);
  return jsonb_build_object('status', 'ok', 'itemId', p_item, 'price', v_item.price,
    'balance', v_balance - v_item.price, 'replayed', false);
end;
$$;

create function public.equip_appearance(p_head text, p_outfit text, p_pack text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.economy_lock_user();
  v_wanted record;
  v_slot text;
  v_appearance jsonb;
begin
  perform public.economy_ensure(v_user);
  for v_wanted in select * from (values ('head', p_head), ('outfit', p_outfit), ('pack', p_pack)) w(slot, item) loop
    select slot into v_slot from public.cosmetic_items where id = v_wanted.item;
    if not found then
      return jsonb_build_object('status', 'unknown_item', 'itemId', v_wanted.item);
    end if;
    if v_slot <> v_wanted.slot then
      return jsonb_build_object('status', 'wrong_slot', 'itemId', v_wanted.item);
    end if;
    if not exists (select 1 from public.inventory where user_id = v_user and item_id = v_wanted.item) then
      return jsonb_build_object('status', 'not_owned', 'itemId', v_wanted.item);
    end if;
  end loop;
  -- Saving the look already worn changes nothing, including its timestamp.
  update public.appearance set head = p_head, outfit = p_outfit, pack = p_pack, updated_at = public.economy_now_ms()
    where user_id = v_user and (head, outfit, pack) is distinct from (p_head, p_outfit, p_pack);
  select jsonb_build_object('head', head, 'outfit', outfit, 'pack', pack, 'updatedAt', updated_at)
    into v_appearance from public.appearance where user_id = v_user;
  return jsonb_build_object('status', 'ok', 'appearance', v_appearance);
end;
$$;

create function public.goals_view() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  c_grace constant bigint := 86400000; -- 24 h
  v_user uuid := (select auth.uid());
  v_now bigint := public.economy_now_ms();
  v_window record;
  v_goals jsonb;
  v_windows jsonb := '[]'::jsonb;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  for v_window in
    select c.cadence, s.start, s.start + c.length as "end", s.back = 0 as current
    from (values ('daily', 86400000::bigint, 1), ('weekly', 604800000::bigint, 2)) c(cadence, length, ord)
    cross join lateral (
      select b.back, public.economy_window_start(c.cadence, v_now) - b.back * c.length as start
      from (values (0), (1)) b(back)
    ) s
    where s.back = 0 or v_now < s.start + c.length + c_grace
    order by c.ord, s.back
  loop
    select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'title', g.title, 'subtitle', g.subtitle,
        'metric', g.metric, 'target', g.target, 'modes', g.modes, 'xp', coalesce(k.xp, g.xp),
        'coins', coalesce(k.coins, g.coins), 'icon', g.icon, 'progress', p.eligible,
        'status', case when k.goal_id is not null then 'claimed' when p.eligible >= g.target then 'complete'
          else 'in_progress' end,
        'claimedAt', k.claimed_at) order by g.sort_order, g.id), '[]'::jsonb)
      into v_goals
    from public.goal_definitions g
    cross join lateral public.economy_goal_progress(v_user, g.metric, g.modes, v_window.start, v_window."end", c_grace) p
    left join public.goal_claims k on k.user_id = v_user and k.goal_id = g.id and k.window_start = v_window.start
    where g.cadence = v_window.cadence and g.active;
    v_windows := v_windows || jsonb_build_array(jsonb_build_object('cadence', v_window.cadence,
      'start', v_window.start, 'end', v_window."end", 'claimUntil', v_window."end" + c_grace,
      'current', v_window.current, 'goals', v_goals));
  end loop;
  return jsonb_build_object('version', 'economy-v1', 'serverNow', v_now, 'graceMs', c_grace, 'windows', v_windows);
end;
$$;

create function public.goal_claim(p_goal text, p_window_start bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c_grace constant bigint := 86400000;
  v_user uuid;
  v_now bigint;
  v_goal public.goal_definitions%rowtype;
  v_claim public.goal_claims%rowtype;
  v_end bigint;
  v_progress bigint;
  v_replayed boolean := false;
  v_totals jsonb;
begin
  v_user := public.economy_lock_user();
  perform public.economy_ensure(v_user);
  v_now := public.economy_now_ms(); -- read after the lock: a wait never extends a window

  -- A retry returns the stored claim, even after its window closed or the goal was retired.
  select * into v_claim from public.goal_claims
    where user_id = v_user and goal_id = p_goal and window_start = p_window_start;
  if found then
    v_replayed := true;
  else
    select * into v_goal from public.goal_definitions where id = p_goal and active;
    if not found then return jsonb_build_object('status', 'unknown_goal'); end if;
    if p_window_start is null or p_window_start < 0 or p_window_start > v_now
       or public.economy_window_start(v_goal.cadence, p_window_start) <> p_window_start then
      return jsonb_build_object('status', 'invalid_window');
    end if;
    v_end := p_window_start + case v_goal.cadence when 'daily' then 86400000 else 604800000 end;
    if v_now >= v_end + c_grace then return jsonb_build_object('status', 'window_closed'); end if;
    select p.eligible into v_progress
      from public.economy_goal_progress(v_user, v_goal.metric, v_goal.modes, p_window_start, v_end, c_grace) p;
    if v_progress < v_goal.target then
      return jsonb_build_object('status', 'not_complete', 'progress', v_progress, 'target', v_goal.target);
    end if;
    insert into public.goal_claims(user_id, goal_id, window_start, xp, coins, claimed_at, economy_version)
      values (v_user, p_goal, p_window_start, v_goal.xp, v_goal.coins, v_now, 'economy-v1')
      returning * into v_claim;
    -- finalize_expedition takes the same progress row lock, so neither write loses the other's XP.
    insert into public.progress(user_id) values (v_user) on conflict do nothing;
    update public.progress set xp = xp + v_goal.xp where user_id = v_user;
    if v_goal.coins > 0 then
      perform public.economy_post(v_user, v_goal.coins, 'goal_reward', p_goal || ':' || p_window_start, p_goal);
    end if;
  end if;

  select jsonb_build_object('xp', coalesce(p.xp, 0), 'level', public.level_for_xp(coalesce(p.xp, 0)),
      'balance', w.balance) into v_totals
    from public.wallets w left join public.progress p on p.user_id = w.user_id
    where w.user_id = v_user;
  return jsonb_build_object('status', 'ok', 'goalId', v_claim.goal_id, 'windowStart', v_claim.window_start,
    'xp', v_claim.xp, 'coins', v_claim.coins, 'totals', v_totals, 'replayed', v_replayed);
end;
$$;

-- Windows of the last p_days days (1 to 90, default 14), the running one included.
create function public.goals_history(p_days integer default 14) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  c_grace constant bigint := 86400000;
  v_user uuid := (select auth.uid());
  v_now bigint := public.economy_now_ms();
  v_since bigint;
  v_entries jsonb;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  v_since := v_now - least(greatest(coalesce(p_days, 14), 1), 90) * 86400000::bigint;
  with windows as (
    select c.cadence, s.start, s.start + c.length as "end"
    from (values ('daily', 86400000::bigint), ('weekly', 604800000::bigint)) c(cadence, length)
    cross join lateral (
      select public.economy_window_start(c.cadence, v_now) - n.back * c.length as start
      from generate_series(0, 91) n(back)
    ) s
    where s.start + c.length > v_since
  ), entries as (
    select g.id, g.sort_order, w.cadence, w.start, w."end", g.title, g.target, p.eligible, p.reached,
      k.claimed_at, coalesce(k.xp, g.xp) as xp, coalesce(k.coins, g.coins) as coins,
      case
        when k.goal_id is not null then 'claimed'
        when p.eligible >= g.target then case when v_now < w."end" + c_grace then 'complete' else 'lapsed' end
        when p.reached >= g.target then 'late'
        when v_now < w."end" + c_grace then 'in_progress'
        else 'missed'
      end as status
    from windows w
    join public.goal_definitions g on g.cadence = w.cadence
    left join public.goal_claims k on k.user_id = v_user and k.goal_id = g.id and k.window_start = w.start
    cross join lateral public.economy_goal_progress(v_user, g.metric, g.modes, w.start, w."end", c_grace) p
    where g.active or k.goal_id is not null
  )
  select coalesce(jsonb_agg(jsonb_build_object('goalId', e.id, 'cadence', e.cadence, 'windowStart', e.start,
      'windowEnd', e."end", 'title', e.title, 'status', e.status, 'xp', e.xp, 'coins', e.coins,
      'progress', case when e.status = 'late' then e.reached else e.eligible end, 'target', e.target,
      'claimedAt', e.claimed_at) order by e.start desc, e.cadence, e.sort_order, e.id), '[]'::jsonb)
    into v_entries from entries e;
  return jsonb_build_object('entries', v_entries);
end;
$$;

create function public.achievements_view() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.economy_lock_user();
  v_now bigint := public.economy_now_ms();
  v_metrics jsonb;
  v_definition public.achievement_definitions%rowtype;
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
    select d.* from public.achievement_definitions d
    where d.active and (v_metrics ->> d.metric)::bigint >= d.target
      and not exists (select 1 from public.achievements a where a.user_id = v_user and a.achievement_id = d.id)
    order by d.sort_order, d.id
  loop
    insert into public.achievements(user_id, achievement_id, unlocked_at) values (v_user, v_definition.id, v_now);
    if v_definition.coins > 0 then
      perform public.economy_post(v_user, v_definition.coins, 'achievement_reward', v_definition.id, v_definition.id);
    end if;
    if v_definition.unlock_item is not null then
      insert into public.inventory(user_id, item_id, source, acquired_at)
        values (v_user, v_definition.unlock_item, 'achievement', v_now) on conflict do nothing;
    end if;
    v_new := v_new || v_definition.id;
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

create function public.records() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_result jsonb;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  with e as (
    select mode, (result ->> 'distanceM')::double precision as distance
    from public.expeditions where user_id = v_user
  )
  select jsonb_build_object(
      'adventures', (select count(*) from e),
      'distanceM', (select coalesce(sum(distance), 0) from e),
      'discoveredCells', coalesce((select discovered_cells from public.progress where user_id = v_user), 0),
      'territoryCells', (select count(*) from public.territory where owner_id = v_user),
      'longestM', (select coalesce(max(distance), 0) from e),
      'byMode', (select jsonb_object_agg(m.mode, jsonb_build_object(
          'adventures', (select count(*) from e where e.mode = m.mode),
          'distanceM', (select coalesce(sum(distance), 0) from e where e.mode = m.mode)))
        from (values ('walk'), ('run'), ('cycle')) m(mode)))
    into v_result;
  return v_result;
end;
$$;

revoke all on function public.economy_state(), public.wallet_history(bigint, integer),
  public.purchase_item(text, text, integer), public.equip_appearance(text, text, text), public.goals_view(),
  public.goal_claim(text, bigint), public.goals_history(integer), public.achievements_view(), public.records()
  from public, anon, service_role;
grant execute on function public.economy_state(), public.wallet_history(bigint, integer),
  public.purchase_item(text, text, integer), public.equip_appearance(text, text, text), public.goals_view(),
  public.goal_claim(text, bigint), public.goals_history(integer), public.achievements_view(), public.records()
  to authenticated;
