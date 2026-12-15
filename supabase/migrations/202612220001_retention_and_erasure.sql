-- M9 retention and account erasure (D28, DELETE-01, DELETE-02).
--
-- 1. Raw GPS samples: committed chunks are deleted 90 days after the server received the adventure, by a daily
--    batched job. A flagged anti-abuse case may hold one adventure's samples for 30 more days, once, with a reason.
--    The ceilings are enforced by the database, so changing them needs a migration (and the retention policy text).
-- 2. Operational records: terminal push records after 30 days, resolved reports 12 months after resolution.
-- 3. Account erasure: one function that prepares the non-cascading parts and deletes the auth user, which cascades.
--
-- Nothing here deletes data by itself: the jobs run only when someone calls them (a hosted schedule is a separate,
-- approved operator step: supabase/operations/retention.sql). No coordinates or identifiers are written to the log.

create table public.retention_policy (
  key text primary key,
  days integer not null,
  max_days integer not null,
  note text not null,
  check (days between 1 and max_days)
);
insert into public.retention_policy (key, days, max_days, note) values
  ('raw_samples', 90, 90, 'D28: committed raw GPS samples, from the server receipt of the adventure'),
  ('abuse_hold_extra', 30, 30, 'D28: one additional hold for an explicitly flagged anti-abuse case'),
  ('resolved_reports', 365, 365, 'Moderation reports, from their resolution'),
  ('push_records', 30, 30, 'Terminal push outbox rows and push tickets'),
  ('backup_days', 30, 30, 'Backups, including our own logical dumps, are kept at most this long, so erased data leaves them within it'),
  ('erasure_tombstones', 35, 35, 'Opaque erasure records kept slightly longer than any backup so an erasure can be re-applied after a restore');
alter table public.retention_policy enable row level security;
revoke all on public.retention_policy from public, anon, authenticated;

-- One explicit anti-abuse hold per adventure. The purpose list is deliberately closed: gameplay features (parties,
-- settlements, anything in M10) must settle from derived records and may not extend raw retention without a policy change.
create table public.retention_holds (
  user_id uuid not null,
  expedition_id uuid not null,
  purpose text not null check (purpose = 'abuse_review'),
  reason text not null check (char_length(btrim(reason)) between 3 and 500),
  placed_by text not null check (char_length(btrim(placed_by)) between 1 and 80),
  placed_at timestamptz not null default now(),
  primary key (user_id, expedition_id),
  foreign key (user_id, expedition_id) references public.expeditions(user_id, id) on delete cascade
);
alter table public.retention_holds enable row level security;
revoke all on public.retention_holds from public, anon, authenticated;

create table public.retention_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  job text not null,
  counts jsonb not null
);
alter table public.retention_log enable row level security;
revoke all on public.retention_log from public, anon, authenticated;

-- A restore brings back accounts erased after the backup was taken. The tombstone is a hash of the account id, kept just
-- longer than a backup lives, so retention_reapply_erasures can erase them again. It names no one by itself.
create table public.erasure_tombstones (
  user_hash bytea primary key,
  erased_at timestamptz not null default now()
);
alter table public.erasure_tombstones enable row level security;
revoke all on public.erasure_tombstones from public, anon, authenticated;

create index expeditions_received on public.expeditions (received_at);

create function public.retention_days(p_key text) returns integer
language sql stable set search_path = '' as $$
  select days from public.retention_policy where key = p_key;
$$;
revoke all on function public.retention_days(text) from public, anon, authenticated;

-- Daily job. Deletes at most p_batch chunk rows per call, oldest adventures first; call again while "more" is true.
create function public.retention_purge_raw_samples(p_batch integer default 500, p_now timestamptz default now())
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_raw integer := public.retention_days('raw_samples');
  v_extra integer := public.retention_days('abuse_hold_extra');
  v_cut bigint := (extract(epoch from p_now - make_interval(days => v_raw)) * 1000)::bigint;
  v_cut_held bigint := (extract(epoch from p_now - make_interval(days => v_raw + v_extra)) * 1000)::bigint;
  v_deleted integer;
begin
  if not pg_try_advisory_xact_lock(hashtextextended('wayborn-retention-samples', 0)) then
    return jsonb_build_object('status', 'busy');
  end if;
  p_batch := least(greatest(coalesce(p_batch, 500), 1), 5000);
  with due as (
    select c.user_id, c.expedition_id, c.chunk_index
    from public.expeditions e
    join public.expedition_chunks c on c.user_id = e.user_id and c.expedition_id = e.id
    where e.received_at < v_cut
      and c.expires_at is null
      and (e.received_at < v_cut_held
           or not exists (select 1 from public.retention_holds h where h.user_id = e.user_id and h.expedition_id = e.id))
    order by e.received_at, c.user_id, c.expedition_id, c.chunk_index
    limit p_batch
    for update of c skip locked
  ), gone as (
    delete from public.expedition_chunks c using due d
    where c.user_id = d.user_id and c.expedition_id = d.expedition_id and c.chunk_index = d.chunk_index
    returning c.user_id, c.expedition_id
  )
  select count(*) into v_deleted from gone;
  -- A hold has no purpose once the samples are gone: drop its reason text too.
  delete from public.retention_holds h
    where not exists (select 1 from public.expedition_chunks c where c.user_id = h.user_id and c.expedition_id = h.expedition_id);
  insert into public.retention_log (job, counts) values ('raw_samples', jsonb_build_object('deleted_chunks', v_deleted));
  return jsonb_build_object('status', 'ok', 'deleted', v_deleted, 'more', v_deleted = p_batch);
end;
$$;

-- Place the one allowed hold. It cannot revive samples that are already due, and it cannot be extended or repeated.
create function public.retention_hold_place(p_user uuid, p_expedition uuid, p_reason text, p_by text, p_now timestamptz default now())
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_received bigint;
begin
  select received_at into v_received from public.expeditions where user_id = p_user and id = p_expedition for share;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if v_received < (extract(epoch from p_now - make_interval(days => public.retention_days('raw_samples'))) * 1000)::bigint then
    return jsonb_build_object('status', 'expired');
  end if;
  if char_length(btrim(coalesce(p_reason, ''))) < 3 or char_length(btrim(coalesce(p_by, ''))) < 1 then
    return jsonb_build_object('status', 'invalid');
  end if;
  insert into public.retention_holds (user_id, expedition_id, purpose, reason, placed_by, placed_at)
    values (p_user, p_expedition, 'abuse_review', left(btrim(p_reason), 500), left(btrim(p_by), 80), p_now)
    on conflict do nothing;
  if not found then return jsonb_build_object('status', 'already_held'); end if;
  insert into public.retention_log (job, counts) values ('hold_placed', jsonb_build_object('holds', 1));
  return jsonb_build_object('status', 'ok',
    'purgeAfter', to_timestamp(v_received / 1000.0) + make_interval(days => public.retention_days('raw_samples') + public.retention_days('abuse_hold_extra')));
end;
$$;

create function public.retention_hold_release(p_user uuid, p_expedition uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.retention_holds where user_id = p_user and expedition_id = p_expedition;
  return jsonb_build_object('status', case when found then 'ok' else 'not_held' end);
end;
$$;

-- Moderation reports keep the case, not the reporter, once the reporter's account is gone.
alter table public.reports alter column reporter drop not null;
alter table public.reports drop constraint reports_reporter_fkey,
  add constraint reports_reporter_fkey foreign key (reporter) references auth.users(id) on delete set null;

-- Operational records. Push outbox rows have no timestamp of their own: the age is that of the inbox event they carry.
create function public.retention_purge_operational(p_now timestamptz default now()) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_push interval := make_interval(days => public.retention_days('push_records'));
  v_reports interval := make_interval(days => public.retention_days('resolved_reports'));
  v_outbox integer; v_tickets integer; v_reports_n integer;
begin
  delete from public.push_outbox o using public.inbox_events e
    where e.id = o.event_id and o.status <> 'pending' and e.created_at < p_now - v_push;
  get diagnostics v_outbox = row_count;
  delete from public.push_tickets where created_at < p_now - v_push;
  get diagnostics v_tickets = row_count;
  delete from public.erasure_tombstones where erased_at < p_now - make_interval(days => public.retention_days('erasure_tombstones'));
  delete from public.reports where status in ('actioned', 'dismissed') and reviewed_at is not null and reviewed_at < p_now - v_reports;
  get diagnostics v_reports_n = row_count;
  insert into public.retention_log (job, counts)
    values ('operational', jsonb_build_object('push_outbox', v_outbox, 'push_tickets', v_tickets, 'reports', v_reports_n));
  return jsonb_build_object('status', 'ok', 'pushOutbox', v_outbox, 'pushTickets', v_tickets, 'reports', v_reports_n);
end;
$$;

-- Account erasure. Everything that references the account cascades from auth.users, except what must be handled
-- deliberately first: guild leadership, the membership trigger (which writes a row for the user it is deleting) and
-- push tickets, which carry a device token and no account reference.
create function public.erase_account_prepare(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_guild uuid; v_role text; v_heir uuid;
begin
  select guild_id, role into v_guild, v_role from public.guild_members where user_id = p_user;
  if v_guild is not null then
    perform 1 from public.guilds where id = v_guild for update;
    if v_role = 'leader' then
      select user_id into v_heir from public.guild_members where guild_id = v_guild and user_id <> p_user
        order by (role = 'officer') desc, joined_at, user_id limit 1;
      if v_heir is null then
        perform public.guild_disband_internal(v_guild, 'erased');
      else
        update public.guild_members set role = 'officer' where user_id = p_user;
        update public.guild_members set role = 'leader' where user_id = v_heir;
        update public.guild_membership_log set role = 'leader' where user_id = v_heir and left_at is null;
      end if;
    end if;
    perform set_config('wayborn.guild_exit', 'left', true);
    delete from public.guild_members where user_id = p_user;
  end if;
  delete from public.push_tickets t using public.push_tokens k where t.token = k.token and k.user_id = p_user;
  return jsonb_build_object('status', 'ok');
end;
$$;

-- The player's own request. The caller is the account; the confirmation word guards against an accidental call.
-- The client must also ask the player to confirm and, once Sign in with Apple exists, revoke the Apple token.
create function public.account_erase(p_confirm text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if p_confirm is distinct from 'delete my account' then return jsonb_build_object('status', 'confirmation_required'); end if;
  perform public.erase_account_prepare(v_user);
  insert into public.erasure_tombstones (user_hash) values (sha256(convert_to(v_user::text, 'UTF8'))) on conflict do nothing;
  delete from auth.users where id = v_user;
  insert into public.retention_log (job, counts) values ('account_erased', jsonb_build_object('accounts', 1));
  return jsonb_build_object('status', 'ok');
end;
$$;

-- After restoring any backup: erase again every account whose tombstone says it was erased since.
create function public.retention_reapply_erasures() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r record; v_n integer := 0;
begin
  for r in select u.id from auth.users u join public.erasure_tombstones t on t.user_hash = sha256(convert_to(u.id::text, 'UTF8')) loop
    perform public.erase_account_prepare(r.id);
    delete from auth.users where id = r.id;
    v_n := v_n + 1;
  end loop;
  insert into public.retention_log (job, counts) values ('erasures_reapplied', jsonb_build_object('accounts', v_n));
  return jsonb_build_object('status', 'ok', 'erased', v_n);
end;
$$;

revoke all on function public.retention_purge_raw_samples(integer, timestamptz), public.retention_hold_place(uuid, uuid, text, text, timestamptz),
  public.retention_hold_release(uuid, uuid), public.retention_purge_operational(timestamptz), public.erase_account_prepare(uuid), public.retention_reapply_erasures()
  from public, anon, authenticated;
grant execute on function public.retention_purge_raw_samples(integer, timestamptz), public.retention_hold_place(uuid, uuid, text, text, timestamptz),
  public.retention_hold_release(uuid, uuid), public.retention_purge_operational(timestamptz), public.erase_account_prepare(uuid), public.retention_reapply_erasures() to service_role;
revoke all on function public.account_erase(text) from public, anon;
grant execute on function public.account_erase(text) to authenticated;
