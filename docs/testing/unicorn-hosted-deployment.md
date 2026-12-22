# Unicorn hosted activation (22 December 2026)

Ismar asked on 22 December 2026 to turn on pets and captures at once, before the phone test, the speed limit and the review of position spoofing. PR #88 targets `dev`; `main` was not touched.

| Step | Result |
| --- | --- |
| Rehearsal | The migration and both activations ran in one rolled-back transaction: 3 unicorns, XP 23,440 and 530 Coins unchanged |
| Migration | `db push --linked` applied `202612290001_pets.sql` alone |
| Held back | `202612280001_default_standings.sql` (PR #87) is still pending. It makes standings visible by default and needs its own approval. It now sorts before an applied migration, so its push needs `--include-all` |
| Edge function | `pets` version 1, `verify_jwt` off, answers 401 without a valid token |
| Activation | `pets_activate()` granted 3 unicorns, then `pet_capture_activate()` returned `ok`. Nobody has it equipped automatically |
| Preservation | Users, expeditions, discoveries, territory, XP, Coins and inventory are unchanged. Reward grants rose by the 3 unicorns |
| Player view | In a rolled-back transaction: a level 5 player owns the unicorn, saves it, captures one place, has 2 captures left, and a repeat returns the same receipt with XP unchanged. A lower level sees it locked |
| OTA | Merging #88 (`2c3a2ae`) published beta update group `8e2e7872-2702-43b2-a6d2-d7960a0ed3de` (iOS update `01a29b49-d64e-7fb9-bb5e-a823dbdb2de9`, runtime `42506b9e3e43…`) |

Not verified: anything on a physical phone, and a capture through the hosted function with a signed-in player.

## Captures count towards rank (22 December 2026, later the same day)

Ismar asked for this after his first captures ([change 0049](../specifications/changes/0049-pet-ranking.json), PR #89, merged as `2a07fb3`).

| Step | Result |
| --- | --- |
| Rehearsal | In a rolled-back transaction the 4 places taken so far scored 4 points locally and nationally |
| Edge function | `pets` version 2 deployed first. It attributes places to municipalities before the capture commits |
| Attribution | The 7 places taken by then were attributed once with `scoreboard_map_cells` |
| Migration | `202612300001_pet_ranking.sql` applied alone. `202612280001_default_standings.sql` was held back then and applied later the same day, when Ismar asked for it. All 11 players are listed, and the 3 choices made earlier were kept |
| Result | Season 2, round 1: 7 points locally, nationally and in the guild round, no unattributed place |
| Preservation | XP 23,440 and 530 Coins unchanged |
| OTA | Beta update group `2ef3383f-07fe-47e1-9c71-2347d6c48f43` (iOS update `01a29d58-17b7-77e4-81d9-a8dd25ad1471`, runtime `42506b9e3e43…`) |

## Operator reminders

- Stop captures: `update pet_config set capture_activated_at = null where singleton;`. The unicorn button disappears. Captured ground stays.
- Hide pets: `delete from pet_config where singleton;`. Earned unicorns stay and return with `pets_activate()`.
