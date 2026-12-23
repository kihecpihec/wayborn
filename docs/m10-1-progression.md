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
  `objective_pin`. `player_profile` adds only the equipped backdrop, and since change 0051 the honor shelf (path emblems and the Trial crest, without dates).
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
- [x] S5 Rewards, mastery, trial, equipment, honors and receipt screens, including the level
  replay (D06), crest and two-walk comparison (T02 to T04), late sync (T08), saving (D07, S08),
  goal and level rewards (R08) and the illustrated states (S01 to S07).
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
| All screens | Tab bar, headers, back button and icons differ from the Lucide mockups; text blocks use the app's spacing | Native controls, symbols and shared type (DESIGN_GUIDELINES §2) |
| Motion | No pause in low-power mode | Deferred to the next native build (needs a native module) |
| SET-01 | No Sign out on the main Settings screen; it is in Account only (SET-02) | Owner decision, 16 December |
| T05, T06 | Replace or remove pin uses the native confirmation | Native platform control |
| D08 | A failed pin shows an inline message with the previous pin kept | Shared error pattern |
| C01 | Locked items use the dimmed tile with a lock; "More equipment" stays below the two groups | Existing shared tile; shop and founder items still need a place |
| D04, R06 | One past-rewards screen: grouped rows, then the item grid | The two frames describe the same data |
| R05, L07 | Coin rows are "Levels x–y" and "Level achievements" | Exact totals from the grants; wording shortened |
| D06 | Opened from a reached roadmap row or a past-reward item; hidden replay button with Reduce Motion | The design names no entry point; a replay would show nothing |
| T04 | Reached from the Trials segment, the trial screen and the adventure result, only for today | The design names no entry point; an older day is not a current comparison |
| D07, S08 | Shown inside the item sheet (with its close button and "On map" tile), not as a pushed page | Items open in the existing sheet |
| T08 | Every reward the same late adventure granted is listed (level item, backdrop, Coins), not only the signature piece | Day 20 always grants a backdrop too; hiding it would understate the grant |
| T08 | A weekday is named for six days, then a date; "daily goal has closed" appears only after its one-day grace | Both sentences must stay true |
| S03 | Keeps the recorded distance, time, reason, Keep and Discard below the approved message, instead of "Back to Activity" | The released rejection keeps the walk on the device; the player decides what happens to it |
| S04 | Appears when the server refuses a save | That is the only signal the collection is out of date |
| S07 | The note says only "colors" until an entrance is unlocked | An entrance that is not owned is not saved |
| R08 | Used when a claim crosses a level; other claims keep GOL-04 on the saved scene, without the pixel ray and spark art drawn in the backdrops mock | R08 owns the level flow; the burst is the released asset |
| S01–S02 | The same states serve every progression screen, naming what is loading | Only Level progress was drawn |
| C05 | Entrance choices are named Compass orbit, Constellation and Ribbons | Names from the motion handoff; only the first is drawn |

### Not compared

| Frame | Why |
|---|---|
| S06 large text | The web build has no text scale. The stacked layout was photographed once by lowering its threshold; Dynamic Type needs the iPhone check |
| R01, R02, R04 | The web build cannot confirm a recorded adventure, so the result-sheet reward rows were not photographed |
| D01 | The web build has no synced progress for the profile header |

[The same saved backdrop on the profile, goals, level, customize and collection screens](m10-screenshots/backdrop-on-every-showcase.png).
Another player's profile takes its owner's backdrop (database suite). Sign-in and onboarding
stay on the starter scene, as no saved appearance exists yet. Lists, podiums and the small
"active now" portrait have no backdrop by design.

## Known limitations

- An app older than this one labels level Coins in Coin history as an achievement reward.
- Ambient frames are drawn as views; frame rate and battery use need the iPhone check.
