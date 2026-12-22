# Unicorn and its capture

Implementation record for PETS and PET_CAPTURE ([catalog](specifications/FEATURES.md), changes [0048](specifications/changes/0048-unicorn-capture.json) and [0049](specifications/changes/0049-pet-ranking.json), [decision](decisions/next.md#22-december-2026--the-unicorn)). Design: [19 approved frames](../design/pets/README.md). Comparison: [frame by frame](evidence/pets/README.md).

Both features stay `planned`. PETS-03 and PET_CAPTURE-10 need a physical phone. PET_USES and Gems are not started.

## Server

- `202612290001_pets.sql` is additive and grants nothing by itself. `pet_right` holds what a player earned, `pet_loadout` what they bring along, `pet_use` and `pet_use_day` the captures.
- `POST /pets/capture` takes the position, its accuracy and its age. It works out the touched places itself and passes only those on. The position is neither stored nor logged.
- `pet_capture_commit` changes ownership, reveal, the day's count and the receipt in one transaction. The same key always returns the same receipt.
- `territory` and `capture_transfers` carry an `origin`. XP, goals and rewards read adventures only.
- `202612300001_pet_ranking.sql` counts free captures towards rank: Frontier's combined totals and qualification, both leagues, guild rounds and held ground. The Walk, Run and Cycle boards still read adventures only, so a later loop scores the place there.
- Before it commits, the function attributes the places to municipalities. If that fails, the capture still goes through and the log says only that the step failed. A place without a municipality makes the running round unavailable until it is attributed.
- Older apps never see a pet reward. Ground a pet reveals reaches them as an ordinary capture.

## App

- `src/pets/` holds the shared rules, the sheet, the unicorn's page and the art, built by `tools/buildPetArt.py`.
- The capture sheet reads its own precise position. It never touches the walk session, so a recording keeps its samples.
- After a capture on an idle Map the unicorn trots once around the ground with a rainbow trail ([film](evidence/pets/capture-lap.mp4)). It takes at most four seconds, ends when the sheet closes, and does not run with Reduce Motion or during a recording.
- When the answer goes missing, the same key is asked again before anything new is offered.

## Release

**Active on hosted since 22 December 2026** ([record](testing/unicorn-hosted-deployment.md)). Ismar chose to activate before the open points below were settled.

Merging changes nothing for players. On each new environment, in this order and each with the owner's approval:

1. Apply the migrations, then deploy the `pets` function (`verify_jwt = false`, it checks the token itself). Where pets are already active, deploy the function first and attribute the places pets already took, then apply `202612300001_pet_ranking.sql`.
2. Run `pets_activate()` with the service role. It gives the unicorn to everyone at level 5 or above once and can be repeated. Progression must be active.
3. Run `pet_capture_activate()` with the owner's approval of the open points below.

To stop captures, set `pet_config.capture_activated_at` to null. To hide pets, delete the `pet_config` row. Earned pets and captured ground stay.

Still open:

- Phone evidence for the 10 m accuracy and 10 s age limits, and for a capture during a real walk.
- A speed limit.
- Hanan's review of position spoofing and fairness. A modified app can still claim any position, and that now also earns rank.
- Whether captures bought with Gems should ever rank.
- An idle animation.

## Differences from the frames

| Frame | Difference | Reason |
| --- | --- | --- |
| 01 | The subtitle adds the level's Coins | The reward pays them, and hiding them would understate it |
| 01 | "Bring your unicorn" opens the Map | The next step is there |
| 01 | Several levels at once show the usual reward list with the unicorn in it | More than one reward does not fit this screen |
| 04 | An "At home" state with "Bring your unicorn" | Needed once the unicorn is left at home |
| 04, 11 | No Gem row or button | Agreed until PET_USES exists |
| 06, 09 | No circle on the open or recording Map | The app never drew the older ring these frames kept. The circle belongs to the capture |
| 07, 10 | "3 places" instead of "3 open places" when some ground is under fog | The app does not know who holds unrevealed ground |
| 08, 17 | Territory keeps its existing outline, tint and label | One look for territory everywhere |
| 17 | "Your guild holds this ground" when guild mates hold it | The approved title would be untrue |
| 18 | Offline, the open Map shows its existing offline card without map buttons, the unicorn's included | A decision card stands alone over the Map (M04). Frame 18 appears when the connection drops with the sheet open, and during a walk |
| None | A "Couldn’t capture" state | The server can refuse for a reason the frames do not cover |
| 08 | A lap with a rainbow trail before the sparks | Asked for by Ismar after the first captures |
| All | The platform's icons, back button and spinner | Native controls |

The level rewards screen does not list the unicorn yet. A pet that takes a rival's place also ends how long that rival has held it, which the older season boards use to break ties.
