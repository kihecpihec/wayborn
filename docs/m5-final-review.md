# M5 final review before deployment (12 December 2026)

Branch `t3/integrate-m5-progression` (M5 plus the released M4 hotfix). **Not pushed, merged or deployed.** Deploying needs the owner's go-ahead.

## What is in it

- Economy `economy-v1` (D23, accepted with adjustments): proposed rewards, prices and achievement coins kept; one shared daily distance goal (walk 3 km, run 4 km, cycle 10 km, mixed activities proportional, one reward of 40 XP and 10 coins); UTC resets with a 24 h late claim window; retroactive achievements and achievement-only items kept; daily places goal has a revisit alternative without a duplicate reward; MODE_REWARDS-01..05 fairness cases.
- Personalization (D24): both bases, skin, hair, hair colour, eyes, facial hair, detail, all free and open; Equipment slots; 48 pt swatch targets; runtime pixel composition of the default character reproduces all 100 shipped sprites pixel for pixel.
- Founder's Crown: server-enforced through immutable `cosmetic_entitlements`, seeded for exactly two accounts (Ismar, Hanan) by immutable account id; never purchasable or unlockable; inventory trigger refuses it for anyone else; visible to others when equipped; no gameplay effect.
- Owner appearance on territory labels, only inside the viewer's revealed map (D15 amended).
- Specifications: new scenarios GOALS-06..08, COSMETIC-04..08, TERRITORY-03, PRIVACY-03, MODE_REWARDS-05; change records `0030` and `0032`. Features remain `planned` in the catalog.

## Test evidence (local, memory-capped: heap 4 GB, concurrency 1)

| Check | Result |
| --- | --- |
| `check_docs`, `specifications.py`, `check_baseline.py`, `test_baseline.py` | pass |
| `npm run typecheck`, `npm run lint`, `npm run build:web` | pass |
| `npm run test:unit` | 261 of 261 |
| `npm run test:acceptance` (local Supabase after `db reset`, Edge functions served) | 250 pass, 0 fail, 49 TODO |
| `npx playwright test --workers=1` | 59 of 59 |

A first acceptance run failed 40 cases with 503 because `supabase functions serve` was not running. That was the environment, not the code; the rerun with the function served passed.

The earlier 24.8 GiB memory spike came from `assert.deepEqual` on decoded image buffers when a real sprite mismatch existed. It is fixed (byte comparison, first differing pixel reported) and the mismatch itself (map-tube pack pixels, mini strap colour) is fixed. Peak test memory is now about 100 to 250 MB.

## Deployment order

1. Apply `202612120001_economy.sql` and `202612130001_personalization.sql` to the hosted project before merging (the economy migration was edited in place; it has never been deployed).
2. Confirm the two founder rows in `cosmetic_entitlements` match the two hosted accounts.
3. Merge to `dev`, then device checks.

## Not verified, and risks

- No physical device testing. The M4 hotfix iPhone checklist is still pending, and the M5 screens (Customize, owner tags, Founder's Crown) have only browser evidence.
- Pencil: the pen.dev plan limit blocked edits. Page 07b is still titled "PROPOSAL", and the kit has not moved to page 03. The manifest and exports are promoted, node ids will not change. See `design/PERSONALIZATION.md`.
- Visual deviations are listed in `docs/m5-economy.md` and `design/PERSONALIZATION.md`.
- Zero fairness tolerance in D23 means any rounding change needs a new decision.

## Next

Owner decision to deploy, device test, rename/move the Pencil page when the plan allows, then M6.
