#!/bin/sh
# Copies the spike and the app's real rule modules into supabase/functions/spike-runtime
# (gitignored) and adds the .ts extensions Deno requires. Run from the repository root,
# then: npx supabase functions serve spike-runtime --no-verify-jwt
set -e
target=supabase/functions/spike-runtime
rm -rf "$target" && mkdir -p "$target/rules"
cp supabase/spikes/runtime/index.ts supabase/spikes/runtime/tracks.ts supabase/spikes/runtime/deno.json "$target/"
for module in segmentCells geo walkState; do
  sed 's#from "\./\([A-Za-z]*\)"#from "./\1.ts"#' "prototype/map/src/$module.ts" > "$target/rules/$module.ts"
done
