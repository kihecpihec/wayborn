-- League on profiles and single shared stories (owner decision 20 December 2026, change 0044).
--   * LEAGUES-12/13: each player chooses who sees their current player league on their profile: Only me (the default,
--     stored as no row), Friends or Everyone. Only the current confirmed player tier is ever returned: the seat while a
--     round runs, the reviewed result after release. Never the guild league, group, peers, points, place, municipality
--     or projected movement. Blocks hide it both ways; a missing or unseated tier returns nothing, never Bronze.
--   * FEED-12: one shared story by its adventure id, under the friends feed's own rules. Anything else is "unavailable"
--     without saying which rule failed.
-- Rollback: drop the five functions and the table. No other data changes.

create table public.league_profile_audience (
  user_id uuid primary key references auth.users(id) on delete cascade,
  audience text not null check (audience in ('private', 'friends', 'everyone')),
  updated_at timestamptz not null default now()
);
alter table public.league_profile_audience enable row level security;
revoke all on public.league_profile_audience from public, anon, authenticated;

-- The tier league_view confirms for a player: the latest locked league round, the seat's tier while it runs and the
-- settled tier once the reviewed result is released. Null while pending, unseated or without any league round.
create function public.league_confirmed_tier(p_player uuid) returns integer
language plpgsql stable set search_path = '' as $$
declare c public.competitions%rowtype; r public.league_rounds%rowtype; s public.league_seats%rowtype;
begin
  select k.* into c from public.competitions k join public.league_rounds l on l.competition_id = k.id
    where k.status in ('active', 'final', 'released') order by k.starts_at desc limit 1;
  if c.id is null then return null; end if;
  select * into r from public.league_rounds where competition_id = c.id;
  if r.locked_at is null or (c.status = 'released' and r.settled_at is null) then return null; end if;
  select * into s from public.league_seats where competition_id = c.id and player = p_player;
  if not found then return null; end if;
  return case when c.status = 'released' then s.settled_tier else s.tier end;
end;
$$;
revoke all on function public.league_confirmed_tier(uuid) from public, anon, authenticated;

-- Your own choice: "private" until you choose.
create function public.league_profile_audience_get() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := public.social_user();
begin
  return jsonb_build_object('status', 'ok', 'audience',
    coalesce((select audience from public.league_profile_audience where user_id = u), 'private'));
end;
$$;

create function public.league_profile_audience_set(p_audience text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := public.social_user();
begin
  if p_audience is null or p_audience not in ('private', 'friends', 'everyone') then
    return jsonb_build_object('status', 'invalid');
  end if;
  insert into public.league_profile_audience as a (user_id, audience) values (u, p_audience)
    on conflict (user_id) do update set audience = excluded.audience, updated_at = now();
  return jsonb_build_object('status', 'ok', 'audience', p_audience);
end;
$$;

-- Another player's league on their profile, or "hidden" (no tier, not allowed, blocked or unknown look alike).
create function public.profile_league(p_name text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := public.social_user(); v_target uuid; v_audience text; v_tier integer;
begin
  select id into v_target from public.profiles where lower(display_name) = lower(coalesce(p_name, ''));
  if v_target is null or v_target = u or public.social_blocked(u, v_target) then
    return jsonb_build_object('status', 'hidden');
  end if;
  v_audience := coalesce((select audience from public.league_profile_audience where user_id = v_target), 'private');
  if not (v_audience = 'everyone' or (v_audience = 'friends' and public.social_friends(u, v_target))) then
    return jsonb_build_object('status', 'hidden');
  end if;
  v_tier := public.league_confirmed_tier(v_target);
  if v_tier is null or v_tier not between 1 and 7 then return jsonb_build_object('status', 'hidden'); end if;
  return jsonb_build_object('status', 'ok', 'tier', v_tier);
end;
$$;

-- One friend's shared story (an inbox "shared an adventure" link), under friends_feed's rules.
create function public.friend_story(p_expedition uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := public.social_user(); s public.capture_shares%rowtype;
begin
  select * into s from public.capture_shares
    where expedition_id = p_expedition and audience = 'friends' and user_id <> u
      and public.social_friends(u, user_id) and not public.social_blocked(u, user_id)
    limit 1;
  if not found then return jsonb_build_object('status', 'unavailable'); end if;
  return jsonb_build_object('status', 'ok', 'card', public.social_card(s.user_id, s.expedition_id));
end;
$$;

revoke all on function public.league_profile_audience_get(), public.league_profile_audience_set(text),
  public.profile_league(text), public.friend_story(uuid) from public, anon;
grant execute on function public.league_profile_audience_get(), public.league_profile_audience_set(text),
  public.profile_league(text), public.friend_story(uuid) to authenticated;
