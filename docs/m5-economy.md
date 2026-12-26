# M5: progression, coins, store, cosmetics and goals

Status: 12 December 2026, built, integrated with the released M4 hotfix and in review; not merged, not deployed, not tried on a phone. The economy values (`economy-v1`) were accepted by Ismar on 12 December 2026 with the adjustments recorded in D23, and character personalization, owner appearance and the Founder's Crown in D24 (`design/PERSONALIZATION.md`). See "Decisions". Read with D07, D09, D13, D14, the WALLET, COSMETIC, GOALS,
CHALLENGE, PROFILE and MODE_REWARDS [specifications](specifications/FEATURES.md).

## Principles

- Coins are earned only (goal rewards, achievements). No real money, no paid currency, no trading.
- Cosmetics are appearance only: nothing here is read by movement, discovery, capture or reward code.
- The server owns the catalog, prices, ownership, balance, goal windows, progress and every reward. The client sends
  an item id, an idempotency key and (for display honesty) the price it showed. It never sends a user id, an amount
  or a balance.
- Everything is additive. Installed apps and the deployed `expeditions` function keep working: no existing table,
  function signature or progress-change type is altered. Goal XP is added to `progress.xp`, which every client reads
  through `totals`.
- Existing players keep all data. Wallet, starter items and appearance are created lazily with the first call
  (balance 0, the three starter items, the current look: Gold cap, Trail jacket, Daypack).

## Migration `202612120001_economy.sql` (all objects in `public`)

| Table | Purpose |
| --- | --- |
| `wallets(user_id pk, balance bigint >= 0)` | Spendable coins. Written only by the functions below. |
| `coin_ledger(id identity, user_id, delta <> 0, reason, key, ref, balance_after >= 0, economy_version, created_at ms)` | Append-only (update/delete blocked by trigger for every role). `unique (user_id, reason, key)` is the idempotency rule. Reasons: `goal_reward`, `achievement_reward`, `purchase`. |
| `cosmetic_items(id, slot head/outfit/pack, name, description, price null, source starter/shop/achievement, unlock_hint, sort_order, available)` | Server catalog. Seeded by the migration. |
| `inventory(user_id, item_id, source, acquired_at, ledger_id null)` | Owned items. pk `(user_id, item_id)`: a duplicate purchase is impossible. |
| `appearance(user_id pk, head, outfit, pack, updated_at)` | Equipped look; each slot must be an owned item of that slot. |
| `goal_definitions(id, cadence daily/weekly, title, subtitle, metric, target, modes null/text[], xp, coins, icon, sort_order, active)` | Versioned catalog, seeded. |
| `goal_claims(user_id, goal_id, window_start ms, xp, coins, claimed_at, economy_version)` | pk `(user_id, goal_id, window_start)`: one reward per user, goal and window. |
| `achievement_definitions(id, title, description, metric, target, coins, unlock_item null, icon, sort_order, active)` | Seeded. |
| `achievements(user_id, achievement_id, unlocked_at)` | Permanent; pk prevents repeats. |

Owner-only `select` policies on the per-user tables; no insert/update/delete privilege for `authenticated`. Catalog
tables are readable by `authenticated`. All mutations go through `security definer` functions with
`set search_path = ''` that take `auth.uid()` (never a user argument), execute for `authenticated` only, and take the
per-player advisory lock `pg_advisory_xact_lock(hashtextextended(user::text, 1))` that `finalize_expedition` already
uses, so claims and unlocks serialize with finalization.

## RPC contract (JSON, camelCase, times in epoch milliseconds)

`economy_state()` → `{version, serverNow, wallet:{balance}, appearance:{head, outfit, pack, updatedAt},
catalog:[{id, slot, name, description, price|null, source, unlockHint|null, sortOrder}],
inventory:[{itemId, source, acquiredAt}]}`. Creates wallet, starter items and appearance on first call.

`wallet_history(p_before bigint default null, p_limit int default 30)` → `{entries:[{id, delta, reason, key, ref,
balanceAfter, createdAt}], next}` newest first, `next` is the last id when more rows exist.

`purchase_item(p_item text, p_key text, p_expected_price integer)` → one of
`{status:'ok', itemId, price, balance, replayed}`, `{status:'insufficient_funds', price, balance, shortfall}`,
`{status:'price_changed', price, balance}` (the price shown differs from the server price: nothing changes),
`{status:'already_owned'}`, `{status:'not_for_sale'}` (starter/achievement items or unavailable), `{status:'unknown_item'}`,
`{status:'invalid_request'}` (bad key, null or negative expected price). `p_key` matches `^[A-Za-z0-9_-]{8,64}$`. The same key and
item replays the stored result without charging; the same key for another item is `{status:'key_conflict'}`. Debit,
ledger row, inventory row happen in one transaction; the wallet row is locked so concurrent spends cannot overspend.
Buying never equips.

`equip_appearance(p_head text, p_outfit text, p_pack text)` → `{status:'ok', appearance}`, `{status:'not_owned', itemId}`,
`{status:'wrong_slot', itemId}`, `{status:'unknown_item', itemId}`. All three slots are required; nothing changes on error.

`goals_view()` → `{version, serverNow, graceMs, windows:[{cadence, start, end, claimUntil, current, goals:[{id, title,
subtitle, metric, target, modes|null, xp, coins, icon, progress, status, claimedAt|null}]}]}`. One current window per
cadence, plus the previous window while `serverNow < claimUntil` (so late syncs and claims still work). `status` is
`in_progress`, `complete` (eligible progress reached the target and claiming is still open) or `claimed`.

`goal_claim(p_goal text, p_window_start bigint)` → `{status:'ok', goalId, windowStart, xp, coins, totals:{xp, level,
balance}, replayed}`, `{status:'not_complete', progress, target}`, `{status:'window_closed'}`, `{status:'unknown_goal'}`,
`{status:'invalid_window'}` (not a real, already started window start). Credits XP into `progress.xp` and coins into the
ledger in one transaction; a retry or double tap returns the stored claim with `replayed:true` and credits nothing.

`goals_history(p_days integer default 14)` → `{entries:[{goalId, cadence, windowStart, windowEnd, title, status, xp,
coins, progress, target, claimedAt, metric, icon}]}` newest window first, windows that ended or are running. `status`: `claimed`,
`complete` (reached, unclaimed, still claimable), `lapsed` (reached, claim window closed unclaimed), `late` (the
progress was only reached by adventures the server received after the grace period: not eligible),
`in_progress`, `missed`.

`achievements_view()` → `{version, newlyUnlocked:[id], achievements:[{id, title, description, metric, target, progress,
coins, unlockItem|null, icon, unlockedAt|null}]}`. Evaluates the confirmed data first, unlocks what is reached (permanent),
credits each coin reward once (`reason achievement_reward`, `key = id`), and grants a linked cosmetic (`source
achievement`). Replays and repeated calls change nothing.

`records()` → `{adventures, distanceM, discoveredCells, territoryCells, longestM, byMode:{walk:{adventures,distanceM},
run:{...}, cycle:{...}}}` from confirmed data only.

## Goal windows, progress and the late rule (D09 trial)

- Windows are UTC: daily `[00:00, 24:00)`, weekly Monday 00:00 to the next Monday. The app shows them in the device
  timezone and counts down to `end` using the server's `serverNow`, never the phone clock.
- Only confirmed expeditions count. An expedition belongs to the window containing its `finishedAt`. It is **eligible**
  only if the server received it before `window end + grace` (grace 24 h, `graceMs`). One synced after that still
  shows in history as `late`, never pays.
- A completed goal can be claimed until `window end + grace` (`claimUntil`); afterwards it is `lapsed`.
- Mode filter uses the immutable recorded mode of the expedition, never the current specialization (GOALS-04).
- Metrics: `distance_m` (sum of `distanceM`), `new_cells` (sum of `newCellCount`), `captures` (adventures whose
  capture status is `captured`), `active_days` (distinct UTC days with a confirmed adventure). Six more came with
  [the turns](#goals-that-take-turns).
- Client-side, adventures waiting to sync are shown as a dashed "waiting to sync" amount and are never counted.

## Goals that take turns

Approved by Ismar on 25 December 2026 ([list and reasons](../design/places/goals/week/README.md#other-goals), GOALS-11 to 14, change 0070, migration `202701110001_goal_turns.sql`).

- `goal_rotations(slot, goals, shift, starts_at)` holds the four kinds: `move`, `explore` and `loop` every day, `week` every week. `goal_definitions` has the goal's `slot` and `turn`. A goal without a slot is offered in every window.
- **Which goal it is** follows from the date alone, so everyone has the same ones and no job runs at midnight. With `n` windows since `starts_at` the turn is `(n + n / shift) % goals`. The shifts are 3 for explore and 9 for loop, so all 27 combinations of a day come by before one returns.
- **They start** on the first Monday after the migration. Every window before it keeps the first four goals.
- **A claim** needs a goal of that window. Any other answers `unknown_goal`.
- **Changing a target** needs a new goal, because the history reads targets from `goal_definitions`.

| Metric | Counts |
| --- | --- |
| `outings` | Adventures of at least 1,500 walking metres (walk x1, run x0.75, cycle x0.3) |
| `longest_effort` | The longest adventure in walking metres |
| `places_passed` | New and revisited places, once per adventure |
| `best_places` | The best adventure: new places, and revisited ones at 5 per 1 |
| `loops` | Closed loops that captured |
| `looped_places` | Places inside those loops, also your own |

Rewards per kind stay as in the catalog below, so the most a player can earn does not change.

## Trial catalog `economy-v1`

Goals (design GOL-01): daily "Daily distance" (one shared goal, 3 km walking, 4 km running or 10 km cycling; mixed activities add up in proportion, effort walk x1, run x0.75, cycle x0.3 of distance, target 3,000; one reward of 40 XP + 10 coins), "Discover 20 new places" (20 new cells, or revisited places at 5 per 1 new: no second reward;
60 XP + 18 coins), "Close one loop" (1 capture: 80 XP + 10 coins); weekly "Explore on 5 days" (5 active days: 180 XP +
40 coins). A player who completes everything earns at most 38 coins and 180 XP a day plus 40 coins and 180 XP a week:
about 306 coins and 1,440 XP in a perfect week.

Items (14, 5 head, 5 outfit, 4 pack; names from the design). Starter: Gold cap, Trail jacket, Daypack. Shop: Straw hat 90,
Star beanie 120, Goggle cap 150, Rain slicker 160, Rust poncho 220, Map tube pack 260, Star coat 300, Lantern pack 480.
Achievement unlocks: Ranger hat, Ranger coat, Bedroll. All shop items together cost 1,780 coins, a little under six
perfect weeks; all achievements pay 480 coins once.

Achievements: First steps (1 adventure, 10 coins), Regular (10 adventures, 30), Veteran (50, 100); Trailblazer (1,000
places, 40 coins, Ranger hat), Cartographer (5,000 places, 100); Level 5 (15), Level 10 (50, Ranger coat); First loop
(1 capture, 20); Ten kilometres (10 km, 15), Hundred kilometres (100 km, 80, Bedroll); First run, First ride (10 each).

## Decisions (D23 and D24, 12 December 2026)

Full text in `docs/decisions/README.md`. Summary: proposed rewards, shop prices and achievement coins kept; one shared daily distance goal as above; UTC resets kept with a 24 h late claim window; achievements stay retroactive and achievement-only items stay unbuyable; the daily places goal has an alternative for established players (revisited ground, no duplicate reward); mode rewards and fairness are tested with zero tolerance (`MODE_REWARDS-01..05`).

D24: eight appearance fields (base, skin, hair, hair colour, eyes, facial hair, detail) are free and open on both bases. The Founder's Crown is a server-granted, never sold item held through the immutable `cosmetic_entitlements` table for exactly two accounts (Ismar, Hanan) and seeded by migration. Other players see a territory owner's current look beside the display name, only within the viewer's revealed map.

Contract changes in this round:

- `equip_appearance(p_head, p_outfit, p_pack, p_character jsonb default null)`: the character is optional and validated (`invalid_character`); the three-argument function is replaced.
- `economy_state().appearance` also returns `base, skin, hair, hairColour, eyes, facialHair, detail`. Founder items are listed only for accounts that own them; `purchase_item` answers `unknown_item` for others.
- `territory_view` also returns `owners`: display name to worn items and character, for the cells on the page only. No ids or timestamps.
- New migration `202612130001_personalization.sql`; `202612120001_economy.sql` was edited in place (never deployed): goal metrics `effort_distance` and `effort_places`, grace 24 h.

Change 0071 (26 December 2026), migration `202701120002_flags.sql`:

- `flag_save(p_flag text)` → `{status:"ok", flag}` or `{status:"invalid_request"}`. One of `green, turquoise, gold, pink, purple, white`, all free.
- `economy_state()` also returns `flag` (null without a choice), and `territory_view().owners` holds it with each look. An app without `flag` in the answer shows no Flag tab.

## Not built

Chests, paid currency, trading, gifting, season rewards (M8), guild goals (M7), shop rotation or limited items,
refunds, item selling, Outfit/Pack artwork beyond the designed 14 items, new Walker/Runner/Cyclist illustrations
(deferred by request), push notifications for goals (M6).

## Screens and deviations from the canonical frames

> Since 23 December 2026 Goals is the [village notice board](places-implementation.md#goals). Its Claim sheet, detail and "Ready to claim" rows below are history.

Browser screenshots at 390x844 are in `docs/testing/m5-screens/`. They are not device evidence.

| Where | Difference | Why |
| --- | --- | --- |
| Shop, Goals, Collection, history | "Proposed prices" and "illustrative" notes are left out | They are design annotations; review status is D23 |
| Wallet history, Achievements, Records | No canonical frame; grouped lists from existing components | Needs a design decision |
| Offline, loading and failed states | No canonical frame; short notices | Needs a design decision |
| Level up | Not designed, so there is no celebration | Needs a design |
| Profile and Goals header | The coin chip opens the wallet | The wallet has no other designed entry |
| Item sheet | Taller detent, content scrolls | Fits the price panel and button on 844 points |
| Claim sheet | Extra "Not now" button | A way out that does not claim |
| Goal detail | Map art is cropped instead of the framed fog scene | No matching asset |
| Goals | "Ready to claim" section for the previous window during the 24 h grace | The late rule needs it |
| Goal progress | "Waiting to sync" is shown for new places only | Only that metric has a reliable local estimate |
| Long item names | Wrap to two lines ("Map tube pack") | The design uses shorter names |
| Map avatar | Map tube and bedroll look the same at marker size | Same strap colour in the approved sprites |
| Customize | Hair colour swatches wrap to a second row; Appearance shows a bare head | 48 pt targets; see `design/PERSONALIZATION.md` |
| Map owner labels | Name in Nunito with a small portrait; crown mark for founders | Map page is a web view |
| Tab bar, icons | Web tab bar and web symbols | Native platforms use native controls |

## Release order

1. Done: D23 and D24 accepted. Still required: the owner's go-ahead to deploy.
2. Apply `202612120001_economy.sql` then `202612130001_personalization.sql` to the hosted project **before** merging to `dev`: merging publishes the app
   update. Installed apps keep working with the new tables, and the `expeditions` function is unchanged.
3. Merge, then check on a phone: wallet and starter items for an existing account, buy and equip, the map avatar
   after a restart, a goal claim after a real walk, offline opening of Profile and Goals.

Rollback: the previous app ignores the new tables. Coins and items stay in the database.
