# Implementing a feature by ID

Applies to every expansion ID, including deferred proposals when reopened. Read this as part of each [catalog entry](FEATURES.md), alongside [testing](../testing/README.md). No separate tracker. The JSON feature owns the goal, dependencies, mandatory rules and scenarios. Linked detail defines the proposed interface. D records authorize decisions. Resolve disagreements in review before code. Design governs presentation only.

## SCOREBOARD readiness

**First in queue. Backend slice in review, inactive. UI, dataset and activation blocked.** First outcome is confirmed adventure → correct local and national position. No dependency on inspection, leagues, parties, pets, billing or an official season. Status on 18 December 2026 —

1. **Done.** Ismar answered S1–S5 (D31 revisions 4–7). The contract was reconciled in [change 0042](changes/0042-scoreboard-d31-reconciliation.json) with all 14 original cases retained and SCOREBOARD-15..27 added. **Open:** Hanan's independent contract review, dataset provenance and licence, geographic privacy consent text review, current M9 stabilization evidence for affected surfaces.
2. **Done.** Migration `202612240001_scoreboard.sql` defines (version, cell) → code, outside or missing, renewal evidence, eligibility, the scoring query and the [board response](competition.md). It is additive and inert: no release, registration or account class ships, and fixture releases need test controls. **Open:** Hanan's licensed Slovenian release, independently checked H3 attribution fixtures (Maribor/Hoče-Slivnica, coast, enclave, exact edge, international crossing), equal-duration mode comparison, the S5 account inventory and BETA_ACCESS enforcement in the capture path (SCOREBOARD-06).
3. **Partly done.** 21 cases have real adapters ([evidence](../testing/scoreboard.md)): 01–05, 07, 08, 11–17, 19 and 22–27. **Open and still TODO:** 06 (capture-path isolation), 18 (season transition), 09, 10, 20 and 21 (UI and device). Approve selector, onboarding, podium, own row, authorized link, agreement, threshold, unavailable, offline, review, retry and post-adventure outcome frames before any surface. Require shadow comparison to unchanged Frontier on a rehearsal copy before registration of a live round.

## Ready gate

- Fetch dev. Inspect status and current contracts. Use a dedicated branch/worktree from dev. Resolve the exact case-sensitive ID in features.json. Unknown, deferred, contradictory, unapproved or missing design → report only the specific blockers and prepare contract review, never infer authority. No implementation from a conversation, roadmap number or old gallery.
- Follow dependencies recursively. For existing planned features verify only the required implemented interfaces, real adapters and evidence on the integrated revision. Record gaps and hold dependent work where a required behavior is absent. Do not equate status with deployment or require unrelated milestones. D28 release gates stay independent. Deferred features need their own authorization even if dependencies pass.
- In the issue/PR list goal, exclusions, accepted D and vote IDs, scenario IDs, fixture versions, dependency evidence, migration owner, files, shared interface and consumer, test boundary, design references, release flag, rollback and old-client behavior. One owner edits shared contracts, migrations, root routes and manifests. Ismar owns UI and service integration. Hanan owns movement, H3, fairness fixtures and field review. Review each other's integrated changes.
- Require explicit decisions for every rule affecting the slice, including privacy inventory, retention, erasure and competitive consequences. Replace trial assumptions by approved values and update contradictory existing cases with exact review records. Any change to linked behavioral detail must also update the corresponding frozen rule or scenario and its digest. Preserve earlier cases. Record approval and design references on that ID before implementing.
- Read [design system](../../design/README.md), guidelines, area documents, [simplification handoff](../../design/simplicity/HANDOFF.md), [screen list](../../design/simplicity/screens.json) and [copy](../../design/simplicity/COPY.md). For each new UI ID require an approved OpenPencil source path, revision, page/frame IDs, state list, 2× exports and component mapping in its catalog rule. **All new UI packages pending.** Existing sources are continuity references. Operational IDs with no UI record no new surface and test affected existing frames.

## Design and verification routing

Use only approved entries of [Simplicity.fig](../../design/simplicity/Simplicity.fig) through the linked screen index. These are source surfaces for the next design handoff, never approval of new states. [M10.1](../../design/m10-1/HANDOFF.md) and [motion timings](../../design/m10-1/motion.json) govern existing showcases. The simplification handoff records the D30 landscape naming discrepancy. Keep current IDs, displayed names and unlocks. Reconcile conflicting frozen copy in a reviewed change before editing those surfaces. No renaming or regrant.

| IDs | Existing design entry and decisions to retain | Extra regression boundary |
|---|---|---|
| SCOREBOARD, LEAGUES | Guild 07/08 → Frontier 52, D13–15 and D25–27 | competition.suite.ts, competitionModel.test.ts, real H3 and blocked account |
| INSPECTION, HIGHLIGHTS, THEN_NOW | Map 05 and 09, Journal 06, authorized player and item, D15 and D24–26, D30 | transfer race, historical visibility and person-specific authorization |
| STREAK, SHOP_GIFT | Goals 02–04, history 50, D20, D23 and D30 | movement corpus, late goals and mastery regression |
| PARTIES, PARTY_LAND, SWITCHBACK, DUO_HONORS, PORTRAIT, PARTY_SCHEDULE, GUILD_PARTY | Friends 33/34, inbox 35, recording 10, private result, D19, D22 and D25–29 | two phones, retained bindings, deletion, capture and competition suites |
| SERIES, LEGACY, EDITIONS | Friends 34, Guild 07 and Frontier season/rewards, D25–27 | released history, deactivation and roster churn |
| PETS, PET_USES | Collection 23/24, Customize 21/25/22, Map 05 and Profile, D24 and D30 | sprite parity, device motion, wallet and identical-world comparison |
| GEMS, SEASON_GEMS, PREMIUM, EARNED_SHOP, BILLING | Profile → wallet or Customize → shop, receipt and Account, D23–24 and D27–30 | ledger reconciliation, erasure, upgrade, refund and store sandbox where applicable |
| TERRITORY_STYLE, MAP_EVENTS | Map 05/09, recording 10, map display, D15, D22, D24 and D26–27 | renderer, accessibility, low power, fog and dense capture |
| BETA_ACCESS, EXPANDED_BETA, PUBLIC_READY | Existing auth, Account and all enabled journeys, D28–29 | distribution, store review, abuse isolation and recovery drills |

## Shared contract for every planned slice

These requirements supplement each entry, including compact M10 options. Use ID-specific rules where stricter.

- **Native experience. Pixelated world. Effortless interaction.** Reuse native controls, tokens, pixel assets, tab histories, recording banner and existing secondary routes. One obvious action, concise result first, details on demand. No extra tab, duplicate navigation, promotional panel or tutorial wall. Preserve Map launch and customization → shop. Follow D17, D30 and approved simplification even where older docs differ. No substitute art. Compare all states side by side at 390×844, record deviations. Large text, logical focus and return, screen-reader labels with units and rank, non-color signals, static Reduce Motion alternative, no animation-dependent action. Respect recording, foreground and power constraints.
- Clients under `prototype/map/src` use the entry's named targets with existing account RPC and route patterns. SQL changes belong in one new additive `supabase/migrations/<timestamp>_<lowercase_id>.sql` per reviewed slice as needed. Keep privileged evaluation and jobs server-side. No new service for a read projection. Reuse D25 blocks, friendship and per-media checks. Do not infer consent across surfaces. Keep Crown restrictions. No user-supplied identity, reward, tier, location classification, balance, price or authority.
- All new storage private by default, RLS with deny-by-default table grants, restricted service jobs and authenticated bounded projections only. Foreign keys to authoritative rows, composite ownership constraints, unique keys as specified, positive quantities, checked enums and UTC ms at API edges. Validate input limits and version, immutable source keys and scope. No coordinate, track, identity, proof or token logs. Record data purpose, TTL, purge, restore and erasure in the inventory before collection. Default erase linked rows and invalidate references, preserve anonymized released results only where authorized.
- Every mutation takes revision and account-scoped request key bound to payload hash. Lock affected resources in deterministic order, recheck authority and eligibility, commit state, effect, receipt and any durable outbox together. Same key and payload returns the authorized receipt, changed payload conflicts, different keys cannot bypass semantic uniqueness. Concurrent jobs use stage keys and checkpoints. Never re-send a notification or grant from UI replay. Deletion or revocation overrides cached receipts.
- Response includes status, server time, version and minimum permitted fields. Handle loading, empty, pending, confirmed, denied/unavailable, invalid, expired, stale revision, rate limit, offline, timeout and server failure distinctly where safe. Do not leak absence vs block. Retry bounded transient failures with backoff and same key, refresh stale state, reauthenticate expired sessions. Reconfirm changed terms. Persist uncertain operation IDs by account before leaving. Restore by receipt lookup after restart. No offline purchases, invites or guessed results. Preserve existing durable solo recording and queues. Only own cached data may be shown stale. Clear other-player data on blur, background, block, revocation, sign-out or failed reauthorization. Ignore old responses on account or revision change.
- Additive migrations default disabled, empty or private. Preserve pending payloads, old RPCs, entitlement IDs and unsupported worn fields. No historical recomputation unless specified. Rehearse prior-version upgrade, dry-run totals, partial failure, restore and replay on an isolated copy. Apply server compatibility first, then client, then independently approved flag at the stated boundary. Compare shadow output against known fixtures and prior behavior. Never infer activation from merge. Rollback disables new work, drains accepted obligations, preserves receipts and reconciles forward. No destructive downgrade, silent revocation or replay from a restored stale balance.
- Index joins and cursor pages. Bound batches and payloads, avoid per-row network reads or geographic scans under the capture lock. Measure p50/p95 latency, lock wait, memory, battery and recording loss against same-build control and D10 device budgets on dense and sparse fixtures. Agree load and latency limits before activation. Stop on lost samples, privacy leak, unexpected outcome, duplicate benefit, failed reconciliation or budget breach.

## Red, green and evidence

Use one disposable Supabase stack per worktree **and concurrent agent**. A checkout alone shares the committed project ID and ports. Prefer isolated VM/container environments with distinct Docker daemons and port namespaces. Otherwise use untracked isolated config copies with unique project IDs, volumes and all service, DB, shadow and function ports. Check CLI status, test harness endpoint resolution, local DB identity and app environment before writes. If fixed ports or CLI discovery point elsewhere, use the isolated VM. Never link to hosted, reset a shared DB or use real player data. Use [local setup](../../prototype/map/README.md#local-m2-submission-and-sync) in that environment. Test both blank install and previous schema with synthetic owners, strangers, friends, blocked pair, two guilds and excluded reviewer. Keep one writer per fixture stack and tear down only owned resources.

From root for planning and contract review —

```sh
python3 scripts/check_docs.py
python3 scripts/specifications.py
python3 scripts/check_baseline.py --base-ref origin/dev
python3 scripts/test_baseline.py
python3 -m doctest docs/specifications/examples.md
```

For intentional edits only, render with `python3 scripts/specifications.py --write`, review the diff, compute the exact changed entries with `manifest_for` in scripts/check_baseline.py and add matching before/after digest, rationale, impact and review in changes/. Never rewrite in tests. The 0–9 cumulative gate remains for required v1 only. Later milestones use explicit ID lists so deferred M10 work never gates SCOREBOARD.

For each ID use its exact scenario prefix. From prototype/map, after installing dependencies as needed, select the relevant commands below. New suite paths are **targets**, not existing tests. Substitute the lowercase ID preserving underscores. Register each case in acceptance/specifications.test.ts via a real adapter following exerciseCompetition.ts and verifySuite.ts. First demonstrate failure at the intended assertion. TODO, missing suite, filtered zero tests or skipped service is no pass.

```sh
ID=SCOREBOARD
slug=$(printf '%s' "$ID" | tr '[:upper:]' '[:lower:]')
node --import tsx --test --test-name-pattern="^$ID-" acceptance/specifications.test.ts
node --import tsx --test "acceptance/$slug.suite.ts"
node --import tsx --test "src/$slug.test.ts"
npx playwright test "ui/$slug.spec.ts"
# For modifications touching the existing scoring boundary
node --import tsx --test acceptance/competition.suite.ts
```

Domain → independent literals and boundary fixtures in src. Integration → real authenticated PostgreSQL, RLS, jobs, Edge and SQLite as applicable. UI → real route states and visual comparisons. Device → register evidence through deviceEvidence.ts and store sanitized results in docs/testing/<lowercase_id>.md with scenario, commit, OS, device, build, policy, fixture, steps, result, reviewer and limits. For every applicable ID also cover unauthorized caller, blocks and deletion, malformed input, response loss, parallel writes, account switch, interrupted upgrade, offline/refresh and feature-off behavior. Test actual consequences, never source text. Run targeted local checks during iteration. Use existing checks.yml and repository-required app checks for final integration, avoid repeated full suites. No app runs for planning only.

## Release matrix

1. BETA_ACCESS runs alongside SCOREBOARD. Verify clean email login, recovery, reinstall, invitation permissions, external TestFlight availability and APK signing/install. Produce a short university emulator guide with build selection, isolated test sign-in, synthetic journey, reset and limitations. No credentials in docs. Verify no real-world writes.
2. EXPANDED_BETA requires signed scope manifest of enabled IDs and versions. Repeat solo and duo journeys as enabled, permission denial, poor signal, pause/resume, background, lock, termination, restart, offline sync, accessibility, push delivery, recovery and deletion on supported phones. Replay two rounds, cancellation, reset, upgrade, grant and rollback on isolated data. Check M10 activation and grants per environment. No official season or paid services. Record feedback on comprehension, fairness, effort and support load before widening Slovenia cohorts.
3. PUBLIC_READY adds [M9 audit](../m9a-launch-readiness-audit.md), [recovery plan](../m9a-environment-and-recovery-plan.md) and D28–29. Require Apple sign-in and account linking, privacy disclosures, audience controls, moderation, retention/export/deletion, production isolation, clean signing and OTA targeting, tile rights, push, load and battery budgets, territory-lock/reset scale, erasure replay, timed restore and rollback drill, monitoring, on-call ownership, store copy and truthful marketing. Close every applicable P0 and document P1 dispositions. Android requires separate device/push/Play review. Separate owner decisions for production, release, official launch, paid provisioning and billing.

**Done per ID** requires all its scenarios and shared failure cases passing at their real boundaries, design and device evidence, migration and rollback rehearsal, updated docs, privacy inventory and exact baseline, independent review and integrated dev demonstration. Record deployment and activation separately by environment and build with redacted checksums and operator signoff. Leave unverified work planned. Handoff includes remaining risks and next eligible ID.
