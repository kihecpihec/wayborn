-- Clothes (decision "Clothes, hair and no hat", approved by Ismar on 24 December 2026; change 0059).
--
--  1. Eighteen things to wear: "No hat", the headscarf and the Trail skirt for everyone, eleven in the shop, and four that an
--     achievement gives. Players who already have the achievement receive theirs here.
--  2. Thirteen more hairstyles, free like all hair.
--  3. The achievement "Firefly keeper": 30 collected daily goals, counting the ones collected before today.
--
-- Clothes only change how a character looks. They never touch XP, distance or territory.
--
-- Older apps can't draw any of this. They keep reading `economy_state` and `progression_view`, where the new things are left
-- out, a worn one reads as that slot's starter and new hair as the closest they know. Sending that stand-in back never
-- replaces the real choice. An app that draws clothes reads `wardrobe_view` and says `"drawn": "clothes"` when it saves.
-- Rollback: set the functions back and `available = false` on the new items. What was bought or earned stays.

alter table public.cosmetic_items add column drawn_since integer not null default 1 check (drawn_since between 1 and 2);

insert into public.cosmetic_items (id, slot, name, description, price, source, unlock_hint, sort_order, drawn_since) values
  ('none', 'head', 'No hat', 'Your hair, and nothing on it.', null, 'starter', null, 5, 2),
  ('headscarf', 'head', 'Headscarf', 'Covers all of your hair.', null, 'starter', null, 12, 2),
  ('flower_crown', 'head', 'Flower crown', 'Picked this morning, just for you.', 100, 'shop', null, 25, 2),
  ('rain_cloud', 'head', 'Rain cloud', 'It follows you. It means well.', 450, 'shop', null, 45, 2),
  ('ember_crown', 'head', 'Ember crown', 'Real fire. It doesn’t bite.', 550, 'shop', null, 46, 2),
  ('trail_skirt', 'outfit', 'Trail skirt', 'Swings well on a long path.', null, 'starter', null, 115, 2),
  ('breeze_set', 'outfit', 'Breeze set', 'Wide and light for hot days.', 160, 'shop', null, 121, 2),
  ('overalls', 'outfit', 'Overalls', 'Pockets for every pebble.', 180, 'shop', null, 122, 2),
  ('climber', 'outfit', 'Climber', 'Made for steep places.', 200, 'shop', null, 125, 2),
  ('meadow_dress', 'outfit', 'Meadow dress', 'Smells of summer grass.', 240, 'shop', null, 132, 2),
  ('puffer', 'outfit', 'Puffer jacket', 'Like walking in a warm cloud.', 260, 'shop', null, 134, 2),
  ('duster', 'outfit', 'Duster coat', 'For roads that never end.', 320, 'shop', null, 142, 2),
  ('starlight_gown', 'outfit', 'Starlight gown', 'Sewn from a clear night.', 400, 'shop', null, 144, 2),
  ('galaxy_coat', 'outfit', 'Galaxy coat', 'A whole sky, drifting by.', 500, 'shop', null, 146, 2),
  ('spark_runner', 'outfit', 'Spark runner', 'Every step throws sparks.', null, 'achievement', 'Close your first loop', 151, 2),
  ('wind_cape', 'outfit', 'Wind cape', 'The wind knows your name.', null, 'achievement', 'Finish 50 adventures', 152, 2),
  ('map_poncho', 'outfit', 'Map poncho', 'The route on it draws itself.', null, 'achievement', 'Discover 5,000 places', 153, 2),
  ('glider_wings', 'pack', 'Glider wings', 'Canvas, wood and a little hope.', 600, 'shop', null, 235, 2),
  ('firefly_lantern', 'pack', 'Firefly lantern', 'Thirty fireflies and a friend.', null, 'achievement', 'Collect 30 daily goals', 241, 2);

-- In place, as in 202612290001: each text must match exactly once or the migration stops without changing anything.
create or replace function pg_temp.patch(p_name text, p_old text, p_new text) returns void
language plpgsql as $$
declare v_oid oid; v_def text;
begin
  select p.oid into strict v_oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_name;
  v_def := pg_get_functiondef(v_oid);
  if (length(v_def) - length(replace(v_def, p_old, ''))) / length(p_old) <> 1 then
    raise exception 'clothes: % does not contain the expected text exactly once: %', p_name, p_old;
  end if;
  execute replace(v_def, p_old, p_new);
end;
$$;

-- Hair ----------------------------------------------------------------------------------------------

-- Every hairstyle, with the one an older app draws in its place.
create table public.hair_styles (
  id text primary key check (id ~ '^[a-z][a-z0-9_]*$'),
  stand_in text not null references public.hair_styles(id)
);
insert into public.hair_styles (id, stand_in) values
  ('crop', 'crop'), ('buzz', 'buzz'), ('sweep', 'sweep'), ('curls', 'curls'), ('long', 'long'), ('ponytail', 'ponytail'),
  ('bun', 'bun'), ('braids', 'braids'),
  ('bob', 'long'), ('shag', 'sweep'), ('undercut', 'sweep'), ('waves', 'long'), ('fringe', 'long'), ('afro', 'curls'),
  ('coils', 'curls'), ('puffs', 'curls'), ('side_braid', 'ponytail'), ('space_buns', 'bun'), ('box_braids', 'braids'),
  ('locs', 'braids'), ('cornrows', 'braids');
alter table public.hair_styles enable row level security;
revoke all on public.hair_styles from public, anon, authenticated;

alter table public.appearance drop constraint appearance_hair_check;
alter table public.appearance add constraint appearance_hair_fkey foreign key (hair) references public.hair_styles(id);
select pg_temp.patch('appearance_write',
  $$v_next.hair not in ('crop', 'buzz', 'sweep', 'curls', 'long', 'ponytail', 'bun', 'braids')$$,
  $$not exists (select 1 from public.hair_styles s where s.id = v_next.hair)$$);

-- Older apps ----------------------------------------------------------------------------------------

create or replace function public.progression_new_item(p_item text) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.cosmetic_items where id = p_item and (source in ('level', 'mastery') or drawn_since > 1));
$$;

-- A thing only an app that draws clothes knows.
create function public.clothes_item(p_item text) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.cosmetic_items where id = p_item and drawn_since > 1);
$$;

-- What an older app is told, and what it therefore sends back.
create function public.clothes_stand_in(p_slot text, p_value text) returns text
language sql stable set search_path = '' as $$
  select case
    when p_slot = 'hair' then coalesce((select s.stand_in from public.hair_styles s where s.id = p_value), p_value)
    when public.clothes_item(p_value) then case p_slot when 'head' then 'gold_cap' when 'outfit' then 'trail_jacket' else 'daypack' end
    else p_value end;
$$;

create function public.clothes_hidden(p_appearance jsonb) returns jsonb
language sql stable set search_path = '' as $$
  select p_appearance || jsonb_object_agg(k, public.clothes_stand_in(k, p_appearance ->> k))
  from unnest(array['head', 'outfit', 'pack', 'hair']) k;
$$;

-- The save of an older app: a stand-in that comes back means "unchanged".
create function public.clothes_kept(p_sent jsonb, p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select p_sent || coalesce((select jsonb_object_agg(k, w.worn ->> k)
    from unnest(array['head', 'outfit', 'pack', 'hair']) k,
      (select jsonb_build_object('head', a.head, 'outfit', a.outfit, 'pack', a.pack, 'hair', a.hair) as worn
        from public.appearance a where a.user_id = p_user) w
    where p_sent ->> k = public.clothes_stand_in(k, w.worn ->> k)), '{}'::jsonb);
$$;

select pg_temp.patch('economy_appearance_json', $$'hair', a.hair,$$,
  $$'hair', case when p_public then a.hair else public.clothes_stand_in('hair', a.hair) end,$$);
select pg_temp.patch('equip_appearance', $$    p_character);$$,
  $$    case when p_character is null then null else public.clothes_kept(p_character, v_user) end);$$);
select pg_temp.patch('economy_state', $$where i.source not in ('level', 'mastery') and case$$,
  $$where not public.progression_new_item(i.id) and case$$);
select pg_temp.patch('economy_state', $$v.source not in ('level', 'mastery')$$, $$not public.progression_new_item(v.item_id)$$);

select pg_temp.patch('appearance_save', $$'backdrop', 'styles', 'title', 'frame') then$$,
  $$'backdrop', 'styles', 'title', 'frame', 'drawn') then$$);
select pg_temp.patch('appearance_save', $$  select * into v_current from public.appearance where user_id = v_user;$$,
  $$  select * into v_current from public.appearance where user_id = v_user;
  if p_appearance ->> 'drawn' is distinct from 'clothes' then p_appearance := public.clothes_kept(p_appearance, v_user); end if;$$);
select pg_temp.patch('appearance_save', $$'appearance', public.progression_appearance(v_user))$$,
  $$'appearance', case when p_appearance ->> 'drawn' = 'clothes' then public.progression_appearance(v_user)
    else public.clothes_hidden(public.progression_appearance(v_user)) end)$$);

select pg_temp.patch('progression_view', $$'appearance', public.progression_appearance(v_user)$$,
  $$'appearance', public.clothes_hidden(public.progression_appearance(v_user))$$);
select pg_temp.patch('progression_view', $$g.seq > v_through and g.kind <> 'pet'$$,
  $$g.seq > v_through and g.kind <> 'pet' and not (g.kind = 'item' and public.clothes_item(g.ref))$$);
select pg_temp.patch('progression_view', $$g.kind in ('item', 'patch')$$,
  $$g.kind in ('item', 'patch') and not (g.kind = 'item' and public.clothes_item(g.ref))$$);

-- For apps that draw clothes: everything `progression_view` says, with nothing left out.
create function public.wardrobe_view() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.economy_lock_user();
  v_view jsonb := public.progression_view();
  v_through bigint;
begin
  if v_view ->> 'status' <> 'ok' then return v_view; end if;
  select coalesce((select through from public.reward_cursor where user_id = v_user), 0) into v_through;
  return v_view || jsonb_build_object(
    'appearance', public.progression_appearance(v_user),
    'items', (v_view -> 'items') || (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'slot', i.slot, 'name', i.name,
        'description', i.description, 'price', i.price, 'source', i.source, 'unlockHint', i.unlock_hint, 'sortOrder', i.sort_order)
        order by i.sort_order, i.id), '[]'::jsonb)
      from public.cosmetic_items i where i.drawn_since > 1
        and (i.available or exists (select 1 from public.inventory v where v.user_id = v_user and v.item_id = i.id))),
    'inventory', (v_view -> 'inventory') || (select coalesce(jsonb_agg(jsonb_build_object('itemId', v.item_id, 'source', v.source,
        'acquiredAt', v.acquired_at) order by v.acquired_at, v.item_id), '[]'::jsonb)
      from public.inventory v where v.user_id = v_user and public.clothes_item(v.item_id)),
    'receipts', (select coalesce(jsonb_agg(public.progression_grant_json(g) order by g.seq), '[]'::jsonb)
      from public.reward_grants g where g.user_id = v_user and g.seq > v_through and g.kind <> 'pet'),
    'unlocks', (select coalesce(jsonb_agg(public.progression_grant_json(g) order by g.seq), '[]'::jsonb)
      from public.reward_grants g where g.user_id = v_user and g.kind in ('item', 'patch')));
end;
$$;

-- Achievements --------------------------------------------------------------------------------------

alter table public.achievement_definitions drop constraint achievement_definitions_metric_check;
alter table public.achievement_definitions add constraint achievement_definitions_metric_check
  check (metric in ('adventures', 'places', 'level', 'captures', 'distance_m', 'adventures_run', 'adventures_cycle', 'daily_goals'));

update public.achievement_definitions d set unlock_item = i.item
  from (values ('first_loop', 'spark_runner'), ('veteran', 'wind_cape'), ('cartographer', 'map_poncho')) i(id, item)
  where d.id = i.id;
insert into public.achievement_definitions (id, title, description, metric, target, coins, unlock_item, icon, sort_order) values
  ('firefly_keeper', 'Firefly keeper', 'Collect 30 daily goals.', 'daily_goals', 30, 50, 'firefly_lantern', 'firefly', 130);

select pg_temp.patch('achievements_view', $$      'captures', (select count(*) from public.captures where user_id = v_user))$$,
  $$      'captures', (select count(*) from public.captures where user_id = v_user),
      'daily_goals', (select count(*) from public.goal_claims c join public.goal_definitions g on g.id = c.goal_id
        where c.user_id = v_user and g.cadence = 'daily'))$$);

-- A piece of clothing that an achievement gives, with the grant its reward page is made from.
create function public.clothes_earn(p_user uuid, p_item text) returns void
language plpgsql volatile set search_path = '' as $$
begin
  insert into public.inventory(user_id, item_id, source, acquired_at)
    values (p_user, p_item, 'achievement', public.economy_now_ms()) on conflict do nothing;
  if found and public.progression_active() then
    perform public.progression_grant(p_user, 'item:' || p_item, 'item', p_item, 'sync');
  end if;
end;
$$;
select pg_temp.patch('progression_unlock_achievement', $$  if v_definition.unlock_item is not null then$$,
  $$  if public.clothes_item(v_definition.unlock_item) then
    perform public.clothes_earn(p_user, v_definition.unlock_item);
  elsif v_definition.unlock_item is not null then$$);
drop function pg_temp.patch(text, text, text);

-- For the players who were here before the clothes.
select public.clothes_earn(a.user_id, d.unlock_item)
  from public.achievements a join public.achievement_definitions d on d.id = a.achievement_id
  where public.clothes_item(d.unlock_item)
  order by a.user_id, d.sort_order;

revoke all on function public.clothes_item(text), public.clothes_stand_in(text, text), public.clothes_hidden(jsonb),
  public.clothes_kept(jsonb, uuid), public.clothes_earn(uuid, text) from public, anon, authenticated;
revoke all on function public.wardrobe_view() from public, anon, service_role;
grant execute on function public.wardrobe_view() to authenticated;
