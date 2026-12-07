# Goals and rewards (native direction)

Page **09 Goals & Rewards** in `wayborn.pen` (page 20 before the 7 Dec 2026 consolidation). Five screens; 2x exports in `exports/goals-rewards/`.
Follows `DESIGN_GUIDELINES.md` (Native experience. Pixelated world.). Nothing was tested on a device.

| ID | Screen | Node |
| --- | --- | --- |
| GOL-01 | Goals overview (Goals tab) | vEIfo |
| GOL-02 | Goal details | qRVG7 |
| GOL-03 | Claim reward (sheet) | IyBKE |
| GOL-04 | Reward collected | NmtsA |
| GOL-05 | Completed goals (history) | JH8f1 |

IDs are the existing GOL wireframe IDs for the same purposes; the superseded drafts are archived in `archive/wayborn-explorations.pen`, page 12.
GOL-06 (level up), GOL-07 (waiting for confirmation) and GOL-08 (new day) remain state references.

## Artwork
`assets/goals/`: five original pixel goal icons (compass for discovery, boot for distance, loop
for capture, calendar for multi-day, star for XP) and a pixel reward burst. Generator in
`assets/goals/source/icons.py`. The avatar, coin and stages are reused from the cosmetics set.

## Rules reflected (GOALS, XP, WALLET, CHALLENGE, MODE_REWARDS, D07, D09, D14)
- Daily and weekly windows are server-defined (UTC) and shown in the device timezone.
- Progress uses confirmed adventures only. Syncing progress is shown dashed and not counted.
- One reward per user, goal and window; double taps and replays never pay twice (GOALS-01).
- Goal XP and coins are a separate reward reason from first-discovery XP and capture XP;
  mode is never a multiplier. Mode-specific goals use the recorded adventure mode, not the
  current specialization (GOALS-04).
- The collected screen shows only confirmed before and after values; nothing pending is added.
  Success celebration and haptic fire only after server confirmation.
- Coins come from play only and are a confirmed ledger balance.

## Proposals (not decided; marked in the designs)
Goal types, targets, XP and coin amounts, reset times, the late-arrival rule, what happens to
completed but unclaimed rewards after a window closes, and whether claiming is manual or automatic.
Achievements (permanent milestones, CHALLENGE) are not part of this screen set.

## Not designed yet
Level-up celebration, claim pending, claim failed, offline, empty week, new window,
waiting for confirmation, last-week view and achievements.
