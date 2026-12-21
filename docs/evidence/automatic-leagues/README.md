# Automatic player leagues and phone alerts · 21 December 2026

[Decision](../../decisions/next.md) · [Contract change 0046](../../specifications/changes/0046-automatic-leagues-and-alerts.json) · [League rules](../../specifications/competition.md)

## Scope and rollout

Every player enters the current individual league, including players who sign up after grouping. Ten eligible cells earn a place. A player with zero cells already has a tier. Publication, profile audience and guild eligibility remain separate. Existing seats stay in their pools. A first-time player starts in Bronze. A returning player takes the last reviewed next tier. The previous review still has to finish before the next groups can be drawn.

Apply [the migration](../../../supabase/migrations/202612270001_automatic_player_leagues.sql) after the season start migration. The existing scheduler calls `league_lock` for first grouping. The migration fills gaps in active locked rounds and the account class trigger handles new players. Retrying `league_lock` on a locked round safely fills any remaining gaps. Released results and guild seats stay untouched. Older clients receive `enabled: true` from `league_enroll`. Earlier withdrawals and legacy leave requests continue to hide identity and points from other players. No RPC or publication choice is needed to play.

Before a hosted rollout, check the [deployment window](../../testing/frontier-hosted-deployment.md), pending migrations, round times, previous settlement and counts by class, tier and pool. Retain the existing seat assignments for comparison. Afterwards verify zero missing players in the current locked round, one seat per player, unchanged old seats and unchanged released results. Use a forward correction if needed. Do not truncate seats, re-seed running groups or discard consent history. No hosted database changes, OTA release or CI run were made here.

On iPhone, the existing system dialog can open after onboarding on an idle foreground tab. It requires undecided system permission and enabled account alerts. Leaving the tab or changing accounts cancels an outstanding check. No change to Android, web, the native dependencies or push delivery. On hardware still check first launch, grant and denial, opening Settings, account changes, a recovery draft, an active walk, cold notification opens and first-season presentation.

## Local verification

- The isolated upgrade rehearsal started with 62 players, a reviewer and one Gold seat in pool 7. The migration preserved that seat and assigned 61 Bronze seats in pools of 21, 20 and 20. Twelve concurrent transactions added three players each. After retrying the lock, all 98 players had seats, the reviewer had none and the Gold assignment was unchanged. This used synthetic Auth rows in a disposable database.
- In a second fixture, three sign-ups overlapped first grouping. After both transactions committed, 101 of 101 players had seats and the reviewer had none.
- LEAGUES-04, 08 and 14 exercise the real database for automatic entry, group balance, unchanged peers, blocked access to grouping, private and withdrawn peers, reviewed results and tier limits. NOTIFY-14 checks permission decisions, duplicate requests, stale checks and recovery from missing preferences.
- Type checking, lint, web export and 373 unit tests passed. The full acceptance run had 337 passes, 161 TODO and one failure. CAPTURE-15 explicitly passed the repository root to the Supabase CLI, overriding the isolated stack and finding no matching synthetic adventure during the dry run. The acceptance adapter now respects `SUPABASE_WORKDIR`. CAPTURE-15 passed on its own after the fix. The entire suite was not repeated after that change.
- Both Playwright screenshot journeys passed. The extended F14 test also passed with an unavailable ladder, a real server repair and a client refresh. Reproduce in `prototype/map` with `SUPABASE_WORKDIR` set to the disposable stack, `JOURNEYS_SHOTS` and `SCOREBOARD_SHOTS` pointing to an output directory, and `npx playwright test ui/scoreboard-screenshots.spec.ts ui/journeys-screenshots.spec.ts --grep 'SCOREBOARD screens with|Player league without a seat'`.
- The [OpenPencil review](../../../design/frontier-review/README.md) was approved later on 21 December 2026 and built in the same branch. Its comparisons are in [frontier-review](../frontier-review/README.md). F14, F15 and S23 below were captured before that change, so they still show the older section tabs.

## Visual comparison

Each pair shows the Journeys reference on the left and Chromium on the right at 390 × 844 points, captured at 2×. The web development indicator, text rendering and absence of iOS status and home indicators are platform differences. Names, ranks, avatars, times and points come from the fixture. The comparisons are web evidence only.

- [F14](F14.jpg) keeps the existing Frontier header and tabs. A missing server seat now offers refresh and explains automatic entry. The original invitation to join the next round is obsolete.
- [F15](F15.jpg) compares the closest available ranked design to a missing tier. The app omits the current card and all movement markers, shifts the ladder up and explains automatic entry below it.
- [S23](S23.jpg) keeps the existing individual race. Removing the leave action moves the rules and history up. This scoreboard fixture has no emulated top inset.
- [S23 after repair](S23-recovered.jpg) uses the reference insets. The player has a Bronze seat and zero points. No peers have placed yet, so the two links appear directly below the player's row.
