-- SCOREBOARD (D31 working revisions 4–7, contract `scoreboard-rules-v1`): municipal and national standings.
--
-- Additive and inert by default. Nothing here changes an existing function, table, board, reward or the beta rounds that
-- run under `competition-rules-v1`. A round only gains geographic standings when the service explicitly registers it
-- against a sealed, licensed boundary release (`scoreboard_register_round`), and outside database test controls only a
-- future 14-day round starting Monday 00:00 UTC can be registered. No dataset, registration or account classification
-- ships with this migration, so on a hosted project nothing scores or publishes until each is separately approved.
--
-- Rules (features.json SCOREBOARD, docs/specifications/competition.md):
--   * One point per unique eligible resolution-11 cell per player per competition, where captured; no curve.
--   * Evidence is the first ownership transfer (`capture_transfers`) or renewal (`capture_renewals`) per player and cell,
--     across modes, ordered by server instant then recorded sequence. Both tables draw ids from one sequence.
--   * A renewal is a validated capture of a cell the capturer already holds. It changes no owner, pays no XP.
--   * Ten eligible cells place per scope. Equal points rank by first attainment of that score, then first transaction.
--   * Publication needs one informed agreement and the scope's switch; below five published qualifiers rivals are hidden.
--   * Blocks never remove a published row; they remove the profile link (player_profile already refuses across blocks).
--   * Only accounts classified as `player` contribute (S5). Unclassified accounts never score.

-- Eligibility (S5) ---------------------------------------------------------------------------------------------------
create table public.account_classes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  class text not null check (class in ('player', 'reviewer', 'simulated', 'staff', 'test')),
  recorded_at timestamptz not null default now(),
  note text check (char_length(note) <= 200)
);

-- Renewal evidence ---------------------------------------------------------------------------------------------------
-- Written in the capture's own transaction when a cell the capturer already holds is refreshed by a newer validated claim.
-- The id shares the transfer sequence, so (at, id) orders transfers and renewals together in commit order under the
-- territory lock.
create table public.capture_renewals (
  id bigint primary key default nextval(pg_get_serial_sequence('public.capture_transfers', 'id')::regclass),
  season_id integer not null,
  cell text not null check (cell ~ '^8b[0-9a-f]{13}$'),
  owner_id uuid not null references auth.users(id) on delete cascade,
  expedition_id uuid not null,
  mode text not null check (mode in ('walk', 'run', 'cycle')),
  held_since bigint not null,
  at timestamptz not null default coalesce(nullif(current_setting('wayborn.capture_instant', true), '')::timestamptz, clock_timestamp())
);
create index capture_renewals_at on public.capture_renewals (at);
create index capture_renewals_owner on public.capture_renewals (owner_id, at);
create index capture_transfers_season_at on public.capture_transfers (season_id, at);

create function public.territory_renewal_from_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.capture_renewals(season_id, cell, owner_id, expedition_id, mode, held_since)
  select coalesce(public.season_current(), 0), n.cell, n.owner_id, n.expedition_id,
         coalesce(nullif(current_setting('wayborn.capture_mode', true), ''), 'walk'), o.captured_at
  from old_rows o join new_rows n on n.cell = o.cell
  where o.owner_id = n.owner_id and n.expedition_id is distinct from o.expedition_id
    and coalesce(current_setting('wayborn.territory_reset', true), '') <> 'on'
  order by n.cell;
  return null;
end;
$$;
create trigger territory_renewal_update after update on public.territory
  referencing old table as old_rows new table as new_rows for each statement
  execute function public.territory_renewal_from_update();

-- Boundary releases --------------------------------------------------------------------------------------------------
-- Imported by the database owner from a licensed release (no API role writes them). Sealing freezes the municipality list
-- and every attributed cell. Cells may still be materialized afterwards from the same sealed polygons (insert only).
create table public.boundary_releases (
  version text primary key check (version ~ '^[a-z0-9][a-z0-9.-]{2,63}$'),
  country text not null check (country ~ '^[A-Z]{2}$'),
  digest text not null unique check (digest ~ '^[0-9a-f]{64}$'),
  source text not null check (char_length(source) between 1 and 500),
  licence text not null check (char_length(licence) between 1 and 500),
  attribution text not null check (char_length(attribution) between 1 and 300),
  algorithm text not null check (algorithm = 'h3-r11-centre-inclusive-lower-code-v1'),
  fixture boolean not null default false,
  sealed_at timestamptz
);
create table public.municipalities (
  version text not null references public.boundary_releases(version),
  code text not null check (code ~ '^[0-9]{3}$'),
  label text not null check (char_length(label) between 1 and 80),
  primary key (version, code)
);
create table public.cell_regions (
  version text not null references public.boundary_releases(version),
  cell text not null check (cell ~ '^8b[0-9a-f]{13}$'),
  code text,
  outside boolean not null default false,
  primary key (version, cell),
  foreign key (version, code) references public.municipalities(version, code),
  check ((outside and code is null) or (not outside and code is not null))
);

create function public.boundary_sealed_guard() returns trigger
language plpgsql set search_path = '' as $$
declare v_version text := case when tg_op = 'INSERT' then new.version else old.version end;
begin
  if tg_table_name = 'boundary_releases' then
    if tg_op = 'DELETE' and old.sealed_at is not null then raise exception 'boundary_release_sealed'; end if;
    if tg_op = 'UPDATE' and old.sealed_at is not null then raise exception 'boundary_release_sealed'; end if;
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  if exists (select 1 from public.boundary_releases b where b.version = v_version and b.sealed_at is not null)
     and not (tg_op = 'INSERT' and tg_table_name = 'cell_regions') then
    raise exception 'boundary_release_sealed';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
create trigger boundary_releases_sealed before update or delete on public.boundary_releases
  for each row execute function public.boundary_sealed_guard();
create trigger municipalities_sealed before insert or update or delete on public.municipalities
  for each row execute function public.boundary_sealed_guard();
create trigger cell_regions_sealed before update or delete on public.cell_regions
  for each row execute function public.boundary_sealed_guard();

-- A release can be used where it is sealed, and a fixture release only where the database opts into test controls.
create function public.boundary_usable(b public.boundary_releases) returns boolean
language sql stable set search_path = '' as $$
  select b.sealed_at is not null and (not b.fixture or exists (
    select 1 from public.competition_settings where key = 'test_controls' and value = 'on'));
$$;
create function public.boundary_latest(p_country text) returns public.boundary_releases
language sql stable set search_path = '' as $$
  select b.* from public.boundary_releases b where b.country = p_country and public.boundary_usable(b)
  order by b.sealed_at desc, b.version desc limit 1;
$$;

-- Registered rounds and frozen projections ---------------------------------------------------------------------------
create table public.scoreboard_rounds (
  competition_id uuid primary key references public.competitions(id) on delete cascade,
  boundary_version text not null references public.boundary_releases(version),
  country text not null,
  rules_version text not null default 'scoreboard-rules-v1' check (rules_version = 'scoreboard-rules-v1'),
  registered_at timestamptz not null default now(),
  state text not null default 'open' check (state in ('open', 'incomplete', 'projected')),
  projection_revision integer not null default 0,
  projected_at timestamptz,
  results_at timestamptz
);
create table public.scoreboard_scores (
  competition_id uuid not null references public.scoreboard_rounds(competition_id) on delete cascade,
  scope text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  points integer not null check (points >= 0),
  attained_at timestamptz not null,
  attained_seq bigint not null,
  primary key (competition_id, scope, user_id)
);
create index scoreboard_scores_rank on public.scoreboard_scores (competition_id, scope, points desc, attained_at, attained_seq);
-- Written once at release: the published rank (null when unpublished or the scope was below five) and the private place.
create table public.scoreboard_results (
  competition_id uuid not null references public.scoreboard_rounds(competition_id) on delete cascade,
  scope text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  points integer not null,
  rank integer,
  place integer,
  published boolean not null,
  primary key (competition_id, scope, user_id)
);

-- Player choices -----------------------------------------------------------------------------------------------------
-- One informed agreement, kept across rounds and seasons; separate switches for local and national publication.
create table public.scoreboard_visibility (
  user_id uuid primary key references auth.users(id) on delete cascade,
  agreement text not null,
  agreed_at timestamptz not null default now(),
  local boolean not null default true,
  national boolean not null default true,
  revision integer not null default 1 check (revision >= 1),
  updated_at timestamptz not null default now()
);
create table public.scoreboard_selection (
  user_id uuid primary key references auth.users(id) on delete cascade,
  country text not null check (country ~ '^[A-Z]{2}$'),
  updated_at timestamptz not null default now()
);
create table public.scoreboard_homes (
  user_id uuid not null references auth.users(id) on delete cascade,
  country text not null check (country ~ '^[A-Z]{2}$'),
  code text not null check (code ~ '^[0-9]{3}$'),
  primary key (user_id, country)
);
-- Any publication change invalidates every outstanding cursor.
create sequence public.scoreboard_epoch;
create table public.scoreboard_secret (
  id boolean primary key default true check (id),
  secret bytea not null default extensions.gen_random_bytes(32)
);
insert into public.scoreboard_secret default values;

alter table public.account_classes enable row level security;
alter table public.capture_renewals enable row level security;
alter table public.boundary_releases enable row level security;
alter table public.municipalities enable row level security;
alter table public.cell_regions enable row level security;
alter table public.scoreboard_rounds enable row level security;
alter table public.scoreboard_scores enable row level security;
alter table public.scoreboard_results enable row level security;
alter table public.scoreboard_visibility enable row level security;
alter table public.scoreboard_selection enable row level security;
alter table public.scoreboard_homes enable row level security;
alter table public.scoreboard_secret enable row level security;
revoke all on public.account_classes, public.capture_renewals, public.boundary_releases, public.municipalities,
  public.cell_regions, public.scoreboard_rounds, public.scoreboard_scores, public.scoreboard_results,
  public.scoreboard_visibility, public.scoreboard_selection, public.scoreboard_homes
  from public, anon, authenticated;
revoke all on public.scoreboard_secret from public, anon, authenticated, service_role;
revoke all on sequence public.scoreboard_epoch from public, anon, authenticated, service_role;

-- Scoring ------------------------------------------------------------------------------------------------------------
-- First eligible evidence per player and cell in the round's window, with its pinned attribution (null = not mapped).
create function public.scoreboard_first_claims(p_competition uuid)
returns table(user_id uuid, cell text, mode text, at timestamptz, seq bigint, code text, outside boolean, mapped boolean)
language sql stable set search_path = '' as $$
  with c as (
    select k.season_id, k.starts_at, k.ends_at, r.boundary_version
    from public.competitions k join public.scoreboard_rounds r on r.competition_id = k.id where k.id = p_competition
  ),
  ev as (
    select t.to_owner as user_id, t.cell, t.mode, t.at, t.id as seq from c join public.capture_transfers t
      on t.season_id = c.season_id and t.at >= c.starts_at and t.at < c.ends_at
    union all
    select w.owner_id, w.cell, w.mode, w.at, w.id from c join public.capture_renewals w
      on w.season_id = c.season_id and w.at >= c.starts_at and w.at < c.ends_at
  ),
  firsts as (
    select distinct on (ev.user_id, ev.cell) ev.*
    from ev join public.account_classes a on a.user_id = ev.user_id and a.class = 'player'
    order by ev.user_id, ev.cell, ev.at, ev.seq
  )
  select f.user_id, f.cell, f.mode, f.at, f.seq, g.code, coalesce(g.outside, false), g.cell is not null
  from firsts f cross join c left join public.cell_regions g on g.version = c.boundary_version and g.cell = f.cell;
$$;

-- Points per scope: the round's country (national union) and each municipality code. Attainment is the last counted claim.
create function public.scoreboard_live_scores(p_competition uuid)
returns table(scope text, user_id uuid, points integer, attained_at timestamptz, attained_seq bigint)
language sql stable set search_path = '' as $$
  with f as (select * from public.scoreboard_first_claims(p_competition) where mapped and not outside),
  scoped as (
    select (select r.country from public.scoreboard_rounds r where r.competition_id = p_competition) as scope, f.* from f
    union all
    select f.code, f.* from f
  )
  select s.scope, s.user_id, count(*)::integer, max(s.at), (array_agg(s.seq order by s.at desc, s.seq desc))[1]
  from scoped s group by s.scope, s.user_id;
$$;

create function public.scoreboard_unmapped(p_competition uuid) returns integer
language sql stable set search_path = '' as $$
  select count(*)::integer from public.scoreboard_first_claims(p_competition) where not mapped;
$$;

-- Frozen projection. Idempotent: a projected round returns its revision. Missing coverage leaves it incomplete, never
-- partial, and a later replay (after materializing the missing cells) projects it once.
create function public.scoreboard_project(p_competition uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.scoreboard_rounds%rowtype; c public.competitions%rowtype; v_missing integer;
begin
  select * into r from public.scoreboard_rounds where competition_id = p_competition for update;
  if not found then return jsonb_build_object('status', 'not_registered'); end if;
  select * into c from public.competitions where id = p_competition;
  if c.status not in ('final', 'released') then return jsonb_build_object('status', 'not_final'); end if;
  if r.state = 'projected' then
    return jsonb_build_object('status', 'projected', 'revision', r.projection_revision);
  end if;
  v_missing := public.scoreboard_unmapped(p_competition);
  if v_missing > 0 then
    update public.scoreboard_rounds set state = 'incomplete' where competition_id = p_competition;
    return jsonb_build_object('status', 'incomplete');
  end if;
  insert into public.scoreboard_scores(competition_id, scope, user_id, points, attained_at, attained_seq)
    select p_competition, s.scope, s.user_id, s.points, s.attained_at, s.attained_seq
    from public.scoreboard_live_scores(p_competition) s;
  update public.scoreboard_rounds
    set state = 'projected', projection_revision = projection_revision + 1, projected_at = now()
    where competition_id = p_competition returning * into r;
  if c.status = 'released' then perform public.scoreboard_publish_results(p_competition); end if;
  return jsonb_build_object('status', 'projected', 'revision', r.projection_revision);
end;
$$;

-- The set published in one scope: qualified, agreed, switched on and not removed before release.
create function public.scoreboard_published(p_competition uuid, p_scope text, p_local boolean)
returns table(user_id uuid, points integer, attained_at timestamptz, attained_seq bigint, rank integer)
language sql stable set search_path = '' as $$
  select s.user_id, s.points, s.attained_at, s.attained_seq,
         row_number() over (order by s.points desc, s.attained_at, s.attained_seq)::integer
  from public.scoreboard_scores s
  join public.scoreboard_visibility v on v.user_id = s.user_id and (case when p_local then v.local else v.national end)
  where s.competition_id = p_competition and s.scope = p_scope and s.points >= 10
    and not exists (select 1 from public.competition_disqualifications d where d.competition_id = p_competition
                    and d.kind = 'user' and d.user_id = s.user_id and not d.after_release);
$$;

create function public.scoreboard_publish_results(p_competition uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.scoreboard_rounds%rowtype; sc record; v_n integer;
begin
  select * into r from public.scoreboard_rounds where competition_id = p_competition for update;
  if not found or r.state <> 'projected' or r.results_at is not null then return; end if;
  for sc in select distinct s.scope from public.scoreboard_scores s where s.competition_id = p_competition loop
    select count(*) into v_n from public.scoreboard_published(p_competition, sc.scope, sc.scope <> r.country);
    insert into public.scoreboard_results(competition_id, scope, user_id, points, rank, place, published)
      select p_competition, sc.scope, s.user_id, s.points,
             case when v_n >= 5 then p.rank end,
             case when v_n >= 5 and s.points >= 10 then coalesce(p.rank, 1 + (
               select count(*) from public.scoreboard_published(p_competition, sc.scope, sc.scope <> r.country) q
               where q.points > s.points
                  or (q.points = s.points and (q.attained_at, q.attained_seq) < (s.attained_at, s.attained_seq)))::integer) end,
             p.user_id is not null
      from public.scoreboard_scores s
      left join public.scoreboard_published(p_competition, sc.scope, sc.scope <> r.country) p on p.user_id = s.user_id
      where s.competition_id = p_competition and s.scope = sc.scope
        and not exists (select 1 from public.competition_disqualifications d where d.competition_id = p_competition
                        and d.kind = 'user' and d.user_id = s.user_id and not d.after_release)
      on conflict do nothing;
  end loop;
  update public.scoreboard_rounds set results_at = now() where competition_id = p_competition;
end;
$$;

-- The existing lifecycle drives the projection: freezing projects it and releasing writes the results, in the same
-- transaction and under the same territory lock. Unregistered rounds are untouched.
create function public.scoreboard_on_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.scoreboard_rounds where competition_id = new.id) then return null; end if;
  if new.status = 'final' then perform public.scoreboard_project(new.id);
  elsif new.status = 'released' then
    perform public.scoreboard_project(new.id);
    perform public.scoreboard_publish_results(new.id);
  end if;
  return null;
end;
$$;
create trigger competitions_scoreboard after update of status on public.competitions
  for each row when (old.status is distinct from new.status) execute function public.scoreboard_on_status();

-- Service: registration and classification ---------------------------------------------------------------------------
create function public.scoreboard_register_round(p_competition uuid, p_boundary text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.competitions%rowtype; b public.boundary_releases%rowtype; v_test boolean; r public.scoreboard_rounds%rowtype;
begin
  v_test := exists (select 1 from public.competition_settings where key = 'test_controls' and value = 'on');
  select * into c from public.competitions where id = p_competition for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  select * into b from public.boundary_releases where version = p_boundary;
  if not found or b.sealed_at is null then return jsonb_build_object('status', 'boundary_not_sealed'); end if;
  select * into r from public.scoreboard_rounds where competition_id = p_competition;
  if found then
    return jsonb_build_object('status', case when r.boundary_version = p_boundary then 'registered' else 'already_registered' end);
  end if;
  if c.status <> 'scheduled' then return jsonb_build_object('status', 'not_scheduled'); end if;
  if not v_test then
    if b.fixture then return jsonb_build_object('status', 'fixture_boundary'); end if;
    if c.starts_at <= now() then return jsonb_build_object('status', 'started'); end if;
    if c.starts_at <> date_trunc('week', c.starts_at at time zone 'UTC') at time zone 'UTC'
       or c.ends_at - c.starts_at <> interval '14 days' then
      return jsonb_build_object('status', 'invalid_calendar');
    end if;
  end if;
  insert into public.scoreboard_rounds(competition_id, boundary_version, country) values (p_competition, b.version, b.country);
  return jsonb_build_object('status', 'registered');
end;
$$;

create function public.account_class_set(p_user uuid, p_class text, p_note text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if p_class not in ('player', 'reviewer', 'simulated', 'staff', 'test') then return jsonb_build_object('status', 'invalid'); end if;
  insert into public.account_classes(user_id, class, note) values (p_user, p_class, p_note)
    on conflict (user_id) do update set class = excluded.class, note = excluded.note, recorded_at = now();
  return jsonb_build_object('status', 'ok', 'class', p_class);
end;
$$;

-- Player API ---------------------------------------------------------------------------------------------------------
create function public.scoreboard_settings_json(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'agreement', 'scoreboard-disclosure-v1',
    'agreed', v.user_id is not null, 'local', coalesce(v.local, false), 'national', coalesce(v.national, false),
    'revision', coalesce(v.revision, 0),
    'country', s.country,
    'municipality', (select h.code from public.scoreboard_homes h where h.user_id = p_user and h.country = s.country),
    'municipalityLabel', (select m.label from public.scoreboard_homes h
      join public.municipalities m on m.code = h.code and m.version = (public.boundary_latest(s.country)).version
      where h.user_id = p_user and h.country = s.country),
    'homes', coalesce((select jsonb_object_agg(h.country, h.code) from public.scoreboard_homes h where h.user_id = p_user), '{}'::jsonb),
    'supported', coalesce((select jsonb_agg(distinct b.country) from public.boundary_releases b where public.boundary_usable(b)), '[]'::jsonb))
  from (select p_user as id) u
  left join public.scoreboard_visibility v on v.user_id = u.id
  left join public.scoreboard_selection s on s.user_id = u.id;
$$;

create function public.scoreboard_settings() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  return jsonb_build_object('status', 'ok') || public.scoreboard_settings_json(public.social_user());
end;
$$;

-- The one informed agreement. Retrying returns the existing choices unchanged.
create function public.scoreboard_agree(p_agreement text, p_local boolean default true, p_national boolean default true)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user();
begin
  if p_agreement is distinct from 'scoreboard-disclosure-v1' then
    return jsonb_build_object('status', 'outdated') || public.scoreboard_settings_json(v_user);
  end if;
  insert into public.scoreboard_visibility(user_id, agreement, local, national)
    values (v_user, p_agreement, coalesce(p_local, true), coalesce(p_national, true))
    on conflict (user_id) do nothing;
  if found then perform nextval('public.scoreboard_epoch'); end if;
  return jsonb_build_object('status', 'ok') || public.scoreboard_settings_json(v_user);
end;
$$;

-- Settings switches. A request that matches the current choices is confirmed whatever its revision (safe replay); any
-- other change needs the current revision, so an older request can never overwrite a newer choice.
create function public.scoreboard_visibility_set(p_local boolean, p_national boolean, p_revision integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); v public.scoreboard_visibility%rowtype;
begin
  if p_local is null or p_national is null then return jsonb_build_object('status', 'invalid'); end if;
  select * into v from public.scoreboard_visibility where user_id = v_user for update;
  if not found then return jsonb_build_object('status', 'agreement_required') || public.scoreboard_settings_json(v_user); end if;
  if v.local = p_local and v.national = p_national then
    return jsonb_build_object('status', 'ok') || public.scoreboard_settings_json(v_user);
  end if;
  if p_revision is distinct from v.revision then
    return jsonb_build_object('status', 'stale') || public.scoreboard_settings_json(v_user);
  end if;
  update public.scoreboard_visibility set local = p_local, national = p_national, revision = revision + 1, updated_at = now()
    where user_id = v_user;
  perform nextval('public.scoreboard_epoch');
  return jsonb_build_object('status', 'ok') || public.scoreboard_settings_json(v_user);
end;
$$;

-- Country, then municipality. Never assigns captures. Unsupported countries keep the existing selection.
create function public.scoreboard_select(p_country text, p_code text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.social_user(); b public.boundary_releases%rowtype;
begin
  b := public.boundary_latest(p_country);
  if b.version is null then return jsonb_build_object('status', 'unsupported') || public.scoreboard_settings_json(v_user); end if;
  if p_code is not null and not exists (select 1 from public.municipalities m where m.version = b.version and m.code = p_code) then
    return jsonb_build_object('status', 'invalid') || public.scoreboard_settings_json(v_user);
  end if;
  insert into public.scoreboard_selection(user_id, country) values (v_user, p_country)
    on conflict (user_id) do update set country = excluded.country, updated_at = now();
  if p_code is not null then
    insert into public.scoreboard_homes(user_id, country, code) values (v_user, p_country, p_code)
      on conflict (user_id, country) do update set code = excluded.code;
  end if;
  return jsonb_build_object('status', 'ok') || public.scoreboard_settings_json(v_user);
end;
$$;

-- Paged municipality list for browsing (code and label only). Needs no location.
create function public.scoreboard_regions(p_country text, p_query text default '', p_after text default '', p_limit integer default 50)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare b public.boundary_releases%rowtype; v_rows jsonb; v_q text := lower(left(coalesce(p_query, ''), 40));
begin
  perform public.social_user();
  if p_limit is null or p_limit < 1 or p_limit > 100 then return jsonb_build_object('status', 'invalid'); end if;
  b := public.boundary_latest(p_country);
  if b.version is null then return jsonb_build_object('status', 'unsupported'); end if;
  select coalesce(jsonb_agg(jsonb_build_object('code', x.code, 'label', x.label) order by x.label, x.code), '[]'::jsonb) into v_rows
  from (select m.code, m.label from public.municipalities m
        where m.version = b.version and (v_q = '' or position(v_q in lower(m.label)) > 0)
          and (m.label, m.code) > (split_part(coalesce(p_after, ''), '|', 1), split_part(coalesce(p_after, ''), '|', 2))
        order by m.label, m.code limit p_limit) x;
  return jsonb_build_object('status', 'ok', 'country', b.country, 'boundaryVersion', b.version, 'attribution', b.attribution,
    'regions', v_rows,
    'next', case when jsonb_array_length(v_rows) = p_limit then (v_rows -> -1 ->> 'label') || '|' || (v_rows -> -1 ->> 'code') end);
end;
$$;

create function public.scoreboard_cursor_sig(p_user uuid, p_competition uuid, p_scope text, p_offset integer, p_revision integer)
returns text language sql stable security definer set search_path = '' as $$
  select encode(extensions.hmac(convert_to(
    concat_ws('|', p_user, p_competition, p_scope, p_offset, p_revision,
      (select last_value from public.scoreboard_epoch),
      (select count(*) from public.competition_disqualifications d where d.competition_id = p_competition)), 'UTF8'),
    (select secret from public.scoreboard_secret), 'sha256'::text), 'hex');
$$;

-- Standings for one round and scope (country code or municipality code). Default round: the newest active or in-review
-- registered round. Default scope: the remembered municipality for the round's country, else the country.
create function public.scoreboard_view(p_competition uuid default null, p_scope text default null, p_cursor text default null,
  p_limit integer default 25) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.social_user();
  r public.scoreboard_rounds%rowtype;
  c public.competitions%rowtype;
  b public.boundary_releases%rowtype;
  v_scope text; v_local boolean; v_label text; v_offset integer := 0; v_n integer; v_suppressed boolean;
  v_own record; v_pub record; v_ahead record; v_rows jsonb := '[]'::jsonb; v_podium jsonb := '[]'::jsonb;
  v_rank integer; v_place integer; v_gap integer; v_points integer := 0; v_head jsonb; v_res public.scoreboard_results%rowtype;
begin
  if p_limit is null or p_limit < 1 or p_limit > 25 then return jsonb_build_object('status', 'invalid'); end if;
  if p_competition is null then
    select s.* into r from public.scoreboard_rounds s join public.competitions k on k.id = s.competition_id
      where k.status in ('active', 'final') order by k.starts_at desc, k.id limit 1;
  else
    select * into r from public.scoreboard_rounds where competition_id = p_competition;
  end if;
  if r.competition_id is null then
    return jsonb_build_object('status', 'no_round', 'serverNow', public.competition_ms(clock_timestamp()));
  end if;
  select * into c from public.competitions where id = r.competition_id;
  select * into b from public.boundary_releases where version = r.boundary_version;
  v_scope := coalesce(p_scope,
    (select h.code from public.scoreboard_homes h where h.user_id = v_user and h.country = r.country), r.country);
  v_local := v_scope <> r.country;
  if v_local then
    select m.label into v_label from public.municipalities m where m.version = r.boundary_version and m.code = v_scope;
    if v_label is null then return jsonb_build_object('status', 'invalid'); end if;
  end if;
  v_head := jsonb_build_object('serverNow', public.competition_ms(clock_timestamp()),
    'competition', public.competition_round_json(c),
    'phase', case c.status when 'active' then 'active' when 'final' then 'review' else c.status end,
    'scope', jsonb_build_object('country', r.country, 'code', case when v_local then v_scope end, 'label', v_label, 'local', v_local),
    'boundaryVersion', r.boundary_version, 'rulesVersion', r.rules_version, 'attribution', b.attribution,
    'projectionRevision', r.projection_revision, 'provisional', c.status in ('scheduled', 'active'));
  if c.status in ('scheduled', 'cancelled') then return jsonb_build_object('status', c.status) || v_head; end if;

  if c.status = 'released' then
    if r.state <> 'projected' then return jsonb_build_object('status', 'unavailable') || v_head; end if;
    select * into v_res from public.scoreboard_results where competition_id = r.competition_id and scope = v_scope and user_id = v_user;
    return jsonb_build_object('status', 'ok') || v_head || jsonb_build_object('suppressed', true, 'podium', '[]'::jsonb,
      'rows', '[]'::jsonb, 'next', null, 'own', jsonb_build_object('name', public.social_name(v_user), 'look', public.social_look(v_user), 'points', coalesce(v_res.points, 0),
      'qualified', coalesce(v_res.points, 0) >= 10, 'neededCells', greatest(0, 10 - coalesce(v_res.points, 0)),
      'published', coalesce(v_res.published, false), 'rank', v_res.rank,
      'place', case when v_res.rank is null then v_res.place end, 'private', v_res.rank is null and v_res.place is not null,
      'gap', null));
  end if;

  -- Active rounds read live evidence; rounds in review read the frozen projection. Both rank the same way.
  if c.status = 'active' then
    if public.scoreboard_unmapped(r.competition_id) > 0 then return jsonb_build_object('status', 'unavailable') || v_head; end if;
  elsif r.state <> 'projected' then
    return jsonb_build_object('status', 'unavailable') || v_head;
  end if;
  create temporary table if not exists pg_temp.sb_scores (user_id uuid, points integer, attained_at timestamptz, attained_seq bigint) on commit drop;
  truncate pg_temp.sb_scores;
  if c.status = 'active' then
    insert into pg_temp.sb_scores select s.user_id, s.points, s.attained_at, s.attained_seq
      from public.scoreboard_live_scores(r.competition_id) s where s.scope = v_scope;
  else
    insert into pg_temp.sb_scores select s.user_id, s.points, s.attained_at, s.attained_seq
      from public.scoreboard_scores s where s.competition_id = r.competition_id and s.scope = v_scope
        and not exists (select 1 from public.competition_disqualifications d where d.competition_id = r.competition_id
                        and d.kind = 'user' and d.user_id = s.user_id and not d.after_release);
  end if;
  create temporary table if not exists pg_temp.sb_pub (user_id uuid, points integer, attained_at timestamptz, attained_seq bigint, rank integer) on commit drop;
  truncate pg_temp.sb_pub;
  insert into pg_temp.sb_pub
    select s.user_id, s.points, s.attained_at, s.attained_seq,
           row_number() over (order by s.points desc, s.attained_at, s.attained_seq)::integer
    from pg_temp.sb_scores s
    join public.scoreboard_visibility v on v.user_id = s.user_id and (case when v_local then v.local else v.national end)
    where s.points >= 10;
  select count(*) into v_n from pg_temp.sb_pub;
  v_suppressed := v_n < 5;
  select * into v_own from pg_temp.sb_scores where user_id = v_user;
  v_points := coalesce(v_own.points, 0);

  if p_cursor is not null then
    if p_cursor !~ '^[0-9]{1,6}\.[0-9a-f]{64}$' then return jsonb_build_object('status', 'invalid'); end if;
    v_offset := split_part(p_cursor, '.', 1)::integer;
    if split_part(p_cursor, '.', 2) <> public.scoreboard_cursor_sig(v_user, r.competition_id, v_scope, v_offset, r.projection_revision) then
      return jsonb_build_object('status', 'stale') || v_head;
    end if;
  end if;

  if not v_suppressed then
    select rank into v_rank from pg_temp.sb_pub where user_id = v_user;
    if v_rank is null and v_points >= 10 then
      select count(*) + 1 into v_place from pg_temp.sb_pub p
        where p.points > v_points or (p.points = v_points and (p.attained_at, p.attained_seq) < (v_own.attained_at, v_own.attained_seq));
    end if;
    if coalesce(v_rank, v_place) > 1 then
      select * into v_ahead from pg_temp.sb_pub where rank = coalesce(v_rank, v_place) - 1;
      v_gap := v_ahead.points - v_points + 1;
    end if;
    select coalesce(jsonb_agg(public.scoreboard_row(p.rank, p.user_id, p.points, v_user) order by p.rank), '[]'::jsonb) into v_podium
      from pg_temp.sb_pub p where p.rank <= 3;
    select coalesce(jsonb_agg(public.scoreboard_row(p.rank, p.user_id, p.points, v_user) order by p.rank), '[]'::jsonb) into v_rows
      from (select * from pg_temp.sb_pub order by rank offset v_offset limit p_limit) p;
  end if;
  return jsonb_build_object('status', 'ok') || v_head || jsonb_build_object(
    'suppressed', v_suppressed, 'total', case when v_suppressed then null else v_n end,
    'podium', v_podium, 'rows', v_rows,
    'next', case when not v_suppressed and v_offset + p_limit < v_n then (v_offset + p_limit)::text || '.'
      || public.scoreboard_cursor_sig(v_user, r.competition_id, v_scope, v_offset + p_limit, r.projection_revision) end,
    'own', jsonb_build_object('name', public.social_name(v_user), 'look', public.social_look(v_user), 'points', v_points, 'qualified', v_points >= 10, 'neededCells', greatest(0, 10 - v_points),
      'published', v_rank is not null, 'rank', v_rank, 'place', v_place, 'private', v_place is not null, 'gap', v_gap));
end;
$$;

-- One published entry: no cells, ids, times or regions. A block in either direction keeps the row but drops the profile.
create function public.scoreboard_row(p_rank integer, p_user uuid, p_points integer, p_viewer uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('rank', p_rank, 'name', public.social_name(p_user), 'look', public.social_look(p_user),
    'points', p_points, 'mine', p_user = p_viewer,
    'profile', p_user <> p_viewer and not public.social_blocked(p_viewer, p_user));
$$;

revoke all on function public.territory_renewal_from_update(), public.boundary_sealed_guard(),
  public.boundary_usable(public.boundary_releases), public.boundary_latest(text),
  public.scoreboard_first_claims(uuid), public.scoreboard_live_scores(uuid), public.scoreboard_unmapped(uuid),
  public.scoreboard_project(uuid), public.scoreboard_published(uuid, text, boolean), public.scoreboard_publish_results(uuid),
  public.scoreboard_on_status(), public.scoreboard_register_round(uuid, text), public.account_class_set(uuid, text, text),
  public.scoreboard_settings_json(uuid), public.scoreboard_cursor_sig(uuid, uuid, text, integer, integer),
  public.scoreboard_row(integer, uuid, integer, uuid),
  public.scoreboard_settings(), public.scoreboard_agree(text, boolean, boolean),
  public.scoreboard_visibility_set(boolean, boolean, integer), public.scoreboard_select(text, text),
  public.scoreboard_regions(text, text, text, integer), public.scoreboard_view(uuid, text, text, integer)
  from public, anon, authenticated, service_role;
grant execute on function public.scoreboard_project(uuid), public.scoreboard_register_round(uuid, text),
  public.account_class_set(uuid, text, text) to service_role;
grant execute on function public.scoreboard_settings(), public.scoreboard_agree(text, boolean, boolean),
  public.scoreboard_visibility_set(boolean, boolean, integer), public.scoreboard_select(text, text),
  public.scoreboard_regions(text, text, text, integer), public.scoreboard_view(uuid, text, text, integer) to authenticated;
