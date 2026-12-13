-- M6: friends, activity sharing and notifications (D25, docs/m6-social.md). Additive: new tables and RPCs, plus one
-- statement trigger on territory. The previously deployed Edge function and installed apps keep working.
-- Every RPC derives the caller from auth.uid(); tables have no client grants. Raw cells, coordinates and account ids
-- never leave these functions.

create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  user_low uuid not null references auth.users(id) on delete cascade,
  user_high uuid not null references auth.users(id) on delete cascade,
  requester uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_low, user_high),
  check (user_low < user_high),
  check (requester in (user_low, user_high))
);
create index friendships_high on public.friendships (user_high);
create index friendships_requester on public.friendships (requester) where status = 'pending';

create table public.blocks (
  blocker uuid not null references auth.users(id) on delete cascade,
  blocked uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create index blocks_blocked on public.blocks (blocked);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null references auth.users(id) on delete cascade,
  subject uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('harassment', 'inappropriate_name', 'cheating', 'other')),
  note text check (note is null or char_length(note) <= 500),
  status text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index reports_open on public.reports (created_at) where status = 'open';

create table public.social_rate (
  user_id uuid not null references auth.users(id) on delete cascade,
  bucket text not null,
  window_start timestamptz not null,
  used integer not null,
  primary key (user_id, bucket)
);

-- Audience per adventure. No row means private. `shared_at` is rounded down to the hour: no exact times leave.
create table public.capture_shares (
  user_id uuid not null references auth.users(id) on delete cascade,
  expedition_id uuid not null,
  audience text not null check (audience in ('private', 'friends')),
  -- Only an adventure that captured ground has a shape; any other confirmed adventure shares its summary alone.
  silhouette text check (silhouette is null or (char_length(silhouette) = 384 and silhouette ~ '^[01]+$')),
  shared_at timestamptz not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, expedition_id),
  foreign key (user_id, expedition_id) references public.expeditions(user_id, id) on delete cascade
);
create index capture_shares_feed on public.capture_shares (shared_at desc, expedition_id desc) where audience = 'friends';

create table public.inbox_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('territory_loss', 'territory_reset', 'friend_request', 'friend_accepted', 'friend_share')),
  dedupe_key text not null,
  actor_id uuid references auth.users(id) on delete set null,
  friendship_id uuid references public.friendships(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (user_id, dedupe_key)
);
create index inbox_events_page on public.inbox_events (user_id, created_at desc, id desc);

create table public.notification_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  push_enabled boolean not null default true,
  territory boolean not null default true,
  friends boolean not null default true,
  quiet_enabled boolean not null default false,
  quiet_start integer not null default 1320 check (quiet_start between 0 and 1439),
  quiet_end integer not null default 450 check (quiet_end between 0 and 1439),
  utc_offset integer not null default 0 check (utc_offset between -840 and 840)
);

create table public.push_tokens (
  token text primary key check (char_length(token) between 20 and 300),
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null check (platform in ('ios', 'android')),
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index push_tokens_user on public.push_tokens (user_id) where revoked_at is null;

create table public.push_outbox (
  id bigint generated always as identity primary key,
  event_id uuid not null unique references public.inbox_events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed', 'skipped')),
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_error text
);
create index push_outbox_due on public.push_outbox (next_attempt_at) where status = 'pending';

-- Push tickets awaiting their delivery receipt (the push service reports bad devices there, minutes after sending).
create table public.push_tickets (
  ticket text primary key,
  token text not null,
  created_at timestamptz not null default now(),
  leased_until timestamptz
);
create index push_tickets_due on public.push_tickets (created_at);

alter table public.friendships enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.social_rate enable row level security;
alter table public.capture_shares enable row level security;
alter table public.inbox_events enable row level security;
alter table public.notification_prefs enable row level security;
alter table public.push_tokens enable row level security;
alter table public.push_outbox enable row level security;
alter table public.push_tickets enable row level security;
revoke all on public.friendships, public.blocks, public.reports, public.social_rate, public.capture_shares,
  public.inbox_events, public.notification_prefs, public.push_tokens, public.push_outbox, public.push_tickets from public, anon, authenticated;

-- Helpers (internal: no client grant) ----------------------------------------------------------------------
create function public.social_user() returns uuid
language plpgsql stable set search_path = '' as $$
declare v uuid := (select auth.uid());
begin
  if v is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  return v;
end;
$$;
create function public.social_blocked(a uuid, b uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a));
$$;
create function public.social_friends(a uuid, b uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.friendships f where f.status = 'accepted'
    and f.user_low = least(a, b) and f.user_high = greatest(a, b));
$$;
create function public.social_name(u uuid) returns text
language sql stable set search_path = '' as $$ select display_name from public.profiles where id = u; $$;
create function public.social_look(u uuid) returns jsonb
language sql stable set search_path = '' as $$ select public.economy_appearance_json(u, true); $$;
-- Takes one use of a rate bucket; false when the window's allowance is spent.
create function public.social_take(p_user uuid, p_bucket text, p_limit integer, p_window interval) returns boolean
language plpgsql set search_path = '' as $$
declare v_used integer;
begin
  insert into public.social_rate as r(user_id, bucket, window_start, used) values (p_user, p_bucket, now(), 1)
  on conflict (user_id, bucket) do update
    set window_start = case when r.window_start <= now() - p_window then now() else r.window_start end,
        used = case when r.window_start <= now() - p_window then 1 else r.used + 1 end
  returning used into v_used;
  return v_used <= p_limit;
end;
$$;
create function public.social_pair_lock(a uuid, b uuid) returns void
language sql set search_path = '' as $$
  select pg_advisory_xact_lock(hashtextextended(least(a, b)::text || greatest(a, b)::text, 6));
$$;
create function public.social_friend_count(u uuid) returns integer
language sql stable set search_path = '' as $$
  select count(*)::integer from public.friendships where status = 'accepted' and u in (user_low, user_high);
$$;
create function public.social_ms(t timestamptz) returns bigint
language sql immutable set search_path = '' as $$ select floor(extract(epoch from t) * 1000)::bigint; $$;
revoke all on function public.social_user(), public.social_blocked(uuid, uuid), public.social_friends(uuid, uuid),
  public.social_name(uuid), public.social_look(uuid), public.social_take(uuid, text, integer, interval),
  public.social_pair_lock(uuid, uuid), public.social_friend_count(uuid), public.social_ms(timestamptz)
  from public, anon, authenticated;

-- Search and friendship --------------------------------------------------------------------------------------
create function public.social_search(p_query text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_rows jsonb;
begin
  if p_query is null or p_query !~ '^[A-Za-z0-9_]{2,20}$' then return '[]'::jsonb; end if;
  if not public.social_take(v_user, 'search', 60, interval '1 hour') then raise exception 'rate_limited'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
      'name', p.display_name, 'look', public.social_look(p.id),
      'relation', case when f.status = 'accepted' then 'friend'
                       when f.status = 'pending' and f.requester = v_user then 'requested'
                       when f.status = 'pending' then 'incoming' else 'none' end,
      'friendshipId', case when f.status in ('accepted', 'pending') then f.id end)
    order by lower(p.display_name)), '[]'::jsonb) into v_rows
  from (select * from public.profiles where display_name is not null and id <> v_user
          and lower(left(display_name, char_length(p_query))) = lower(p_query)
          and not public.social_blocked(v_user, id)
        order by lower(display_name) limit 20) p
  left join public.friendships f on f.user_low = least(v_user, p.id) and f.user_high = greatest(v_user, p.id);
  return v_rows;
end;
$$;

create function public.friend_request(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.social_user();
  v_target uuid;
  v_row public.friendships%rowtype;
begin
  select id into v_target from public.profiles where lower(display_name) = lower(coalesce(p_name, '')) and id <> v_user;
  if v_target is null then return jsonb_build_object('status', 'not_found'); end if;
  if exists (select 1 from public.blocks where blocker = v_user and blocked = v_target) then
    return jsonb_build_object('status', 'blocked');
  end if;
  -- The other player's block is never revealed: the request looks sent and nothing happens.
  if public.social_blocked(v_user, v_target) then return jsonb_build_object('status', 'requested'); end if;
  if not public.social_take(v_user, 'request', 30, interval '1 hour') then raise exception 'rate_limited'; end if;
  perform public.social_pair_lock(v_user, v_target);
  select * into v_row from public.friendships where user_low = least(v_user, v_target) and user_high = greatest(v_user, v_target);
  if found then
    if v_row.status = 'accepted' then return jsonb_build_object('status', 'friends', 'friendshipId', v_row.id); end if;
    if v_row.status = 'pending' and v_row.requester = v_user then
      return jsonb_build_object('status', 'requested', 'friendshipId', v_row.id);
    end if;
    if v_row.status = 'pending' then
      -- Crossed requests: both players want it, so it becomes one friendship.
      if public.social_friend_count(v_user) >= 200 then return jsonb_build_object('status', 'friend_limit'); end if;
      update public.friendships set status = 'accepted', updated_at = now() where id = v_row.id;
      insert into public.inbox_events(user_id, kind, dedupe_key, actor_id, friendship_id)
        values (v_target, 'friend_accepted', 'acc:' || v_row.id, v_user, v_row.id) on conflict do nothing;
      return jsonb_build_object('status', 'friends', 'friendshipId', v_row.id);
    end if;
    -- Declined: the decliner may ask again at once; the one declined waits 7 days, silently.
    if v_row.requester = v_user and v_row.updated_at > now() - interval '7 days' then
      return jsonb_build_object('status', 'requested', 'friendshipId', v_row.id);
    end if;
  end if;
  if public.social_friend_count(v_user) >= 200 then return jsonb_build_object('status', 'friend_limit'); end if;
  if (select count(*) from public.friendships where requester = v_user and status = 'pending') >= 20 then
    return jsonb_build_object('status', 'request_limit');
  end if;
  insert into public.friendships(user_low, user_high, requester, status)
    values (least(v_user, v_target), greatest(v_user, v_target), v_user, 'pending')
  on conflict (user_low, user_high) do update set requester = v_user, status = 'pending', updated_at = now()
  returning * into v_row;
  insert into public.inbox_events(user_id, kind, dedupe_key, actor_id, friendship_id)
    values (v_target, 'friend_request', 'req:' || v_row.id || ':' || public.social_ms(v_row.updated_at), v_user, v_row.id)
  on conflict do nothing;
  return jsonb_build_object('status', 'requested', 'friendshipId', v_row.id);
end;
$$;

create function public.friend_respond(p_friendship uuid, p_accept boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_row public.friendships%rowtype; v_other uuid;
begin
  select * into v_row from public.friendships where id = p_friendship and status = 'pending'
    and requester <> v_user and v_user in (user_low, user_high) for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  v_other := v_row.requester;
  if public.social_blocked(v_user, v_other) then return jsonb_build_object('status', 'not_found'); end if;
  if p_accept then
    if public.social_friend_count(v_user) >= 200 or public.social_friend_count(v_other) >= 200 then
      return jsonb_build_object('status', 'friend_limit');
    end if;
    update public.friendships set status = 'accepted', updated_at = now() where id = v_row.id;
    insert into public.inbox_events(user_id, kind, dedupe_key, actor_id, friendship_id)
      values (v_other, 'friend_accepted', 'acc:' || v_row.id, v_user, v_row.id) on conflict do nothing;
    return jsonb_build_object('status', 'friends', 'friendshipId', v_row.id);
  end if;
  update public.friendships set status = 'declined', updated_at = now() where id = v_row.id;
  return jsonb_build_object('status', 'declined');
end;
$$;

create function public.friend_cancel(p_friendship uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_count integer;
begin
  delete from public.friendships where id = p_friendship and status = 'pending' and requester = v_user;
  get diagnostics v_count = row_count;
  return jsonb_build_object('status', case when v_count > 0 then 'ok' else 'not_found' end);
end;
$$;

-- What one player's shared cards and requests leave in the other's inbox, removed with the relationship.
create function public.social_forget_pair(a uuid, b uuid) returns void
language sql set search_path = '' as $$
  delete from public.inbox_events where kind in ('friend_share', 'friend_request', 'friend_accepted')
    and ((user_id = a and actor_id = b) or (user_id = b and actor_id = a));
$$;
revoke all on function public.social_forget_pair(uuid, uuid) from public, anon, authenticated;

create function public.friend_remove(p_friendship uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_row public.friendships%rowtype;
begin
  delete from public.friendships where id = p_friendship and status = 'accepted' and v_user in (user_low, user_high)
    returning * into v_row;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  perform public.social_forget_pair(v_row.user_low, v_row.user_high);
  return jsonb_build_object('status', 'ok');
end;
$$;

create function public.friends_view() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_friends jsonb; v_in jsonb; v_out jsonb;
begin
  select coalesce(jsonb_agg(x.j order by x.n), '[]'::jsonb) into v_friends from (
    select lower(p.display_name) as n, jsonb_build_object('friendshipId', f.id, 'name', p.display_name,
      'look', public.social_look(p.id),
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

-- Blocking and reporting ------------------------------------------------------------------------------------
create function public.player_block(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_target uuid;
begin
  select id into v_target from public.profiles where lower(display_name) = lower(coalesce(p_name, '')) and id <> v_user;
  if v_target is null then return jsonb_build_object('status', 'not_found'); end if;
  perform public.social_pair_lock(v_user, v_target);
  insert into public.blocks(blocker, blocked) values (v_user, v_target) on conflict do nothing;
  delete from public.friendships where user_low = least(v_user, v_target) and user_high = greatest(v_user, v_target);
  perform public.social_forget_pair(v_user, v_target);
  return jsonb_build_object('status', 'ok');
end;
$$;
create function public.player_unblock(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  delete from public.blocks where blocker = v_user
    and blocked = (select id from public.profiles where lower(display_name) = lower(coalesce(p_name, '')));
  return jsonb_build_object('status', 'ok');
end;
$$;
create function public.blocks_view() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('name', p.display_name, 'look', public.social_look(p.id),
      'at', public.social_ms(b.created_at)) order by b.created_at desc)
    from public.blocks b join public.profiles p on p.id = b.blocked
    where b.blocker = v_user and p.display_name is not null), '[]'::jsonb);
end;
$$;
create function public.player_report(p_name text, p_reason text, p_note text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_target uuid;
begin
  if p_reason is null or p_reason not in ('harassment', 'inappropriate_name', 'cheating', 'other')
     or char_length(coalesce(p_note, '')) > 500 then return jsonb_build_object('status', 'invalid'); end if;
  select id into v_target from public.profiles where lower(display_name) = lower(coalesce(p_name, '')) and id <> v_user;
  if v_target is null then return jsonb_build_object('status', 'not_found'); end if;
  if not public.social_take(v_user, 'report', 10, interval '1 day') then raise exception 'rate_limited'; end if;
  insert into public.reports(reporter, subject, reason, note) values (v_user, v_target, p_reason, nullif(trim(p_note), ''));
  return jsonb_build_object('status', 'ok');
end;
$$;

-- Sharing and the feed ---------------------------------------------------------------------------------------
create function public.capture_audience_set(p_expedition uuid, p_audience text, p_silhouette text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.social_user();
  v_old public.capture_shares%rowtype;
  v_shared timestamptz := date_trunc('hour', now());
  v_has_zone boolean;
begin
  if p_audience is null or p_audience not in ('private', 'friends') then return jsonb_build_object('status', 'invalid'); end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 7));
  -- Any confirmed (server-accepted) adventure of the caller's own can be shared, not only a capture.
  if not exists (select 1 from public.expeditions x where x.user_id = v_user and x.id = p_expedition
                 and x.result ->> 'status' = 'accepted') then return jsonb_build_object('status', 'not_found'); end if;
  v_has_zone := exists (select 1 from public.captures c where c.user_id = v_user and c.expedition_id = p_expedition
                        and cardinality(c.cells) > 0);
  select * into v_old from public.capture_shares where user_id = v_user and expedition_id = p_expedition;
  if p_audience = 'private' then
    update public.capture_shares set audience = 'private', updated_at = now()
      where user_id = v_user and expedition_id = p_expedition;
    delete from public.inbox_events where kind = 'friend_share' and actor_id = v_user
      and payload ->> 'expeditionId' = p_expedition::text;
    return jsonb_build_object('status', 'ok', 'audience', 'private');
  end if;
  if (select display_name from public.profiles where id = v_user) is null then
    return jsonb_build_object('status', 'no_display_name');
  end if;
  -- Shape only: 32 x 12 one-bit silhouette, not empty and not a solid block.
  if not v_has_zone then
    p_silhouette := null; -- nothing was captured, so there is no shape to show
  elsif p_silhouette is null or char_length(p_silhouette) <> 384 or p_silhouette !~ '^[01]+$'
     or length(replace(p_silhouette, '0', '')) < 4 or length(replace(p_silhouette, '1', '')) < 4 then
    p_silhouette := v_old.silhouette; -- re-sharing keeps the stored shape; a zone too small to draw shares a summary only
  end if;
  insert into public.capture_shares as s(user_id, expedition_id, audience, silhouette, shared_at)
    values (v_user, p_expedition, 'friends', p_silhouette, v_shared)
  on conflict (user_id, expedition_id) do update set audience = 'friends', silhouette = excluded.silhouette,
    shared_at = case when s.audience = 'private' then excluded.shared_at else s.shared_at end, updated_at = now();
  if v_old.audience is distinct from 'friends' then
    insert into public.inbox_events(user_id, kind, dedupe_key, actor_id, payload)
      select case when f.user_low = v_user then f.user_high else f.user_low end, 'friend_share',
        'share:' || p_expedition || ':' || public.social_ms(v_shared), v_user,
        jsonb_build_object('expeditionId', p_expedition)
      from public.friendships f where f.status = 'accepted' and v_user in (f.user_low, f.user_high)
        and not public.social_blocked(f.user_low, f.user_high)
    on conflict do nothing;
  end if;
  return jsonb_build_object('status', 'ok', 'audience', 'friends');
end;
$$;
create function public.capture_audience_get(p_expedition uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  return jsonb_build_object('audience', coalesce((select audience from public.capture_shares
    where user_id = v_user and expedition_id = p_expedition), 'private'));
end;
$$;

-- The one place a card is built: mode, minutes, distance rounded to 100 m, the number of new cells, and for a capture
-- the area from the cell count (average resolution 11 cell, 2,150 m2) with the silhouette. No cell, coordinate, route
-- or exact time.
create function public.social_card(p_author uuid, p_expedition uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', s.expedition_id, 'author', pr.display_name, 'look', public.social_look(s.user_id),
    'mode', e.mode, 'areaM2', case when c.cells is not null and cardinality(c.cells) > 0 then cardinality(c.cells) * 2150 end,
    'minutes', greatest(1, round((e.finished_at - e.started_at) / 60000.0)::integer),
    'distanceM', (round(coalesce((e.result ->> 'distanceM')::numeric, 0) / 100) * 100)::integer,
    'newCells', coalesce((e.result ->> 'newCellCount')::integer, 0),
    'sharedAt', public.social_ms(s.shared_at), 'silhouette', s.silhouette)
  from public.capture_shares s
  left join public.captures c on c.user_id = s.user_id and c.expedition_id = s.expedition_id
  join public.expeditions e on e.user_id = s.user_id and e.id = s.expedition_id
  join public.profiles pr on pr.id = s.user_id
  where s.user_id = p_author and s.expedition_id = p_expedition and s.audience = 'friends' and pr.display_name is not null;
$$;
revoke all on function public.social_card(uuid, uuid) from public, anon, authenticated;

create function public.friends_feed(p_before_at bigint default null, p_before_id uuid default null, p_limit integer default 20)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_size integer := least(greatest(coalesce(p_limit, 20), 1), 50); v_rows jsonb; v_n integer;
begin
  select coalesce(jsonb_agg(public.social_card(x.user_id, x.expedition_id) order by x.shared_at desc, x.expedition_id desc), '[]'::jsonb),
         count(*) into v_rows, v_n
  from (
    select s.user_id, s.expedition_id, s.shared_at from public.capture_shares s
    where s.audience = 'friends' and public.social_friends(v_user, s.user_id) and not public.social_blocked(v_user, s.user_id)
      and (p_before_at is null or (s.shared_at, s.expedition_id) < (to_timestamp(p_before_at / 1000.0), coalesce(p_before_id, 'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid)))
    order by s.shared_at desc, s.expedition_id desc limit v_size
  ) x;
  return jsonb_build_object('cards', v_rows, 'hasMore', v_n = v_size);
end;
$$;

create function public.player_profile(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_target uuid; v_row public.friendships%rowtype; v_friend boolean; v_out jsonb;
begin
  select id into v_target from public.profiles where lower(display_name) = lower(coalesce(p_name, ''));
  if v_target is null or public.social_blocked(v_user, v_target) then return jsonb_build_object('status', 'not_found'); end if;
  if v_target = v_user then return jsonb_build_object('status', 'self'); end if;
  select * into v_row from public.friendships where user_low = least(v_user, v_target) and user_high = greatest(v_user, v_target);
  v_friend := found and v_row.status = 'accepted';
  v_out := jsonb_build_object('status', 'ok', 'name', public.social_name(v_target), 'look', public.social_look(v_target),
    'friendshipId', case when found and v_row.status in ('accepted', 'pending') then v_row.id end,
    'relation', case when v_friend then 'friend' when found and v_row.status = 'pending' and v_row.requester = v_user then 'requested'
                     when found and v_row.status = 'pending' then 'incoming' else 'none' end);
  if v_friend then
    v_out := v_out || jsonb_build_object(
      'level', public.level_for_xp(coalesce((select xp from public.progress where user_id = v_target), 0)),
      'since', (select extract(year from created_at)::integer from auth.users where id = v_target),
      'cards', coalesce((select jsonb_agg(public.social_card(s.user_id, s.expedition_id) order by s.shared_at desc, s.expedition_id desc)
                from (select * from public.capture_shares where user_id = v_target and audience = 'friends'
                      order by shared_at desc, expedition_id desc limit 12) s), '[]'::jsonb),
      'sharedCount', (select count(*) from public.capture_shares where user_id = v_target and audience = 'friends'));
  end if;
  return v_out;
end;
$$;

-- Inbox --------------------------------------------------------------------------------------------------------
-- One takeover event per previous owner and capturing adventure, written in the capturing transaction. A retry
-- finds the same dedupe key. A reset (wayborn.territory_reset = on) writes none.
create function public.territory_takeover_events() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(current_setting('wayborn.territory_reset', true), '') = 'on' then return null; end if;
  insert into public.inbox_events(user_id, kind, dedupe_key, actor_id, payload)
  select o.owner_id, 'territory_loss', 'loss:' || n.expedition_id, n.owner_id,
         jsonb_build_object('expeditionId', n.expedition_id, 'count', count(*), 'cells', jsonb_agg(o.cell order by o.cell))
  from old_rows o join new_rows n on n.cell = o.cell
  where o.owner_id <> n.owner_id
  group by o.owner_id, n.owner_id, n.expedition_id
  on conflict (user_id, dedupe_key) do nothing;
  return null;
end;
$$;
create trigger territory_takeover after update on public.territory
  referencing old table as old_rows new table as new_rows for each statement
  execute function public.territory_takeover_events();

-- Every event gets an outbox row, in the same transaction. Inbox-only kinds are skipped at claim time.
create function public.inbox_event_outbox() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.kind <> 'friend_share' then
    insert into public.push_outbox(event_id, user_id) values (new.id, new.user_id) on conflict do nothing;
  end if;
  return null;
end;
$$;
create trigger inbox_event_outbox after insert on public.inbox_events
  for each row execute function public.inbox_event_outbox();
revoke all on function public.territory_takeover_events(), public.inbox_event_outbox() from public, anon, authenticated;

create function public.social_event_json(e public.inbox_events, p_viewer uuid) returns jsonb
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
         else '{}'::jsonb end;
$$;
revoke all on function public.social_event_json(public.inbox_events, uuid) from public, anon, authenticated;

create function public.inbox_view(p_kind text default null, p_before_at bigint default null, p_before_id uuid default null,
  p_limit integer default 30) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.social_user();
  v_size integer := least(greatest(coalesce(p_limit, 30), 1), 50);
  v_kinds text[] := case p_kind when 'territory' then array['territory_loss', 'territory_reset']
                                when 'friends' then array['friend_request', 'friend_accepted', 'friend_share']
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
create function public.inbox_unread() returns integer
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  return (select count(*)::integer from public.inbox_events where user_id = v_user and read_at is null);
end;
$$;
create function public.inbox_read(p_ids uuid[] default null) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  update public.inbox_events set read_at = now() where user_id = v_user and read_at is null
    and (p_ids is null or id = any (p_ids));
  return (select count(*)::integer from public.inbox_events where user_id = v_user and read_at is null);
end;
$$;

-- The current owner of each cell the player lost, inside ground they once held (so already in their revealed map).
create function public.territory_loss_detail(p_event uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_e public.inbox_events%rowtype; v_cells jsonb;
begin
  select * into v_e from public.inbox_events where id = p_event and user_id = v_user and kind = 'territory_loss';
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  select coalesce(jsonb_agg(jsonb_build_array(c.cell, case when t.owner_id = v_user then null else pr.display_name end,
      t.owner_id = v_user) order by c.cell), '[]'::jsonb) into v_cells
  from jsonb_array_elements_text(v_e.payload -> 'cells') c(cell)
  left join public.territory t on t.cell = c.cell
  left join public.profiles pr on pr.id = t.owner_id
  where exists (select 1 from public.capture_reveals r where r.user_id = v_user and r.cell = c.cell)
    and (t.owner_id is null or t.owner_id = v_user or pr.display_name is not null);
  return jsonb_build_object('status', 'ok', 'event', public.social_event_json(v_e, v_user), 'cells', v_cells);
end;
$$;

-- Preferences and push ------------------------------------------------------------------------------------------
create function public.notification_prefs_get() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v public.notification_prefs%rowtype;
begin
  select * into v from public.notification_prefs where user_id = v_user;
  if not found then v := row(v_user, true, true, true, false, 1320, 450, 0)::public.notification_prefs; end if;
  return jsonb_build_object('push', v.push_enabled, 'territory', v.territory, 'friends', v.friends,
    'quiet', v.quiet_enabled, 'quietStart', v.quiet_start, 'quietEnd', v.quiet_end, 'utcOffset', v.utc_offset);
end;
$$;
create function public.notification_prefs_set(p_push boolean, p_territory boolean, p_friends boolean, p_quiet boolean,
  p_quiet_start integer, p_quiet_end integer, p_utc_offset integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  if p_push is null or p_territory is null or p_friends is null or p_quiet is null
     or p_quiet_start not between 0 and 1439 or p_quiet_end not between 0 and 1439
     or p_utc_offset not between -840 and 840 then return jsonb_build_object('status', 'invalid'); end if;
  insert into public.notification_prefs as n(user_id, push_enabled, territory, friends, quiet_enabled, quiet_start, quiet_end, utc_offset)
    values (v_user, p_push, p_territory, p_friends, p_quiet, p_quiet_start, p_quiet_end, p_utc_offset)
  on conflict (user_id) do update set push_enabled = excluded.push_enabled, territory = excluded.territory,
    friends = excluded.friends, quiet_enabled = excluded.quiet_enabled, quiet_start = excluded.quiet_start,
    quiet_end = excluded.quiet_end, utc_offset = excluded.utc_offset;
  return jsonb_build_object('status', 'ok');
end;
$$;
-- A token belongs to one account at a time: registering it elsewhere moves it, so an old account never reaches it.
create function public.push_token_register(p_token text, p_platform text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  if p_token is null or char_length(p_token) not between 20 and 300 or p_platform not in ('ios', 'android') then
    return jsonb_build_object('status', 'invalid');
  end if;
  insert into public.push_tokens as t(token, user_id, platform) values (p_token, v_user, p_platform)
  on conflict (token) do update set user_id = v_user, platform = p_platform, created_at = now(), revoked_at = null;
  return jsonb_build_object('status', 'ok');
end;
$$;
create function public.push_token_revoke(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  update public.push_tokens set revoked_at = now() where token = p_token and user_id = v_user and revoked_at is null;
  return jsonb_build_object('status', 'ok');
end;
$$;

-- Delivery (service role only; the sender is deployed separately). Applies preferences, blocks, quiet hours and the
-- current token owner at claim time, groups per player, and leases claimed rows for 5 minutes so a crashed sender retries.
create function public.push_claim(p_limit integer default 50) returns jsonb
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
           coalesce(p.friends, true) as p_friends, coalesce(p.quiet_enabled, false) as quiet,
           coalesce(p.quiet_start, 1320) as qs, coalesce(p.quiet_end, 450) as qe, coalesce(p.utc_offset, 0) as off
    from public.push_outbox o join public.inbox_events e on e.id = o.event_id
    left join public.notification_prefs p on p.user_id = o.user_id
    where o.status = 'pending' and o.next_attempt_at <= now()
    order by o.id limit least(greatest(coalesce(p_limit, 50), 1), 200) for update of o skip locked
  loop
    v_cat := case when r.kind in ('territory_loss', 'territory_reset') then 'territory' else 'friends' end;
    select coalesce(jsonb_agg(t.token), '[]'::jsonb) into v_tokens from public.push_tokens t
      where t.user_id = r.user_id and t.revoked_at is null;
    if not r.push_enabled or (v_cat = 'territory' and not r.p_territory) or (v_cat = 'friends' and not r.p_friends)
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
  -- One message per player and category. Generic text: no name, place or position on a lock screen.
  select coalesce(jsonb_agg(jsonb_build_object('tokens', g.value -> 'tokens', 'outbox', g.value -> 'outbox',
      'title', 'Wayborn', 'count', jsonb_array_length(g.value -> 'events'),
      'badge', (select count(*) from public.inbox_events u where u.user_id = (g.value ->> 'user')::uuid and u.read_at is null),
      'body', case when g.value ->> 'category' = 'territory' then 'Part of your territory changed hands.'
                   else 'You have news from friends.' end,
      'link', case when jsonb_array_length(g.value -> 'events') = 1
                   then '/inbox/' || (g.value -> 'events' ->> 0) else '/inbox' end)), '[]'::jsonb)
    into v_out from jsonb_each(v_groups) g;
  return v_out;
end;
$$;
create function public.push_complete(p_outbox bigint[], p_ok boolean, p_error text default null) returns void
language sql security definer set search_path = '' as $$
  update public.push_outbox set
    status = case when p_ok then 'sent' when attempts >= 5 then 'failed' else status end,
    next_attempt_at = case when p_ok then next_attempt_at else now() + make_interval(mins => attempts * 10) end,
    last_error = case when p_ok then null else left(p_error, 200) end
  where id = any (p_outbox) and status = 'pending';
$$;
-- The push service reported a token as no longer valid (app deleted, permission removed): stop sending to it.
create function public.push_tokens_drop(p_tokens text[]) returns integer
language sql security definer set search_path = '' as $$
  with d as (update public.push_tokens set revoked_at = now() where token = any (p_tokens) and revoked_at is null returning 1)
  select count(*)::integer from d;
$$;
-- Receipts: the push service answers per ticket a few minutes after sending. Tickets are saved on send, handed out
-- 15 minutes later (leased for 5 minutes so two workers never check the same ones) and forgotten once answered or after
-- 24 hours, when the service no longer keeps them.
create function public.push_tickets_save(p_tickets jsonb) returns integer
language sql security definer set search_path = '' as $$
  with i as (
    insert into public.push_tickets(ticket, token)
      select t ->> 'ticket', t ->> 'token' from jsonb_array_elements(coalesce(p_tickets, '[]'::jsonb)) t
      where char_length(t ->> 'ticket') between 1 and 100 and char_length(t ->> 'token') between 20 and 300
    on conflict do nothing returning 1)
  select count(*)::integer from i;
$$;
create function public.push_receipts_due(p_limit integer default 300) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_out jsonb;
begin
  delete from public.push_tickets where created_at < now() - interval '24 hours';
  with due as (
    select ticket from public.push_tickets
    where created_at < now() - interval '15 minutes' and (leased_until is null or leased_until < now())
    order by created_at limit least(greatest(coalesce(p_limit, 300), 1), 1000) for update skip locked),
  l as (update public.push_tickets t set leased_until = now() + interval '5 minutes'
        from due where t.ticket = due.ticket returning t.ticket, t.token)
  select coalesce(jsonb_agg(jsonb_build_object('ticket', l.ticket, 'token', l.token)), '[]'::jsonb) into v_out from l;
  return v_out;
end;
$$;
create function public.push_receipts_done(p_tickets text[]) returns integer
language sql security definer set search_path = '' as $$
  with d as (delete from public.push_tickets where ticket = any (p_tickets) returning 1) select count(*)::integer from d;
$$;
-- A season reset: no per-cell events (the update trigger is silenced for it), one notice per affected player.
create function public.territory_reset(p_season text, p_cells text[]) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_players integer;
begin
  if p_season is null or p_season !~ '^[A-Za-z0-9_-]{1,40}$' then raise exception 'invalid_payload'; end if;
  perform set_config('wayborn.territory_reset', 'on', true);
  perform pg_advisory_xact_lock(hashtextextended('wayborn-territory', 2));
  with gone as (delete from public.territory where cell = any (p_cells) returning owner_id)
  insert into public.inbox_events(user_id, kind, dedupe_key, payload)
    select distinct g.owner_id, 'territory_reset', 'reset:' || p_season, jsonb_build_object('season', p_season) from gone g
  on conflict do nothing;
  get diagnostics v_players = row_count;
  perform set_config('wayborn.territory_reset', 'off', true);
  return v_players;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'social_search(text)', 'friend_request(text)', 'friend_respond(uuid, boolean)', 'friend_cancel(uuid)',
    'friend_remove(uuid)', 'friends_view()', 'player_block(text)', 'player_unblock(text)', 'blocks_view()',
    'player_report(text, text, text)', 'capture_audience_set(uuid, text, text)', 'capture_audience_get(uuid)',
    'friends_feed(bigint, uuid, integer)', 'player_profile(text)', 'inbox_view(text, bigint, uuid, integer)',
    'inbox_unread()', 'inbox_read(uuid[])', 'territory_loss_detail(uuid)', 'notification_prefs_get()',
    'notification_prefs_set(boolean, boolean, boolean, boolean, integer, integer, integer)',
    'push_token_register(text, text)', 'push_token_revoke(text)']
  loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  foreach f in array array['push_claim(integer)', 'push_complete(bigint[], boolean, text)', 'push_tokens_drop(text[])', 'push_tickets_save(jsonb)', 'push_receipts_due(integer)', 'push_receipts_done(text[])', 'territory_reset(text, text[])']
  loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end;
$$;
