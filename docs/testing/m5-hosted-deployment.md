# M5 hosted deployment (12 December 2026)

Owner approval to release was given on 12 December 2026 after D23 and D24 were accepted.

| Step | Result |
| --- | --- |
| Founder entitlements | Seeded ids `00151820-4002-4a9e-a37d-0f96934ab42c` (Ismar) and `cfde5ed7-641f-4742-9807-e86bd028dbd3` (Hanan) matched the hosted `auth.users` rows (checked by id and email domain, read-only) |
| PR | #43, CI green (documentation, map-prototype) |
| Migrations | `db push --linked` applied `202612120001_economy.sql` then `202612130001_personalization.sql`; `migration list` shows both remote; `db lint` warnings only (STABLE/VOLATILE hints), no errors |
| Edge function | `expeditions` is unchanged by M5 (v4, active, `verify_jwt` false); no redeploy needed |
| Existing data | Users 5, profiles 5, progress 4, expeditions 19, XP total and expedition id checksum identical before and after |
| Hosted checks (rolled-back transactions, nothing persisted: wallets, inventory, ledger still empty) | Existing players: default look kept, 3 starter items, goals and achievements load, retroactive achievements unlock. Founder: crown in inventory, equip and unequip work. Other accounts: crown absent from catalog and inventory, `purchase_item` gives `unknown_item`, equip `not_owned`, direct grant refused. Purchase, replay, `already_owned`, `price_changed`, `insufficient_funds`, `invalid_character` behave as specified. `territory_view` returns owner appearance (no ids or timestamps) only for revealed cells; a player with no discoveries gets nothing |
| Merge | #43 merged to `dev` (`cc87376`) |
| OTA | The first push computed a new fingerprint (`9d3841ed3131`) because two `package.json` test scripts changed; it started a native build, cancelled, and no TestFlight submission was made. #44 restored the scripts (`4cb426315d3b`); the push published OTA update `01a26c6a-8735-75f7-abc2-e8f03fadacc7` to the `beta` channel (runtime `4cb426315d3b`) |

Not verified: anything on a physical iPhone, and a goal claim from a real walk on hosted.

## Outstanding design maintenance

Pencil plan limit (pen.dev): page 07b in `wayborn.pen` is still titled as a proposal and its kit is not on page 03. Do it when the plan allows; not a deployment blocker. See `design/PERSONALIZATION.md`.
