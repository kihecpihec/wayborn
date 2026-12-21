-- SCOREBOARD-18. A preference row enables the existing board reads and
-- revision-checked Settings writes. A default is not a disclosure acceptance.
alter table public.scoreboard_visibility alter column agreed_at drop not null;

create function public.initialize_standings_visibility() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.scoreboard_visibility(user_id, agreement, agreed_at)
  values (new.id, 'default-visible-v1', null)
  on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke all on function public.initialize_standings_visibility() from public, anon, authenticated;

create trigger initialize_standings_visibility after insert on auth.users
for each row execute function public.initialize_standings_visibility();

insert into public.scoreboard_visibility(user_id, agreement, agreed_at)
select id, 'default-visible-v1', null from auth.users
on conflict (user_id) do nothing;

-- Invalidate pages assembled before the published set changed.
select nextval('public.scoreboard_epoch');
