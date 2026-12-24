-- SCOREBOARD (change 0054): ten cells in a scope are the only condition for a place. Everyone who is qualified and
-- visible is on the board from the first player on, and every signed-in player sees them, qualified or not.
-- Replaces the five-published-qualifiers minimum for local, national and activity boards. Visibility choices,
-- eligibility, exclusions, ordering and paging stay. Results that were already released are not rewritten.
-- 'suppressed' stays in the answer for installed apps: false on a board, true on a released round (own result only).

create or replace function public.scoreboard_publish_results(p_competition uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.scoreboard_rounds%rowtype; sc record;
begin
  select * into r from public.scoreboard_rounds where competition_id = p_competition for update;
  if not found or r.state <> 'projected' or r.results_at is not null then return; end if;
  for sc in select distinct s.scope from public.scoreboard_scores s where s.competition_id = p_competition loop
    insert into public.scoreboard_results(competition_id, scope, user_id, points, rank, place, published)
      select p_competition, sc.scope, s.user_id, s.points,
             p.rank,
             case when s.points >= 10 then coalesce(p.rank, 1 + (
               select count(*) from public.scoreboard_published(p_competition, sc.scope, split_part(sc.scope, ':', 1) <> r.country) q
               where q.points > s.points
                  or (q.points = s.points and (q.attained_at, q.attained_seq) < (s.attained_at, s.attained_seq)))::integer) end,
             p.user_id is not null
      from public.scoreboard_scores s
      left join public.scoreboard_published(p_competition, sc.scope, split_part(sc.scope, ':', 1) <> r.country) p on p.user_id = s.user_id
      where s.competition_id = p_competition and s.scope = sc.scope
        and not exists (select 1 from public.competition_disqualifications d where d.competition_id = p_competition
                        and d.kind = 'user' and d.user_id = s.user_id and not d.after_release)
      on conflict do nothing;
  end loop;
  update public.scoreboard_rounds set results_at = now() where competition_id = p_competition;
end;
$$;

create or replace function public.scoreboard_view(p_competition uuid default null, p_scope text default null, p_cursor text default null,
  p_limit integer default 25, p_mode text default 'all') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.social_user();
  r public.scoreboard_rounds%rowtype;
  c public.competitions%rowtype;
  b public.boundary_releases%rowtype;
  v_scope text; v_local boolean; v_label text; v_offset integer := 0; v_n integer;
  v_own record; v_pub record; v_ahead record; v_rows jsonb := '[]'::jsonb; v_podium jsonb := '[]'::jsonb;
  v_rank integer; v_place integer; v_gap integer; v_points integer := 0; v_head jsonb; v_res public.scoreboard_results%rowtype;
begin
  if p_mode is null or p_mode not in ('all','walk','run','cycle') or p_limit is null or p_limit < 1 or p_limit > 25 then return jsonb_build_object('status', 'invalid'); end if;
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
    'competition', public.competition_round_json(c) || jsonb_build_object('round',r.season_round,'rounds',8),
    'mode', p_mode,
    'phase', case c.status when 'active' then 'active' when 'final' then 'review' else c.status end,
    'scope', jsonb_build_object('country', r.country, 'code', case when v_local then v_scope end, 'label', v_label, 'local', v_local),
    'boundaryVersion', r.boundary_version, 'rulesVersion', r.rules_version, 'attribution', b.attribution,
    'projectionRevision', r.projection_revision, 'provisional', c.status in ('scheduled', 'active'));
  if c.status in ('scheduled', 'cancelled') then return jsonb_build_object('status', c.status) || v_head; end if;

  if p_mode <> 'all' then v_scope := v_scope || ':' || p_mode; end if;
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
  select * into v_own from pg_temp.sb_scores where user_id = v_user;
  v_points := coalesce(v_own.points, 0);

  if p_cursor is not null then
    if p_cursor !~ '^[0-9]{1,6}\.[0-9a-f]{64}$' then return jsonb_build_object('status', 'invalid'); end if;
    v_offset := split_part(p_cursor, '.', 1)::integer;
    if split_part(p_cursor, '.', 2) <> public.scoreboard_cursor_sig(v_user, r.competition_id, v_scope, v_offset, r.projection_revision) then
      return jsonb_build_object('status', 'stale') || v_head;
    end if;
  end if;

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
  return jsonb_build_object('status', 'ok') || v_head || jsonb_build_object(
    'suppressed', false, 'total', v_n,
    'podium', v_podium, 'rows', v_rows,
    'next', case when v_offset + p_limit < v_n then (v_offset + p_limit)::text || '.'
      || public.scoreboard_cursor_sig(v_user, r.competition_id, v_scope, v_offset + p_limit, r.projection_revision) end,
    'own', jsonb_build_object('name', public.social_name(v_user), 'look', public.social_look(v_user), 'points', v_points, 'qualified', v_points >= 10, 'neededCells', greatest(0, 10 - v_points),
      'published', v_rank is not null, 'rank', v_rank, 'place', v_place, 'private', v_place is not null, 'gap', v_gap));
end;
$$;
