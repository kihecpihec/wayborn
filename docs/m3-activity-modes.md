# M3: Walk, Run and Cycle

Status: 10 December 2026. The hosted backend is migrated and deployed; nothing has been tested on a
device. D20 limits are accepted provisionally for beta testing. Deployment
record: [hosted runbook](testing/m3-hosted-deployment.md). Read with D13, D19 and D20 in the
[decision register](decisions/README.md), the MODE, SPECIALIZATION, CYCLING and BACKGROUND
[specifications](specifications/FEATURES.md) and the [M3 device test](testing/m3-device-evidence.md).

## What a player gets

- **Before every adventure** the Map's Start adventure opens "How are you moving?" (design M2-02,
  node `VsUab`): Walk, Run or Cycle, preselected from the saved specialization and marked "Saved
  default". Any mode can be chosen. Cancel returns to the idle Map. "Not now" on the location
  explanation keeps the chooser open.
- **The mode is fixed once the adventure starts.** Pause, interruption, resume, restart and recovery
  keep it. Resume never offers a mode; switching means finishing and starting another adventure.
- **Onboarding** (ENT-05, "Find your stride."): a new player chooses or skips a specialization before
  the location step. A player who already finished the location step or the intro is never shown it.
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

## Corrections after the first iPhone review (10 December 2026)

- **The player on the Map (D21).** With permission granted, opening the Map or returning to it centres
  on the pixel avatar, with or without an adventure. Recenter works without an adventure; with an
  undecided permission it explains and asks, with a blocked one it points to Settings. The reading
  (`src/location/useIdlePosition.ts`) runs only while the Map is visible in the foreground with no adventure
  under way, stays in memory, and has no path to the walk session, storage, fog or XP. Map tiles
  around the player are requested from the map providers, as during an adventure.
- **Profile** shows the specialization with a Change action that opens the Settings selection.
- **Artwork.** The Runner and Cyclist character art was not accepted. All three activity slots now use
  simple pixel pictograms (`design/assets/activity-icons/icons.py`) in `wayborn.pen`, the exports and
  the app. A character redesign is deferred. The map avatar is unchanged. Where this document says the
  artwork was cropped or redrawn from character sprites, this replaces it.
- **Wording.** Onboarding, the permission explanation and Privacy settings now say that the open Map
  shows the player and that only adventures record. The Privacy screen's outdated "Screen-lock
  recording: Later release" row is gone.

**Known gap: the iOS permission prompt.** Its text is compiled into TestFlight build 3 and still says
location "is never used while you browse", which is no longer true. Changing it changes the native
fingerprint, so it cannot ship over the air. Use this in `app.json` (both location keys) for the next
native build, before anyone new is invited:

> Wayborn uses your location to show you on the map while the app is open. It records your route and
> reveals the map only during an adventure you start, including when your screen is locked or another
> app is open.

Devices that already granted permission do not see the prompt again.

## Backward compatibility with M2

Checked on 10 December 2026 by running the M2 client code from `dev` (`c2a3bd7`) against the local
stack with the M3 migration and function (one-off script, not committed):

| Case | Result |
| --- | --- |
| Unchanged M2 client records and syncs a walk | Confirmed |
| M2 database with a half-uploaded (3 of 3 chunks, commit lost), a never-sent and an unfinished walk, upgraded to M3 | All three confirmed as walking, no sample lost |
| M2 client downloads progress that includes a Run | Downloads and stores it |
| M2 backend tests: old function on the new schema (the state between the two deployment steps) | 33 of 33 pass |
| M2 code opens a database that M3 upgraded | Refused (`Unsupported walk database version`), rows untouched |

MODE-10 keeps the upgrade case in the acceptance suite, with the M2 schema frozen in
`acceptance/walkStorageV2.sql`.

**No rollback below M3 on a phone** ([recovery strategy](testing/m3-recovery.md)). The last row means that once a phone has run M3, publishing the
M2 JavaScript again as an update would leave saved walks unreadable there until M3 returns. Nothing is
deleted, but fix forward instead of rolling the update back.

## Over-the-air update

The iOS beta fingerprint of this branch is `4cb426315d3bbfd7f921f98ad7dd7a1256d639c6`, the same as
beta build 3 (`f0f8207`, the latest TestFlight build), computed with `eas fingerprint:generate
--platform ios --environment preview` and `APP_VARIANT=beta`. A merge to `dev` therefore publishes an
update to the `beta` channel instead of starting a build. This is the project's first real update test.

The development client from 6 December has an older fingerprint (it predates background location), so
reviewing through Metro needs a new development build.

## Design adaptations

Approved by Ismar on 10 December 2026:

- M2-02 drops the "early version" and "Coming later" lines, names the mode in the lock note, and has a
  Cancel button.
- The chooser is the floating adventure panel above the tab bar, not a system sheet.
- Mode artwork is cropped unchanged from the ENT-05 export (160 px tiles, 2x).

Runner and Cyclist were redrawn on 10 December 2026 to match the Walker (requested by Ismar): the same
16 px logical pixel, the Walker's own head, torso and palette, drawn by
`design/assets/cosmetics/source/poses.py`. They replace the two smooth renders in `wayborn.pen`
(ENT-05, M2-02, MAP-02) and the app tiles.
- Rate chips, mode icons (`figure.run`, `bicycle`) and the Specialization settings row, which are not
  designed.

New with the onboarding screen, for review ([comparison](testing/m3-onboarding/compare-ENT-05.png)):

- "Step 1 of 2" and "Step 2 of 2" instead of 2 of 3 and 3 of 3, and no back button: the username step
  is not built. The location step shows its number only after ENT-05, not to returning M2 players.
- The swap icon is the platform symbol, not Lucide's `repeat`.

Found while comparing, already on `dev` and not changed here: on web, the "You are here" chip on the
location step renders with no width (an absolutely positioned glass chip). Check it on the iPhone.

## Open

- **Statuses.** MODE, SPECIALIZATION, CYCLING and BACKGROUND stay `planned` until the device rows are
  filled in.
- **No Android evidence and no battery numbers.** Both are D10/CYCLING-02 gates.

## Not in M3

Territory capture, owner tags, loop or capture previews, coins, guilds, goals, notifications, mode
specific rewards or capture caps (M4, M5), a minimum effort for a mode, and any change to first-discovery XP.
