-- Free pet captures count towards rank (PET_CAPTURE, change 0049, D31 of 22 December 2026).
-- They score in Frontier's local and national standings, qualification, the player and guild leagues and guild rounds.
-- They never score on the Walk, Run and Cycle boards, where a later loop still earns the place, and they still pay no
-- XP, Coins, goal, mastery or achievement. Origins are named one by one, so a paid capture (PET_USES) can't slip in.
-- Before applying: deploy the `pets` function that attributes places to municipalities, and attribute the places pets
-- already took. An unattributed place makes the running round unavailable.

create function public.scoreboard_claims(p_competition uuid, p_pets boolean)
returns table(user_id uuid, cell text, mode text, at timestamptz, seq bigint, code text, outside boolean, mapped boolean)
language sql stable set search_path = '' as $$
  with c as (
    select k.season_id, k.starts_at, k.ends_at, r.boundary_version
    from public.competitions k join public.scoreboard_rounds r on r.competition_id = k.id where k.id = p_competition
  ),
  ev as (
    select t.to_owner as user_id, t.cell, t.mode, t.at, t.id as seq from c join public.capture_transfers t
      on t.season_id = c.season_id and t.at >= c.starts_at and t.at < c.ends_at
      and (t.origin = 'adventure' or (p_pets and t.origin = 'pet'))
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
revoke all on function public.scoreboard_claims(uuid, boolean) from public, anon, authenticated, service_role;

create or replace function public.scoreboard_first_claims(p_competition uuid)
returns table(user_id uuid, cell text, mode text, at timestamptz, seq bigint, code text, outside boolean, mapped boolean)
language sql stable set search_path = '' as $$
  select * from public.scoreboard_claims(p_competition, true);
$$;

-- The combined totals take every claim. The activity boards take the first claim made by moving.
create or replace function public.scoreboard_live_scores(p_competition uuid)
returns table(scope text, user_id uuid, points integer, attained_at timestamptz, attained_seq bigint)
language sql stable set search_path = '' as $$
  with f as (
    select '' as board, a.* from public.scoreboard_claims(p_competition, true) a where a.mapped and not a.outside
    union all
    select ':' || m.mode, m.* from public.scoreboard_claims(p_competition, false) m where m.mapped and not m.outside
  ),
  scoped as (
    select (select r.country from public.scoreboard_rounds r where r.competition_id = p_competition) as area, f.* from f
    union all
    select f.code, f.* from f
  )
  select s.area || s.board, s.user_id, count(*)::integer, max(s.at), (array_agg(s.seq order by s.at desc, s.seq desc))[1]
  from scoped s group by s.area || s.board, s.user_id;
$$;

-- Guild rounds count every transfer. The older boards per activity keep counting adventures, and there a loop around
-- the player's own pet ground is still that place's claim.
create or replace function public.competition_claims(p_competition uuid, p_track text)
returns table(guild_id uuid, user_id uuid, cell text, mode text, at timestamptz)
language sql stable set search_path = '' as $$
  with c as (select * from public.competitions where id = p_competition),
  t as (
    select t.id, t.cell, t.from_owner, t.to_owner, t.mode, t.at, t.origin from c join public.capture_transfers t
      on t.season_id = c.season_id and t.at >= c.starts_at and t.at < c.ends_at and t.origin in ('adventure', 'pet')
    union all
    select w.id, w.cell, null::uuid, w.owner_id, w.mode, w.at, 'after_pet' from c join public.capture_renewals w
      on w.season_id = c.season_id and w.at >= c.starts_at and w.at < c.ends_at and w.after_pet
  )
  select * from (
    select distinct on (r.guild_id, t.cell) r.guild_id, t.to_owner, t.cell, t.mode, t.at
    from t join public.competition_roster_members r on r.competition_id = p_competition and r.user_id = t.to_owner
    where p_track = 'member' and t.origin <> 'after_pet'
      and not exists (select 1 from public.competition_roster_members f
                      where f.competition_id = p_competition and f.user_id = t.from_owner and f.guild_id = r.guild_id)
    order by r.guild_id, t.cell, t.at, t.id) g
  union all
  select * from (
    select distinct on (t.to_owner, t.cell) null::uuid, t.to_owner, t.cell, t.mode, t.at
    from t where p_track = 'individual' and t.origin <> 'pet'
    order by t.to_owner, t.cell, t.at, t.id) i;
$$;

-- Ground held with a pet's help breaks ties like any other. Patched in place, as in 202612290001.
do $$
declare v_def text := pg_get_functiondef('public.competition_live_scores(uuid)'::regprocedure);
  c_old constant text := 'where x.owner_id = r.user_id and x.origin = ''adventure'')';
begin
  if (length(v_def) - length(replace(v_def, c_old, ''))) / length(c_old) <> 1 then
    raise exception 'pet ranking: competition_live_scores does not contain the expected text exactly once';
  end if;
  execute replace(v_def, c_old, 'where x.owner_id = r.user_id)');
end $$;
