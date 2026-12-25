-- Your season as eight stones (design/places/frontier/giant 8, approved by Ismar on 25 December 2026, SCOREBOARD-34).
--
-- The signed-in player's own places in the finished rounds of the running season, for the four places on Frontier, and
-- the coins each round paid them. It only reads what release and settlement already stored: no score is computed, nothing
-- is written, and no other player or guild is named. A place kept private is returned to its owner alone, as
-- `scoreboard_view` does. A guild's place belongs to those who were on its roster in that round.
-- `p_code`: the municipality whose places are wanted; without it the player's own.
-- Rollback: drop function public.frontier_season_places(text). Apps then show finished rounds with a check.
create function public.frontier_season_places(p_code text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := public.social_user();
  s public.seasons%rowtype;
  v_current integer;
  v_places jsonb;
begin
  select * into s from public.seasons where status = 'active';
  if not found then return jsonb_build_object('status', 'no_season'); end if;
  select r.season_round into v_current
    from public.competitions c join public.scoreboard_rounds r on r.competition_id = c.id
    where c.season_id = s.id and c.status in ('active', 'final') and r.season_round is not null
    order by c.starts_at desc, c.id limit 1;
  select coalesce(jsonb_agg(jsonb_build_object(
      'round', r.season_round,
      'local', (select coalesce(x.rank, x.place) from public.scoreboard_results x
        where x.competition_id = c.id and x.user_id = v_user
          and x.scope = coalesce(p_code, (select h.code from public.scoreboard_homes h where h.user_id = v_user and h.country = r.country))),
      'national', (select coalesce(x.rank, x.place) from public.scoreboard_results x
        where x.competition_id = c.id and x.user_id = v_user and x.scope = r.country),
      'league', (select l.place from public.league_seats l where l.competition_id = c.id and l.player = v_user),
      'guild', (select l.place from public.league_seats l join public.competition_roster_members m
        on m.competition_id = l.competition_id and m.guild_id = l.guild
        where l.competition_id = c.id and m.user_id = v_user),
      'coins', (select coalesce(sum(w.coins), 0) from public.competition_rewards w
        where w.competition_id = c.id and w.user_id = v_user)) order by r.season_round, c.starts_at), '[]'::jsonb)
    into v_places
    from public.competitions c join public.scoreboard_rounds r on r.competition_id = c.id
    where c.season_id = s.id and c.status = 'released' and r.season_round is not null;
  return jsonb_build_object('status', 'ok',
    'season', jsonb_build_object('id', s.id, 'name', s.name, 'kind', s.kind, 'number', s.number),
    'rounds', 8, 'current', v_current, 'places', v_places);
end;
$$;
revoke all on function public.frontier_season_places(text) from public, anon, authenticated;
grant execute on function public.frontier_season_places(text) to authenticated;
