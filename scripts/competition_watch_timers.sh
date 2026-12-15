#!/usr/bin/env bash
# Date-specific read-only competition checks on this computer, as systemd user timers (no root, no cost).
# The same checks as .github/workflows/competition-watch.yml, which cannot run before it reaches main.
# Usage: scripts/competition_watch_timers.sh install | list | remove
# Needs a logged-in Supabase CLI (`npx supabase login`), network at the time, and the computer awake or woken.
# Persistent timers run a missed check as soon as the computer is back, so a sleeping laptop only delays it.
# Output goes to ~/.local/state/wayborn-monitor/<phase>-<date>.log. The checks never write to the hosted project.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LOG="$HOME/.local/state/wayborn-monitor"
BASE="$LOG/baseline.json"
HOME_COPY="$HOME/.local/share/wayborn-monitor"  # a stable copy: worktrees and branches come and go
UNITS="$HOME/.config/systemd/user"
run() { # name, UTC calendar time, phase arguments. Real unit files, because transient timers do not survive a reboot.
  mkdir -p "$UNITS" "$LOG"
  cat > "$UNITS/wayborn-watch-$1.service" <<UNIT
[Unit]
Description=Wayborn read-only competition check ($1)
[Service]
Type=oneshot
WorkingDirectory=$HOME_COPY
ExecStart=/usr/bin/env bash -c "python3 competition_watch.py $3 --baseline $BASE > $LOG/$1.log 2>&1 || { notify-send 'Wayborn competition check FAILED' '$1: see $LOG/$1.log' 2>/dev/null; exit 1; }"
UNIT
  cat > "$UNITS/wayborn-watch-$1.timer" <<UNIT
[Unit]
Description=Wayborn competition check ($1)
[Timer]
OnCalendar=$2
Persistent=true
[Install]
WantedBy=timers.target
UNIT
  systemctl --user daemon-reload
  systemctl --user enable --now "wayborn-watch-$1.timer" >/dev/null 2>&1
}
case "${1:-}" in
  install)
    mkdir -p "$HOME_COPY"; install -m 0644 "$ROOT/scripts/competition_watch.py" "$HOME_COPY/competition_watch.py"
    for d in 15 16 17 18 19 20; do run "preflight-12-$d" "2026-12-$d 06:30:00 UTC" preflight; done
    run finalized-round1 "2026-12-21 00:10:00 UTC" "finalized --round 1"
    run finalized-round1-retry "2026-12-21 00:40:00 UTC" "finalized --round 1"
    run released-round1 "2026-12-22 00:10:00 UTC" "released --round 1"
    run released-round1-retry "2026-12-22 00:40:00 UTC" "released --round 1"
    ;;
  list) systemctl --user list-timers 'wayborn-watch-*' --all ;;
  remove) systemctl --user disable --now 'wayborn-watch-*.timer' 2>/dev/null || true; rm -f "$UNITS"/wayborn-watch-*; systemctl --user daemon-reload ;;
  *) echo "usage: $0 install | list | remove" >&2; exit 2 ;;
esac
