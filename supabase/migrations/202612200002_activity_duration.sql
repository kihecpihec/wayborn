-- D25. Store one derived duration, so feed reads never scan private tracks.
-- Existing commitments keep their original result JSON and reward ledger.
alter table public.expeditions add column active_ms bigint check (active_ms >= 0);

-- Pre-upgrade checkpoints lack the active counter. Sum only adjacent samples
-- in one recorded segment, respecting the v1 gap for that mode across chunks.
create function public.expedition_active_ms(p_user uuid, p_id uuid, p_mode text)
returns bigint language sql stable set search_path = '' as $$
  with fixes as (
    select (s.value ->> 1)::integer as segment, (s.value ->> 5)::bigint as at_ms,
           c.chunk_index, s.n
    from public.expedition_chunks c
    cross join lateral jsonb_array_elements(c.samples) with ordinality s(value, n)
    where c.user_id = p_user and c.expedition_id = p_id
  ), spans as (
    select segment = lag(segment) over w as same_segment,
           at_ms - lag(at_ms) over w as gap
    from fixes window w as (order by chunk_index, n)
  )
  select sum(case when same_segment and gap between 1 and
      (case p_mode when 'cycle' then 10000 else 15000 end) then gap else 0 end)::bigint
  from spans;
$$;
revoke all on function public.expedition_active_ms(uuid,uuid,text) from public, anon, authenticated;

update public.expeditions e set active_ms = public.expedition_active_ms(e.user_id, e.id, e.mode)
where exists (select from public.expedition_chunks c where c.user_id = e.user_id and c.expedition_id = e.id);

create function public.record_active_duration() returns trigger
language plpgsql set search_path = '' as $$
begin
  select (c.evaluator_state ->> 'activeMs')::bigint into new.active_ms
  from public.expedition_chunks c where c.user_id = new.user_id and c.expedition_id = new.id
  order by c.chunk_index desc limit 1;
  if new.active_ms is null then
    new.active_ms := public.expedition_active_ms(new.user_id, new.id, new.mode);
  end if;
  return new;
end $$;
revoke all on function public.record_active_duration() from public, anon, authenticated;
create trigger record_active_duration before insert on public.expeditions
  for each row execute function public.record_active_duration();

create or replace function public.social_card(p_author uuid, p_expedition uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', s.expedition_id, 'author', pr.display_name, 'look', public.social_look(s.user_id),
    'mode', e.mode, 'areaM2', case when c.cells is not null and cardinality(c.cells) > 0 then cardinality(c.cells) * 2150 end,
    'minutes', greatest(1, round(coalesce(e.active_ms, e.finished_at - e.started_at) / 60000.0)::integer),
    'distanceM', (round(coalesce((e.result ->> 'distanceM')::numeric, 0) / 100) * 100)::integer,
    'newCells', coalesce((e.result ->> 'newCellCount')::integer, 0),
    'sharedAt', public.social_ms(s.shared_at), 'silhouette', s.silhouette)
  from public.capture_shares s
  left join public.captures c on c.user_id = s.user_id and c.expedition_id = s.expedition_id
  join public.expeditions e on e.user_id = s.user_id and e.id = s.expedition_id
  join public.profiles pr on pr.id = s.user_id
  where s.user_id = p_author and s.expedition_id = p_expedition and s.audience = 'friends' and pr.display_name is not null;
$$;
