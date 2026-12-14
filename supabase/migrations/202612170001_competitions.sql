-- M8: competitions, seasons and ownership resets (decision D27, `competition-rules-v1`).
-- Additive: no existing function changes its arguments or the shape of what it returns (new fields only), so installed
-- apps keep working. Applied before the app update that shows competitions.

-- Seasons and rounds ---------------------------------------------------------------------------------------------
-- `beta` seasons are TestFlight rehearsals: configurable, may be accelerated and never grant season items. `official`
-- seasons are public: weekly Monday rounds, eight weeks by default, scheduled explicitly (`season_launch_official`).
-- The beta preseason is open-ended (no end) until an official season is scheduled.
create table public.seasons (
  id integer generated always as identity primary key,
  kind text not null default 'official' check (kind in ('beta', 'official')),
  number integer check (number >= 1),
  name text not null check (name ~ '^[A-Za-z0-9 ''-]{3,40}$'),
  starts_at timestamptz not null,
  -- Captures recorded before this instant do not take ground of the season. The preseason reaches back to the
  -- beginning, because it carries the ownership that existed before seasons.
  claims_from timestamptz not null,
  first_round_at timestamptz,
  ends_at timestamptz,
  rounds integer not null default 0 check (rounds between 0 and 26),
  round_seconds integer not null default 604800 check (round_seconds >= 60),
  status text not null default 'scheduled' check (status in ('scheduled', 'active', 'ended')),
  reset_at timestamptz,
  rewards_paid_at timestamptz,
  check (ends_at is null or ends_at > starts_at),
  check ((kind = 'official') = (number is not null)),
  check (kind = 'beta' or (first_round_at is not null and first_round_at >= starts_at and rounds between 1 and 26
         and round_seconds = 604800 and ends_at = first_round_at + rounds * interval '7 days'))
);
create unique index seasons_official_number on public.seasons (number) where number is not null;
create unique index seasons_one_active on public.seasons ((true)) where status = 'active';

create table public.competitions (
  id uuid primary key default gen_random_uuid(),
  season_id integer not null references public.seasons(id),
  round integer not null check (round >= 1),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  status text not null default 'scheduled' check (status in ('scheduled', 'active', 'final', 'released', 'cancelled')),
  locked_at timestamptz,
  finalized_at timestamptz,
  release_at timestamptz,
  released_at timestamptz,
  rules_version text not null default 'competition-rules-v1',
  unique (season_id, round)
);

-- The roster of a round, fixed when it starts (D08, D26 point 7): one guild per player and round.
create table public.competition_rosters (
  competition_id uuid not null references public.competitions(id) on delete cascade,
  guild_id uuid not null references public.guilds(id) on delete cascade,
  snapshot_id uuid references public.guild_snapshots(id) on delete set null,
  members integer not null,
  primary key (competition_id, guild_id)
);
create table public.competition_roster_members (
  competition_id uuid not null references public.competitions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  guild_id uuid not null,
  specialization text,
  primary key (competition_id, user_id),
  foreign key (competition_id, guild_id) references public.competition_rosters(competition_id, guild_id) on delete cascade
);

-- Every change of owner, written in the transaction that moves the cell. The server's own clock stamps it (D09).
create table public.capture_transfers (
  id bigint generated always as identity primary key,
  season_id integer not null,
  cell text not null,
  from_owner uuid references auth.users(id) on delete set null,
  to_owner uuid not null references auth.users(id) on delete cascade,
  expedition_id uuid not null,
  mode text not null default 'walk' check (mode in ('walk', 'run', 'cycle')),
  at timestamptz not null default coalesce(nullif(current_setting('wayborn.capture_instant',true),'')::timestamptz,clock_timestamp())
);
create index capture_transfers_at on public.capture_transfers (at);
create index capture_transfers_to on public.capture_transfers (to_owner, at);

-- Scores frozen when a round ends. Member rows (guild track) and individual rows (one per mode board).
create table public.competition_scores (
  id bigint generated always as identity primary key,
  competition_id uuid not null references public.competitions(id) on delete cascade,
  track text not null check (track in ('member', 'individual')),
  board text not null default 'guild' check (board in ('guild', 'walk', 'run', 'cycle')),
  guild_id uuid,
  user_id uuid references auth.users(id) on delete set null,
  cells integer not null check (cells >= 0),
  points integer not null check (points >= 0),
  held_cells integer not null default 0,
  last_at timestamptz,
  modes jsonb not null default '{}'::jsonb
);
create index competition_scores_competition on public.competition_scores (competition_id, track);

create table public.competition_disqualifications (
  id bigint generated always as identity primary key,
  competition_id uuid not null references public.competitions(id) on delete cascade,
  kind text not null check (kind in ('user', 'guild')),
  user_id uuid references auth.users(id) on delete set null,
  guild_id uuid,
  reason text not null check (reason in ('cheating', 'collusion', 'abuse', 'other')),
  note text check (char_length(note) <= 500),
  after_release boolean not null default false,
  created_at timestamptz not null default now(),
  check ((kind = 'user' and user_id is not null) or (kind = 'guild' and guild_id is not null))
);

-- Ranks written once, when rewards are released. The archive reads these and never recomputes.
create table public.competition_results (
  competition_id uuid not null references public.competitions(id) on delete cascade,
  track text not null check (track in ('guild', 'individual')),
  board text not null check (board in ('guild', 'walk', 'run', 'cycle')),
  rank integer not null,
  guild_id uuid,
  user_id uuid references auth.users(id) on delete set null,
  points integer not null,
  cells integer not null,
  extra jsonb not null default '{}'::jsonb
);
create unique index competition_results_subject on public.competition_results
  (competition_id, track, board, coalesce(guild_id, '00000000-0000-0000-0000-000000000000'::uuid),
   coalesce(user_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index competition_results_user on public.competition_results (user_id);

create table public.competition_rewards (
  competition_id uuid not null references public.competitions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('guild', 'board', 'participation', 'season_coins', 'season_item')),
  key text not null,
  coins integer not null default 0 check (coins >= 0),
  item_id text references public.cosmetic_items(id),
  beta boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (competition_id, user_id, kind, key)
);

-- Per player, cell and season: how often capture XP was paid (D27 repeat policy). Backfilled from the existing rewards.
create table public.capture_season_rewards (
  user_id uuid not null references auth.users(id) on delete cascade,
  cell text not null check (cell ~ '^8b[0-9a-f]{13}$'),
  season_id integer not null,
  paid integer not null check (paid >= 1),
  primary key (user_id, cell, season_id)
);

-- Ownership of ended seasons, kept as history. Current ownership stays in `territory`, unchanged for installed apps.
create table public.territory_archive (
  season_id integer not null references public.seasons(id),
  cell text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  captured_at bigint not null,
  expedition_id uuid not null,
  primary key (season_id, cell)
);
create index territory_archive_owner on public.territory_archive (owner_id);

-- Who may appear on the global individual boards (D27: friends and guild by default, global only by choice).
create table public.competition_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  public_boards boolean not null default false
);

alter table public.seasons enable row level security;
alter table public.competitions enable row level security;
alter table public.competition_rosters enable row level security;
alter table public.competition_roster_members enable row level security;
alter table public.capture_transfers enable row level security;
alter table public.competition_scores enable row level security;
alter table public.competition_disqualifications enable row level security;
alter table public.competition_results enable row level security;
alter table public.competition_rewards enable row level security;
alter table public.capture_season_rewards enable row level security;
alter table public.territory_archive enable row level security;
alter table public.competition_prefs enable row level security;
revoke all on public.seasons, public.competitions, public.competition_rosters, public.competition_roster_members,
  public.capture_transfers, public.competition_scores, public.competition_disqualifications, public.competition_results,
  public.competition_rewards, public.capture_season_rewards, public.territory_archive, public.competition_prefs
  from public, anon, authenticated;

-- The beta preseason carries the ownership that exists today. It has no dates of its own: it stays open until an
-- official season is scheduled (`season_launch_official`), which sets its end.
insert into public.seasons (kind, name, starts_at, claims_from, status) values ('beta', 'Beta preseason', now(), 'epoch', 'active');
insert into public.capture_season_rewards (user_id, cell, season_id, paid)
  select r.user_id, r.cell, (select id from public.seasons order by id limit 1), 1 from public.capture_rewards r
  on conflict do nothing;

create function public.season_current() returns integer language sql stable set search_path = '' as $$
  select id from public.seasons where status = 'active' limit 1;
$$;
revoke all on function public.season_current() from public, anon, authenticated;

-- D27: a fellow guild member's ground is protected. The capture leaves it with its holder, so nothing is taken, paid or
-- scored for it. The capturer still reveals and discovers through it.
create function public.territory_friendly_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.owner_id is distinct from old.owner_id and public.guild_of(new.owner_id) is not null
     and public.guild_of(new.owner_id) = public.guild_of(old.owner_id) then
    return null;
  end if;
  return new;
end;
$$;
create trigger territory_friendly_guard before update on public.territory
  for each row execute function public.territory_friendly_guard();

create function public.territory_transfer_from_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.capture_transfers(season_id, cell, from_owner, to_owner, expedition_id, mode)
  select coalesce(public.season_current(), 0), n.cell, o.owner_id, n.owner_id, n.expedition_id,
         coalesce(nullif(current_setting('wayborn.capture_mode', true), ''), 'walk')
  from old_rows o join new_rows n on n.cell = o.cell
  where o.owner_id <> n.owner_id and coalesce(current_setting('wayborn.territory_reset', true), '') <> 'on';
  return null;
end;
$$;
create function public.territory_transfer_from_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.capture_transfers(season_id, cell, from_owner, to_owner, expedition_id, mode)
  select coalesce(public.season_current(), 0), n.cell, null, n.owner_id, n.expedition_id,
         coalesce(nullif(current_setting('wayborn.capture_mode', true), ''), 'walk')
  from new_rows n;
  return null;
end;
$$;
create trigger territory_transfer_update after update on public.territory
  referencing old table as old_rows new table as new_rows for each statement
  execute function public.territory_transfer_from_update();
create trigger territory_transfer_insert after insert on public.territory
  referencing new table as new_rows for each statement
  execute function public.territory_transfer_from_insert();
revoke all on function public.territory_friendly_guard(), public.territory_transfer_from_update(),
  public.territory_transfer_from_insert() from public, anon, authenticated;

-- Economy: competition coins and seasonal items.
alter table public.coin_ledger drop constraint coin_ledger_reason_check;
alter table public.coin_ledger add constraint coin_ledger_reason_check
  check (reason in ('goal_reward', 'achievement_reward', 'purchase', 'competition_reward', 'competition_beta_reward'));
alter table public.cosmetic_items drop constraint cosmetic_items_source_check;
alter table public.cosmetic_items add constraint cosmetic_items_source_check
  check (source in ('starter', 'shop', 'achievement', 'founder', 'season'));
alter table public.inventory drop constraint inventory_source_check;
alter table public.inventory add constraint inventory_source_check
  check (source in ('starter', 'shop', 'achievement', 'founder', 'season'));
alter table public.inbox_events drop constraint inbox_events_kind_check;
alter table public.inbox_events add constraint inbox_events_kind_check check (kind in
  ('territory_loss', 'territory_reset', 'friend_request', 'friend_accepted', 'friend_share',
   'guild_invite', 'guild_request', 'guild_accepted', 'guild_removed', 'guild_result', 'guild_disqualified'));

-- Seasonal items are hidden from the catalog until a player owns one (they cannot be bought).
insert into public.cosmetic_items (id, slot, name, description, price, source, unlock_hint, sort_order, available) values
  ('s1_cap', 'head', 'Season 1 cap', 'A felt cap with a gold pin, for everyone who took part in Season 1. It changes how you look, nothing else.', null, 'season', 'Take part in two rounds of Season 1', 310, false),
  ('s1_pennant', 'pack', 'Season 1 pennant', 'A small flag on a pole, for guilds that finished on the podium of Season 1.', null, 'season', 'Be in a top-three guild at the end of Season 1', 320, false),
  ('s1_laurel', 'head', 'Season 1 laurel', 'A gold laurel wreath for the champion guild of Season 1.', null, 'season', 'Be in the champion guild of Season 1', 330, false);

-- Capture, season-aware (D22 as amended by D27) ----------------------------------------------------------------------

create or replace function public.finalize_expedition(
  p_user uuid, p_id uuid, p_content_hash text, p_mode text, p_rules_version text,
  p_started_at bigint, p_finished_at bigint, p_distance_m double precision,
  p_accepted_samples integer, p_rejected_samples jsonb, p_cells text[],
  p_received_at bigint default null,
  -- D22: null for adventures recorded without capture (and for older clients): nothing changes for them.
  p_capture jsonb default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c_xp_per_cell constant integer := 10;
  c_xp_rules constant text := 'xp-rules-v1';
  v_progress public.progress%rowtype;
  v_existing public.expeditions%rowtype;
  v_new text[];
  v_distinct integer;
  v_cursor bigint;
  v_now bigint := floor(extract(epoch from clock_timestamp()) * 1000)::bigint;
  v_received bigint;
  v_xp bigint;
  v_awarded integer;
  v_result jsonb;
  c_capture_xp_per_cell constant integer := 10;
  c_capture_cooldown_ms constant bigint := 86400000;
  c_capture_xp_rules constant text := 'capture-xp-v1';
  v_name text;
  v_cells text[] := '{}'::text[];
  v_mine text[] := '{}'::text[];
  v_prior jsonb := '{}'::jsonb;
  v_held text[] := '{}'::text[];
  v_taken text[] := '{}'::text[];
  v_paid text[] := '{}'::text[];
  v_rivals jsonb := '[]'::jsonb;
  v_status text;
  v_capture_xp integer := 0;
  v_claimed bigint;
  v_season integer;
  v_boundary timestamptz;
  v_claims_from timestamptz;
  v_stale boolean := false;
  v_friendly integer := 0;
  v_pay jsonb := '[]'::jsonb;
begin
  -- D13/D20: three modes. Anything else is refused without rewards.
  if p_mode is null or p_mode not in ('walk', 'run', 'cycle') then raise exception 'unsupported_mode'; end if;
  if p_content_hash is null or p_content_hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid_payload'; end if;
  if p_finished_at < p_started_at then raise exception 'invalid_time'; end if;
  -- These land in the immutable result, so reject values that could never be corrected later.
  if p_distance_m is null or p_distance_m < 0 or p_distance_m = 'NaN'::double precision
     or p_distance_m = 'Infinity'::double precision then raise exception 'invalid_payload'; end if;
  if p_accepted_samples is null or p_accepted_samples < 0 then raise exception 'invalid_payload'; end if;
  if p_rejected_samples is not null and jsonb_typeof(p_rejected_samples) <> 'object' then
    raise exception 'invalid_payload';
  end if;

  -- Scheduler and finalization take locks in territory -> player order. Advance
  -- the clock before applying a claim, even when cron has missed a boundary.
  if p_capture is not null then
    perform pg_advisory_xact_lock(hashtextextended('wayborn-territory', 2));
    v_boundary := clock_timestamp();
    if exists(select from public.seasons where status='active' and ends_at <= v_boundary)
       or exists(select from public.competitions where status='active' and ends_at <= v_boundary) then
      perform public.competition_advance(v_boundary, null);
    end if;
    v_season := public.season_current();
    perform set_config('wayborn.capture_instant',v_boundary::text,true);
  end if;
  -- The same per-player lock stage_chunk takes: a chunk can never be staged while its expedition
  -- commits, so committed chunks never carry an expiry.
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 1));
  -- Locking the player's progress row serializes this player's finalizations: a new cell is
  -- rewarded once, a duplicate request waits and then finds the stored result, and the cursor
  -- is handed out without gaps.
  insert into public.progress(user_id) values (p_user) on conflict do nothing;
  select * into v_progress from public.progress where user_id = p_user for update;

  select * into v_existing from public.expeditions where user_id = p_user and id = p_id;
  if found then
    -- The same id is a retry only if everything the phone declared is the same: the samples (by
    -- hash) and the commit's own fields. Anything else is a changed payload under a used id.
    if v_existing.content_hash <> p_content_hash or v_existing.started_at <> p_started_at
       or v_existing.finished_at <> p_finished_at or v_existing.rules_version <> p_rules_version
       or v_existing.mode <> p_mode then
      raise exception 'id_conflict';
    end if;
    return v_existing.result;
  end if;

  -- A new expedition must pair its mode with that mode's own rules version. A retry is judged above, so a
  -- changed rules version under a used id stays an id_conflict.
  if p_rules_version is distinct from (case p_mode
       when 'walk' then 'h3-walk-segments-v1' when 'run' then 'h3-run-segments-v1' else 'h3-cycle-segments-v1' end)
  then raise exception 'unsupported_rules_version'; end if;

  select count(distinct t.c) into v_distinct from unnest(coalesce(p_cells, '{}'::text[])) as t(c);
  select coalesce(array_agg(n.c order by n.c), '{}'::text[]) into v_new
  from (
    select distinct t.c from unnest(coalesce(p_cells, '{}'::text[])) as t(c)
    where not exists (select 1 from public.discoveries d where d.user_id = p_user and d.cell = t.c)
  ) n;

  v_awarded := cardinality(v_new) * c_xp_per_cell;
  v_received := coalesce(p_received_at, v_now);
  v_cursor := v_progress.cursor;

  insert into public.discoveries(user_id, cell, first_expedition_id, cursor)
    select p_user, n.cell, p_id, v_cursor + n.ord from unnest(v_new) with ordinality as n(cell, ord);
  v_cursor := v_cursor + cardinality(v_new);
  insert into public.xp_events(user_id, expedition_id, reason, reward_key, amount, xp_rules_version, cursor)
    select p_user, p_id, 'first_discovery', n.cell, c_xp_per_cell, c_xp_rules, v_cursor + n.ord
    from unnest(v_new) with ordinality as n(cell, ord);
  v_cursor := v_cursor + cardinality(v_new);

  if p_capture is not null then
    if p_capture ->> 'rules' is distinct from 'capture-rules-v1' then raise exception 'unsupported_rules_version'; end if;
    select coalesce(array_agg(c.cell order by c.cell), '{}'::text[]) into v_cells
      from (select distinct value as cell from jsonb_array_elements_text(coalesce(p_capture -> 'cells', '[]'::jsonb))) c;
    if cardinality(v_cells) > 10000 or exists (select 1 from unnest(v_cells) c(cell) where c.cell !~ '^8b[0-9a-f]{13}$') then
      raise exception 'invalid_payload';
    end if;
    select display_name into v_name from public.profiles where id = p_user;
    -- Territory always shows a display name (D15), so nobody holds ground without one.
    if v_name is null then
      v_status := 'no_display_name';
      v_cells := '{}';
    elsif cardinality(v_cells) = 0 then
      v_status := 'none';
    else
      v_status := 'captured';
    end if;
  end if;

  if v_status = 'captured' then
    -- One capture is applied at a time: simple, and no two commits can lock cells in opposite orders.
    perform pg_advisory_xact_lock(hashtextextended('wayborn-territory', 2));
    -- The claim is as old as the activity: the time of its last recorded fix (read by the server from the
    -- uploaded samples), never after the finish or its arrival. A late upload of an old adventure cannot
    -- take ground somebody claimed after it was recorded.
    v_claimed := least(coalesce((p_capture ->> 'claimedAt')::bigint, p_finished_at), p_finished_at, v_received);
    -- D27: ground of an ended season cannot be claimed afterwards. An adventure recorded before the current season
    -- began still reveals its interior and pays its discovery, but takes no ground of the new season.
    select s.claims_from into v_claims_from from public.seasons s where s.id = v_season;
    v_stale := v_claims_from is not null and to_timestamp(v_claimed / 1000.0) < v_claims_from;
    -- The capture's mode reaches the transfer log (competition scoring) through a transaction setting.
    perform set_config('wayborn.capture_mode', p_mode, true);
    -- D27: ground held by a fellow guild member is protected. The guard trigger on territory leaves it with its holder.
    select count(*) into v_friendly from public.territory t
      where t.cell = any (v_cells) and t.owner_id <> p_user and public.guild_of(p_user) is not null
        and public.guild_of(t.owner_id) = public.guild_of(p_user);
    select coalesce(array_agg(t.cell) filter (where t.owner_id = p_user), '{}'::text[]),
           coalesce(jsonb_object_agg(t.cell, t.owner_id), '{}'::jsonb)
      into v_mine, v_prior
      from public.territory t where t.cell = any (v_cells);
    with held as (
      insert into public.territory as t (cell, owner_id, captured_at, expedition_id)
        select c.cell, p_user, v_claimed, p_id from unnest(case when v_stale then '{}'::text[] else v_cells end) c(cell) order by c.cell
      on conflict (cell) do update
        set owner_id = excluded.owner_id, captured_at = excluded.captured_at, expedition_id = excluded.expedition_id
        -- Equal times are settled by the adventure's id, so the owner never depends on commit order.
        where (t.captured_at, t.expedition_id) < (excluded.captured_at, excluded.expedition_id)
      returning t.cell
    )
    select coalesce(array_agg(h.cell order by h.cell), '{}'::text[]) into v_held from held h;
    -- Only ground that was not already mine counts: recapturing pays nothing.
    select coalesce(array_agg(h.cell order by h.cell), '{}'::text[]) into v_taken
      from unnest(v_held) h(cell) where not h.cell = any (v_mine);
    select coalesce(jsonb_agg(jsonb_build_object('name', r.name, 'cells', r.cells) order by r.cells desc, r.name), '[]'::jsonb)
      into v_rivals from (
        select p.display_name as name, count(*) as cells
        from unnest(v_taken) k(cell) join public.profiles p on p.id = (v_prior ->> k.cell)::uuid
        where p.display_name is not null group by p.display_name) r;
    -- The interior stays revealed to the capturer for good (D15 rule 8), separate from discovery.
    insert into public.capture_reveals(user_id, cell) select p_user, c.cell from unnest(v_cells) c(cell)
      on conflict do nothing;
    -- One capture reward per player and cell in any 24 hours of server time. Ownership still moves freely.
    with paid as (
      insert into public.capture_rewards as r (user_id, cell, rewarded_at)
        select p_user, k.cell, v_now from unnest(v_taken) k(cell) order by k.cell
      on conflict (user_id, cell) do update set rewarded_at = excluded.rewarded_at
        where r.rewarded_at <= excluded.rewarded_at - c_capture_cooldown_ms
      returning r.cell
    )
    select coalesce(array_agg(p.cell order by p.cell), '{}'::text[]) into v_paid from paid p;
    -- D27: capture XP is for genuinely new ground. Per player and cell: the first payment of a season is 10 XP, 5 XP
    -- when the player was already paid for that cell in an earlier season (returning ground); each repeat in the same
    -- season pays less (5, then 2, then nothing). There is no total cap, and the 24 hour rule above still applies.
    select coalesce(jsonb_agg(jsonb_build_object('cell', a.cell, 'amt', a.amt) order by a.cell), '[]'::jsonb)
      into v_pay
    from (
      select k.cell,
        case coalesce(cur.paid, 0) + (case when exists (select 1 from public.capture_season_rewards o
              where o.user_id = p_user and o.cell = k.cell and o.season_id < coalesce(v_season, 0)) then 1 else 0 end)
          when 0 then c_capture_xp_per_cell when 1 then 5 when 2 then 2 else 0 end as amt
      from unnest(v_paid) k(cell)
      left join public.capture_season_rewards cur
        on cur.user_id = p_user and cur.cell = k.cell and cur.season_id = coalesce(v_season, 0)) a;
    insert into public.capture_season_rewards as s (user_id, cell, season_id, paid)
      select p_user, k.cell, coalesce(v_season, 0), 1 from unnest(v_paid) k(cell) order by k.cell
      on conflict (user_id, cell, season_id) do update set paid = s.paid + 1;
    select coalesce(sum((x ->> 'amt')::integer), 0)::integer into v_capture_xp from jsonb_array_elements(v_pay) x;
    insert into public.xp_events(user_id, expedition_id, reason, reward_key, amount, xp_rules_version, cursor)
      select p_user, p_id, 'capture_area', (x.v ->> 'cell') || ':' || v_now, (x.v ->> 'amt')::integer, c_capture_xp_rules,
             v_cursor + row_number() over (order by x.ord)
      from (select v, ord from jsonb_array_elements(v_pay) with ordinality as e(v, ord)
            where (v ->> 'amt')::integer > 0) x;
    v_cursor := v_cursor + (select count(*) from jsonb_array_elements(v_pay) x where (x ->> 'amt')::integer > 0) + 1;
    -- The historical record of this adventure's capture. Later takeovers never rewrite it.
    insert into public.captures(user_id, expedition_id, cursor, rules_version, loops, cells, taken)
      values (p_user, p_id, v_cursor, 'capture-rules-v1', coalesce((p_capture ->> 'loops')::integer, 0), v_cells, v_taken);
  end if;

  v_xp := v_progress.xp + v_awarded + v_capture_xp;
  v_cursor := v_cursor + 1; -- the expedition's own change is the last one

  v_result := jsonb_build_object(
    'id', p_id, 'status', 'accepted', 'schema', 'wayborn.expedition.v1', 'mode', p_mode,
    'rulesVersion', p_rules_version, 'xpRulesVersion', c_xp_rules,
    'distanceM', p_distance_m, 'acceptedSamples', p_accepted_samples,
    'rejectedSamples', coalesce(p_rejected_samples, '{}'::jsonb),
    'newCellCount', cardinality(v_new), 'revisitedCellCount', v_distinct - cardinality(v_new),
    'xpAwarded', v_awarded + v_capture_xp,
    'totals', jsonb_build_object('xp', v_xp, 'level', public.level_for_xp(v_xp),
      'discoveredCells', v_progress.discovered_cells + cardinality(v_new)),
    'startedAt', p_started_at, 'finishedAt', p_finished_at,
    'receivedAt', v_received, 'finalizedAt', v_now, 'cursor', v_cursor);
  if v_status is not null then
    v_result := v_result || jsonb_build_object('capture', jsonb_build_object(
      'rules', 'capture-rules-v1', 'status', v_status,
      'loops', case when v_status = 'captured' then coalesce((p_capture ->> 'loops')::integer, 0) else 0 end,
      'cells', cardinality(v_cells), 'takenCells', cardinality(v_taken), 'fromRivals', v_rivals,
      'rejected', coalesce(p_capture -> 'rejected', '{}'::jsonb), 'xp', v_capture_xp,
      'guildProtected', v_friendly, 'seasonEnded', v_stale));
  end if;

  insert into public.expeditions(user_id, id, content_hash, mode, rules_version, xp_rules_version,
    started_at, finished_at, received_at, finalized_at, cursor, result)
  values (p_user, p_id, p_content_hash, p_mode, p_rules_version, c_xp_rules,
    p_started_at, p_finished_at, v_received, v_now, v_cursor, v_result);
  update public.progress
    set xp = v_xp, discovered_cells = v_progress.discovered_cells + cardinality(v_new), cursor = v_cursor
    where user_id = p_user;
  -- Committed samples are kept (decision 5): clear the expiry in the same transaction so a
  -- committed expedition's raw samples can never expire.
  update public.expedition_chunks set expires_at = null where user_id = p_user and expedition_id = p_id;
  return v_result;
end;
$$;

-- Scoring (D27: claimed ground) ---------------------------------------------------------------------------------------
-- Full points for a player's first 200 eligible cells of a round, then one point per four more (integer division).
create function public.competition_points(p_cells integer) returns integer language sql immutable set search_path = '' as $$
  select least(greatest(p_cells, 0), 200) + greatest(p_cells - 200, 0) / 4;
$$;

-- First claims in a round: a cell scores once per guild (member track) or once per player (individual track), the first
-- time it changes owner into the guild's roster or to the player inside the window. Server time decides (D09).
create function public.competition_claims(p_competition uuid, p_track text)
returns table(guild_id uuid, user_id uuid, cell text, mode text, at timestamptz)
language sql stable set search_path = '' as $$
  with c as (select * from public.competitions where id = p_competition),
  t as (
    select t.* from c join public.capture_transfers t
      on t.season_id = c.season_id and t.at >= c.starts_at and t.at < c.ends_at
  )
  select * from (
    select distinct on (r.guild_id, t.cell) r.guild_id, t.to_owner, t.cell, t.mode, t.at
    from t join public.competition_roster_members r on r.competition_id = p_competition and r.user_id = t.to_owner
    where p_track = 'member'
      and not exists (select 1 from public.competition_roster_members f
                      where f.competition_id = p_competition and f.user_id = t.from_owner and f.guild_id = r.guild_id)
    order by r.guild_id, t.cell, t.at, t.id) g
  union all
  select * from (
    select distinct on (t.to_owner, t.cell) null::uuid, t.to_owner, t.cell, t.mode, t.at
    from t where p_track = 'individual'
    order by t.to_owner, t.cell, t.at, t.id) i;
$$;

create function public.competition_live_scores(p_competition uuid)
returns table(track text, board text, guild_id uuid, user_id uuid, cells integer, points integer, held_cells integer,
              last_at timestamptz, modes jsonb)
language sql stable set search_path = '' as $$
  select 'member', 'guild', r.guild_id, r.user_id, coalesce(m.n, 0)::integer, public.competition_points(coalesce(m.n, 0)::integer),
         (select count(*)::integer from public.territory x where x.owner_id = r.user_id), m.last_at, coalesce(m.modes, '{}'::jsonb)
  from public.competition_roster_members r
  left join (
    select q.guild_id, q.user_id, count(*) as n, max(q.at) as last_at,
           (select coalesce(jsonb_object_agg(z.mode, z.k), '{}'::jsonb)
              from (select mode, count(*) as k from public.competition_claims(p_competition, 'member') y
                    where y.guild_id = q.guild_id and y.user_id = q.user_id group by mode) z) as modes
    from public.competition_claims(p_competition, 'member') q group by q.guild_id, q.user_id) m
    on m.guild_id = r.guild_id and m.user_id = r.user_id
  where r.competition_id = p_competition
  union all
  select 'individual', i.mode, null::uuid, i.user_id, count(*)::integer, public.competition_points(count(*)::integer), 0,
         max(i.at), '{}'::jsonb
  from public.competition_claims(p_competition, 'individual') i group by i.user_id, i.mode;
$$;

-- Ranks, derived from the frozen scores (or live ones while the round runs) minus disqualifications made before release.
-- Guild rows: counted members are each guild's 15 best member scores (size balance); ties share a rank.
create function public.competition_ranked(p_competition uuid)
returns table(track text, board text, rank integer, guild_id uuid, user_id uuid, points integer, cells integer,
              held_cells integer, last_at timestamptz, counted boolean, members integer, modes jsonb)
language sql stable set search_path = '' as $$
  with c as (select status from public.competitions where id = p_competition),
  src as (
    select s.track, s.board, s.guild_id, s.user_id, s.cells, s.points, s.held_cells, s.last_at, s.modes
    from public.competition_live_scores(p_competition) s where (select status from c) in ('scheduled', 'active')
    union all
    select s.track, s.board, s.guild_id, s.user_id, s.cells, s.points, s.held_cells, s.last_at, s.modes
    from public.competition_scores s where s.competition_id = p_competition and (select status from c) in ('final', 'released')
  ),
  dq as (select * from public.competition_disqualifications where competition_id = p_competition and not after_release),
  ok as (
    select s.* from src s
    where not exists (select 1 from dq where dq.kind = 'user' and dq.user_id = s.user_id)
      and not exists (select 1 from dq where dq.kind = 'guild' and dq.guild_id = s.guild_id)
  ),
  m as (select o.*, row_number() over (partition by o.guild_id order by o.points desc, o.user_id) as rn
        from ok o where o.track = 'member'),
  g as (
    select r.guild_id, coalesce(sum(m.points) filter (where m.rn <= 15), 0)::integer as points,
           coalesce(sum(m.cells), 0)::integer as cells, coalesce(sum(m.held_cells), 0)::integer as held,
           max(m.last_at) as last_at, r.members
    from public.competition_rosters r left join m on m.guild_id = r.guild_id
    where r.competition_id = p_competition
      and not exists (select 1 from dq where dq.kind = 'guild' and dq.guild_id = r.guild_id)
    group by r.guild_id, r.members
  ),
  i as (select o.* from ok o where o.track = 'individual' and o.cells >= 10)
  select 'guild', 'guild', rank() over (order by g.points desc, g.held desc, g.last_at asc nulls last)::integer,
         g.guild_id, null::uuid, g.points, g.cells, g.held, g.last_at, null::boolean, g.members, '{}'::jsonb from g
  union all
  select 'member', 'guild', null::integer, m.guild_id, m.user_id, m.points, m.cells, m.held_cells, m.last_at,
         m.rn <= 15, null::integer, m.modes from m
  union all
  select 'individual', i.board, rank() over (partition by i.board order by i.points desc, i.last_at asc)::integer,
         null::uuid, i.user_id, i.points, i.cells, 0, i.last_at, null::boolean, null::integer, '{}'::jsonb from i;
$$;
revoke all on function public.competition_points(integer), public.competition_claims(uuid, text),
  public.competition_live_scores(uuid), public.competition_ranked(uuid) from public, anon, authenticated;

-- Lifecycle (service role / scheduler) --------------------------------------------------------------------------------
-- Test controls only run where the database itself opts in: a row in `competition_settings` that only a SQL session of
-- the database owner can write (the service role and the API cannot read or change it). A development database sets it
-- (`insert into competition_settings values ('test_controls', 'on')`); a hosted one never does. Test controls only ever
-- touch beta seasons.
create table public.competition_settings (key text primary key, value text not null);
alter table public.competition_settings enable row level security;
revoke all on public.competition_settings from public, anon, authenticated, service_role;

create function public.competition_test_controls(p_season integer default null) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.competition_settings where key = 'test_controls' and value = 'on') then raise exception 'test_controls_disabled'; end if;
  if p_season is not null and (select z.kind from public.seasons z where z.id = p_season) is distinct from 'beta' then
    raise exception 'official_season_protected';
  end if;
end;
$$;

-- Internal: creates a season and its rounds. Official rounds start on Mondays at 00:00 UTC and last a week.
create function public.season_create(p_kind text, p_name text, p_starts timestamptz, p_first_round timestamptz, p_rounds integer,
                                     p_round_seconds integer default 604800) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_id integer; v_number integer;
begin
  if p_kind = 'official' then
    if p_first_round is null or p_first_round < p_starts or extract(isodow from p_first_round at time zone 'UTC') <> 1
       or p_first_round <> date_trunc('day', p_first_round at time zone 'UTC') at time zone 'UTC' then
      raise exception 'invalid_schedule: official rounds start on a Monday at 00:00 UTC';
    end if;
    v_number := coalesce((select max(number) from public.seasons), 0) + 1;
  end if;
  insert into public.seasons(kind, number, name, starts_at, claims_from, first_round_at, ends_at, rounds, round_seconds)
    values (p_kind, v_number, coalesce(p_name, 'Season ' || v_number), p_starts, p_starts, p_first_round,
            p_first_round + p_rounds * make_interval(secs => p_round_seconds), p_rounds, p_round_seconds)
    returning id into v_id;
  insert into public.competitions(season_id, round, starts_at, ends_at)
    select v_id, g, p_first_round + (g - 1) * make_interval(secs => p_round_seconds), p_first_round + g * make_interval(secs => p_round_seconds)
    from generate_series(1, p_rounds) g;
  return v_id;
end;
$$;

-- Official Season 1: explicit, once, with the owner's confirmation. The beta preseason ends (and its ownership resets)
-- when the first round starts; rounds of the beta that would overrun it must have ended, scheduled ones are dropped.
create function public.season_launch_official(p_first_round timestamptz, p_confirm text, p_rounds integer default 8, p_name text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_beta public.seasons%rowtype; v_id integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('wayborn-territory', 2));
  if p_confirm is distinct from 'LAUNCH OFFICIAL SEASON' then raise exception 'confirmation_required'; end if;
  if p_first_round is null or p_first_round < now() + interval '24 hours' then raise exception 'invalid_schedule: announce at least 24 hours ahead'; end if;
  if exists (select 1 from public.seasons where kind = 'official') then raise exception 'official_season_exists'; end if;
  if p_rounds < 1 or p_rounds > 26 then raise exception 'invalid_schedule: rounds'; end if;
  select * into v_beta from public.seasons where status = 'active' for update;
  if not found or v_beta.kind <> 'beta' then raise exception 'no_beta_season'; end if;
  if exists (select 1 from public.competitions where season_id = v_beta.id and status in ('active', 'final') and ends_at > p_first_round) then
    raise exception 'beta_round_overlaps_launch';
  end if;
  update public.competitions set status = 'cancelled' where season_id = v_beta.id and status = 'scheduled' and ends_at > p_first_round;
  delete from public.competitions where season_id in (select id from public.seasons where kind = 'beta' and status = 'scheduled');
  delete from public.seasons where kind = 'beta' and status = 'scheduled';
  v_id := public.season_create('official', p_name, p_first_round, p_first_round, p_rounds, 604800);
  update public.seasons set ends_at = least(coalesce(ends_at, p_first_round), p_first_round) where id = v_beta.id;
  return jsonb_build_object('status', 'scheduled', 'season', v_id, 'firstRound', p_first_round);
end;
$$;

-- Test season and rounds (accelerated lifecycle rehearsals). Beta only; needs the database's test opt-in.
create function public.season_test_schedule(p_name text, p_starts timestamptz, p_round_seconds integer, p_rounds integer) returns integer
language plpgsql security definer set search_path = '' as $$
begin
  perform public.competition_test_controls();
  if p_rounds < 1 or p_rounds > 26 then raise exception 'invalid_schedule: rounds'; end if;
  return public.season_create('beta', p_name, p_starts, p_starts, p_rounds, p_round_seconds);
end;
$$;

create function public.competition_test_round(p_starts timestamptz, p_seconds integer, p_season integer default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_season integer := coalesce(p_season, public.season_current()); v_id uuid;
begin
  perform public.competition_test_controls(v_season);
  if p_seconds < 60 then raise exception 'invalid_schedule: rounds last at least a minute'; end if;
  insert into public.competitions(season_id, round, starts_at, ends_at)
    values (v_season, coalesce((select max(round) from public.competitions where season_id = v_season), 0) + 1, p_starts, p_starts + make_interval(secs => p_seconds))
    returning id into v_id;
  return v_id;
end;
$$;

-- Official seasons follow each other: the next one (eight weeks) is published a week before the current one ends.
create function public.season_ensure_next(p_now timestamptz default now()) returns integer
language plpgsql security definer set search_path = '' as $$
declare s public.seasons%rowtype;
begin
  select * into s from public.seasons where status = 'active';
  if not found or s.kind <> 'official' or exists (select 1 from public.seasons where id > s.id)
     or p_now < s.ends_at - interval '7 days' then return null; end if;
  return public.season_create('official', null, s.ends_at, s.ends_at, 8, 604800);
end;
$$;

-- Rosters lock when a round starts: guilds of at least two members; one guild per player (D08, D26).
create function public.competition_lock_rosters(p_competition uuid, p_now timestamptz default now()) returns integer
language plpgsql security definer set search_path = '' as $$
declare g record; v_snapshot uuid; v_n integer := 0;
begin
  -- Reconstruct the start, not the membership when a delayed worker wakes up.
  for g in
    select h.guild_id id, count(*) n, jsonb_agg(jsonb_build_object('userId',h.user_id,
      'role',h.role,'specialization',m.specialization) order by h.user_id) roster
    from public.guild_membership_log h join public.competitions c on c.id=p_competition
    left join public.guild_members m on m.user_id=h.user_id and m.guild_id=h.guild_id
    where h.joined_at<=c.starts_at and (h.left_at is null or h.left_at>c.starts_at)
    group by h.guild_id having count(*)>=2 order by h.guild_id
  loop
    if exists(select from public.competition_rosters where competition_id=p_competition and guild_id=g.id) then continue; end if;
    insert into public.guild_snapshots(guild_id,label,area_cells,roster)
      values(g.id,'competition:'||p_competition,0,g.roster) returning id into v_snapshot;
    insert into public.competition_rosters values(p_competition,g.id,v_snapshot,g.n);
    insert into public.competition_roster_members(competition_id,user_id,guild_id,specialization)
      select p_competition,(e->>'userId')::uuid,g.id,e->>'specialization' from jsonb_array_elements(g.roster) e;
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$$;

create function public.competition_freeze(p_competition uuid, p_now timestamptz default now()) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Captures in flight finish first; later ones are stamped after the end and never count.
  perform pg_advisory_xact_lock(hashtextextended('wayborn-territory', 2));
  insert into public.competition_scores(competition_id, track, board, guild_id, user_id, cells, points, held_cells, last_at, modes)
    select p_competition, s.track, s.board, s.guild_id, s.user_id, s.cells, s.points, s.held_cells, s.last_at, s.modes
    from public.competition_live_scores(p_competition) s;
  update public.competitions set status = 'final', finalized_at = p_now, release_at = p_now + interval '24 hours'
    where id = p_competition;
end;
$$;

-- Scores and results are final once written; only the ranks derived from them can change (by disqualification, before
-- release). Account deletion may clear the player reference, nothing else changes.
create function public.competition_rows_frozen() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.user_id is null and old.user_id is not null and to_jsonb(new) - 'user_id' = to_jsonb(old) - 'user_id' then
    return new;
  end if;
  raise exception 'competition scores are immutable';
end;
$$;
create trigger competition_scores_frozen before update on public.competition_scores
  for each row execute function public.competition_rows_frozen();
create trigger competition_results_frozen before update on public.competition_results
  for each row execute function public.competition_rows_frozen();

create function public.competition_release(p_competition uuid, p_now timestamptz default now()) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.competitions%rowtype;
  r record;
  v_paid integer := 0;
  v_beta boolean;
begin
  select * into c from public.competitions where id = p_competition for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if c.status = 'released' then return jsonb_build_object('status', 'already'); end if;
  if c.status <> 'final' then return jsonb_build_object('status', 'not_final'); end if;
  if c.release_at > p_now then return jsonb_build_object('status', 'held'); end if;
  v_beta := (select z.kind = 'beta' from public.seasons z where z.id = c.season_id);

  drop table if exists pg_temp.m8_rank;
  create temporary table m8_rank on commit drop as select * from public.competition_ranked(p_competition);

  insert into public.competition_results(competition_id, track, board, rank, guild_id, user_id, points, cells, extra)
    select p_competition, case when k.track = 'guild' then 'guild' else 'individual' end, k.board, k.rank, k.guild_id, k.user_id,
           k.points, k.cells, case when k.track = 'guild' then jsonb_build_object('members', k.members, 'held', k.held_cells) else '{}'::jsonb end
    from pg_temp.m8_rank k where k.track in ('guild', 'individual') on conflict do nothing;

  -- Rewards (D27 stacking): one guild-or-participation reward and the best single board reward per player and round.
  for r in
    with guild_pay as (
      select m.user_id, 'guild'::text as kind, 'round'::text as key,
             case gr.rank when 1 then 100 when 2 then 60 when 3 then 40 else 0 end as coins
      from pg_temp.m8_rank gr join pg_temp.m8_rank m on m.track = 'member' and m.guild_id = gr.guild_id
      where gr.track = 'guild' and gr.points > 0 and gr.rank <= 3 and m.cells >= 10
        and (v_beta or (select count(*) from pg_temp.m8_rank where track='guild' and points>0)>=2)
    ),
    participants as (
      select i.user_id, sum(i.cells) as n from (
        select s.user_id, s.cells from public.competition_scores s where s.competition_id = p_competition and s.track = 'individual') i
      where not exists (select 1 from public.competition_disqualifications d
                        where d.competition_id = p_competition and not d.after_release and d.kind = 'user' and d.user_id = i.user_id)
      group by i.user_id having sum(i.cells) >= 10
    ),
    first_pay as (
      select p.user_id, case when g.coins is not null then 'guild' else 'participation' end as kind, 'round' as key,
             greatest(coalesce(g.coins, 0), 15) as coins
      from participants p left join (select user_id, max(coins) as coins from guild_pay group by user_id) g on g.user_id = p.user_id
      union
      select g.user_id, 'guild', 'round', max(g.coins) from guild_pay g
        where not exists (select 1 from participants p where p.user_id = g.user_id) group by g.user_id
    ),
    board_pay as (
      select b.user_id, 'board'::text as kind, 'round'::text as key, max(case b.rank when 1 then 60 when 2 then 40 when 3 then 25 else 0 end) as coins
      from pg_temp.m8_rank b where b.track = 'individual' and b.rank <= 3 and b.points > 0 group by b.user_id
    )
    select user_id, kind, key, coins from first_pay where coins > 0
    union all select user_id, kind, key, coins from board_pay where coins > 0
    order by user_id, kind
  loop
    insert into public.competition_rewards(competition_id, user_id, kind, key, coins, beta) values (p_competition, r.user_id, r.kind, r.key, r.coins, v_beta)
      on conflict do nothing;
    if found then
      perform pg_advisory_xact_lock(hashtextextended(r.user_id::text, 1));
      perform public.economy_ensure(r.user_id);
      perform public.economy_post(r.user_id, r.coins, case when v_beta then 'competition_beta_reward' else 'competition_reward' end, p_competition::text || ':' || r.kind || ':' || r.key, p_competition::text);
      v_paid := v_paid + 1;
    end if;
  end loop;

  -- One inbox event per player that took part (the inbox is the source of truth; push only says there is news).
  insert into public.inbox_events(user_id, kind, dedupe_key, payload)
    select distinct u.user_id, 'guild_result', 'result:' || p_competition::text, jsonb_build_object('competitionId', p_competition, 'beta', v_beta)
    from (select user_id from public.competition_scores where competition_id = p_competition and cells > 0 and user_id is not null) u
    on conflict do nothing;

  update public.competitions set status = 'released', released_at = p_now where id = p_competition;
  perform public.competition_season_rewards(c.season_id);
  return jsonb_build_object('status', 'released', 'rewards', v_paid);
end;
$$;

-- Season rewards, once its last round is released: the champion guild's members get coins, and the season's cosmetics go
-- to the players who earned them (D27). Everything is keyed, so a rerun pays nothing twice.
create function public.competition_season_rewards(p_season integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.seasons%rowtype;
  v_last uuid;
  r record;
  v_n integer := 0;
begin
  select * into s from public.seasons where id = p_season;
  if not found or s.status <> 'ended' then return jsonb_build_object('status', 'running'); end if;
  -- Beta seasons pay their rounds' coins only (flagged); champion coins and season items are for official seasons.
  if s.kind <> 'official' then return jsonb_build_object('status', 'beta'); end if;
  if exists (select 1 from public.competitions where season_id = p_season and status not in ('released', 'cancelled')) then
    return jsonb_build_object('status', 'pending');
  end if;
  select id into v_last from public.competitions where season_id = p_season and status = 'released' order by round desc limit 1;
  if v_last is null then return jsonb_build_object('status', 'no_rounds'); end if;

  -- Subsequent seasons use the same approved shapes, with distinct inventory keys.
  insert into public.cosmetic_items(id,slot,name,description,price,source,unlock_hint,sort_order,available)
    select 's'||s.number||substring(id from 3),slot,replace(name,'Season 1','Season '||s.number),
      replace(description,'Season 1','Season '||s.number),null,'season',
      replace(unlock_hint,'Season 1','Season '||s.number),sort_order+10*s.number,false
      from public.cosmetic_items where id in ('s1_cap','s1_laurel','s1_pennant') on conflict do nothing;
  for r in
    with rounds as (select id from public.competitions where season_id = p_season and status = 'released'),
    guild_total as (
      select x.guild_id, sum(x.points) as points from public.competition_results x join rounds on rounds.id = x.competition_id
      where x.track = 'guild' group by x.guild_id
    ),
    -- A podium and a champion need at least two guilds that scored in the season; equal totals share a rank.
    ranked as (select gt.*, rank() over (order by gt.points desc) as rank, count(*) over () as n from guild_total gt where gt.points > 0),
    -- A member counts for a guild's season when they scored at least ten cells for it in two rounds.
    served as (
      select sc.user_id, sc.guild_id, count(*) as n from public.competition_scores sc join rounds on rounds.id = sc.competition_id
      where sc.track = 'member' and sc.cells >= 10 and sc.user_id is not null
        and not exists (select 1 from public.competition_disqualifications d where d.competition_id = sc.competition_id
                        and not d.after_release and ((d.kind = 'user' and d.user_id = sc.user_id) or (d.kind = 'guild' and d.guild_id = sc.guild_id)))
      group by sc.user_id, sc.guild_id having count(*) >= 2
    ),
    played as (
      select i.user_id, count(*) as n from (
        select sc.competition_id, sc.user_id from public.competition_scores sc join rounds on rounds.id = sc.competition_id
        where sc.track = 'individual' and sc.user_id is not null
          and not exists (select 1 from public.competition_disqualifications d where d.competition_id = sc.competition_id
                          and not d.after_release and d.kind = 'user' and d.user_id = sc.user_id)
        group by sc.competition_id, sc.user_id having sum(sc.cells) >= 10) i group by i.user_id having count(*) >= 2
    )
    select p.user_id, 's' || s.number || '_cap' as item, 0 as coins from played p
    union all select v.user_id, 's' || s.number || '_pennant', 0 from served v join ranked k on k.guild_id = v.guild_id and k.rank <= 3 and k.n >= 2
    union all select v.user_id, 's' || s.number || '_laurel', 300 from served v join ranked k on k.guild_id = v.guild_id and k.rank = 1 and k.n >= 2
  loop
    if r.coins > 0 then
      insert into public.competition_rewards(competition_id, user_id, kind, key, coins) values (v_last, r.user_id, 'season_coins', 'champion', r.coins)
        on conflict do nothing;
      if found then
        perform pg_advisory_xact_lock(hashtextextended(r.user_id::text, 1));
        perform public.economy_ensure(r.user_id);
        perform public.economy_post(r.user_id, r.coins, 'competition_reward', 'season:' || p_season || ':champion', p_season::text);
        v_n := v_n + 1;
      end if;
    end if;
    if exists (select 1 from public.cosmetic_items where id = r.item) then
      insert into public.competition_rewards(competition_id, user_id, kind, key, item_id) values (v_last, r.user_id, 'season_item', r.item, r.item)
        on conflict do nothing;
      if found then
        perform public.economy_ensure(r.user_id);
        insert into public.inventory(user_id, item_id, source, acquired_at) values (r.user_id, r.item, 'season', public.economy_now_ms())
          on conflict do nothing;
        v_n := v_n + 1;
      end if;
    end if;
  end loop;
  update public.seasons set rewards_paid_at = coalesce(rewards_paid_at, now()) where id = p_season;
  return jsonb_build_object('status', 'paid', 'grants', v_n);
end;
$$;

-- The season's ownership reset (D27 point 11). Internal: only the scheduler's tick resets a season at its end, and
-- `season_test_reset` (beta seasons on a test-enabled database) rehearses it. Archives and clears current ownership in one transaction; discovery,
-- capture reveals, XP, wallet, cosmetics and activity cards are never touched. `p_cells` limits it (rehearsals);
-- `p_advance = false` leaves the season rows alone.
create function public.season_reset_run(p_season integer, p_cells text[] default null, p_advance boolean default true) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s public.seasons%rowtype; v_archived integer; v_notified integer;
begin
  select * into s from public.seasons where id = p_season for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if s.status = 'ended' then return jsonb_build_object('status', 'already'); end if;
  perform pg_advisory_xact_lock(hashtextextended('wayborn-territory', 2));
  perform set_config('wayborn.territory_reset', 'on', true);
  insert into public.territory_archive(season_id, cell, owner_id, captured_at, expedition_id)
    select p_season, t.cell, t.owner_id, t.captured_at, t.expedition_id from public.territory t
    where p_cells is null or t.cell = any (p_cells) on conflict do nothing;
  get diagnostics v_archived = row_count;
  with gone as (delete from public.territory where p_cells is null or cell = any (p_cells) returning owner_id)
  insert into public.inbox_events(user_id, kind, dedupe_key, payload)
    select distinct g.owner_id, 'territory_reset', 'reset:s' || p_season, jsonb_build_object('season', s.name) from gone g
    on conflict do nothing;
  get diagnostics v_notified = row_count;
  perform set_config('wayborn.territory_reset', 'off', true);
  if p_advance then
    update public.seasons set status = 'ended', reset_at = now() where id = p_season;
    update public.seasons set status = 'active' where id = (select min(id) from public.seasons where status = 'scheduled' and id > p_season);
  end if;
  return jsonb_build_object('status', 'reset', 'archived', v_archived, 'notified', v_notified);
end;
$$;

create function public.season_test_reset(p_season integer, p_cells text[] default null, p_advance boolean default true) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.competition_test_controls(p_season);
  return public.season_reset_run(p_season, p_cells, p_advance);
end;
$$;

-- Ordinary hosted beta rounds have fixed duration and no clock or reset controls.
create function public.competition_schedule_beta(p_start timestamptz) returns uuid
language plpgsql security definer set search_path='' as $$
declare s integer; result uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('wayborn-territory',2));
  select id into s from public.seasons where status='active' and kind='beta' and ends_at is null;
  if s is null or p_start is null or not isfinite(p_start) or p_start<=clock_timestamp()
     or date_trunc('week',p_start at time zone 'UTC') at time zone 'UTC' <> p_start then
    raise exception 'invalid_schedule';
  end if;
  if exists(select from public.competitions where season_id=s and status<>'cancelled'
      and starts_at<p_start+interval '168 hours' and ends_at>p_start) then
    raise exclusion_violation using message='overlapping_round';
  end if;
  insert into public.competitions(season_id,round,starts_at,ends_at)
    select s,coalesce(max(round),0)+1,p_start,p_start+interval '168 hours' from public.competitions where season_id=s
    returning id into result;
  return result;
end $$;
revoke all on function public.competition_schedule_beta(timestamptz) from public,anon,authenticated;
grant execute on function public.competition_schedule_beta(timestamptz) to service_role;

create function public.competition_advance(p_now timestamptz,p_competition uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c record; s record; v_started integer:=0; v_final integer:=0; v_reset integer:=0; previous integer;
begin
 loop
  previous:=v_reset;
  if p_competition is null then perform public.season_ensure_next(p_now); end if;
  for c in select k.* from public.competitions k join public.seasons z on z.id = k.season_id and z.status = 'active'
           where k.status = 'scheduled' and k.starts_at <= p_now and (p_competition is null or k.id = p_competition)
           order by k.starts_at, k.id loop
    perform public.competition_lock_rosters(c.id, p_now);
    update public.competitions set status = 'active', locked_at = p_now where id = c.id;
    v_started := v_started + 1;
  end loop;
  for c in select * from public.competitions where status = 'active' and ends_at <= p_now
           and (p_competition is null or id = p_competition) order by ends_at, id loop
    perform public.competition_freeze(c.id, p_now);
    v_final := v_final + 1;
  end loop;
  if p_competition is null then
    for s in select z.id from public.seasons z where z.status = 'active' and z.ends_at <= p_now
             and not exists (select 1 from public.competitions k where k.season_id = z.id and k.status in ('scheduled', 'active')) loop
      perform public.season_reset_run(s.id);
      v_reset := v_reset + 1;
    end loop;
  end if;
  exit when v_reset=previous;
 end loop;
 return jsonb_build_object('started',v_started,'finalized',v_final,'reset',v_reset);
end $$;
revoke all on function public.competition_advance(timestamptz,uuid) from public,anon,authenticated,service_role;

-- One idempotent pass, run by the scheduler at least hourly. Safe to run twice or from two workers (it serialises).
-- `p_competition` limits it to one round and skips seasons (rehearsals).
create function public.competition_tick(p_now timestamptz default now(), p_competition uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare result jsonb; c record; s record; v_started integer := 0; v_final integer := 0; v_released integer := 0; v_reset integer := 0;
begin
  perform pg_advisory_xact_lock(hashtextextended('wayborn-territory',2));
  -- A clock that is not the database's own (or a single-round run) is a rehearsal: it needs the test opt-in and may
  -- only run while a beta season is active, so no test control can start, finish or reset an official season.
  if p_competition is not null or p_now is distinct from now() then
    perform public.competition_test_controls();
    if (select z.kind from public.seasons z where z.status = 'active') is distinct from 'beta' then raise exception 'official_season_protected'; end if;
  end if;

  result:=public.competition_advance(p_now,p_competition);
  for c in select * from public.competitions where status = 'final' and release_at <= p_now
           and (p_competition is null or id = p_competition) order by release_at, id loop
    if (public.competition_release(c.id, p_now) ->> 'status') = 'released' then v_released := v_released + 1; end if;
  end loop;
  -- A season whose last round was cancelled (or released before the season ended) is settled by the next pass.
  if p_competition is null then
    for s in select z.id from public.seasons z where z.kind = 'official' and z.status = 'ended' and z.rewards_paid_at is null order by z.id loop
      perform public.competition_season_rewards(s.id);
    end loop;
  end if;
  return result||jsonb_build_object('released',v_released);
end;
$$;

create function public.competition_disqualify(p_competition uuid, p_kind text, p_user uuid, p_guild uuid, p_reason text, p_note text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare c public.competitions%rowtype; v_id bigint;
begin
  select * into c from public.competitions where id = p_competition for update;
  if not found or c.status in ('scheduled', 'cancelled') then return jsonb_build_object('status', 'not_applicable'); end if;
  insert into public.competition_disqualifications(competition_id, kind, user_id, guild_id, reason, note, after_release)
    values (p_competition, p_kind, p_user, p_guild, p_reason, p_note, c.status = 'released') returning id into v_id;
  -- Subjects hear a generic notice (no accusation or evidence in the inbox).
  insert into public.inbox_events(user_id, kind, dedupe_key, payload)
    select u, 'guild_disqualified', 'dq:' || v_id::text, jsonb_build_object('competitionId', p_competition, 'afterRelease', c.status = 'released')
    from (select p_user as u where p_kind = 'user'
          union select m.user_id from public.competition_roster_members m
                where p_kind = 'guild' and m.competition_id = p_competition and m.guild_id = p_guild) x
    on conflict do nothing;
  return jsonb_build_object('status', case when c.status = 'released' then 'flagged' else 'recorded' end, 'id', v_id);
end;
$$;

create function public.competition_cancel(p_competition uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  update public.competitions set status = 'cancelled' where id = p_competition and status in ('scheduled', 'active', 'final');
  return jsonb_build_object('status', case when found then 'cancelled' else 'not_applicable' end);
end;
$$;
revoke all on function public.competition_test_controls(integer), public.season_create(text, text, timestamptz, timestamptz, integer, integer),
  public.season_launch_official(timestamptz, text, integer, text), public.season_test_schedule(text, timestamptz, integer, integer),
  public.competition_test_round(timestamptz, integer, integer), public.season_ensure_next(timestamptz),
  public.competition_lock_rosters(uuid, timestamptz), public.competition_freeze(uuid, timestamptz),
  public.competition_release(uuid, timestamptz), public.competition_season_rewards(integer),
  public.season_reset_run(integer, text[], boolean), public.season_test_reset(integer, text[], boolean),
  public.competition_tick(timestamptz, uuid), public.competition_disqualify(uuid, text, uuid, uuid, text, text),
  public.competition_cancel(uuid), public.competition_rows_frozen() from public, anon, authenticated, service_role;
-- The service role (scheduler and operator) reaches only these. Test controls refuse to run unless the database opts in.
grant execute on function public.season_launch_official(timestamptz, text, integer, text),
  public.season_test_schedule(text, timestamptz, integer, integer), public.competition_test_round(timestamptz, integer, integer),
  public.season_test_reset(integer, text[], boolean), public.competition_tick(timestamptz, uuid),
  public.competition_disqualify(uuid, text, uuid, uuid, text, text), public.competition_cancel(uuid) to service_role;

-- Inbox: competition kinds are returned only for the new 'everything' filter, so installed apps' lists do not change.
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

-- Territory: the projection names its season (additive field).
create or replace function public.territory_view(p_after text default '', p_limit integer default 2000) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_size integer := least(greatest(coalesce(p_limit, 2000), 1), 2000);
  v_requests integer;
  v_cells jsonb;
  v_count integer;
  v_next text;
  v_owners jsonb;
begin
  if v_user is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  insert into public.territory_rate as r(user_id, window_start, requests)
    values (v_user, date_trunc('minute', clock_timestamp()), 1)
    on conflict (user_id) do update set window_start = date_trunc('minute', clock_timestamp()),
      requests = case when r.window_start = date_trunc('minute', clock_timestamp()) then r.requests + 1 else 1 end
    returning requests into v_requests;
  if v_requests > 120 then raise exception 'rate_limited'; end if;
  with page as (
    select t.cell, p.display_name as name, t.owner_id, t.owner_id = v_user as mine,
           case when t.owner_id = v_user then t.captured_at end as since
    from public.territory t join public.profiles p on p.id = t.owner_id
    where p.display_name is not null and t.cell > coalesce(p_after, '')
      and (exists (select 1 from public.discoveries d where d.user_id = v_user and d.cell = t.cell)
        or exists (select 1 from public.capture_reveals c where c.user_id = v_user and c.cell = t.cell))
    order by t.cell limit v_size
  )
  select coalesce(jsonb_agg(jsonb_build_array(g.cell, g.name, g.mine, g.since) order by g.cell), '[]'::jsonb),
         count(*), max(g.cell),
         (select coalesce(jsonb_object_agg(o.name, o.look), '{}'::jsonb)
            from (select distinct on (q.name) q.name, public.economy_appearance_json(q.owner_id, true) as look
                  from page q where public.economy_appearance_json(q.owner_id, true) is not null order by q.name) o)
    into v_cells, v_count, v_next, v_owners
  from page g;
  return jsonb_build_object('cells', v_cells, 'owners', v_owners,
    'next', case when v_count = v_size then v_next end,
    'asOf', floor(extract(epoch from clock_timestamp()) * 1000),
    -- D27: the season this ownership belongs to. An app that sees a different one discards its cached territory.
    'season', public.season_current(),
    'seasonEndsAt', (select public.competition_ms(z.ends_at) from public.seasons z where z.id = public.season_current()));
end;
$$;


-- Client contract (signed-in players only) ----------------------------------------------------------------------------
create function public.competition_ms(t timestamptz) returns bigint language sql immutable set search_path = '' as $$
  select floor(extract(epoch from t) * 1000)::bigint;
$$;
create function public.competition_round_json(c public.competitions) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', c.id, 'round', c.round, 'status', c.status, 'startsAt', public.competition_ms(c.starts_at),
    'endsAt', public.competition_ms(c.ends_at), 'releaseAt', public.competition_ms(c.release_at),
    'season', (select z.name from public.seasons z where z.id = c.season_id), 'seasonId', c.season_id,
    'seasonKind', (select z.kind from public.seasons z where z.id = c.season_id),
    'seasonNumber', (select z.number from public.seasons z where z.id = c.season_id),
    'rounds', (select nullif(z.rounds, 0) from public.seasons z where z.id = c.season_id));
$$;
revoke all on function public.competition_ms(timestamptz), public.competition_round_json(public.competitions) from public, anon, authenticated;

-- The published rules, one source for the Rules tab and the tests' reading of the contract.
create function public.competition_rules() returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('version', 'competition-rules-v1',
    'scoring', jsonb_build_object('fullPointCells', 200, 'cellsPerExtraPoint', 4, 'minimumCells', 10, 'countedMembers', 15,
      'minimumRoster', 2, 'unit', 'a cell scores once per guild and round, the first time a member takes it'),
    'rounds', jsonb_build_object('lengthDays', 7, 'startsAt', 'Monday 00:00 UTC', 'officialSeasonRounds', 8),
    'beta', 'Beta preseason and test seasons pay round coins (flagged as beta), no season items or champion coins, and are flagged in the history.',
    'reviewHours', 24,
    'rewards', jsonb_build_object('guildCoins', jsonb_build_array(100, 60, 40), 'participationCoins', 15,
      'boardCoins', jsonb_build_array(60, 40, 25), 'championCoins', 300, 'seasonItemRounds', 2),
    'ties', 'points, then ground held at the end, then the earlier last claim; equal on all three share the rank',
    'visibility', 'Guild standings are public. Individual boards show you, friends and guild mates; global only by choice.');
$$;

create function public.competition_state() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := public.social_user();
  s public.seasons%rowtype; cur public.competitions%rowtype; latest public.competitions%rowtype; nxt public.seasons%rowtype;
  v_guild uuid := public.guild_of(v_user);
  v_up jsonb;
begin
  select * into s from public.seasons where status = 'active';
  select * into cur from public.competitions where season_id = s.id and status = 'active' order by round limit 1;
  select * into latest from public.competitions where status in ('final', 'released','cancelled') and starts_at<=now() order by starts_at desc limit 1;
  select * into nxt from public.seasons where status = 'scheduled' order by id limit 1;
  select coalesce(jsonb_agg(public.competition_round_json(u) order by u.starts_at), '[]'::jsonb) into v_up
    from (select * from public.competitions where season_id = s.id and status = 'scheduled' order by round limit 2) u;
  return jsonb_build_object('now', public.competition_ms(clock_timestamp()),
    'season', case when s.id is null then null else jsonb_build_object('id', s.id, 'name', s.name, 'kind', s.kind, 'number', s.number, 'open', s.ends_at is null,
      'startsAt', public.competition_ms(s.starts_at), 'firstRoundAt', public.competition_ms(s.first_round_at),
      'endsAt', public.competition_ms(s.ends_at), 'resetsAt', public.competition_ms(s.ends_at), 'rounds', nullif(s.rounds, 0)) end,
    'current', case when cur.id is null then null else public.competition_round_json(cur) || jsonb_build_object(
      'rostered', exists (select 1 from public.competition_roster_members m where m.competition_id = cur.id and m.user_id = v_user),
      'guildRostered', v_guild is not null and exists (select 1 from public.competition_rosters r where r.competition_id = cur.id and r.guild_id = v_guild)) end,
    'latest', case when latest.id is null then null else public.competition_round_json(latest) end,
    'upcoming', v_up,
    'nextSeason', case when nxt.id is null then null else jsonb_build_object('id', nxt.id, 'name', nxt.name, 'kind', nxt.kind, 'number', nxt.number,
      'startsAt', public.competition_ms(nxt.starts_at), 'rounds', nullif(nxt.rounds, 0)) end);
end;
$$;

-- Standings of one round. 'guild' is public (name, emblem, points); individual boards show only you, your friends and
-- guild mates, and players who chose global visibility. Blocks hide in both directions.
create function public.competition_board(p_competition uuid, p_board text default 'guild') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.social_user();
  c public.competitions%rowtype;
  v_guild uuid := public.guild_of(v_user);
  v_rows jsonb; v_total integer; v_mine integer;
begin
  if p_board not in ('guild', 'walk', 'run', 'cycle') then return jsonb_build_object('status', 'invalid'); end if;
  select * into c from public.competitions where id = p_competition;
  if not found or c.status in ('scheduled', 'cancelled') then return jsonb_build_object('status', 'not_available'); end if;
  create temporary table if not exists pg_temp.m8_board (rank integer, guild_id uuid, user_id uuid, points integer, cells integer, members integer) on commit drop;
  truncate pg_temp.m8_board;
  if c.status = 'released' then
    insert into pg_temp.m8_board select r.rank, r.guild_id, r.user_id, r.points, r.cells, (r.extra ->> 'members')::integer
      from public.competition_results r where r.competition_id = p_competition and r.board = p_board;
  else
    insert into pg_temp.m8_board select k.rank, k.guild_id, k.user_id, k.points, k.cells, k.members
      from public.competition_ranked(p_competition) k where k.board = p_board and k.track in ('guild', 'individual');
  end if;
  select count(*) into v_total from pg_temp.m8_board;
  if p_board = 'guild' then
    select coalesce(jsonb_agg(jsonb_build_object('rank', x.rank, 'guildId', x.guild_id, 'name', g.name, 'emblem', g.emblem,
        'points', x.points, 'cells', x.cells, 'members', x.members, 'mine', x.guild_id = v_guild) order by x.rank, g.name), '[]'::jsonb)
      into v_rows
    from (select * from pg_temp.m8_board order by rank, guild_id limit 50) x join public.guilds g on g.id = x.guild_id
    where not public.guild_hidden_from(x.guild_id, v_user);
    select rank into v_mine from pg_temp.m8_board where guild_id = v_guild;
  else
    select coalesce(jsonb_agg(jsonb_build_object('rank', x.rank, 'name', public.social_name(x.user_id),
        'look', public.social_look(x.user_id), 'points', x.points, 'cells', x.cells, 'mine', x.user_id = v_user,
        'via', case when x.user_id = v_user then 'you' when public.social_friends(v_user, x.user_id) then 'friend'
                    when v_guild is not null and public.guild_of(x.user_id) = v_guild then 'guild' else 'public' end)
        order by x.rank, x.user_id), '[]'::jsonb)
      into v_rows
    from pg_temp.m8_board x
    where (x.user_id = v_user or public.social_friends(v_user, x.user_id)
           or (v_guild is not null and public.guild_of(x.user_id) = v_guild)
           or exists (select 1 from public.competition_prefs p where p.user_id = x.user_id and p.public_boards))
      and (x.user_id = v_user or not public.social_blocked(v_user, x.user_id));
    select rank into v_mine from pg_temp.m8_board where user_id = v_user;
  end if;
  return jsonb_build_object('status', 'ok', 'competition', public.competition_round_json(c), 'board', p_board,
    'provisional', c.status in ('active', 'scheduled'), 'inReview', c.status = 'final', 'total', v_total,
    'myRank', v_mine, 'rows', v_rows);
end;
$$;

-- My part in one round: my cells by mode, my guild's rank and (members only) its contributions, rewards so far.
create function public.competition_mine(p_competition uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.social_user();
  c public.competitions%rowtype;
  v_guild uuid;
  v_total integer := 0; v_mem record; v_grank integer; v_gpoints integer; v_gcells integer; v_ind jsonb; v_contrib jsonb; v_rewards jsonb;
begin
  select * into c from public.competitions where id = p_competition;
  if not found or c.status in ('scheduled', 'cancelled') then return jsonb_build_object('status', 'not_available'); end if;
  select m.guild_id into v_guild from public.competition_roster_members m where m.competition_id = p_competition and m.user_id = v_user;
  create temporary table if not exists pg_temp.m8_mine (track text, board text, guild_id uuid, user_id uuid, cells integer, points integer, held_cells integer, last_at timestamptz, modes jsonb) on commit drop;
  truncate pg_temp.m8_mine;
  insert into pg_temp.m8_mine (track, board, guild_id, user_id, cells, points, held_cells, last_at, modes)
    select k.track, k.board, k.guild_id, k.user_id, k.cells, k.points, k.held_cells, k.last_at, k.modes
    from public.competition_ranked(p_competition) k where k.track = 'member' or k.board <> 'guild';
  -- My own numbers come from the raw scores (a board needs ten cells to be ranked, but every cell of mine counts).
  with src as (
    select s.track, s.board, s.user_id, s.cells, s.points from public.competition_live_scores(p_competition) s
      where c.status in ('scheduled', 'active')
    union all
    select s.track, s.board, s.user_id, s.cells, s.points from public.competition_scores s
      where s.competition_id = p_competition and c.status in ('final', 'released'))
  select coalesce(jsonb_object_agg(i.board, jsonb_build_object('cells', i.cells, 'points', i.points)), '{}'::jsonb),
         coalesce(sum(i.cells), 0)::integer
    into v_ind, v_total
    from src i where i.track = 'individual' and i.user_id = v_user;
  select * into v_mem from pg_temp.m8_mine where track = 'member' and user_id = v_user;
  if v_guild is not null then
    select r.rank, r.points, r.cells into v_grank, v_gpoints, v_gcells from public.competition_ranked(p_competition) r where r.track = 'guild' and r.guild_id = v_guild;
    select coalesce(jsonb_agg(jsonb_build_object('name', public.social_name(m.user_id),
        'look', case when public.social_blocked(v_user, m.user_id) then null else public.social_look(m.user_id) end,
        'cells', m.cells, 'points', m.points, 'modes', m.modes, 'mine', m.user_id = v_user,
        'counted', m.points > 0 and (select count(*) from pg_temp.m8_mine z where z.track = 'member' and z.guild_id = v_guild
                                       and (z.points>m.points or (z.points=m.points and z.user_id<m.user_id))) < 15) order by m.points desc, m.user_id), '[]'::jsonb)
      into v_contrib from pg_temp.m8_mine m where public.guild_of(v_user)=v_guild and m.track = 'member' and m.guild_id = v_guild;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('kind', w.kind, 'coins', w.coins, 'item', w.item_id, 'beta', w.beta)), '[]'::jsonb) into v_rewards
    from public.competition_rewards w where w.competition_id = p_competition and w.user_id = v_user;
  return jsonb_build_object('status', 'ok', 'competition', public.competition_round_json(c),
    'provisional', c.status in ('active', 'scheduled'), 'inReview', c.status = 'final',
    'rostered', v_guild is not null,
    'mine', jsonb_build_object('cells', v_total,
      'points', case when v_guild is not null then coalesce(v_mem.points, 0) else public.competition_points(v_total) end,
      'modes', coalesce(v_mem.modes, '{}'::jsonb), 'qualified', v_total >= 10, 'boards', v_ind),
    'guild', case when v_guild is null then null else jsonb_build_object('id', v_guild,
      'name', (select name from public.guilds where id = v_guild), 'rank', v_grank, 'points', v_gpoints, 'cells', v_gcells,
      'contributions', v_contrib) end,
    'rewards', v_rewards);
end;
$$;

create function public.competition_history(p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v_rows jsonb;
begin
  select coalesce(jsonb_agg(h.j order by h.at desc), '[]'::jsonb) into v_rows from (
    select c.released_at as at, public.competition_round_json(c) || jsonb_build_object(
      'guild', (select jsonb_build_object('name', g.name, 'emblem', g.emblem, 'rank', r.rank, 'points', r.points)
                from public.competition_roster_members m join public.competition_results r
                  on r.competition_id = c.id and r.track = 'guild' and r.guild_id = m.guild_id
                join public.guilds g on g.id = m.guild_id where m.competition_id = c.id and m.user_id = v_user),
      'boards', (select coalesce(jsonb_agg(jsonb_build_object('board', r.board, 'rank', r.rank, 'points', r.points) order by r.board), '[]'::jsonb)
                 from public.competition_results r where r.competition_id = c.id and r.track = 'individual' and r.user_id = v_user),
      'coins', (select coalesce(sum(w.coins), 0) from public.competition_rewards w where w.competition_id = c.id and w.user_id = v_user),
      'beta', (select z.kind = 'beta' from public.seasons z where z.id = c.season_id),
      'items', (select coalesce(jsonb_agg(w.item_id), '[]'::jsonb) from public.competition_rewards w
                where w.competition_id = c.id and w.user_id = v_user and w.item_id is not null),
      'flagged', exists (select 1 from public.competition_disqualifications d where d.competition_id = c.id and d.kind = 'user' and d.user_id = v_user)) as j
    from public.competitions c
    where c.status = 'released' and (exists (select 1 from public.competition_roster_members m where m.competition_id = c.id and m.user_id = v_user)
       or exists (select 1 from public.competition_scores s where s.competition_id = c.id and s.user_id = v_user and s.cells > 0))
    order by c.released_at desc offset greatest(coalesce(p_offset, 0), 0) limit 20) h;
  return jsonb_build_object('rounds', v_rows);
end;
$$;

-- The season so far (or the final result): guild totals over released rounds, the caller's guild, and the caller's own
-- grants. Season coins and items are attached to the season's last round and also appear in `competition_history`.
create function public.competition_season(p_season integer default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := public.social_user(); v_guild uuid := public.guild_of(v_user);
  s public.seasons%rowtype; v_rows jsonb; v_my jsonb; v_rewards jsonb; v_final boolean;
begin
  select * into s from public.seasons where id = coalesce(p_season, (select id from public.seasons where status = 'active'));
  if not found then return jsonb_build_object('status', 'not_available'); end if;
  with tot as (
    select x.guild_id, sum(x.points)::integer as points, count(distinct x.competition_id)::integer as rounds
    from public.competition_results x join public.competitions c on c.id = x.competition_id and c.season_id = s.id and c.status = 'released'
    where x.track = 'guild' group by x.guild_id),
  ranked as (select t.*, rank() over (order by t.points desc)::integer as rank from tot t where t.points > 0)
  select coalesce(jsonb_agg(jsonb_build_object('rank', r.rank, 'guildId', r.guild_id, 'name', g.name, 'emblem', g.emblem,
           'points', r.points, 'rounds', r.rounds, 'mine', r.guild_id = v_guild) order by r.rank, g.name) filter (where r.rank <= 50), '[]'::jsonb),
         (select jsonb_build_object('rank', m.rank, 'points', m.points) from ranked m where m.guild_id = v_guild)
    into v_rows, v_my from ranked r join public.guilds g on g.id = r.guild_id where not public.guild_hidden_from(g.id,v_user);
  select coalesce(jsonb_agg(jsonb_build_object('kind', w.kind, 'coins', w.coins, 'item', w.item_id, 'beta', w.beta, 'round', c.round) order by c.round, w.kind), '[]'::jsonb)
    into v_rewards from public.competition_rewards w join public.competitions c on c.id = w.competition_id
    where c.season_id = s.id and w.user_id = v_user;
  v_final := s.status = 'ended' and not exists (select 1 from public.competitions k where k.season_id = s.id and k.status not in ('released', 'cancelled'));
  return jsonb_build_object('status', 'ok', 'season', jsonb_build_object('id', s.id, 'name', s.name, 'kind', s.kind, 'number', s.number,
      'open', s.ends_at is null, 'startsAt', public.competition_ms(s.starts_at), 'endsAt', public.competition_ms(s.ends_at), 'rounds', nullif(s.rounds, 0)),
    'final', v_final, 'standings', v_rows, 'myGuild', v_my, 'rewards', v_rewards,
    'flagged', exists (select 1 from public.competition_disqualifications d join public.competitions c on c.id = d.competition_id
                       where c.season_id = s.id and d.kind = 'user' and d.user_id = v_user));
end;
$$;

create function public.competition_visibility_get() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('publicBoards', coalesce((select p.public_boards from public.competition_prefs p where p.user_id = (select auth.uid())), false));
$$;
create function public.competition_visibility_set(p_public boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  insert into public.competition_prefs(user_id, public_boards) values (v_user, coalesce(p_public, false))
    on conflict (user_id) do update set public_boards = excluded.public_boards;
  return jsonb_build_object('status', 'ok', 'publicBoards', coalesce(p_public, false));
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['competition_rules()', 'competition_state()', 'competition_board(uuid, text)', 'competition_mine(uuid)',
    'competition_history(integer)', 'competition_season(integer)', 'competition_visibility_get()', 'competition_visibility_set(boolean)']
  loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
