-- Capture rules v2 (D22 amendment 2, 14 Dec 2026): a poor first reading after a GPS break waits for a
-- settled fix before capture decides whether to join the break. The Edge function evaluates every
-- capture with the current rules and now names them 'capture-rules-v2'.
--
-- finalize_expedition accepted exactly 'capture-rules-v1'. It now accepts v1 and v2 and records the id
-- it was given. Rows already in public.captures keep 'capture-rules-v1'; nothing is re-evaluated and
-- no data changes. Walks queued offline before this change still commit with v1.
--
-- It is patched in place rather than redefined so that this migration cannot overwrite a
-- concurrent redefinition (competition_integrity, 202612200001, redefines its neighbours). Each text
-- replacement must match exactly once or the migration stops without changing anything.
do $migration$
declare
  v_def text;
  v_new text;
  v_old text;
  v_pairs text[][] := array[
    array[
      $$if p_capture ->> 'rules' is distinct from 'capture-rules-v1' then raise exception 'unsupported_rules_version'; end if;$$,
      $$if p_capture ->> 'rules' is null or p_capture ->> 'rules' not in ('capture-rules-v1', 'capture-rules-v2') then raise exception 'unsupported_rules_version'; end if;$$],
    array[
      $$values (p_user, p_id, v_cursor, 'capture-rules-v1', coalesce((p_capture ->> 'loops')::integer, 0), v_cells, v_taken);$$,
      $$values (p_user, p_id, v_cursor, p_capture ->> 'rules', coalesce((p_capture ->> 'loops')::integer, 0), v_cells, v_taken);$$],
    array[
      $$'rules', 'capture-rules-v1', 'status', v_status,$$,
      $$'rules', p_capture ->> 'rules', 'status', v_status,$$]
  ];
  v_oid oid;
  i integer;
begin
  select p.oid into strict v_oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'finalize_expedition';
  if v_oid is null then raise exception 'finalize_expedition not found'; end if;
  v_def := pg_get_functiondef(v_oid);
  v_new := v_def;
  for i in 1 .. array_length(v_pairs, 1) loop
    v_old := v_pairs[i][1];
    if (length(v_new) - length(replace(v_new, v_old, ''))) <> length(v_old) then
      raise exception 'capture rules v2: patch % did not match exactly once', i;
    end if;
    v_new := replace(v_new, v_old, v_pairs[i][2]);
  end loop;
  execute v_new;
end
$migration$;
