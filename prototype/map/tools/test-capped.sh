#!/bin/sh
# Runs a test script with a 4 GB Node heap and one test file at a time.
# Kept out of package.json on purpose: the Expo fingerprint hashes package scripts,
# so editing them forces a native build instead of an OTA update.
# Usage: tools/test-capped.sh unit|acceptance
set -e
cd "$(dirname "$0")/.."
case "$1" in
  unit) glob='src/*.test.ts' ;;
  acceptance) glob='acceptance/*.test.ts' ;;
  *) echo "usage: $0 unit|acceptance" >&2; exit 2 ;;
esac
NODE_OPTIONS=--max-old-space-size=4096 exec npx tsx --test --test-concurrency=1 $glob
