# Unicorn and its trips

Implementation record for PETS, PET_CAPTURE and PET_GROWTH ([catalog](specifications/FEATURES.md), changes [0048](specifications/changes/0048-unicorn-capture.json), [0049](specifications/changes/0049-pet-ranking.json) and [0050](specifications/changes/0050-pet-trips.json), [decision](decisions/next.md#22-december-2026--the-unicorn)). Design: [approved frames](../design/pets/README.md). Comparison: [frame by frame](evidence/pets/README.md).

The features stay `planned`. PETS-03 and PET_CAPTURE-10 need a physical phone. PET_USES and Gems are not started.

## Server

- `202612290001_pets.sql` holds what a player earned (`pet_right`), what they bring along (`pet_loadout`), the captures (`pet_use`) and the day's count (`pet_use_day`).
- `202612310001_pet_trips.sql` adds `pet_trip`, `pet_bond` (metres together) and `pet_bond_walk` (what each adventure added). It replaces the instant capture. `pet_config.growth_from` is the moment growth began.
- `202701010001_camp_shelf_and_pet_name.sql` adds `pet_right.name` and `pet_rename`. A name has up to 16 letters, numbers and spaces and uses the word list of usernames. Alerts and news keep saying "your unicorn".
- `POST /pets/trip` takes the position, its accuracy and its age. It reads the reach from the database, works out the touched places and passes only those on. The position is neither stored nor logged. Before it sends the pet, it attributes the places to municipalities. If that fails, the trip still leaves and the log says only that the step failed.
- `pet_trip_send` counts the trip and stores its places. `pet_trip_settle` ends it: ownership, reveal, receipt and inbox event in one transaction. It locks the territory before the player, as confirming an adventure does.
- `pet_trips_tick()` ends every trip that is due. A cron job runs it each minute ([job](../supabase/operations/pet-trips.sql)). `pet_view` also ends the player's own trip, so an open app never waits for the job.
- A trip claims places as of the moment it was sent, so a later loop wins even when its upload arrives after the pet. The transfer itself is stamped when the trip ends, so it counts in the round running then.
- `territory` and `capture_transfers` carry an `origin`. XP, goals and rewards read adventures only.
- The push says how many places were captured and opens `/pet-trip`. Older apps never receive the new inbox kind.

## App

- `src/pets/` holds the shared rules, the sheet, the unicorn's page, the growth screen and the art, built by `tools/buildPetArt.py`.
- `src/map/tripTrail.ts` works out the way around the ground. The map document paints it from the start time on its own clock, so nothing is redrawn from React while the time passes.
- The sheet reads its own precise position. It never touches the walk session, so a recording keeps its samples.
- A finished trip opens by itself on a calm, idle Map. During an adventure it waits behind the unicorn button.
- When the answer to a send goes missing, the same key is asked again before anything new is offered.

## Release

Active on hosted since 22 December 2026 ([record](testing/unicorn-hosted-deployment.md)). Ismar chose to activate before the open points below were settled.

Merging changes nothing on the server. On each new environment, in this order and each with the owner's approval:

1. Apply the migrations, then deploy the `pets` function (`verify_jwt = false`, it checks the token itself). Where pets are already active, deploy the function first and attribute the places pets already took, then apply `202612300001_pet_ranking.sql`.
2. Run `pets_activate()` with the service role. It gives the unicorn to everyone at level 5 or above once and can be repeated. Progression must be active.
3. Run `pet_capture_activate()` with the owner's approval of the open points below.
4. Schedule `supabase/operations/pet-trips.sql`.

Where captures are already active, deploy the `pets` function, then apply `202612310001_pet_trips.sql`, then schedule the job. An app without this change shows no unicorn button after that until it updates.

To stop captures, set `pet_config.capture_activated_at` to null. To hide pets, delete the `pet_config` row. Earned pets and captured ground stay.

Still open:

- Phone evidence for the 10 m accuracy and 10 s age limits, and for a capture during a real walk.
- A speed limit.
- Hanan's review of position spoofing and fairness. A modified app can still claim any position, and that now also earns rank.
- Whether captures bought with Gems should ever rank.
- An idle animation.
- A notification switch for pets alone. Trips follow Allow notifications and quiet hours.

## Differences from the frames

| Frame | Difference | Reason |
| --- | --- | --- |
| 01 | The subtitle adds the level's Coins | The reward pays them, and hiding them would understate it |
| 01 | "Bring your unicorn" opens the Map | The next step is there |
| 01 | "30 min trips" instead of "Free captures" | The frame is older than the trips |
| 01 | Several levels at once show the usual reward list with the unicorn in it | More than one reward does not fit this screen |
| T01 | "3 places" instead of "3 open places" when some ground is under fog | The app does not know who holds unrevealed ground |
| T01, T10 | No Gem row or button | Agreed until PET_USES exists |
| T02 | "Keep playing" once alerts are allowed or impossible | There is nothing left to ask |
| T02, T05 | "Carry on. It keeps going." during a recording | Nobody should be told to close the app while it records |
| T02 to T05 | The trail can start at another point | It starts at the border point nearest the middle, so it is the same on every phone |
| T07 to T09, 17 | Territory keeps its existing outline, tint and label | One look for territory everywhere |
| T11 | An "At home" state with "Bring your unicorn", and "Leave at home" waits until the unicorn is back | Needed once the unicorn is left at home |
| 17 | "Your guild holds this ground" when guild mates hold it | The approved title would be untrue |
| 18 | Offline, the open Map shows its existing offline card without map buttons, the unicorn's included | A decision card stands alone over the Map (M04). Frame 18 appears when the connection drops with the sheet open, and during a walk |
| None | A "Couldn’t send it" state and an "Almost back" state | The server can refuse for a reason the frames do not cover, or need a moment to end the trip |
| All | The platform's icons, back button and spinner | Native controls |

The level rewards screen does not list the unicorn yet. A pet that takes a rival's place also ends how long that rival has held it, which the older season boards use to break ties.
