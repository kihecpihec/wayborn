-- M5 character personalization and the Founder's Crown (decision D24, design page 07b).
-- Additive on the economy migration: new appearance columns with the shipped look as default, a permanent
-- entitlement table, and the appearance of territory owners in territory_view. Personal appearance options are free
-- and never sold; the Founder's Crown is neither sold nor unlockable, only granted below to two named accounts.

-- Personal appearance ---------------------------------------------------------------------------------

alter table public.appearance
  add column base text not null default 'masculine' check (base in ('masculine', 'feminine')),
  add column skin text not null default 'peach'
    check (skin in ('porcelain', 'peach', 'honey', 'tan', 'brown', 'deep')),
  add column hair text not null default 'crop'
    check (hair in ('crop', 'buzz', 'sweep', 'curls', 'long', 'ponytail', 'bun', 'braids')),
  add column hair_colour text not null default 'ink'
    check (hair_colour in ('ink', 'brown', 'chestnut', 'auburn', 'ginger', 'blond', 'silver', 'ocean')),
  add column eyes text not null default 'umber' check (eyes in ('umber', 'hazel', 'green', 'blue', 'grey')),
  add column facial_hair text not null default 'none' check (facial_hair in ('none', 'stubble', 'moustache', 'beard')),
  add column detail text not null default 'none' check (detail in ('none', 'glasses', 'freckles', 'blush'));

-- The crown ---------------------------------------------------------------------------------------------

alter table public.cosmetic_items drop constraint cosmetic_items_source_check;
alter table public.cosmetic_items add constraint cosmetic_items_source_check
  check (source in ('starter', 'shop', 'achievement', 'founder'));

insert into public.cosmetic_items (id, slot, name, description, price, source, unlock_hint, sort_order) values
  ('founders_crown', 'head', 'Founder''s Crown', 'A gold crown set with a ruby and two sapphires, for the people who walked here first. It changes how you look, nothing else.', null, 'founder', null, 60);

alter table public.inventory drop constraint inventory_source_check;
alter table public.inventory add constraint inventory_source_check
  check (source in ('starter', 'shop', 'achievement', 'founder'));

-- Permanent cosmetic entitlements, granted by migration to account ids. No role, email domain, sign-up date or
-- administrator status ever grants one: a future developer or administrator gets nothing unless a new, reviewed
-- migration names their account. No foreign key to auth.users, so the grant is a fact about the account id.
create table public.cosmetic_entitlements (
  user_id uuid not null,
  item_id text not null references public.cosmetic_items(id),
  reason text not null check (reason <> ''),
  granted_at bigint not null,
  primary key (user_id, item_id)
);
alter table public.cosmetic_entitlements enable row level security;
revoke all on public.cosmetic_entitlements from public, anon, authenticated;
grant select on public.cosmetic_entitlements to authenticated;
create policy own_entitlements on public.cosmetic_entitlements for select to authenticated
  using (user_id = (select auth.uid()));

-- Immutable: a grant is never changed or taken back while the account exists. The one removal allowed is the
-- clean-up after the account itself was deleted.
create function public.cosmetic_entitlements_immutable() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' and not exists (select 1 from auth.users where id = old.user_id) then
    return old;
  end if;
  raise exception 'cosmetic_entitlements_immutable';
end;
$$;
revoke all on function public.cosmetic_entitlements_immutable() from public, anon, authenticated;
create trigger cosmetic_entitlements_immutable before update or delete on public.cosmetic_entitlements
  for each row execute function public.cosmetic_entitlements_immutable();
create trigger cosmetic_entitlements_no_truncate before truncate on public.cosmetic_entitlements
  for each statement execute function public.cosmetic_entitlements_immutable();

-- Ismar (account created 23 Nov 2026) and Hanan (account created 6 Dec 2026), by immutable account id.
insert into public.cosmetic_entitlements (user_id, item_id, reason, granted_at) values
  ('00151820-4002-4a9e-a37d-0f96934ab42c', 'founders_crown', 'founder', 1797033600000),
  ('cfde5ed7-641f-4742-9807-e86bd028dbd3', 'founders_crown', 'founder', 1797033600000);

-- A founder-only item can enter an inventory only for an entitled account, whatever code path tries.
create function public.inventory_entitlement_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.cosmetic_items i where i.id = new.item_id and i.source = 'founder')
     and (new.source <> 'founder' or not exists (
       select 1 from public.cosmetic_entitlements e where e.user_id = new.user_id and e.item_id = new.item_id)) then
    raise exception 'not_entitled';
  end if;
  return new;
end;
$$;
revoke all on function public.inventory_entitlement_guard() from public, anon, authenticated;
create trigger inventory_entitlement_guard before insert or update on public.inventory
  for each row execute function public.inventory_entitlement_guard();

-- Functions -------------------------------------------------------------------------------------------

-- Wallet, starter items, entitled items and appearance, created on first use. Hold the player lock.
create or replace function public.economy_ensure(p_user uuid) returns void
language plpgsql volatile set search_path = '' as $$
declare v_now bigint := public.economy_now_ms();
begin
  insert into public.wallets(user_id) values (p_user) on conflict do nothing;
  insert into public.inventory(user_id, item_id, source, acquired_at)
    select p_user, i.id, 'starter', v_now from public.cosmetic_items i where i.source = 'starter'
    on conflict do nothing;
  insert into public.inventory(user_id, item_id, source, acquired_at)
    select p_user, e.item_id, 'founder', v_now
    from public.cosmetic_entitlements e join public.cosmetic_items i on i.id = e.item_id and i.source = 'founder'
    where e.user_id = p_user
    on conflict do nothing;
  insert into public.appearance(user_id, head, outfit, pack, updated_at)
    values (p_user, 'gold_cap', 'trail_jacket', 'daypack', v_now) on conflict do nothing;
end;
$$;

-- An appearance as JSON. `public_look` leaves out the timestamp: that is what other players may see.
create function public.economy_appearance_json(p_user uuid, p_public boolean default false) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('head', a.head, 'outfit', a.outfit, 'pack', a.pack, 'base', a.base, 'skin', a.skin,
      'hair', a.hair, 'hairColour', a.hair_colour, 'eyes', a.eyes, 'facialHair', a.facial_hair, 'detail', a.detail)
    || case when p_public then '{}'::jsonb else jsonb_build_object('updatedAt', a.updated_at) end
  from public.appearance a where a.user_id = p_user;
$$;
revoke all on function public.economy_appearance_json(uuid, boolean) from public, anon, authenticated;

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
      where case when i.source = 'founder'
          then exists (select 1 from public.inventory v where v.user_id = v_user and v.item_id = i.id)
          else i.available or exists (select 1 from public.inventory v where v.user_id = v_user and v.item_id = i.id)
        end),
    'inventory', (select coalesce(jsonb_agg(jsonb_build_object('itemId', v.item_id, 'source', v.source,
        'acquiredAt', v.acquired_at) order by v.acquired_at, v.item_id), '[]'::jsonb)
      from public.inventory v where v.user_id = v_user));
end;
$$;

create or replace function public.purchase_item(p_item text, p_key text, p_expected_price integer) returns jsonb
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
  -- A founder item does not exist for anyone who does not own it.
  if not found or (v_item.source = 'founder' and not exists (
      select 1 from public.inventory where user_id = v_user and item_id = p_item)) then
    return jsonb_build_object('status', 'unknown_item');
  end if;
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

-- Saves the worn items and, when given, the personal character in one transaction. Nothing changes on any error.
drop function public.equip_appearance(text, text, text);
create function public.equip_appearance(p_head text, p_outfit text, p_pack text, p_character jsonb default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.economy_lock_user();
  v_wanted record;
  v_slot text;
  v_current public.appearance%rowtype;
  v_next public.appearance%rowtype;
  v_key text;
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

  select * into v_current from public.appearance where user_id = v_user;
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
    end loop;
    -- Only the fields that are sent change. Every value is checked against the same lists as the column checks.
    for v_key in select jsonb_object_keys(p_character) loop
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
    where user_id = v_user
      and (head, outfit, pack, base, skin, hair, hair_colour, eyes, facial_hair, detail)
        is distinct from (v_next.head, v_next.outfit, v_next.pack, v_next.base, v_next.skin, v_next.hair,
          v_next.hair_colour, v_next.eyes, v_next.facial_hair, v_next.detail);
  return jsonb_build_object('status', 'ok', 'appearance', public.economy_appearance_json(v_user));
end;
$$;
revoke all on function public.equip_appearance(text, text, text, jsonb) from public, anon, service_role;
grant execute on function public.equip_appearance(text, text, text, jsonb) to authenticated;

-- D04/D15 (amended by D24): the territory in the caller's own revealed map is labelled with the owner's display
-- name and the owner's current appearance. Both are shown only inside the caller's revealed map; the appearance
-- is the worn look and character, never an account id, a coin balance or an inventory.
create or replace function public.territory_view(p_after text default '', p_limit integer default 2000) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_size integer := least(greatest(coalesce(p_limit, 2000), 1), 2000);
  v_requests integer;
  v_cells jsonb;
  v_count integer;
  v_next text;
  v_owners jsonb;
begin
  if v_user is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  insert into public.territory_rate as r(user_id, window_start, requests)
    values (v_user, date_trunc('minute', clock_timestamp()), 1)
    on conflict (user_id) do update set window_start = date_trunc('minute', clock_timestamp()),
      requests = case when r.window_start = date_trunc('minute', clock_timestamp()) then r.requests + 1 else 1 end
    returning requests into v_requests;
  if v_requests > 120 then raise exception 'rate_limited'; end if;
  with page as (
    select t.cell, p.display_name as name, t.owner_id, t.owner_id = v_user as mine,
           case when t.owner_id = v_user then t.captured_at end as since
    from public.territory t join public.profiles p on p.id = t.owner_id
    where p.display_name is not null and t.cell > coalesce(p_after, '')
      and (exists (select 1 from public.discoveries d where d.user_id = v_user and d.cell = t.cell)
        or exists (select 1 from public.capture_reveals c where c.user_id = v_user and c.cell = t.cell))
    order by t.cell limit v_size
  )
  select coalesce(jsonb_agg(jsonb_build_array(g.cell, g.name, g.mine, g.since) order by g.cell), '[]'::jsonb),
         count(*), max(g.cell),
         (select coalesce(jsonb_object_agg(o.name, o.look), '{}'::jsonb)
            from (select distinct on (q.name) q.name, public.economy_appearance_json(q.owner_id, true) as look
                  from page q where public.economy_appearance_json(q.owner_id, true) is not null order by q.name) o)
    into v_cells, v_count, v_next, v_owners
  from page g;
  return jsonb_build_object('cells', v_cells, 'owners', v_owners,
    'next', case when v_count = v_size then v_next end,
    'asOf', floor(extract(epoch from clock_timestamp()) * 1000));
end;
$$;
