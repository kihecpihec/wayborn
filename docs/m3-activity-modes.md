# M3: Walk, Run and Cycle

Status: implemented for review on branch `t3/m3-running-cycling` (10 December 2026). Not merged,
not deployed, and not tested on a device. Read with D13, D19 and D20 in the
[decision register](decisions/README.md), the MODE, SPECIALIZATION, CYCLING and BACKGROUND
[specifications](specifications/FEATURES.md) and the [M3 device test](testing/m3-device-evidence.md).

## What a player gets

- **Before every adventure** the Map's Start adventure opens "How are you moving?" (design M2-02,
  node `VsUab`): Walk, Run or Cycle, preselected from the saved specialization and marked "Saved
  default". Any mode can be chosen. Cancel returns to the idle Map. "Not now" on the location
  explanation keeps the chooser open.
- **The mode is fixed once the adventure starts.** Pause, interruption, resume, restart and recovery
  keep it. Resume never offers a mode; switching means finishing and starting another adventure.
- **Specialization** (Walker, Runner, Cyclist): Profile, Settings, Specialization. Free to change, never
  forced (Walker when never chosen), stored on the account and cached on the device. It changes only
  the default of the next adventure; a running adventure keeps its mode.
- **Statistics by mode:** the HUD chip shows Walk, Run or Cycle with its icon; a second chip shows
  average pace (Walk, Run: min/km) or speed (Cycle: km/h) from 50 m and 10 s of active movement.
  The banner on other tabs ("Recording · Run"), Activity cards, the result sheet and the recovery panel
  name the mode and show the same rate. Active time and distance still ignore pauses and gaps.
- **Activity history** lists every adventure with its recorded mode (the server's once confirmed, else
  the device's) and its rate. An old walk without a record is a Walk.

## What changed in the contracts

| Area | Change |
| --- | --- |
| Rules | `src/rules/modeRules.ts` holds the three rule sets (D20); the evaluator, the phone reducer, the discovery preview and the Activity summaries read it. Walking is unchanged. |
| Wire | `ChunkUpload.mode` (optional, absent = walk) and `CommitRequest.mode` of `walk`, `run` or `cycle`; each with its own rules version. See `docs/m2-submission-contract.md`. |
| Edge function | Evaluates each chunk under the chunk's mode; `id_conflict` for another mode on a staged or accepted expedition and for a commit that differs from the chunks. |
| Database | Migration `202612100001_activity_modes.sql`: `expeditions.mode` allows the three modes, the mode must match its rules version, `finalize_expedition` accepts them. XP, discovery, the ledger and idempotency are unchanged. Existing rows stay valid. |
| Device storage | `PRAGMA user_version` 3: `walk_meta` accepts the three modes (table rebuilt, every row kept). Interrupted upgrades roll back as before. |
| Sync | The worker reads the stored mode for every chunk and commit of every attempt. |
| Specialization | Account user metadata `wayborn_specialization` = `{ value, updatedAt }`; newest wins; device cache in the secure store. No schema change. |

No native dependency or Expo config changed, so an over-the-air update can carry this milestone.
The existing background task, automatic GPS recovery (D18) and sync infrastructure are reused as is.

## Deviations from the design and open items

- **M2-02 copy and options.** The design says "Walking is the mode in this early version" and greys out
  Run and Cycle as "Coming later". Those lines are removed because all three modes work; the lock note
  now names the mode ("Run is fixed once you start. Your Runner preference only sets the default.").
  The design has no Cancel; a secondary Cancel button was added so the chooser can be dismissed.
  Needs a design decision.
- **Layout.** The chooser is the app's floating adventure panel above the tab bar (as for the paused
  panel), not a system sheet with detents. Needs a design decision.
- **Mode artwork** is cropped unchanged from the approved ENT-05 export
  (`design/exports/auth-onboarding/Ac1v2.png`, 160 px tiles, 2x), not exported from Pencil. Swap in the
  Pencil assets when exported.
- **Rate statistics, mode icons and the Specialization settings row are not designed.** Rate chips use
  the existing glass chip, icons are SF Symbols `figure.run` and `bicycle` (Material `directions_run`,
  `directions_bike`), and the settings row uses the existing grouped list row. Needs a design pass.
- **ENT-05 (specialization during onboarding) is not built.** The player can choose in Settings, and the
  default is Walker when nothing was chosen (SPECIALIZATION-03). Adding the onboarding step changes the
  AUTH-11 contract and every entry-flow test, so it is left for a decision.
- **Statuses.** MODE, SPECIALIZATION, CYCLING and BACKGROUND stay `planned`: MODE requires physical
  device validation, CYCLING-02 and BACKGROUND-01..03 are device scenarios, and SPECIALIZATION-03's and
  MODE-03/05's UI cases run in the browser build only. Their executable cases run and pass.
- **No Android evidence and no battery numbers.** Both are D10/CYCLING-02 gates.

## Not in M3

Territory capture, owner tags, loop or capture previews, coins, guilds, goals, notifications, mode
specific rewards or capture caps (M4, M5), a minimum effort for a mode, and any change to first-discovery XP.
