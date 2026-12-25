#!/usr/bin/env bash
# Encrypted logical backup of the hosted beta/staging project plus an isolated restore rehearsal.
# Read-only against the hosted project. Writes only to $WAYBORN_BACKUP_DIR (default ~/wayborn-backups,
# outside the repository) and to a throwaway local Docker container. Never prints data or secrets.
# Usage: scripts/staging_backup.sh [--no-rehearsal] [migration.sql ...]
#   Extra migration files are applied to the restored copy after the restore (dress rehearsal).
set -euo pipefail
umask 077
REF="${WAYBORN_PROJECT_REF:-hltnlqwlfswepktnkcvp}"
DIR="${WAYBORN_BACKUP_DIR:-$HOME/wayborn-backups}"
IMAGE="${WAYBORN_PG_IMAGE:-public.ecr.aws/supabase/postgres:17.11.0.006}"
CLI="npx --yes supabase@2.122.1"
REHEARSE=1; [ "${1:-}" = "--no-rehearsal" ] && { REHEARSE=0; shift; }
mkdir -p "$DIR"; W="$(mktemp -d)"; trap 'rm -rf "$W"; docker rm -f wb-restore >/dev/null 2>&1 || true' EXIT
[ -f "$DIR/passphrase.txt" ] || python3 -c 'import secrets;print(secrets.token_urlsafe(32))' > "$DIR/passphrase.txt"
T="$(date -u +%Y%m%dT%H%MZ)"
# One after the other: two dumps at once share the CLI's temporary login role and one of them fails.
dump() { $CLI db dump --linked --project-ref "$REF" "$@" >/dev/null 2>"$W/dump.err" || { echo "the dump failed:" >&2; tail -n 5 "$W/dump.err" >&2; exit 2; }; }
dump -s public,auth,storage -f "$W/schema.sql"
dump --use-copy --data-only -s public,auth,storage -f "$W/data.sql"
# The hosted dump carries a managed column option that PostgreSQL rejects on restore.
grep -v 'SET (pg_attver' "$W/schema.sql" > "$W/schema_clean.sql"
if [ "$REHEARSE" = 1 ]; then
  docker run -d --name wb-restore -e POSTGRES_PASSWORD=rehearsal "$IMAGE" >/dev/null
  # The image restarts PostgreSQL once after its first start: wait until it answers three times in a row.
  ok=0; for _ in $(seq 60); do
    if docker exec wb-restore psql -U supabase_admin -d postgres -Atqc 'select 1' >/dev/null 2>&1; then ok=$((ok + 1)); else ok=0; fi
    [ "$ok" -ge 3 ] && break; sleep 3
  done
  [ "$ok" -ge 3 ] || { echo "the rehearsal database did not become ready" >&2; exit 2; }
  P() { local d="$1"; shift; docker exec -i wb-restore psql -U supabase_admin -d "$d" -v ON_ERROR_STOP=1 -q "$@"; }
  docker exec wb-restore psql -U supabase_admin -d postgres -qc "create database rehearsal"
  # The dump covers public, auth and storage only: the extensions their columns use must exist first.
  P rehearsal -c "create schema if not exists extensions; create extension if not exists pgcrypto with schema extensions;
    create extension if not exists \"uuid-ossp\" with schema extensions; create extension if not exists postgis with schema extensions"
  P rehearsal < "$W/schema_clean.sql"; P rehearsal < "$W/data.sql"
  for m in "$@"; do P rehearsal -1 < "$m"; done
  echo "restore rehearsal: schema and data restored$([ $# -gt 0 ] && echo ", $# migration(s) applied") without error"
fi
tar -C "$W" -cf "$W/pack.tar" schema.sql schema_clean.sql data.sql
gpg --batch --yes --pinentry-mode loopback --passphrase-file "$DIR/passphrase.txt" --symmetric --cipher-algo AES256 -o "$DIR/wayborn-staging-$T.tar.gpg" "$W/pack.tar"
gpg --batch --pinentry-mode loopback --passphrase-file "$DIR/passphrase.txt" -d "$DIR/wayborn-staging-$T.tar.gpg" 2>/dev/null | tar tf - >/dev/null
sha256sum "$DIR/wayborn-staging-$T.tar.gpg" | tee "$DIR/wayborn-staging-$T.sha256"
# D28 backup expiry: our own dumps live at most 30 days (the newest three are always kept so a quiet month is not left bare).
find "$DIR" -maxdepth 1 -name 'wayborn-staging-*.tar.gpg' -printf '%T@ %p\n' | sort -rn | tail -n +4 | while read -r t f; do
  if [ "$(find "$f" -mtime +30 -print)" ]; then rm -f "$f" "${f%.tar.gpg}.sha256"; echo "expired backup removed: $(basename "$f")"; fi
done
echo "encrypted backup: $DIR/wayborn-staging-$T.tar.gpg (passphrase file: $DIR/passphrase.txt; keep a copy in a password manager, never in the repository)"
