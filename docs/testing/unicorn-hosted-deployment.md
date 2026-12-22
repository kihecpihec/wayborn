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

## Operator reminders

- Stop captures: `update pet_config set capture_activated_at = null where singleton;`. The unicorn button disappears. Captured ground stays.
- Hide pets: `delete from pet_config where singleton;`. Earned unicorns stay and return with `pets_activate()`.
