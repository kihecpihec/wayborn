-- Season start (20 December 2026, design/journeys FS01-FS04; NOTIFY-13, SCOREBOARD-31, SCOREBOARD-32).
--
-- When an official season becomes active, every player account gets one season_start inbox event. Its push has its
-- own Frontier switch (on by default) and one generic text that names no place. The season start screen is shown
-- once per account and season; the server keeps that per account so it is the same on every device.
--
-- Additive. Inbox filters an installed app already sends ('everything', 'every', the tabs and null) return exactly
-- what they did, so an older app never meets the new kind; the new app asks for 'all_kinds'.
-- Rollback: drop the trigger, season_start_events(), frontier_season_intro(), frontier_season_seen(integer),
-- notification_frontier_set(boolean) and the frontier_season_seen table, and restore the previous versions of
-- notification_prefs_get(), inbox_view(), social_event_json() and push_claim(). The column and stored events can stay.

alter table public.notification_prefs add column frontier boolean not null default true;

alter table public.inbox_events drop constraint inbox_events_kind_check;
alter table public.inbox_events add constraint inbox_events_kind_check check (kind in
  ('territory_loss', 'territory_reset', 'friend_request', 'friend_accepted', 'friend_share',
   'guild_invite', 'guild_request', 'guild_accepted', 'guild_removed', 'guild_result', 'guild_disqualified',
   'season_start'));

create table public.frontier_season_seen (
  user_id uuid not null references auth.users(id) on delete cascade,
  season_id integer not null references public.seasons(id) on delete cascade,
  seen_at timestamptz not null default now(),
  primary key (user_id, season_id)
);
alter table public.frontier_season_seen enable row level security;
revoke all on public.frontier_season_seen from public, anon, authenticated;

-- One event per player account, once per season (the dedupe key makes a repeated activation a no-op).
create function public.season_start_events() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.kind = 'official' and new.status = 'active'
     and (tg_op = 'INSERT' or old.status is distinct from 'active') then
    insert into public.inbox_events(user_id, kind, dedupe_key, payload)
      select a.user_id, 'season_start', 'season_start:' || new.id::text,
             jsonb_build_object('season', new.id, 'number', new.number)
      from public.account_classes a where a.class = 'player'
      on conflict do nothing;
  end if;
  return null;
end;
$$;
create trigger seasons_start_events after insert or update of status on public.seasons
  for each row execute function public.season_start_events();
revoke all on function public.season_start_events() from public, anon, authenticated;

-- The season start screen for the signed-in player: 'show' once per active official season, otherwise 'none'.
-- startTier is the player's seat in the season's earliest league round they hold one in; bestTier is the highest
-- tier settled in an earlier season. Both are null unless the league recorded them (never a default tier).
create function public.frontier_season_intro() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := public.social_user();
  s public.seasons%rowtype;
  c public.competitions%rowtype;
  v_start integer;
  v_best integer;
begin
  select * into s from public.seasons where status = 'active' and kind = 'official';
  if not found or exists (select 1 from public.frontier_season_seen where user_id = v_user and season_id = s.id) then
    return jsonb_build_object('status', 'none');
  end if;
  select * into c from public.competitions k where k.season_id = s.id and k.status <> 'cancelled'
    order by (now() >= k.starts_at and now() < k.ends_at) desc, (k.starts_at > now()) desc, k.starts_at limit 1;
  select l.tier into v_start from public.league_seats l join public.competitions k on k.id = l.competition_id
    where l.player = v_user and k.season_id = s.id order by k.starts_at limit 1;
  select max(l.settled_tier) into v_best from public.league_seats l join public.competitions k on k.id = l.competition_id
    where l.player = v_user and k.season_id <> s.id and l.settled_tier is not null;
  return jsonb_build_object('status', 'show', 'season', s.id, 'number', s.number, 'rounds', s.rounds,
    'round', c.round, 'roundEndsAt', case when c.id is not null then public.social_ms(c.ends_at) end,
    'startTier', v_start, 'bestTier', case when v_start is not null then v_best end);
end;
$$;

-- Enter the Frontier and Later both record the screen as seen. Only the active official season can be recorded.
create function public.frontier_season_seen(p_season integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  if p_season is null or not exists (select 1 from public.seasons where id = p_season and status = 'active' and kind = 'official') then
    return jsonb_build_object('status', 'invalid');
  end if;
  insert into public.frontier_season_seen(user_id, season_id) values (v_user, p_season) on conflict do nothing;
  return jsonb_build_object('status', 'ok');
end;
$$;

-- Notifications ---------------------------------------------------------------------------------------------------------
create function public.notification_frontier_set(p_frontier boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  if p_frontier is null then return jsonb_build_object('status', 'invalid'); end if;
  insert into public.notification_prefs as n(user_id, frontier) values (v_user, p_frontier)
    on conflict (user_id) do update set frontier = excluded.frontier;
  return jsonb_build_object('status', 'ok');
end;
$$;

create or replace function public.notification_prefs_get() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v public.notification_prefs%rowtype;
begin
  select * into v from public.notification_prefs where user_id = v_user;
  if not found then v := row(v_user, true, true, true, false, 1320, 450, 0, true, true)::public.notification_prefs; end if;
  return jsonb_build_object('push', v.push_enabled, 'territory', v.territory, 'friends', v.friends, 'guild', v.guild,
    'frontier', v.frontier, 'quiet', v.quiet_enabled, 'quietStart', v.quiet_start, 'quietEnd', v.quiet_end,
    'utcOffset', v.utc_offset);
end;
$$;

-- Inbox: season_start is returned only for the new 'all_kinds' filter.
create or replace function public.social_event_json(e public.inbox_events, p_viewer uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', e.id, 'kind', e.kind, 'at', public.social_ms(date_trunc('minute', e.created_at)),
      'read', e.read_at is not null,
      'actor', case when e.actor_id is not null and not public.social_blocked(p_viewer, e.actor_id)
                    then public.social_name(e.actor_id) end,
      'look', case when e.actor_id is not null and not public.social_blocked(p_viewer, e.actor_id)
                   then public.social_look(e.actor_id) end)
    || case e.kind
         when 'territory_loss' then jsonb_build_object('count', (e.payload ->> 'count')::integer,
              'areaM2', (e.payload ->> 'count')::integer * 2150)
         when 'territory_reset' then jsonb_build_object('season', e.payload ->> 'season')
         when 'friend_request' then jsonb_build_object('friendshipId', e.friendship_id,
              'state', coalesce((select f.status from public.friendships f where f.id = e.friendship_id), 'gone'))
         when 'friend_share' then jsonb_build_object('expeditionId', e.payload ->> 'expeditionId',
              'areaM2', (select cardinality(c.cells) * 2150 from public.captures c
                         where c.user_id = e.actor_id and c.expedition_id = (e.payload ->> 'expeditionId')::uuid))
         when 'guild_invite' then jsonb_build_object('guild', e.payload ->> 'name', 'emblem', e.payload ->> 'emblem',
              'guildId', e.payload ->> 'guildId',
              'state', coalesce((select i.status from public.guild_invites i where i.id = (e.payload ->> 'ref')::uuid), 'gone'))
         when 'guild_request' then jsonb_build_object('guild', e.payload ->> 'name', 'emblem', e.payload ->> 'emblem',
              'guildId', e.payload ->> 'guildId',
              'state', coalesce((select r.status from public.guild_requests r where r.id = (e.payload ->> 'ref')::uuid), 'gone'))
         when 'guild_accepted' then jsonb_build_object('guild', e.payload ->> 'name', 'emblem', e.payload ->> 'emblem',
              'guildId', e.payload ->> 'guildId')
         when 'guild_removed' then jsonb_build_object('guild', e.payload ->> 'name', 'emblem', e.payload ->> 'emblem')
         when 'guild_result' then jsonb_build_object('competitionId', e.payload ->> 'competitionId',
              'round', (select c.round from public.competitions c where c.id = (e.payload ->> 'competitionId')::uuid),
              'season', (select z.name from public.competitions c join public.seasons z on z.id = c.season_id
                         where c.id = (e.payload ->> 'competitionId')::uuid))
         when 'guild_disqualified' then jsonb_build_object('competitionId', e.payload ->> 'competitionId',
              'afterRelease', coalesce((e.payload ->> 'afterRelease')::boolean, false))
         when 'season_start' then jsonb_build_object('seasonNumber', (e.payload ->> 'number')::integer)
         else '{}'::jsonb end;
$$;

create or replace function public.inbox_view(p_kind text default null, p_before_at bigint default null, p_before_id uuid default null,
  p_limit integer default 30) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.social_user();
  v_size integer := least(greatest(coalesce(p_limit, 30), 1), 50);
  v_kinds text[] := case p_kind when 'territory' then array['territory_loss', 'territory_reset']
                                when 'friends' then array['friend_request', 'friend_accepted', 'friend_share']
                                when 'guild' then array['guild_invite', 'guild_request', 'guild_accepted', 'guild_removed']
                                when 'all_kinds' then array['territory_loss', 'territory_reset', 'friend_request', 'friend_accepted', 'friend_share',
                                                        'guild_invite', 'guild_request', 'guild_accepted', 'guild_removed', 'guild_result', 'guild_disqualified',
                                                        'season_start']
                                when 'everything' then array['territory_loss', 'territory_reset', 'friend_request', 'friend_accepted', 'friend_share',
                                                        'guild_invite', 'guild_request', 'guild_accepted', 'guild_removed', 'guild_result', 'guild_disqualified']
                                when 'every' then array['territory_loss', 'territory_reset', 'friend_request', 'friend_accepted', 'friend_share',
                                                        'guild_invite', 'guild_request', 'guild_accepted', 'guild_removed']
                                else array['territory_loss', 'territory_reset', 'friend_request', 'friend_accepted', 'friend_share'] end;
  v_rows jsonb; v_n integer;
begin
  select coalesce(jsonb_agg(public.social_event_json(x, v_user) order by x.created_at desc, x.id desc), '[]'::jsonb), count(*)
    into v_rows, v_n
  from (select * from public.inbox_events e where e.user_id = v_user and e.kind = any (v_kinds)
          and (p_before_at is null or (e.created_at, e.id) < (to_timestamp(p_before_at / 1000.0), coalesce(p_before_id, 'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid)))
        order by e.created_at desc, e.id desc limit v_size) x;
  return jsonb_build_object('events', v_rows, 'hasMore', v_n = v_size,
    'unread', (select count(*) from public.inbox_events where user_id = v_user and read_at is null));
end;
$$;

-- Push: the Frontier category follows its own switch and has its own generic text; it opens the inbox (NOTIFY-11).
-- Everything else is as in the M7 function.
create or replace function public.push_claim(p_limit integer default 50) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r record;
  v_local integer;
  v_in_quiet boolean;
  v_wait integer;
  v_tokens jsonb;
  v_out jsonb := '[]'::jsonb;
  v_groups jsonb := '{}'::jsonb;
  v_key text;
  v_cat text;
begin
  for r in
    select o.id as oid, o.attempts, e.id as eid, e.kind, e.actor_id, e.read_at, o.user_id,
           coalesce(p.push_enabled, true) as push_enabled, coalesce(p.territory, true) as p_territory,
           coalesce(p.friends, true) as p_friends, coalesce(p.guild, true) as p_guild,
           coalesce(p.frontier, true) as p_frontier, coalesce(p.quiet_enabled, false) as quiet,
           coalesce(p.quiet_start, 1320) as qs, coalesce(p.quiet_end, 450) as qe, coalesce(p.utc_offset, 0) as off
    from public.push_outbox o join public.inbox_events e on e.id = o.event_id
    left join public.notification_prefs p on p.user_id = o.user_id
    where o.status = 'pending' and o.next_attempt_at <= now()
    order by o.id limit least(greatest(coalesce(p_limit, 50), 1), 200) for update of o skip locked
  loop
    v_cat := case when r.kind in ('territory_loss', 'territory_reset') then 'territory'
                  when r.kind = 'season_start' then 'frontier'
                  when r.kind like 'guild\_%' then 'guild' else 'friends' end;
    select coalesce(jsonb_agg(t.token), '[]'::jsonb) into v_tokens from public.push_tokens t
      where t.user_id = r.user_id and t.revoked_at is null;
    if not r.push_enabled or (v_cat = 'territory' and not r.p_territory) or (v_cat = 'friends' and not r.p_friends)
       or (v_cat = 'guild' and not r.p_guild) or (v_cat = 'frontier' and not r.p_frontier)
       or r.read_at is not null or v_tokens = '[]'::jsonb
       or (r.actor_id is not null and public.social_blocked(r.user_id, r.actor_id)) then
      update public.push_outbox set status = 'skipped' where id = r.oid;
      continue;
    end if;
    v_local := ((floor(extract(epoch from now()) / 60)::bigint + r.off) % 1440 + 1440)::integer % 1440;
    v_in_quiet := r.quiet and (case when r.qs <= r.qe then v_local >= r.qs and v_local < r.qe
                                    else v_local >= r.qs or v_local < r.qe end);
    if v_in_quiet then
      v_wait := ((r.qe - v_local) % 1440 + 1440) % 1440;
      update public.push_outbox set next_attempt_at = now() + make_interval(mins => greatest(v_wait, 1)) where id = r.oid;
      continue;
    end if;
    update public.push_outbox set attempts = attempts + 1, next_attempt_at = now() + interval '5 minutes' where id = r.oid;
    v_key := r.user_id::text || ':' || v_cat;
    v_groups := jsonb_set(v_groups, array[v_key], coalesce(v_groups -> v_key, jsonb_build_object(
      'category', v_cat, 'user', r.user_id, 'tokens', v_tokens, 'outbox', '[]'::jsonb, 'events', '[]'::jsonb)), true);
    v_groups := jsonb_set(v_groups, array[v_key, 'outbox'], (v_groups -> v_key -> 'outbox') || to_jsonb(r.oid));
    v_groups := jsonb_set(v_groups, array[v_key, 'events'], (v_groups -> v_key -> 'events') || to_jsonb(r.eid));
  end loop;
  select coalesce(jsonb_agg(jsonb_build_object('tokens', g.value -> 'tokens', 'outbox', g.value -> 'outbox',
      'title', case g.value ->> 'category' when 'frontier' then 'The Frontier is open' else 'Wayborn' end,
      'count', jsonb_array_length(g.value -> 'events'),
      'badge', (select count(*) from public.inbox_events u where u.user_id = (g.value ->> 'user')::uuid and u.read_at is null),
      'body', case g.value ->> 'category' when 'territory' then 'Part of your territory changed hands.'
                                          when 'guild' then 'You have news from your guild.'
                                          when 'frontier' then 'New season has started. Climb the leaderboard!'
                                          else 'You have news from friends.' end,
      'link', case when g.value ->> 'category' = 'frontier' then '/inbox'
                   when jsonb_array_length(g.value -> 'events') = 1
                   then '/inbox/' || (g.value -> 'events' ->> 0) else '/inbox' end)), '[]'::jsonb)
    into v_out from jsonb_each(v_groups) g;
  return v_out;
end;
$$;

revoke all on function public.frontier_season_intro(), public.frontier_season_seen(integer),
  public.notification_frontier_set(boolean) from public, anon, authenticated;
grant execute on function public.frontier_season_intro(), public.frontier_season_seen(integer),
  public.notification_frontier_set(boolean) to authenticated;
