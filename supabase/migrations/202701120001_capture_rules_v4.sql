-- Capture rules v4 (D22 amendment 4, 26 Dec 2026): what a loop captured stays captured for that adventure, whatever is
-- walked next. The Edge function evaluates every capture with the current rules and now names them 'capture-rules-v4'.
--
-- finalize_expedition now accepts v4 too. No data changes and nothing is re-evaluated: stored captures keep their id,
-- and walks queued offline still commit with v1, v2 or v3. Patched in place, as in 202701090001.
do $migration$
declare
  v_def text;
  v_old constant text := $$not in ('capture-rules-v1', 'capture-rules-v2', 'capture-rules-v3')$$;
  v_new constant text := $$not in ('capture-rules-v1', 'capture-rules-v2', 'capture-rules-v3', 'capture-rules-v4')$$;
begin
  select pg_get_functiondef(p.oid) into strict v_def from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'finalize_expedition';
  if length(v_def) - length(replace(v_def, v_old, '')) <> length(v_old) then
    raise exception 'capture rules v4: the accepted ids did not match exactly once';
  end if;
  execute replace(v_def, v_old, v_new);
end
$migration$;
