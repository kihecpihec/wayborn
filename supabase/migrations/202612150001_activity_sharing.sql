-- M6 hotfix (D25 amendment): a default audience for activity sharing and automatic sharing of confirmed adventures.
-- Additive: one new table, three RPCs and an insert trigger on expeditions. Installed apps and the deployed Edge
-- function keep working; nothing existing is rewritten.
--
-- Rules (docs/m6-social.md, FEED-07..10):
--  * New players share with Friends by default (no row = friends). Every player who exists when this migration runs is
--    backfilled as Private, so nobody's earlier choice (Private was the default) changes without them choosing.
--  * Changing the default only affects adventures confirmed afterwards. It never changes an existing adventure's audience.
--  * A confirmed adventure is shared automatically only when the default is Friends, the player has a display name, and
--    no per-adventure choice exists. An explicit per-adventure choice (including Private) always wins and is never overwritten.
--  * Automatic sharing is best effort: a failure in it can never roll back or reject an expedition.
--  * The shape is drawn by the author's device from its own cells (D25 point 4): an automatic share starts as a summary and
--    the device attaches the shape afterwards through capture_audience_set. No coordinates are stored or sent by the trigger.

create table public.sharing_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  audience text not null check (audience in ('private', 'friends')),
  -- false for the migration's Private backfill: the player has not chosen yet.
  chosen boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.sharing_prefs enable row level security;
revoke all on public.sharing_prefs from public, anon, authenticated;

insert into public.sharing_prefs (user_id, audience, chosen) select id, 'private', false from auth.users
on conflict do nothing;

create function public.sharing_prefs_get() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v public.sharing_prefs%rowtype;
begin
  select * into v from public.sharing_prefs where user_id = v_user;
  if not found then return jsonb_build_object('audience', 'friends', 'chosen', false); end if;
  return jsonb_build_object('audience', v.audience, 'chosen', v.chosen);
end;
$$;

create function public.sharing_prefs_set(p_audience text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  if p_audience is null or p_audience not in ('private', 'friends') then return jsonb_build_object('status', 'invalid'); end if;
  insert into public.sharing_prefs as s(user_id, audience, chosen) values (v_user, p_audience, true)
  on conflict (user_id) do update set audience = excluded.audience, chosen = true, updated_at = now();
  -- Deliberately nothing else: adventures that already exist keep the audience they have.
  return jsonb_build_object('status', 'ok', 'audience', p_audience);
end;
$$;

-- Automatic sharing: one row in capture_shares and one friend_share inbox event per friend, as capture_audience_set does.
create function public.expedition_auto_share() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_shared timestamptz := date_trunc('hour', now());
begin
  if new.result ->> 'status' is distinct from 'accepted' then return new; end if;
  begin
    if coalesce((select audience from public.sharing_prefs where user_id = new.user_id), 'friends') <> 'friends' then return new; end if;
    if (select display_name from public.profiles where id = new.user_id) is null then return new; end if;
    insert into public.capture_shares(user_id, expedition_id, audience, silhouette, shared_at)
      values (new.user_id, new.id, 'friends', null, v_shared)
      on conflict (user_id, expedition_id) do nothing;
    if found then
      insert into public.inbox_events(user_id, kind, dedupe_key, actor_id, payload)
        select case when f.user_low = new.user_id then f.user_high else f.user_low end, 'friend_share',
          'share:' || new.id || ':' || public.social_ms(v_shared), new.user_id,
          jsonb_build_object('expeditionId', new.id)
        from public.friendships f where f.status = 'accepted' and new.user_id in (f.user_low, f.user_high)
          and not public.social_blocked(f.user_low, f.user_high)
        on conflict do nothing;
    end if;
  exception when others then
    null; -- sharing never blocks an expedition
  end;
  return new;
end;
$$;
revoke all on function public.expedition_auto_share() from public, anon, authenticated;
create trigger expedition_auto_share after insert on public.expeditions
  for each row execute function public.expedition_auto_share();

-- Adventures shared with friends that captured ground but have no shape yet; the player's own device draws and
-- attaches it. Only ids leave: no cell or coordinate.
create function public.capture_shapes_pending() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  return coalesce((select jsonb_agg(x.expedition_id) from (
    select s.expedition_id from public.capture_shares s
    join public.captures c on c.user_id = s.user_id and c.expedition_id = s.expedition_id and cardinality(c.cells) > 0
    where s.user_id = v_user and s.audience = 'friends' and s.silhouette is null
    order by s.shared_at desc limit 20) x), '[]'::jsonb);
end;
$$;

-- Attaches the shape to an adventure that is shared with friends right now and has none. It can never share an adventure, so
-- a player who made one private a moment earlier is not re-shared by a late device. Same shape rules as capture_audience_set.
create function public.capture_shape_attach(p_expedition uuid, p_silhouette text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  if p_silhouette is null or char_length(p_silhouette) <> 384 or p_silhouette !~ '^[01]+$'
     or length(replace(p_silhouette, '0', '')) < 4 or length(replace(p_silhouette, '1', '')) < 4 then
    return jsonb_build_object('status', 'invalid');
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 7));
  update public.capture_shares s set silhouette = p_silhouette, updated_at = now()
    where s.user_id = v_user and s.expedition_id = p_expedition and s.audience = 'friends' and s.silhouette is null
      and exists (select 1 from public.captures c where c.user_id = v_user and c.expedition_id = p_expedition and cardinality(c.cells) > 0);
  return jsonb_build_object('status', case when found then 'ok' else 'not_found' end);
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['sharing_prefs_get()', 'sharing_prefs_set(text)', 'capture_shapes_pending()', 'capture_shape_attach(uuid, text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
