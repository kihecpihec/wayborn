-- Players who can be added, without a search (change 0068, amends D25 point 1). Safe to apply before or after the app
-- update: older apps never call the new function and ignore the new key.

-- At most ten players the caller could ask to be friends: their own guild first, then the newest accounts.
-- It returns only what is on the open profile (change 0052) and "my guild", which the roster already shows members.
-- A request in any state leaves a player out. That also keeps a decline silent (D25 point 2): the sender sees the same
-- absence while the request is open, declined or accepted, and a player who declined is not offered that person again.
create function public.players_to_add() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_guild uuid := public.guild_of(v_user); v_rows jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object('name', x.display_name, 'look', public.social_look(x.id),
      'level', public.level_for_xp(coalesce((select g.xp from public.progress g where g.user_id = x.id), 0)), 'guild', x.mine)
    order by x.mine desc, x.created_at desc, x.id), '[]'::jsonb) into v_rows
  from (
    select p.id, p.display_name, u.created_at,
      v_guild is not null and exists (select 1 from public.guild_members m where m.user_id = p.id and m.guild_id = v_guild) as mine
    from public.profiles p
    join auth.users u on u.id = p.id
    join public.account_classes a on a.user_id = p.id and a.class = 'player'
    where p.display_name is not null and p.id <> v_user
      and not public.social_blocked(v_user, p.id)
      and not exists (select 1 from public.friendships f where f.user_low = least(v_user, p.id) and f.user_high = greatest(v_user, p.id))
    order by mine desc, u.created_at desc, p.id
    limit 10) x;
  return v_rows;
end;
$$;
revoke all on function public.players_to_add() from public, anon;
grant execute on function public.players_to_add() to authenticated;

-- Unchanged but for `level`, which stands under a friend's character. Their open profile already shows it.
create or replace function public.friends_view() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_friends jsonb; v_in jsonb; v_out jsonb;
begin
  select coalesce(jsonb_agg(x.j order by x.n), '[]'::jsonb) into v_friends from (
    select lower(p.display_name) as n, jsonb_build_object('friendshipId', f.id, 'name', p.display_name,
      'look', public.social_look(p.id),
      'level', public.level_for_xp(coalesce((select g.xp from public.progress g where g.user_id = p.id), 0)),
      'lastShared', (select public.social_ms(max(s.shared_at)) from public.capture_shares s
                     where s.user_id = p.id and s.audience = 'friends')) as j
    from public.friendships f
    join public.profiles p on p.id = case when f.user_low = v_user then f.user_high else f.user_low end
    where f.status = 'accepted' and v_user in (f.user_low, f.user_high) and p.display_name is not null
      and not public.social_blocked(v_user, p.id)) x;
  select coalesce(jsonb_agg(jsonb_build_object('friendshipId', f.id, 'name', p.display_name, 'look', public.social_look(p.id),
      'at', public.social_ms(f.updated_at)) order by f.updated_at desc), '[]'::jsonb) into v_in
    from public.friendships f join public.profiles p on p.id = f.requester
    where f.status = 'pending' and f.requester <> v_user and v_user in (f.user_low, f.user_high)
      and p.display_name is not null and not public.social_blocked(v_user, p.id);
  select coalesce(jsonb_agg(jsonb_build_object('friendshipId', f.id, 'name', p.display_name, 'look', public.social_look(p.id),
      'at', public.social_ms(f.updated_at)) order by f.updated_at desc), '[]'::jsonb) into v_out
    from public.friendships f
    join public.profiles p on p.id = case when f.user_low = v_user then f.user_high else f.user_low end
    where f.status = 'pending' and f.requester = v_user and p.display_name is not null
      and not public.social_blocked(v_user, p.id);
  return jsonb_build_object('friends', v_friends, 'incoming', v_in, 'outgoing', v_out);
end;
$$;
