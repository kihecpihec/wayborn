-- Capture rules v3 (D22 amendment 3, 25 Dec 2026): capture joins a signal interruption after which the player went on
-- up to 60 m walking or 100 m running and cycling. The Edge function evaluates every capture with the current rules
-- and now names them 'capture-rules-v3'.
--
-- finalize_expedition accepted v1 and v2 and records the id it is given. It now accepts v3 too. No data changes and
-- nothing is re-evaluated: stored captures keep their id, and walks queued offline still commit with v1 or v2.
--
-- Patched in place, as in 202612210001, so that later redefinitions of the function are kept. The text must match
-- exactly once or the migration stops without changing anything.
do $migration$
declare
  v_def text;
  v_old constant text := $$not in ('capture-rules-v1', 'capture-rules-v2')$$;
  v_new constant text := $$not in ('capture-rules-v1', 'capture-rules-v2', 'capture-rules-v3')$$;
begin
  select pg_get_functiondef(p.oid) into strict v_def from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'finalize_expedition';
  if length(v_def) - length(replace(v_def, v_old, '')) <> length(v_old) then
    raise exception 'capture rules v3: the accepted ids did not match exactly once';
  end if;
  execute replace(v_def, v_old, v_new);
end
$migration$;
