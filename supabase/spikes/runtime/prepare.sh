#!/bin/sh
# Copies the spike into supabase/functions/spike-runtime. It imports the shared app rules
# directly. Run from the repository root,
# then: npx supabase functions serve spike-runtime --no-verify-jwt
set -e
target=supabase/functions/spike-runtime
mkdir -p "$target"
cp supabase/spikes/runtime/index.ts supabase/spikes/runtime/tracks.ts supabase/spikes/runtime/deno.json "$target/"
