-- Open profiles (Ismar, 23 December 2026, change 0052): level, league, title, frame and shared adventures are seen by
-- everyone who can open a player's profile, without a choice first.
--
--  * A third audience, Everyone, for adventures. It is the default for every player who never chose one. Friends and
--    Private stay available, for all new adventures or for one.
--  * What a player chose stays chosen: a saved Friends or Private default, a league set to Only me or Friends, and the
--    audience of every adventure that already exists. Nothing confirmed before this migration reaches anyone new.
--  * A card holds what it held before: no route, no place, no exact time. Someone who is not a friend gets the day it
--    was shared, never the hour.
--  * The frame travels with a player's look, so it is drawn around their portrait in every list. The map's own read
--    (economy_appearance_json) does not carry it.
--  * Blocks hide all of it in both directions, as before.
-- Older apps know Friends and Private only: they say they can't check who sees an adventure until they update.

alter table public.capture_shares drop constraint capture_shares_audience_check,
  add constraint capture_shares_audience_check check (audience in ('private', 'friends', 'everyone'));
alter table public.sharing_prefs drop constraint sharing_prefs_audience_check,
  add constraint sharing_prefs_audience_check check (audience in ('private', 'friends', 'everyone'));
drop index public.capture_shares_feed;
create index capture_shares_feed on public.capture_shares (shared_at desc, expedition_id desc) where audience in ('friends', 'everyone');

-- Players who joined before automatic sharing were set to Private by a migration and never chose. Only their next
-- adventures follow the new default.
update public.sharing_prefs set audience = 'everyone', updated_at = now() where not chosen;

-- In place, as in 202612290001: each text must match exactly once or the migration stops without changing anything.
create function pg_temp.patch(p_name text, p_old text, p_new text) returns void
language plpgsql as $$
declare v_oid oid; v_def text;
begin
  select p.oid into strict v_oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_name;
  v_def := pg_get_functiondef(v_oid);
  if (length(v_def) - length(replace(v_def, p_old, ''))) / length(p_old) <> 1 then
    raise exception 'open profiles: % does not contain the expected text exactly once: %', p_name, p_old;
  end if;
  execute replace(v_def, p_old, p_new);
end;
$$;

-- The default and its choice -------------------------------------------------------------------------
select pg_temp.patch('sharing_prefs_get', $$'audience', 'friends', 'chosen', false$$, $$'audience', 'everyone', 'chosen', false$$);
select pg_temp.patch('sharing_prefs_set', $$('private', 'friends')$$, $$('private', 'friends', 'everyone')$$);
select pg_temp.patch('expedition_auto_share', $$declare v_shared timestamptz := date_trunc('hour', now());$$,
  $$declare v_shared timestamptz := date_trunc('hour', now()); v_audience text;$$);
select pg_temp.patch('expedition_auto_share',
  $$    if coalesce((select audience from public.sharing_prefs where user_id = new.user_id), 'friends') <> 'friends' then return new; end if;$$,
  $$    v_audience := coalesce((select audience from public.sharing_prefs where user_id = new.user_id), 'everyone');
    if v_audience = 'private' then return new; end if;$$);
select pg_temp.patch('expedition_auto_share', $$values (new.user_id, new.id, 'friends', null, v_shared)$$,
  $$values (new.user_id, new.id, v_audience, null, v_shared)$$);

-- One adventure --------------------------------------------------------------------------------------
select pg_temp.patch('capture_audience_set', $$p_audience not in ('private', 'friends')$$, $$p_audience not in ('private', 'friends', 'everyone')$$);
select pg_temp.patch('capture_audience_set', $$values (v_user, p_expedition, 'friends', p_silhouette, v_shared)$$,
  $$values (v_user, p_expedition, p_audience, p_silhouette, v_shared)$$);
select pg_temp.patch('capture_audience_set', $$do update set audience = 'friends', silhouette$$, $$do update set audience = excluded.audience, silhouette$$);
-- Friends hear of an adventure once: not again when it opens from Friends to Everyone.
select pg_temp.patch('capture_audience_set', $$if v_old.audience is distinct from 'friends' then$$,
  $$if coalesce(v_old.audience, 'private') = 'private' then$$);
select pg_temp.patch('capture_audience_set', $$return jsonb_build_object('status', 'ok', 'audience', 'friends');$$,
  $$return jsonb_build_object('status', 'ok', 'audience', p_audience);$$);

-- Friends read both audiences ------------------------------------------------------------------------
select pg_temp.patch(f, $$s.audience = 'friends'$$, $$s.audience in ('friends', 'everyone')$$)
from unnest(array['capture_shapes_pending', 'capture_shape_attach', 'social_card', 'friends_feed', 'friends_view']) f;
select pg_temp.patch('friend_story', $$audience = 'friends'$$, $$audience in ('friends', 'everyone')$$);

-- The league: everyone, until the player chooses otherwise --------------------------------------------
select pg_temp.patch('league_profile_audience_get', $$'private')$$, $$'everyone')$$);
select pg_temp.patch('profile_league', $$where user_id = v_target), 'private')$$, $$where user_id = v_target), 'everyone')$$);

-- The frame, with the look ---------------------------------------------------------------------------
create or replace function public.social_look(u uuid) returns jsonb
language sql stable set search_path = '' as $$
  select public.economy_appearance_json(u, true) || coalesce((select jsonb_build_object('frame', a.frame)
    from public.appearance a where a.user_id = u and a.frame is not null and public.progression_active()), '{}'::jsonb);
$$;

-- The profile ----------------------------------------------------------------------------------------
-- Everyone gets the same page. A friend also gets the adventures shared with friends only, and the hour of each.
create or replace function public.player_profile(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.social_user(); v_target uuid; v_row public.friendships%rowtype; v_friend boolean; v_out jsonb;
  v_guild public.guilds%rowtype; v_seen text[];
begin
  select id into v_target from public.profiles where lower(display_name) = lower(coalesce(p_name, ''));
  if v_target is null or public.social_blocked(v_user, v_target) then return jsonb_build_object('status', 'not_found'); end if;
  if v_target = v_user then return jsonb_build_object('status', 'self'); end if;
  select * into v_row from public.friendships where user_low = least(v_user, v_target) and user_high = greatest(v_user, v_target);
  v_friend := found and v_row.status = 'accepted';
  v_seen := case when v_friend then array['friends', 'everyone'] else array['everyone'] end;
  v_out := jsonb_build_object('status', 'ok', 'name', public.social_name(v_target), 'look', public.social_look(v_target),
    'backdrop', coalesce((select backdrop from public.appearance where user_id = v_target), 'sunward'),
    'pet', public.pet_equipped(v_target),
    'petName', (select r.name from public.pet_right r where r.user_id = v_target and r.pet_id = public.pet_equipped(v_target)),
    'shelf', public.honor_shelf(v_target),
    'title', (select a.title from public.appearance a where a.user_id = v_target and public.progression_active()),
    'friendshipId', case when v_row.status in ('accepted', 'pending') then v_row.id end,
    'relation', case when v_friend then 'friend' when v_row.status = 'pending' and v_row.requester = v_user then 'requested'
                     when v_row.status = 'pending' then 'incoming' else 'none' end,
    'level', public.level_for_xp(coalesce((select xp from public.progress where user_id = v_target), 0)),
    'since', (select extract(year from created_at)::integer from auth.users where id = v_target),
    'cards', coalesce((select jsonb_agg(public.social_card(s.user_id, s.expedition_id)
                || case when v_friend then '{}'::jsonb
                        else jsonb_build_object('sharedAt', public.social_ms(date_trunc('day', s.shared_at, 'UTC'))) end
                order by s.shared_at desc, s.expedition_id desc)
              from (select * from public.capture_shares where user_id = v_target and audience = any(v_seen)
                    order by shared_at desc, expedition_id desc limit 12) s), '[]'::jsonb),
    'sharedCount', (select count(*) from public.capture_shares where user_id = v_target and audience = any(v_seen)));
  if v_friend or (public.guild_of(v_user) is not null and public.guild_of(v_user) = public.guild_of(v_target)) then
    select g.* into v_guild from public.guilds g where g.id = public.guild_of(v_target) and g.disbanded_at is null;
    if found then v_out := v_out || jsonb_build_object('guild', jsonb_build_object('id', v_guild.id, 'name', v_guild.name, 'emblem', v_guild.emblem)); end if;
  end if;
  return v_out;
end;
$$;
