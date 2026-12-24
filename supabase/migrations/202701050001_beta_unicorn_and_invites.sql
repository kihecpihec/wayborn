-- Two requests by Ismar of 24 December 2026 (change 0057).
--
--  1. Every beta player owns the unicorn. While the gift is on, whoever opens the app without one receives it, at any
--     level and once. Nothing changes until an operator (service role) runs `pets_beta_gift(true)`, which also gives it to
--     everyone who is already here. `pets_beta_gift(false)` ends the gift with the beta: new players then earn the unicorn
--     at level 5 again, and everyone who has one keeps it.
--  2. The invitation page lists only friends who can be invited: `guild_requests_view` tells the Leader and Officers which
--     of their friends are in a guild already.
--
-- Older apps read both views as before. Their "New pet!" page says "Level 5 reward" for a gift.
-- Rollback: `pets_beta_gift(false)`, then set the functions back. Rights that were given stay.

alter table public.pet_config add column beta_gift boolean not null default false;
alter table public.pet_right drop constraint pet_right_source_check;
alter table public.pet_right add constraint pet_right_source_check check (source in ('level', 'beta'));

-- Same grant key as the level reward, so nobody ever receives the unicorn twice. Never equips it. Call while holding the
-- player's lock.
create function public.pet_gift(p_user uuid) returns void
language plpgsql volatile set search_path = '' as $$
begin
  if not public.pets_active() or not exists (select 1 from public.pet_config where beta_gift) then return; end if;
  insert into public.pet_right(user_id, pet_id, source, grant_key, granted_at)
    select p_user, d.id, 'beta', 'pet:' || d.id, public.economy_now_ms() from public.pet_definition d
    where d.id = 'unicorn' and d.active on conflict do nothing;
  if found then perform public.progression_grant(p_user, 'pet:unicorn', 'pet', 'unicorn', 'beta'); end if;
end;
$$;

create function public.pets_beta_gift(p_on boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid; v_before bigint; v_after bigint;
begin
  if p_on is null then return jsonb_build_object('status', 'invalid'); end if;
  if not public.pets_active() then return jsonb_build_object('status', 'pets_inactive'); end if;
  update public.pet_config set beta_gift = p_on where singleton;
  select count(*) into v_before from public.pet_right;
  if p_on then
    for v_user in select p.id from public.profiles p order by p.id loop
      perform pg_advisory_xact_lock(hashtextextended(v_user::text, 1));
      perform public.pet_gift(v_user);
    end loop;
  end if;
  select count(*) into v_after from public.pet_right;
  return jsonb_build_object('status', 'ok', 'on', p_on, 'granted', v_after - v_before);
end;
$$;

-- In place, as in 202612290001: each text must match exactly once or the migration stops without changing anything.
create or replace function pg_temp.patch(p_name text, p_old text, p_new text) returns void
language plpgsql as $$
declare v_oid oid; v_def text;
begin
  select p.oid into strict v_oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_name;
  v_def := pg_get_functiondef(v_oid);
  if (length(v_def) - length(replace(v_def, p_old, ''))) / length(p_old) <> 1 then
    raise exception 'beta gift: % does not contain the expected text exactly once: %', p_name, p_old;
  end if;
  execute replace(v_def, p_old, p_new);
end;
$$;
select pg_temp.patch('pet_view', $$  v_xp := coalesce($$, $$  perform public.pet_gift(v_user);
  v_xp := coalesce($$);
select pg_temp.patch('pet_view', $$'owned', r.pet_id is not null, $$,
  $$'owned', r.pet_id is not null, 'gift', coalesce(r.source = 'beta', false), $$);
select pg_temp.patch('guild_requests_view', $$from public.guild_invites i where i.guild_id = v_g and i.status = 'pending'));$$,
  $$from public.guild_invites i where i.guild_id = v_g and i.status = 'pending'),
    -- Names only, and only of the caller's own friends. Which guild they are in is on their profile.
    'inGuild', (select coalesce(jsonb_agg(p.display_name order by lower(p.display_name)), '[]'::jsonb)
      from public.friendships f
      join public.profiles p on p.id = case when f.user_low = v_user then f.user_high else f.user_low end
      where f.status = 'accepted' and v_user in (f.user_low, f.user_high) and p.display_name is not null
        and not public.social_blocked(v_user, p.id) and public.guild_of(p.id) is not null));$$);
drop function pg_temp.patch(text, text, text);

revoke all on function public.pet_gift(uuid), public.pets_beta_gift(boolean) from public, anon, authenticated;
grant execute on function public.pets_beta_gift(boolean) to service_role;
