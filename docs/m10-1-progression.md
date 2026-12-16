# M10.1 · Progression & Mastery

Implementation record and finite checklist for D30. Design sources:
[handoff](../design/m10-1/HANDOFF.md), [backdrops](../design/backdrops/README.md) and the
[M10 roadmap](m10-marks-of-mastery.md). Contracts: PROGRESSION, MASTERY and SHOWCASE in the
[feature catalog](specifications/FEATURES.md).

## Server (`202612230001_progression_mastery.sql`)

- `reward_grants` is the only record of what was granted: one immutable row per account and key.
  `mastery_days`, `objective_pins` and `reward_cursor` hold days, the pin and seen receipts.
- Grants settle in triggers, in the same transaction as the adventure, goal claim or XP change.
- Client calls: `progression_view`, `progression_adventure`, `appearance_save`, `reward_ack`,
  `objective_pin`. `player_profile` adds only the equipped backdrop.
- Older apps: `economy_state` hides level and mastery items and reads worn ones as starters;
  `equip_appearance` keeps the newer item when the starter is saved back.

## Activation and release (operator, not done by a merge)

Nothing is granted until activation. On each environment, in order, each step with the owner's
approval:

1. Apply the migration. Clients see `inactive` and behave as before.
2. Run `progression_dry_run()` with the service role and review accounts, Coins, items and
   backdrops.
3. Run `progression_activate()`. It reconciles every account once; it can be repeated safely.
4. `progression_reconcile(user)` repairs one account.

To stop new grants, delete the row in `progression_config`. Grants already made stay.

## Checklist

- [x] S1 Contracts: D30, PROGRESSION, MASTERY, SHOWCASE, this record.
- [x] S2 Server rules, reconciliation and database suite (`acceptance/progression.suite.ts`).
- [x] S3 Art pipeline, composition parity and client rules (`tools/buildProgressionArt.py`,
  `earnedArt.test.ts`, `progressionModel.test.ts`, `showcaseMotion.test.ts`).
- [x] S4 Animated showcase and backdrops on every character host.
- [x] S5 Rewards, mastery, trial, equipment, honors and receipt screens.
- [x] S6 Automated verification, export comparisons, data inventory and handoff.
- [ ] Physical iPhone evidence (SHOWCASE-11).

## Visual comparison

[Side-by-side images](m10-screenshots) pair each design export with the app at 390 × 844. They
were taken on the web build from a disposable local account
(`M10_SHOTS=<dir> npx playwright test ui/m10-screenshots.spec.ts`), so they are not device
evidence. Motion is not visible in stills; its timing is covered by `showcaseMotion.test.ts`
and still needs a device check.

### Deviations from the design

| Area | Deviation | Reason |
|---|---|---|
| All screens | Tab bar, headers, back button and icons differ from the Lucide mockups | Native controls and symbols (DESIGN_GUIDELINES §2) |
| Motion | No pause in low-power mode | Needs a native module and a new build |
| T05, T06 | Replace or remove pin uses the native confirmation | Native platform control |
| D08 | A failed pin shows an inline message with the previous pin kept | Shared error pattern |
| C01 | Locked items use the dimmed tile with a lock; "More equipment" stays below the two groups | Existing shared tile; shop and founder items still need a place |
| D04, R06 | One past-rewards screen: grouped rows, then the item grid | The two frames describe the same data |
| R05, L07 | Coin rows are "Levels x–y" and "Level achievements" | Exact totals from the grants; wording shortened |
| D06 | Not built: a level reward opens the item sheet; there is no replay screen | Needs a product decision |
| D07, S08 | Saving shows a spinner in the button and "Saved" inline | Existing save pattern |
| S01–S07 | Loading, offline, stale and Reduce Motion states use the shared notices, without the illustrated stage | Existing state patterns |
| T03, T04, T08 | No screen listing the earning walk's figures, comparing two walks or announcing a late sync | The receipt and adventure result report these grants; needs a decision if the screens are wanted |
| R01, R02, R04, T04 | Adventure result reward rows were not compared visually | The web build cannot record an adventure |
| D01 | Profile level header and stats beside the hero were not compared | The web build has no synced progress |
| C05 | Entrance choices are named Compass orbit, Constellation and Ribbons | Names from the motion handoff; only the first is drawn |

## Known limitations

- An app older than this one labels level Coins in Coin history as an achievement reward.
- Ambient frames are drawn as views; frame rate and battery use need the iPhone check.
