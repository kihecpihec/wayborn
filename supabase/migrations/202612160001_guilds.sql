-- M7: guilds (D26 `guild-rules-v1`, docs/m7-guilds.md). Additive: new tables and RPCs, four new inbox kinds, one new
-- notification preference and a new push category. Installed apps keep working: the existing inbox lists do not return the
-- new kinds, and notification_prefs_set is unchanged. Every RPC derives the caller from auth.uid(); tables have no client
-- grants. Raw cells, coordinates and account ids never leave these functions.

create table public.guilds (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name ~ '^[A-Za-z0-9][A-Za-z0-9 ''-]{1,22}[A-Za-z0-9]$'),
  name_key text not null,
  description text not null default '' check (char_length(description) <= 140),
  emblem text not null check (emblem in ('heron', 'northgate', 'mossgate', 'ember', 'starfall', 'riverbend')),
  join_policy text not null default 'request' check (join_policy in ('request', 'open')),
  created_at timestamptz not null default now(),
  disbanded_at timestamptz
);
-- Names are unique ignoring case among active guilds; a disbanded guild frees its name.
create unique index guilds_name_active on public.guilds (name_key) where disbanded_at is null;

-- One row per player: a player is in at most one guild.
create table public.guild_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  guild_id uuid not null references public.guilds(id) on delete cascade,
  role text not null check (role in ('leader', 'officer', 'member')),
  specialization text not null default 'walker' check (specialization in ('walker', 'runner', 'cyclist')),
  joined_at timestamptz not null default now()
);
create index guild_members_guild on public.guild_members (guild_id);
create unique index guild_one_leader on public.guild_members (guild_id) where role = 'leader';

create table public.guild_requests (
  id uuid primary key default gen_random_uuid(),
  guild_id uuid not null references public.guilds(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create unique index guild_requests_one on public.guild_requests (guild_id, user_id) where status = 'pending';
create index guild_requests_user on public.guild_requests (user_id) where status = 'pending';

create table public.guild_invites (
  id uuid primary key default gen_random_uuid(),
  guild_id uuid not null references public.guilds(id) on delete cascade,
  invitee uuid not null references auth.users(id) on delete cascade,
  inviter uuid references auth.users(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create unique index guild_invites_one on public.guild_invites (guild_id, invitee) where status = 'pending';
create index guild_invites_user on public.guild_invites (invitee) where status = 'pending';

-- The wait after leaving or being removed (D26 point 4).
create table public.guild_exits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  left_at timestamptz not null default now(),
  reason text not null check (reason in ('left', 'removed'))
);

-- Membership history: never rewritten except to close an open row.
create table public.guild_membership_log (
  id bigint generated always as identity primary key,
  guild_id uuid not null references public.guilds(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null,
  joined_at timestamptz not null,
  left_at timestamptz,
  reason text check (reason is null or reason in ('left', 'removed', 'disbanded'))
);
create index guild_membership_log_guild on public.guild_membership_log (guild_id, joined_at);
create unique index guild_membership_log_open on public.guild_membership_log (user_id) where left_at is null;

-- Immutable roster snapshots (taken by the service role, e.g. at the start of an event in M8).
create table public.guild_snapshots (
  id uuid primary key default gen_random_uuid(),
  guild_id uuid not null references public.guilds(id) on delete cascade,
  label text not null,
  taken_at timestamptz not null default now(),
  area_cells integer not null,
  roster jsonb not null
);
create function public.guild_snapshot_frozen() returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'guild snapshots are immutable';
end;
$$;
create trigger guild_snapshots_frozen before update on public.guild_snapshots for each row execute function public.guild_snapshot_frozen();

alter table public.notification_prefs add column guild boolean not null default true;
alter table public.inbox_events drop constraint inbox_events_kind_check;
alter table public.inbox_events add constraint inbox_events_kind_check check (kind in
  ('territory_loss', 'territory_reset', 'friend_request', 'friend_accepted', 'friend_share',
   'guild_invite', 'guild_request', 'guild_accepted', 'guild_removed'));

alter table public.guilds enable row level security;
alter table public.guild_members enable row level security;
alter table public.guild_requests enable row level security;
alter table public.guild_invites enable row level security;
alter table public.guild_exits enable row level security;
alter table public.guild_membership_log enable row level security;
alter table public.guild_snapshots enable row level security;
revoke all on public.guilds, public.guild_members, public.guild_requests, public.guild_invites, public.guild_exits,
  public.guild_membership_log, public.guild_snapshots from public, anon, authenticated;

-- Constants and helpers (internal: no client grant) -------------------------------------------------------------
create function public.guild_cell_m2() returns integer language sql immutable set search_path = '' as $$ select 2150; $$;
create function public.guild_of(u uuid) returns uuid language sql stable set search_path = '' as $$
  select guild_id from public.guild_members where user_id = u;
$$;
create function public.guild_role_of(u uuid) returns text language sql stable set search_path = '' as $$
  select role from public.guild_members where user_id = u;
$$;
create function public.guild_area_cells(g uuid) returns integer language sql stable set search_path = '' as $$
  select count(*)::integer from public.territory t join public.guild_members m on m.user_id = t.owner_id where m.guild_id = g;
$$;
-- Milliseconds until the player may join or create a guild again; 0 when free.
create function public.guild_wait_ms(u uuid) returns bigint language sql stable set search_path = '' as $$
  select coalesce((select greatest(0, floor(extract(epoch from (e.left_at + interval '24 hours' - now())) * 1000))::bigint
                   from public.guild_exits e where e.user_id = u), 0);
$$;
create function public.guild_staff(g uuid) returns setof uuid language sql stable set search_path = '' as $$
  select user_id from public.guild_members where guild_id = g and role in ('leader', 'officer');
$$;
create function public.guild_leader_of(g uuid) returns uuid language sql stable set search_path = '' as $$
  select user_id from public.guild_members where guild_id = g and role = 'leader';
$$;
-- A guild whose leader is blocked with the viewer (either way) does not exist for them.
create function public.guild_hidden_from(g uuid, u uuid) returns boolean language sql stable set search_path = '' as $$
  select coalesce(public.social_blocked(u, public.guild_leader_of(g)), false);
$$;
create function public.guild_summary(g public.guilds) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', g.id, 'name', g.name, 'description', g.description, 'emblem', g.emblem,
    'policy', g.join_policy,
    'members', (select count(*) from public.guild_members m where m.guild_id = g.id),
    'areaM2', public.guild_area_cells(g.id)::bigint * public.guild_cell_m2(),
    'mix', (select jsonb_build_object(
        'walker', count(*) filter (where specialization = 'walker'),
        'runner', count(*) filter (where specialization = 'runner'),
        'cyclist', count(*) filter (where specialization = 'cyclist'))
      from public.guild_members m where m.guild_id = g.id),
    'leader', (select jsonb_build_object('name', public.social_name(m.user_id), 'look', public.social_look(m.user_id))
               from public.guild_members m where m.guild_id = g.id and m.role = 'leader'));
$$;
revoke all on function public.guild_cell_m2(), public.guild_of(uuid), public.guild_role_of(uuid), public.guild_area_cells(uuid),
  public.guild_wait_ms(uuid), public.guild_staff(uuid), public.guild_leader_of(uuid), public.guild_hidden_from(uuid, uuid),
  public.guild_summary(public.guilds), public.guild_snapshot_frozen() from public, anon, authenticated;

-- Membership log and leadership: every removal closes its log row; a guild left without a leader passes it on
-- (account deletion), and an empty guild is disbanded.
create function public.guild_member_gone() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_next uuid;
begin
  update public.guild_membership_log set left_at = now(),
    reason = coalesce(nullif(current_setting('wayborn.guild_exit', true), ''), 'left')
  where user_id = old.user_id and left_at is null;
  if not exists (select 1 from public.guild_members where guild_id = old.guild_id) then
    update public.guilds set disbanded_at = coalesce(disbanded_at, now()) where id = old.guild_id;
  elsif old.role = 'leader' and not exists (select 1 from public.guild_members where guild_id = old.guild_id and role = 'leader') then
    select user_id into v_next from public.guild_members where guild_id = old.guild_id
      order by (role = 'officer') desc, joined_at, user_id limit 1;
    update public.guild_members set role = 'leader' where user_id = v_next;
  end if;
  return null;
end;
$$;
create trigger guild_member_gone after delete on public.guild_members for each row execute function public.guild_member_gone();
revoke all on function public.guild_member_gone() from public, anon, authenticated;

-- The one place a player enters a guild: serialises on the guild so the limit of 30 holds under concurrency, and
-- withdraws the player's other pending requests and invitations.
create function public.guild_admit(p_guild uuid, p_user uuid, p_role text default 'member') returns text
language plpgsql security definer set search_path = '' as $$
declare v_guild public.guilds%rowtype;
begin
  select * into v_guild from public.guilds where id = p_guild and disbanded_at is null for update;
  if not found then return 'not_found'; end if;
  if public.guild_of(p_user) is not null then return 'in_guild'; end if;
  if public.guild_wait_ms(p_user) > 0 then return 'wait'; end if;
  if not exists (select 1 from public.profiles where id = p_user and display_name is not null) then return 'no_display_name'; end if;
  if (select count(*) from public.guild_members where guild_id = p_guild) >= 30 then return 'full'; end if;
  insert into public.guild_members(user_id, guild_id, role) values (p_user, p_guild, p_role);
  insert into public.guild_membership_log(guild_id, user_id, role, joined_at) values (p_guild, p_user, p_role, now());
  delete from public.guild_exits where user_id = p_user;
  update public.guild_requests set status = 'cancelled', decided_at = now() where user_id = p_user and status = 'pending' and guild_id <> p_guild;
  update public.guild_invites set status = 'cancelled', decided_at = now() where invitee = p_user and status = 'pending' and guild_id <> p_guild;
  return 'ok';
exception when unique_violation then return 'in_guild';
end;
$$;
revoke all on function public.guild_admit(uuid, uuid, text) from public, anon, authenticated;

create function public.guild_event(p_user uuid, p_kind text, p_key text, p_actor uuid, p_guild public.guilds, p_ref uuid default null) returns void
language sql security definer set search_path = '' as $$
  insert into public.inbox_events(user_id, kind, dedupe_key, actor_id, payload)
  values (p_user, p_kind, p_key, p_actor, jsonb_build_object('guildId', p_guild.id, 'name', p_guild.name, 'emblem', p_guild.emblem, 'ref', p_ref))
  on conflict (user_id, dedupe_key) do nothing;
$$;
revoke all on function public.guild_event(uuid, text, text, uuid, public.guilds, uuid) from public, anon, authenticated;

-- Creating and finding guilds -----------------------------------------------------------------------------------
create function public.guild_name_check(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  if p_name is null or p_name !~ '^[A-Za-z0-9][A-Za-z0-9 ''-]{1,22}[A-Za-z0-9]$' or p_name ~ '  ' then
    return jsonb_build_object('status', 'invalid');
  end if;
  if not public.social_take(v_user, 'guild_name', 120, interval '1 hour') then raise exception 'rate_limited'; end if;
  if exists (select 1 from public.guilds where name_key = lower(p_name) and disbanded_at is null) then
    return jsonb_build_object('status', 'taken');
  end if;
  return jsonb_build_object('status', 'ok');
end;
$$;

create function public.guild_create(p_name text, p_description text, p_emblem text, p_policy text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_guild public.guilds%rowtype; v_res text;
begin
  if p_name is null or p_name !~ '^[A-Za-z0-9][A-Za-z0-9 ''-]{1,22}[A-Za-z0-9]$' or p_name ~ '  '
     or char_length(coalesce(p_description, '')) > 140
     or p_emblem is null or p_emblem not in ('heron', 'northgate', 'mossgate', 'ember', 'starfall', 'riverbend')
     or p_policy is null or p_policy not in ('request', 'open') then
    return jsonb_build_object('status', 'invalid');
  end if;
  if not exists (select 1 from public.profiles where id = v_user and display_name is not null) then
    return jsonb_build_object('status', 'no_display_name');
  end if;
  if not public.social_take(v_user, 'guild_create', 5, interval '1 day') then raise exception 'rate_limited'; end if;
  -- One player creates or joins at a time.
  perform pg_advisory_xact_lock(hashtextextended('guild-user:' || v_user::text, 7));
  if public.guild_of(v_user) is not null then return jsonb_build_object('status', 'in_guild'); end if;
  if public.guild_wait_ms(v_user) > 0 then return jsonb_build_object('status', 'wait', 'waitMs', public.guild_wait_ms(v_user)); end if;
  begin
    insert into public.guilds(name, name_key, description, emblem, join_policy)
      values (p_name, lower(p_name), btrim(coalesce(p_description, '')), p_emblem, p_policy) returning * into v_guild;
  exception when unique_violation then
    return jsonb_build_object('status', 'taken');
  end;
  v_res := public.guild_admit(v_guild.id, v_user, 'leader');
  if v_res <> 'ok' then raise exception 'guild_create failed: %', v_res; end if;
  return jsonb_build_object('status', 'ok', 'guildId', v_guild.id);
end;
$$;

-- The caller's own guild situation: membership, invitations, a pending request and the wait.
create function public.guild_state() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_g public.guilds%rowtype; v_role text; v_spec text;
begin
  select g.* into v_g from public.guild_members m join public.guilds g on g.id = m.guild_id where m.user_id = v_user;
  select m.role, m.specialization into v_role, v_spec from public.guild_members m where m.user_id = v_user;
  return jsonb_build_object(
    'guild', case when v_g.id is not null then public.guild_summary(v_g) end,
    'role', v_role, 'specialization', v_spec,
    'requests', case when v_role in ('leader', 'officer')
      then (select count(*) from public.guild_requests r where r.guild_id = v_g.id and r.status = 'pending') else 0 end,
    'waitMs', public.guild_wait_ms(v_user),
    'pending', (select coalesce(jsonb_agg(jsonb_build_object('requestId', r.id, 'guild', public.guild_summary(g2)) order by r.created_at), '[]'::jsonb)
                from public.guild_requests r join public.guilds g2 on g2.id = r.guild_id
                where r.user_id = v_user and r.status = 'pending' and g2.disbanded_at is null),
    'invites', (select coalesce(jsonb_agg(jsonb_build_object('inviteId', i.id, 'guild', public.guild_summary(g3),
                  'by', case when public.social_blocked(v_user, i.inviter) then null else public.social_name(i.inviter) end) order by i.created_at desc), '[]'::jsonb)
                from public.guild_invites i join public.guilds g3 on g3.id = i.guild_id
                where i.invitee = v_user and i.status = 'pending' and g3.disbanded_at is null
                  and v_g.id is null and not public.guild_hidden_from(g3.id, v_user)));
end;
$$;

create function public.guild_discover(p_query text default null, p_sort text default 'near', p_offset integer default 0) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_rows jsonb; v_q text := lower(btrim(coalesce(p_query, '')));
  v_off integer := least(greatest(coalesce(p_offset, 0), 0), 200);
begin
  if p_sort not in ('near', 'active', 'new') then return '[]'::jsonb; end if;
  if char_length(v_q) > 24 or v_q ~ '[%_\\]' then return '[]'::jsonb; end if;
  if not public.social_take(v_user, 'guild_discover', 120, interval '1 hour') then raise exception 'rate_limited'; end if;
  with mine as (
    select cell from public.discoveries where user_id = v_user
    union select cell from public.capture_reveals where user_id = v_user),
  near as (
    select m.guild_id, count(*) as n from mine join public.territory t on t.cell = mine.cell
      join public.guild_members m on m.user_id = t.owner_id group by m.guild_id),
  active as (
    select m.guild_id, count(distinct m.user_id) as n from public.guild_members m join public.expeditions e on e.user_id = m.user_id
      where e.finalized_at > (extract(epoch from now() - interval '7 days') * 1000)::bigint group by m.guild_id),
  page as (
    select g.*, coalesce(nr.n, 0) as near_n, coalesce(ac.n, 0) as active_n
    from public.guilds g left join near nr on nr.guild_id = g.id left join active ac on ac.guild_id = g.id
    where g.disbanded_at is null and (v_q = '' or g.name_key like v_q || '%')
      and not public.guild_hidden_from(g.id, v_user)
      and exists (select 1 from public.guild_members m where m.guild_id = g.id)
    order by case p_sort when 'near' then coalesce(nr.n, 0) when 'active' then coalesce(ac.n, 0) else 0 end desc,
             case when p_sort = 'new' then g.created_at end desc, g.created_at desc, g.id
    limit 20 offset v_off)
  select coalesce(jsonb_agg((select public.guild_summary(gg) from public.guilds gg where gg.id = p.id) || jsonb_build_object('nearYou', p.near_n > 0,
      'requested', exists (select 1 from public.guild_requests r where r.guild_id = p.id and r.user_id = v_user and r.status = 'pending'))
      order by case p_sort when 'near' then p.near_n when 'active' then p.active_n else 0 end desc,
               case when p_sort = 'new' then p.created_at end desc, p.created_at desc, p.id), '[]'::jsonb)
    into v_rows from page p;
  return v_rows;
end;
$$;

-- A guild: the public summary for anyone, and the roster with contributions for its members only.
create function public.guild_view(p_guild uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_g public.guilds%rowtype; v_member boolean; v_role text; v_summary jsonb;
begin
  select * into v_g from public.guilds where id = p_guild and disbanded_at is null;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  v_member := coalesce(public.guild_of(v_user) = p_guild, false);
  -- A block hides a guild from someone outside it, but never changes who is in it (D26 amendment).
  if not v_member and public.guild_hidden_from(p_guild, v_user) then return jsonb_build_object('status', 'not_found'); end if;
  v_role := public.guild_role_of(v_user);
  v_summary := public.guild_summary(v_g);
  -- The leader's appearance is not shown across a block; their name stays, because it is the guild's.
  if v_member and public.social_blocked(v_user, public.guild_leader_of(p_guild)) then
    v_summary := jsonb_set(v_summary, '{leader,look}', 'null'::jsonb);
  end if;
  return jsonb_build_object('status', 'ok', 'guild', v_summary, 'member', v_member,
    'role', case when v_member then v_role end,
    'requested', exists (select 1 from public.guild_requests r where r.guild_id = p_guild and r.user_id = v_user and r.status = 'pending'),
    'roster', case when v_member then (
      select coalesce(jsonb_agg(jsonb_build_object('name', public.social_name(m.user_id),
          'look', case when public.social_blocked(v_user, m.user_id) then null else public.social_look(m.user_id) end,
          'blocked', public.social_blocked(v_user, m.user_id),
          'role', m.role, 'specialization', m.specialization, 'you', m.user_id = v_user,
          'areaM2', (select count(*) from public.territory t where t.owner_id = m.user_id)::bigint * public.guild_cell_m2())
        order by (m.role = 'leader') desc, (m.role = 'officer') desc,
                 (select count(*) from public.territory t where t.owner_id = m.user_id) desc, m.joined_at, m.user_id), '[]'::jsonb)
      from public.guild_members m where m.guild_id = p_guild) end);
end;
$$;

-- Ground held by the viewer's own guild, only inside the viewer's own revealed map (D15, D26 point 6).
create function public.guild_territory(p_after text default '', p_limit integer default 2000) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_g uuid := public.guild_of(public.social_user());
  v_size integer := least(greatest(coalesce(p_limit, 2000), 1), 2000); v_cells jsonb; v_count integer; v_next text;
begin
  if v_g is null then return jsonb_build_object('status', 'not_member'); end if;
  if not public.social_take(v_user, 'guild_territory', 120, interval '1 minute') then raise exception 'rate_limited'; end if;
  with page as (
    select t.cell, p.display_name as name, t.owner_id = v_user as mine
    from public.territory t join public.guild_members m on m.user_id = t.owner_id and m.guild_id = v_g
      join public.profiles p on p.id = t.owner_id
    where p.display_name is not null and t.cell > coalesce(p_after, '')
      and (exists (select 1 from public.discoveries d where d.user_id = v_user and d.cell = t.cell)
        or exists (select 1 from public.capture_reveals c where c.user_id = v_user and c.cell = t.cell))
    order by t.cell limit v_size)
  select coalesce(jsonb_agg(jsonb_build_array(g.cell, g.name, g.mine) order by g.cell), '[]'::jsonb), count(*), max(g.cell)
    into v_cells, v_count, v_next from page g;
  return jsonb_build_object('status', 'ok', 'cells', v_cells, 'next', case when v_count = v_size then v_next end,
    'totalM2', public.guild_area_cells(v_g)::bigint * public.guild_cell_m2());
end;
$$;

-- Joining ---------------------------------------------------------------------------------------------------------
create function public.guild_request(p_guild uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_g public.guilds%rowtype; v_res text; v_req public.guild_requests%rowtype;
begin
  select * into v_g from public.guilds where id = p_guild and disbanded_at is null;
  if not found or public.guild_hidden_from(p_guild, v_user) then return jsonb_build_object('status', 'not_found'); end if;
  if not exists (select 1 from public.profiles where id = v_user and display_name is not null) then
    return jsonb_build_object('status', 'no_display_name');
  end if;
  if not public.social_take(v_user, 'guild_request', 30, interval '1 hour') then raise exception 'rate_limited'; end if;
  perform pg_advisory_xact_lock(hashtextextended('guild-user:' || v_user::text, 7));
  if public.guild_of(v_user) is not null then return jsonb_build_object('status', 'in_guild'); end if;
  if public.guild_wait_ms(v_user) > 0 then return jsonb_build_object('status', 'wait', 'waitMs', public.guild_wait_ms(v_user)); end if;
  if v_g.join_policy = 'open' then
    v_res := public.guild_admit(p_guild, v_user);
    return jsonb_build_object('status', case v_res when 'ok' then 'joined' else v_res end);
  end if;
  select * into v_req from public.guild_requests where guild_id = p_guild and user_id = v_user and status = 'pending';
  if found then return jsonb_build_object('status', 'requested', 'requestId', v_req.id); end if;
  if (select count(*) from public.guild_requests where user_id = v_user and status = 'pending') >= 10 then
    return jsonb_build_object('status', 'request_limit');
  end if;
  if (select count(*) from public.guild_requests where guild_id = p_guild and status = 'pending') >= 50 then
    return jsonb_build_object('status', 'guild_busy');
  end if;
  insert into public.guild_requests(guild_id, user_id) values (p_guild, v_user) returning * into v_req;
  perform public.guild_event(s, 'guild_request', 'greq:' || v_req.id, v_user, v_g, v_req.id) from public.guild_staff(p_guild) s;
  return jsonb_build_object('status', 'requested', 'requestId', v_req.id);
end;
$$;

create function public.guild_request_cancel(p_request uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  update public.guild_requests set status = 'cancelled', decided_at = now() where id = p_request and user_id = v_user and status = 'pending';
  return jsonb_build_object('status', 'ok');
end;
$$;

create function public.guild_requests_view() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_g uuid := public.guild_of(public.social_user());
begin
  if v_g is null or public.guild_role_of(v_user) not in ('leader', 'officer') then return jsonb_build_object('status', 'forbidden'); end if;
  return jsonb_build_object('status', 'ok',
    'requests', (select coalesce(jsonb_agg(jsonb_build_object('requestId', r.id, 'name', public.social_name(r.user_id),
        'look', public.social_look(r.user_id), 'at', public.social_ms(date_trunc('hour', r.created_at))) order by r.created_at), '[]'::jsonb)
      from public.guild_requests r where r.guild_id = v_g and r.status = 'pending'
        and not public.social_blocked(v_user, r.user_id)),
    'invites', (select coalesce(jsonb_agg(jsonb_build_object('inviteId', i.id, 'name', public.social_name(i.invitee),
        'look', public.social_look(i.invitee)) order by i.created_at), '[]'::jsonb)
      from public.guild_invites i where i.guild_id = v_g and i.status = 'pending'));
end;
$$;

create function public.guild_request_respond(p_request uuid, p_accept boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_g uuid := public.guild_of(public.social_user());
  v_req public.guild_requests%rowtype; v_guild public.guilds%rowtype; v_res text;
begin
  if v_g is null or public.guild_role_of(v_user) not in ('leader', 'officer') then return jsonb_build_object('status', 'forbidden'); end if;
  select * into v_req from public.guild_requests where id = p_request and guild_id = v_g and status = 'pending' for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  select * into v_guild from public.guilds where id = v_g;
  if not p_accept then
    update public.guild_requests set status = 'declined', decided_at = now() where id = p_request;
    return jsonb_build_object('status', 'declined');
  end if;
  v_res := public.guild_admit(v_g, v_req.user_id);
  if v_res = 'ok' then
    update public.guild_requests set status = 'accepted', decided_at = now() where id = p_request;
    perform public.guild_event(v_req.user_id, 'guild_accepted', 'gacc:' || p_request, v_user, v_guild, p_request);
    return jsonb_build_object('status', 'accepted');
  end if;
  -- The player joined elsewhere or waits: the request is moot.
  if v_res in ('in_guild', 'wait', 'no_display_name') then
    update public.guild_requests set status = 'cancelled', decided_at = now() where id = p_request;
  end if;
  return jsonb_build_object('status', v_res);
end;
$$;

create function public.guild_invite(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_g public.guilds%rowtype; v_target uuid; v_inv public.guild_invites%rowtype;
begin
  select g.* into v_g from public.guilds g join public.guild_members m on m.guild_id = g.id
    where m.user_id = v_user and m.role in ('leader', 'officer') and g.disbanded_at is null;
  if not found then return jsonb_build_object('status', 'forbidden'); end if;
  select id into v_target from public.profiles where lower(display_name) = lower(coalesce(p_name, '')) and id <> v_user;
  if v_target is null or not public.social_friends(v_user, v_target) then return jsonb_build_object('status', 'not_friend'); end if;
  if not public.social_take(v_user, 'guild_invite', 30, interval '1 hour') then raise exception 'rate_limited'; end if;
  if public.guild_of(v_target) is not null then return jsonb_build_object('status', 'in_guild'); end if;
  select * into v_inv from public.guild_invites where guild_id = v_g.id and invitee = v_target and status = 'pending';
  if found then return jsonb_build_object('status', 'invited', 'inviteId', v_inv.id); end if;
  if (select count(*) from public.guild_invites where guild_id = v_g.id and status = 'pending') >= 20 then
    return jsonb_build_object('status', 'invite_limit');
  end if;
  insert into public.guild_invites(guild_id, invitee, inviter) values (v_g.id, v_target, v_user) returning * into v_inv;
  perform public.guild_event(v_target, 'guild_invite', 'ginv:' || v_inv.id, v_user, v_g, v_inv.id);
  return jsonb_build_object('status', 'invited', 'inviteId', v_inv.id);
end;
$$;

create function public.guild_invite_cancel(p_invite uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  if public.guild_role_of(v_user) not in ('leader', 'officer') then return jsonb_build_object('status', 'forbidden'); end if;
  update public.guild_invites set status = 'cancelled', decided_at = now()
    where id = p_invite and guild_id = public.guild_of(v_user) and status = 'pending';
  return jsonb_build_object('status', 'ok');
end;
$$;

create function public.guild_invite_respond(p_invite uuid, p_accept boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_inv public.guild_invites%rowtype; v_res text;
begin
  perform pg_advisory_xact_lock(hashtextextended('guild-user:' || v_user::text, 7));
  select * into v_inv from public.guild_invites where id = p_invite and invitee = v_user and status = 'pending' for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if not p_accept then
    update public.guild_invites set status = 'declined', decided_at = now() where id = p_invite;
    return jsonb_build_object('status', 'declined');
  end if;
  v_res := public.guild_admit(v_inv.guild_id, v_user);
  if v_res = 'ok' then
    update public.guild_invites set status = 'accepted', decided_at = now() where id = p_invite;
    return jsonb_build_object('status', 'joined');
  end if;
  return jsonb_build_object('status', v_res);
end;
$$;

-- Leaving, removing, roles, edits ---------------------------------------------------------------------------------
create function public.guild_leave() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_g uuid := public.guild_of(public.social_user()); v_role text := public.guild_role_of(public.social_user());
begin
  if v_g is null then return jsonb_build_object('status', 'not_member'); end if;
  perform 1 from public.guilds where id = v_g for update;
  if v_role = 'leader' and (select count(*) from public.guild_members where guild_id = v_g) > 1 then
    return jsonb_build_object('status', 'transfer_first');
  end if;
  perform set_config('wayborn.guild_exit', 'left', true);
  delete from public.guild_members where user_id = v_user;
  insert into public.guild_exits(user_id, reason) values (v_user, 'left')
    on conflict (user_id) do update set left_at = now(), reason = 'left';
  return jsonb_build_object('status', 'ok');
end;
$$;

create function public.guild_remove(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_g uuid := public.guild_of(public.social_user()); v_role text := public.guild_role_of(public.social_user());
  v_target uuid; v_trole text; v_guild public.guilds%rowtype;
begin
  if v_role is null or v_role = 'member' then return jsonb_build_object('status', 'forbidden'); end if;
  select m.user_id, m.role into v_target, v_trole from public.guild_members m join public.profiles p on p.id = m.user_id
    where m.guild_id = v_g and lower(p.display_name) = lower(coalesce(p_name, ''));
  if v_target is null then return jsonb_build_object('status', 'not_member'); end if;
  if v_target = v_user or v_trole = 'leader' or (v_role = 'officer' and v_trole <> 'member') then
    return jsonb_build_object('status', 'forbidden');
  end if;
  select * into v_guild from public.guilds where id = v_g;
  perform set_config('wayborn.guild_exit', 'removed', true);
  delete from public.guild_members where user_id = v_target;
  insert into public.guild_exits(user_id, reason) values (v_target, 'removed')
    on conflict (user_id) do update set left_at = now(), reason = 'removed';
  perform public.guild_event(v_target, 'guild_removed', 'grem:' || v_g || ':' || public.social_ms(now()), null, v_guild);
  return jsonb_build_object('status', 'ok');
end;
$$;

create function public.guild_role_set(p_name text, p_role text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_g uuid := public.guild_of(public.social_user()); v_target uuid;
begin
  if public.guild_role_of(v_user) is distinct from 'leader' then return jsonb_build_object('status', 'forbidden'); end if;
  if p_role not in ('officer', 'member') then return jsonb_build_object('status', 'invalid'); end if;
  select m.user_id into v_target from public.guild_members m join public.profiles p on p.id = m.user_id
    where m.guild_id = v_g and lower(p.display_name) = lower(coalesce(p_name, '')) and m.role <> 'leader';
  if v_target is null then return jsonb_build_object('status', 'not_member'); end if;
  if p_role = 'officer' and (select count(*) from public.guild_members where guild_id = v_g and role = 'officer') >= 5
     and public.guild_role_of(v_target) <> 'officer' then
    return jsonb_build_object('status', 'officer_limit');
  end if;
  update public.guild_members set role = p_role where user_id = v_target;
  update public.guild_membership_log set role = p_role where user_id = v_target and left_at is null;
  return jsonb_build_object('status', 'ok');
end;
$$;

create function public.guild_transfer(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_g uuid := public.guild_of(public.social_user()); v_target uuid;
begin
  if public.guild_role_of(v_user) is distinct from 'leader' then return jsonb_build_object('status', 'forbidden'); end if;
  select m.user_id into v_target from public.guild_members m join public.profiles p on p.id = m.user_id
    where m.guild_id = v_g and lower(p.display_name) = lower(coalesce(p_name, '')) and m.user_id <> v_user;
  if v_target is null then return jsonb_build_object('status', 'not_member'); end if;
  -- The partial unique index allows one leader, so demote first.
  update public.guild_members set role = 'officer' where user_id = v_user;
  update public.guild_members set role = 'leader' where user_id = v_target;
  update public.guild_membership_log set role = 'officer' where user_id = v_user and left_at is null;
  update public.guild_membership_log set role = 'leader' where user_id = v_target and left_at is null;
  return jsonb_build_object('status', 'ok');
end;
$$;

create function public.guild_edit(p_description text, p_emblem text, p_policy text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  if public.guild_role_of(v_user) is distinct from 'leader' then return jsonb_build_object('status', 'forbidden'); end if;
  if char_length(coalesce(p_description, '')) > 140 or p_emblem not in ('heron', 'northgate', 'mossgate', 'ember', 'starfall', 'riverbend')
     or p_policy not in ('request', 'open') then
    return jsonb_build_object('status', 'invalid');
  end if;
  update public.guilds set description = btrim(coalesce(p_description, '')), emblem = p_emblem, join_policy = p_policy
    where id = public.guild_of(v_user);
  return jsonb_build_object('status', 'ok');
end;
$$;

create function public.guild_disband_internal(p_guild uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.guilds where id = p_guild for update;
  update public.guilds set disbanded_at = now() where id = p_guild and disbanded_at is null;
  perform set_config('wayborn.guild_exit', 'disbanded', true);
  delete from public.guild_members where guild_id = p_guild;
  update public.guild_requests set status = 'cancelled', decided_at = now() where guild_id = p_guild and status = 'pending';
  update public.guild_invites set status = 'cancelled', decided_at = now() where guild_id = p_guild and status = 'pending';
end;
$$;
revoke all on function public.guild_disband_internal(uuid, text) from public, anon, authenticated;

create function public.guild_disband() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  if public.guild_role_of(v_user) is distinct from 'leader' then return jsonb_build_object('status', 'forbidden'); end if;
  perform public.guild_disband_internal(public.guild_of(v_user), 'leader');
  return jsonb_build_object('status', 'ok');
end;
$$;

-- The member's saved Walker/Runner/Cyclist badge. Display only: permissions and contributions are untouched (TEAM-04).
create function public.guild_specialization_set(p_value text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  if p_value not in ('walker', 'runner', 'cyclist') then return jsonb_build_object('status', 'invalid'); end if;
  update public.guild_members set specialization = p_value where user_id = v_user;
  return jsonb_build_object('status', 'ok');
end;
$$;

-- Moderation ---------------------------------------------------------------------------------------------------------
create function public.guild_report(p_guild uuid, p_reason text, p_note text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_g public.guilds%rowtype; v_leader uuid;
begin
  if p_reason not in ('harassment', 'inappropriate_name', 'cheating', 'other') then return jsonb_build_object('status', 'invalid'); end if;
  select * into v_g from public.guilds where id = p_guild and disbanded_at is null;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  v_leader := public.guild_leader_of(p_guild);
  if v_leader is null or v_leader = v_user then return jsonb_build_object('status', 'not_found'); end if;
  if not public.social_take(v_user, 'report', 10, interval '1 day') then raise exception 'rate_limited'; end if;
  insert into public.reports(reporter, subject, reason, note)
    values (v_user, v_leader, p_reason, left('guild:' || v_g.id || ' ' || v_g.name || coalesce(' ' || p_note, ''), 500));
  return jsonb_build_object('status', 'ok');
end;
$$;

-- Service role only ---------------------------------------------------------------------------------------------------
create function public.guild_admin_disband(p_guild uuid) returns void
language sql security definer set search_path = '' as $$ select public.guild_disband_internal(p_guild, 'operator'); $$;
create function public.guild_snapshot_take(p_guild uuid, p_label text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  insert into public.guild_snapshots(guild_id, label, area_cells, roster)
  select p_guild, p_label, public.guild_area_cells(p_guild),
    coalesce(jsonb_agg(jsonb_build_object('user', m.user_id, 'role', m.role, 'specialization', m.specialization,
      'cells', (select count(*) from public.territory t where t.owner_id = m.user_id)) order by m.joined_at, m.user_id), '[]'::jsonb)
  from public.guild_members m where m.guild_id = p_guild returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.guild_admin_disband(uuid), public.guild_snapshot_take(uuid, text) from public, anon, authenticated;
grant execute on function public.guild_admin_disband(uuid), public.guild_snapshot_take(uuid, text) to service_role;

-- Profiles ------------------------------------------------------------------------------------------------------------
-- A player's guild (name and emblem) is shown to their friends and fellow members only. Strangers get what M6 gave them.
create or replace function public.player_profile(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_target uuid; v_row public.friendships%rowtype; v_friend boolean; v_out jsonb; v_guild public.guilds%rowtype;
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
  if v_friend or (public.guild_of(v_user) is not null and public.guild_of(v_user) = public.guild_of(v_target)) then
    select g.* into v_guild from public.guilds g where g.id = public.guild_of(v_target) and g.disbanded_at is null;
    if found then v_out := v_out || jsonb_build_object('guild', jsonb_build_object('id', v_guild.id, 'name', v_guild.name, 'emblem', v_guild.emblem)); end if;
  end if;
  return v_out;
end;
$$;

-- Notifications -------------------------------------------------------------------------------------------------------
create function public.notification_guild_set(p_guild boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  if p_guild is null then return jsonb_build_object('status', 'invalid'); end if;
  insert into public.notification_prefs as n(user_id, guild) values (v_user, p_guild)
    on conflict (user_id) do update set guild = excluded.guild;
  return jsonb_build_object('status', 'ok');
end;
$$;
create or replace function public.notification_prefs_get() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v public.notification_prefs%rowtype;
begin
  select * into v from public.notification_prefs where user_id = v_user;
  if not found then v := row(v_user, true, true, true, false, 1320, 450, 0, true)::public.notification_prefs; end if;
  return jsonb_build_object('push', v.push_enabled, 'territory', v.territory, 'friends', v.friends, 'guild', v.guild,
    'quiet', v.quiet_enabled, 'quietStart', v.quiet_start, 'quietEnd', v.quiet_end, 'utcOffset', v.utc_offset);
end;
$$;

-- Event text for the inbox. The 'every' and 'guild' filters are new; null and the old filters return what they always did,
-- so an installed app's lists do not change.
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

-- Push: the new guild category follows its own preference. Everything else is as in the M6 function.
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
           coalesce(p.friends, true) as p_friends, coalesce(p.guild, true) as p_guild, coalesce(p.quiet_enabled, false) as quiet,
           coalesce(p.quiet_start, 1320) as qs, coalesce(p.quiet_end, 450) as qe, coalesce(p.utc_offset, 0) as off
    from public.push_outbox o join public.inbox_events e on e.id = o.event_id
    left join public.notification_prefs p on p.user_id = o.user_id
    where o.status = 'pending' and o.next_attempt_at <= now()
    order by o.id limit least(greatest(coalesce(p_limit, 50), 1), 200) for update of o skip locked
  loop
    v_cat := case when r.kind in ('territory_loss', 'territory_reset') then 'territory'
                  when r.kind like 'guild\_%' then 'guild' else 'friends' end;
    select coalesce(jsonb_agg(t.token), '[]'::jsonb) into v_tokens from public.push_tokens t
      where t.user_id = r.user_id and t.revoked_at is null;
    if not r.push_enabled or (v_cat = 'territory' and not r.p_territory) or (v_cat = 'friends' and not r.p_friends)
       or (v_cat = 'guild' and not r.p_guild)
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
      'title', 'Wayborn', 'count', jsonb_array_length(g.value -> 'events'),
      'badge', (select count(*) from public.inbox_events u where u.user_id = (g.value ->> 'user')::uuid and u.read_at is null),
      'body', case g.value ->> 'category' when 'territory' then 'Part of your territory changed hands.'
                                          when 'guild' then 'You have news from your guild.'
                                          else 'You have news from friends.' end,
      'link', case when jsonb_array_length(g.value -> 'events') = 1
                   then '/inbox/' || (g.value -> 'events' ->> 0) else '/inbox' end)), '[]'::jsonb)
    into v_out from jsonb_each(v_groups) g;
  return v_out;
end;
$$;

-- Grants: every client RPC is for signed-in players only.
revoke all on function public.guild_name_check(text), public.guild_create(text, text, text, text), public.guild_state(),
  public.guild_discover(text, text, integer), public.guild_view(uuid), public.guild_territory(text, integer),
  public.guild_request(uuid), public.guild_request_cancel(uuid), public.guild_requests_view(),
  public.guild_request_respond(uuid, boolean), public.guild_invite(text), public.guild_invite_cancel(uuid),
  public.guild_invite_respond(uuid, boolean), public.guild_leave(), public.guild_remove(text), public.guild_role_set(text, text),
  public.guild_transfer(text), public.guild_edit(text, text, text), public.guild_disband(), public.guild_specialization_set(text),
  public.guild_report(uuid, text, text), public.notification_guild_set(boolean) from public, anon;
grant execute on function public.guild_name_check(text), public.guild_create(text, text, text, text), public.guild_state(),
  public.guild_discover(text, text, integer), public.guild_view(uuid), public.guild_territory(text, integer),
  public.guild_request(uuid), public.guild_request_cancel(uuid), public.guild_requests_view(),
  public.guild_request_respond(uuid, boolean), public.guild_invite(text), public.guild_invite_cancel(uuid),
  public.guild_invite_respond(uuid, boolean), public.guild_leave(), public.guild_remove(text), public.guild_role_set(text, text),
  public.guild_transfer(text), public.guild_edit(text, text, text), public.guild_disband(), public.guild_specialization_set(text),
  public.guild_report(uuid, text, text), public.notification_guild_set(boolean) to authenticated;
