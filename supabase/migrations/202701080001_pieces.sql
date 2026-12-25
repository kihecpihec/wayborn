-- Shirts, pants, shoes and faces as separate choices (approved by Ismar on 25 December 2026; change 0064).
--
--  1. Pants and shoes become items of their own. The Khaki pants, the Trail skirt and the Trail boots are everyone's, four new
--     pieces are in the shop, and the others come with the outfit they were part of: who owns the outfit owns them, however
--     and whenever it came to them.
--  2. The saved look also holds pants, shoes and one of twelve free faces. Nobody's look changes: everyone starts in the pants
--     and shoes their outfit always had, with the smile everyone has.
--
-- Pieces and faces only change how a character looks. They never touch XP, distance or territory.
--
-- Older apps can't draw any of this and are not told about it: they keep reading `economy_state`, `progression_view` and
-- `wardrobe_view`. When one of them saves another outfit, its own pants and shoes come with it; any other save keeps the pants,
-- the shoes and the face. An app that draws the pieces reads `pieces_view` and says `"drawn": "pieces"` when it saves.
-- Rollback: set the functions back and `available = false` on the new items. What was bought stays.

alter table public.cosmetic_items drop constraint cosmetic_items_slot_check;
alter table public.cosmetic_items add constraint cosmetic_items_slot_check check (slot in ('head', 'outfit', 'pants', 'shoes', 'pack'));
alter table public.cosmetic_items drop constraint cosmetic_items_drawn_since_check;
alter table public.cosmetic_items add constraint cosmetic_items_drawn_since_check check (drawn_since between 1 and 3);
-- "set": part of an outfit, never sold alone.
alter table public.cosmetic_items drop constraint cosmetic_items_source_check;
alter table public.cosmetic_items add constraint cosmetic_items_source_check
  check (source in ('starter', 'shop', 'achievement', 'founder', 'season', 'level', 'mastery', 'set'));
alter table public.inventory drop constraint inventory_source_check;
alter table public.inventory add constraint inventory_source_check
  check (source in ('starter', 'shop', 'achievement', 'founder', 'season', 'level', 'mastery', 'set'));

insert into public.cosmetic_items (id, slot, name, description, price, source, unlock_hint, sort_order, drawn_since) values
  ('khaki_pants', 'pants', 'Khaki pants', 'Good for any path.', null, 'starter', null, 160, 3),
  ('jeans', 'pants', 'Jeans', 'Better with every walk.', 90, 'shop', null, 161, 3),
  ('climbing_pants', 'pants', 'Climbing pants', 'They bend when you do.', null, 'set', 'Comes with the Climber', 162, 3),
  ('linen_pants', 'pants', 'Linen pants', 'Cool on the hottest day.', null, 'set', 'Comes with the Breeze set', 163, 3),
  ('running_shorts', 'pants', 'Running shorts', 'Nothing in the way.', null, 'set', 'Comes with the Spark runner', 164, 3),
  ('swing_skirt', 'pants', 'Trail skirt', 'Swings well on a long path.', null, 'starter', null, 165, 3),
  ('trail_boots', 'shoes', 'Trail boots', 'They know the way.', null, 'starter', null, 180, 3),
  ('rain_boots', 'shoes', 'Rain boots', 'Puddles have no chance.', 100, 'shop', null, 181, 3),
  ('sneakers', 'shoes', 'Sneakers', 'Light, soft and quick.', 80, 'shop', null, 182, 3),
  ('snow_boots', 'shoes', 'Snow boots', 'Warm toes all winter.', 120, 'shop', null, 183, 3),
  ('climbing_shoes', 'shoes', 'Climbing shoes', 'They hold on to any rock.', null, 'set', 'Comes with the Climber', 184, 3),
  ('spark_shoes', 'shoes', 'Spark shoes', 'Every step throws sparks.', null, 'set', 'Comes with the Spark runner', 185, 3);

-- The skirt is a piece of its own now, so the outfit is named after its top.
update public.cosmetic_items set name = 'Trail blouse', description = 'Light and neat on a long path.' where id = 'trail_skirt';

-- What an outfit is worn with until its player picks something else. Empty: the Khaki pants and the Trail boots.
alter table public.cosmetic_items
  add column pants text references public.cosmetic_items(id),
  add column shoes text references public.cosmetic_items(id),
  add constraint cosmetic_items_pieces_check check (slot = 'outfit' or (pants is null and shoes is null));
update public.cosmetic_items i set pants = p.pants, shoes = p.shoes
  from (values ('breeze_set', 'linen_pants', null), ('climber', 'climbing_pants', 'climbing_shoes'), ('trail_skirt', 'swing_skirt', null),
    ('spark_runner', 'running_shorts', 'spark_shoes'), ('puffer', 'climbing_pants', null), ('duster', 'climbing_pants', null),
    ('wind_cape', 'climbing_pants', null), ('map_poncho', 'climbing_pants', null)) p(id, pants, shoes)
  where i.id = p.id;

-- The saved look -----------------------------------------------------------------------------------

alter table public.appearance
  add column pants text not null default 'khaki_pants' references public.cosmetic_items(id),
  add column shoes text not null default 'trail_boots' references public.cosmetic_items(id),
  add column face text not null default 'smile' constraint appearance_face_check check (face in
    ('smile', 'laugh', 'happy', 'wink', 'cheeky', 'smirk', 'calm', 'shy', 'surprised', 'sleepy', 'sad', 'angry'));
update public.appearance a set pants = coalesce(i.pants, a.pants), shoes = coalesce(i.shoes, a.shoes)
  from public.cosmetic_items i where i.id = a.outfit and (i.pants is not null or i.shoes is not null);

-- An outfit brings its pieces ------------------------------------------------------------------------

create function public.outfit_pieces() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.inventory(user_id, item_id, source, acquired_at)
    select new.user_id, piece.id, 'set', new.acquired_at
    from public.cosmetic_items outfit join public.cosmetic_items piece on piece.id in (outfit.pants, outfit.shoes) and piece.source = 'set'
    where outfit.id = new.item_id
    on conflict do nothing;
  return null;
end;
$$;
create trigger outfit_pieces after insert on public.inventory for each row execute function public.outfit_pieces();

-- For the players who were here before the pieces; the first outfit that has one decides when it came.
insert into public.inventory(user_id, item_id, source, acquired_at)
  select v.user_id, piece.id, 'set', min(v.acquired_at)
  from public.inventory v join public.cosmetic_items outfit on outfit.id = v.item_id
    join public.cosmetic_items piece on piece.id in (outfit.pants, outfit.shoes) and piece.source = 'set'
  group by v.user_id, piece.id
  on conflict do nothing;

-- Saving and reading -------------------------------------------------------------------------------

-- In place, as in 202612290001: each text must match exactly once or the migration stops without changing anything.
create or replace function pg_temp.patch(p_name text, p_old text, p_new text) returns void
language plpgsql as $$
declare v_oid oid; v_def text;
begin
  select p.oid into strict v_oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_name;
  v_def := pg_get_functiondef(v_oid);
  if (length(v_def) - length(replace(v_def, p_old, ''))) / length(p_old) <> 1 then
    raise exception 'pieces: % does not contain the expected text exactly once: %', p_name, p_old;
  end if;
  execute replace(v_def, p_old, p_new);
end;
$$;

select pg_temp.patch('appearance_write', $$('pack', p_pack)) w(slot, item) loop$$,
  $$('pack', p_pack), ('pants', p_character ->> 'pants'), ('shoes', p_character ->> 'shoes')) w(slot, item)
      where w.item is not null or w.slot not in ('pants', 'shoes') loop$$);
select pg_temp.patch('appearance_write', $$  v_next.pack := p_pack;$$,
  $$  v_next.pack := p_pack;
  -- An app from before the pieces only names the outfit: another one brings its own pants and shoes, the same one keeps what is worn.
  if p_outfit <> v_current.outfit then
    select coalesce(i.pants, 'khaki_pants'), coalesce(i.shoes, 'trail_boots') into v_next.pants, v_next.shoes
      from public.cosmetic_items i where i.id = p_outfit;
  end if;$$);
select pg_temp.patch('appearance_write', $$'eyes', 'facialHair', 'detail') then$$, $$'eyes', 'facialHair', 'detail', 'face', 'pants', 'shoes') then$$);
select pg_temp.patch('appearance_write', $$    v_next.detail := coalesce(p_character ->> 'detail', v_current.detail);$$,
  $$    v_next.detail := coalesce(p_character ->> 'detail', v_current.detail);
    v_next.face := coalesce(p_character ->> 'face', v_current.face);
    v_next.pants := coalesce(p_character ->> 'pants', v_next.pants);
    v_next.shoes := coalesce(p_character ->> 'shoes', v_next.shoes);$$);
select pg_temp.patch('appearance_write', $$or v_next.detail not in ('none', 'glasses', 'freckles', 'blush') then$$,
  $$or v_next.detail not in ('none', 'glasses', 'freckles', 'blush')
       or v_next.face not in ('smile', 'laugh', 'happy', 'wink', 'cheeky', 'smirk', 'calm', 'shy', 'surprised', 'sleepy', 'sad', 'angry') then$$);
select pg_temp.patch('appearance_write', $$detail = v_next.detail, updated_at$$,
  $$detail = v_next.detail, face = v_next.face, pants = v_next.pants, shoes = v_next.shoes, updated_at$$);
select pg_temp.patch('appearance_write', $$eyes, facial_hair, detail)$$, $$eyes, facial_hair, detail, face, pants, shoes)$$);
select pg_temp.patch('appearance_write', $$v_next.facial_hair, v_next.detail);$$, $$v_next.facial_hair, v_next.detail, v_next.face, v_next.pants, v_next.shoes);$$);

-- What an app from before the pieces is told of a look.
create function public.pieces_hidden(p_appearance jsonb) returns jsonb
language sql immutable set search_path = '' as $$ select p_appearance - array['pants', 'shoes', 'face']; $$;

select pg_temp.patch('progression_appearance', $$'detail', a.detail,$$, $$'detail', a.detail, 'face', a.face, 'pants', a.pants, 'shoes', a.shoes,$$);
select pg_temp.patch('clothes_hidden', $$select p_appearance || jsonb_object_agg$$, $$select public.pieces_hidden(p_appearance) || jsonb_object_agg$$);
-- Other players: an older app draws the outfit with its own pants and shoes and passes over the rest.
select pg_temp.patch('economy_appearance_json', $$    || case when p_public$$,
  $$    || case when p_public then jsonb_build_object('face', a.face, 'pants', a.pants, 'shoes', a.shoes) else '{}'::jsonb end
    || case when p_public$$);

select pg_temp.patch('appearance_save', $$'backdrop', 'styles', 'title', 'frame', 'drawn') then$$,
  $$'backdrop', 'styles', 'title', 'frame', 'drawn', 'face', 'pants', 'shoes') then$$);
select pg_temp.patch('appearance_save', $$if p_appearance ->> 'drawn' is distinct from 'clothes' then$$,
  $$if coalesce(p_appearance ->> 'drawn', '') not in ('clothes', 'pieces') then$$);
select pg_temp.patch('appearance_save', $$'eyes', 'facialHair', 'detail']) k where$$, $$'eyes', 'facialHair', 'detail', 'face', 'pants', 'shoes']) k where$$);
select pg_temp.patch('appearance_save', $$case when p_appearance ->> 'drawn' = 'clothes' then public.progression_appearance(v_user)$$,
  $$case p_appearance ->> 'drawn' when 'pieces' then public.progression_appearance(v_user)
    when 'clothes' then public.pieces_hidden(public.progression_appearance(v_user))$$);

select pg_temp.patch('wardrobe_view', $$'appearance', public.progression_appearance(v_user),$$, $$'appearance', public.pieces_hidden(public.progression_appearance(v_user)),$$);
select pg_temp.patch('wardrobe_view', $$where i.drawn_since > 1$$, $$where i.drawn_since = 2$$);
select pg_temp.patch('wardrobe_view', $$and public.clothes_item(v.item_id)),$$,
  $$and exists (select 1 from public.cosmetic_items i where i.id = v.item_id and i.drawn_since = 2)),$$);
drop function pg_temp.patch(text, text, text);

-- For apps that draw the pieces: everything `wardrobe_view` says, with the pieces and the whole look.
create function public.pieces_view() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.economy_lock_user();
  v_view jsonb := public.wardrobe_view();
begin
  if v_view ->> 'status' <> 'ok' then return v_view; end if;
  return v_view || jsonb_build_object(
    'appearance', public.progression_appearance(v_user),
    'items', (v_view -> 'items') || (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'slot', i.slot, 'name', i.name,
        'description', i.description, 'price', i.price, 'source', i.source, 'unlockHint', i.unlock_hint, 'sortOrder', i.sort_order)
        order by i.sort_order, i.id), '[]'::jsonb)
      from public.cosmetic_items i where i.drawn_since = 3
        and (i.available or exists (select 1 from public.inventory v where v.user_id = v_user and v.item_id = i.id))),
    'inventory', (v_view -> 'inventory') || (select coalesce(jsonb_agg(jsonb_build_object('itemId', v.item_id, 'source', v.source,
        'acquiredAt', v.acquired_at) order by v.acquired_at, v.item_id), '[]'::jsonb)
      from public.inventory v join public.cosmetic_items i on i.id = v.item_id and i.drawn_since = 3 where v.user_id = v_user));
end;
$$;

revoke all on function public.outfit_pieces(), public.pieces_hidden(jsonb) from public, anon, authenticated;
revoke all on function public.pieces_view() from public, anon, service_role;
grant execute on function public.pieces_view() to authenticated;
