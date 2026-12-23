-- The camp (design/places/profile, approved by Ismar on 23 December 2026, change 0051): everyone who can open a
-- player's profile sees the honors on their shelf, and a player can name their pet.
--
-- Older apps ignore the new fields and never call `pet_rename`. Lock-screen alerts keep their own words.
-- An operator clears a bad name with:
--   update public.pet_right set name = null where user_id = '<player>' and pet_id = 'unicorn';
-- The player then sees "Unicorn" again and can choose another name.

-- The shelf ------------------------------------------------------------------------------------------

-- What stands on the shelf: the three path emblems and the trial crest, in the order they were earned. Keys only, never
-- a date, a day count or how it was earned. Patches, titles, frames and equipment are not honors for others.
create function public.honor_shelf(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(g.key order by g.seq), '[]'::jsonb)
  from public.reward_grants g
  where g.user_id = p_user and g.kind in ('emblem', 'crest') and public.progression_active();
$$;

-- Names ----------------------------------------------------------------------------------------------

-- One list for every name a player writes. `p_word` is one word of lowercase letters.
create function public.name_refused(p_word text) returns boolean
language sql immutable set search_path = '' as $$
  select p_word in ('admin', 'administrator', 'wayborn', 'support', 'moderator', 'mod', 'system', 'official', 'you', 'unknown', 'deleted')
    or p_word ~ '(fuck|shit|cunt|nigger|faggot|rapist|nazi|hitler|porn|kurac|picka|pizda|jebem)';
$$;

alter table public.pet_right add column name text
  constraint pet_right_name_format check (name is null or (char_length(name) between 1 and 16
    and name ~ '^[A-Za-z0-9À-ÖØ-öø-ɏ]+( [A-Za-z0-9À-ÖØ-öø-ɏ]+)*$'));

-- A name of several words with accents, reduced to the plain letters of each word. Digits inside a word are dropped, as in
-- display names, and letters set apart ("a b c") read as the word they spell.
create function public.pet_name_refused(p_name text) returns boolean
language sql immutable set search_path = '' as $$
  with plain as (
    select regexp_replace(translate(regexp_replace(normalize(lower(p_name), nfd), '[\u0300-\u036f]', '', 'g'),
      'đøłħŧıðþ', 'dolhtidt'), '[0-9]', '', 'g') as t)
  select coalesce(bool_or(public.name_refused(w)), false)
  from plain, regexp_split_to_table(regexp_replace(t, '(?<![a-z])([a-z]) (?=[a-z]( |$))', '\1', 'g'), ' +') w;
$$;

-- Names one owned pet, as often as the player likes. Names are not unique, and the change is no part of the loadout.
create function public.pet_rename(p_pet text, p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.economy_lock_user();
  v_name text := normalize(regexp_replace(btrim(coalesce(p_name, '')), ' +', ' ', 'g'), nfc);
  v_right public.pet_right%rowtype;
begin
  if not public.pets_active() then return jsonb_build_object('status', 'inactive'); end if;
  select * into v_right from public.pet_right where user_id = v_user and pet_id = p_pet for update;
  if not found then return jsonb_build_object('status', 'not_owned'); end if;
  if char_length(v_name) not between 1 and 16
     or v_name !~ '^[A-Za-z0-9À-ÖØ-öø-ɏ]+( [A-Za-z0-9À-ÖØ-öø-ɏ]+)*$' then
    return jsonb_build_object('status', 'invalid');
  end if;
  if v_right.name is not distinct from v_name then return jsonb_build_object('status', 'ok', 'name', v_name); end if;
  if public.pet_name_refused(v_name) then return jsonb_build_object('status', 'not_allowed'); end if;
  if not public.social_take(v_user, 'pet_name', 20, interval '1 hour') then raise exception 'rate_limited'; end if;
  update public.pet_right set name = v_name where user_id = v_user and pet_id = p_pet;
  return jsonb_build_object('status', 'ok', 'name', v_name);
end;
$$;

-- Edits to functions that other migrations own -------------------------------------------------------
-- In place, as in 202612290001: each text must match exactly once or the migration stops without changing anything.

create function pg_temp.patch(p_name text, p_old text, p_new text) returns void
language plpgsql as $$
declare v_oid oid; v_def text;
begin
  select p.oid into strict v_oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_name;
  v_def := pg_get_functiondef(v_oid);
  if (length(v_def) - length(replace(v_def, p_old, ''))) / length(p_old) <> 1 then
    raise exception 'camp: % does not contain the expected text exactly once: %', p_name, p_old;
  end if;
  execute replace(v_def, p_old, p_new);
end;
$$;

select pg_temp.patch('set_display_name', $$  if v_flat in ('admin', 'administrator', 'wayborn', 'support', 'moderator', 'mod', 'system', 'official', 'you', 'unknown', 'deleted')
     or v_flat ~ '(fuck|shit|cunt|nigger|faggot|rapist|nazi|hitler|porn|kurac|picka|pizda|jebem)' then$$,
  $$  if public.name_refused(v_flat) then$$);
select pg_temp.patch('pet_view', $$'owned', r.pet_id is not null, $$, $$'owned', r.pet_id is not null, 'givenName', r.name, $$);
select pg_temp.patch('player_profile', $$    'pet', public.pet_equipped(v_target),$$,
  $$    'pet', public.pet_equipped(v_target),
    'petName', (select r.name from public.pet_right r where r.user_id = v_target and r.pet_id = public.pet_equipped(v_target)),
    'shelf', public.honor_shelf(v_target),$$);
-- The player's own shelf, in the same order others see.
select pg_temp.patch('progression_view', $$    'honors', ($$, $$    'shelf', public.honor_shelf(v_user),
    'honors', ($$);
drop function pg_temp.patch(text, text, text);

revoke all on function public.honor_shelf(uuid), public.name_refused(text), public.pet_name_refused(text)
  from public, anon, authenticated;
revoke all on function public.pet_rename(text, text) from public, anon, service_role;
grant execute on function public.pet_rename(text, text) to authenticated;
