-- The player's flag: the color of the ground they captured, for everyone who sees it (approved by Ismar on 26 December 2026;
-- change 0071). And the guild's map, which shows the ground of every member, also where the viewer hasn't been.
--
-- A flag never touches ownership, XP or scores. Nobody has one until they choose: an app then draws the player's own ground
-- green and everyone else's red, as before. Older apps ignore `flag`.
-- Rollback: drop flag_save and guild_map_ground and set the two patched functions back. The column can stay.

alter table public.appearance add column flag text
  constraint appearance_flag_check check (flag in ('green', 'turquoise', 'gold', 'pink', 'purple', 'white'));

-- In place, as in 202612290001: each text must match exactly once or the migration stops without changing anything.
create or replace function pg_temp.patch(p_name text, p_old text, p_new text) returns void
language plpgsql as $$
declare v_oid oid; v_def text;
begin
  select p.oid into strict v_oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_name;
  v_def := pg_get_functiondef(v_oid);
  if (length(v_def) - length(replace(v_def, p_old, ''))) / length(p_old) <> 1 then
    raise exception 'flags: % does not contain the expected text exactly once: %', p_name, p_old;
  end if;
  execute replace(v_def, p_old, p_new);
end;
$$;
-- Others read the flag with the look, so it is withheld wherever the look is (a block between two guild members).
select pg_temp.patch('economy_appearance_json', $$'pants', a.pants, 'shoes', a.shoes)$$, $$'pants', a.pants, 'shoes', a.shoes, 'flag', a.flag)$$);
select pg_temp.patch('economy_state', $$'appearance', public.economy_appearance_json(v_user),$$,
  $$'appearance', public.economy_appearance_json(v_user),
    'flag', (select flag from public.appearance where user_id = v_user),$$);
drop function pg_temp.patch(text, text, text);

create function public.flag_save(p_flag text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.economy_lock_user();
begin
  if p_flag is null or p_flag not in ('green', 'turquoise', 'gold', 'pink', 'purple', 'white') then
    return jsonb_build_object('status', 'invalid_request');
  end if;
  perform public.economy_ensure(v_user);
  update public.appearance set flag = p_flag where user_id = v_user;
  return jsonb_build_object('status', 'ok', 'flag', p_flag);
end;
$$;
revoke all on function public.flag_save(text) from public, anon, service_role;
grant execute on function public.flag_save(text) to authenticated;

-- All ground of a player's guild, for the Edge function that draws the guild's map. Only the service reads it: it holds exact
-- places the player may never have seen, and the function answers with a small picture without coordinates. Whoever holds
-- most comes first. `flag` is null without a choice and across a block.
create function public.guild_map_ground(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_g uuid := public.guild_of(p_user);
begin
  if v_g is null then return jsonb_build_object('status', 'not_member'); end if;
  if not public.social_take(p_user, 'guild_map', 60, interval '1 minute') then raise exception 'rate_limited'; end if;
  return jsonb_build_object('status', 'ok', 'members', (
    select coalesce(jsonb_agg(jsonb_build_object('name', g.name, 'you', g.user_id = p_user, 'cells', g.cells,
        'areaM2', jsonb_array_length(g.cells)::bigint * public.guild_cell_m2(),
        'flag', case when not public.social_blocked(p_user, g.user_id) then (select a.flag from public.appearance a where a.user_id = g.user_id) end)
      order by jsonb_array_length(g.cells) desc, g.joined_at, g.user_id), '[]'::jsonb)
    from (select m.user_id, m.joined_at, public.social_name(m.user_id) as name,
        coalesce((select jsonb_agg(t.cell order by t.cell) from public.territory t where t.owner_id = m.user_id), '[]'::jsonb) as cells
      from public.guild_members m where m.guild_id = v_g) g
    where g.cells <> '[]'::jsonb));
end;
$$;
revoke all on function public.guild_map_ground(uuid) from public, anon, authenticated;
grant execute on function public.guild_map_ground(uuid) to service_role;
