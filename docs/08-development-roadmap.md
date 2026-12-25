# Full Wayborn delivery plan

## Current queue · 17 December 2026

**Start with [SCOREBOARD readiness](specifications/delivery.md#scoreboard-readiness).** Use [D31 and owner approvals](decisions/next.md), the [feature catalog](specifications/FEATURES.md) and [implementation workflow](specifications/delivery.md). The following sequence replaces the historical queue and M10 priority order for planning. It authorizes no implementation. M0–M9 retain their acceptance rules. D27–30 supersede earlier trial language. M9 public v1 can close independently of expansion features.

### Audit at dev ca11aad

This is a repository and owner-report audit, without live queries. Evidence is dated. Never infer current state from a migration filename, screenshot, merge or test registration.

- **Hosted beta evidence.** [M2](testing/m2-hosted-deployment.md), [M3](testing/m3-hosted-deployment.md), [economy](testing/m5-hosted-deployment.md), [social](testing/m6-hosted-deployment.md), [M8](testing/m8-hosted-deployment.md), [Frontier](testing/frontier-hosted-deployment.md), [capture v2 and integrity](testing/m4-capture-v2-hosted-deployment.md), [capture v3](testing/capture-v3-hosted-deployment.md) and [retention](m9-retention-and-erasure.md) record actual operations. M8 confirms guild data, open preseason, scheduler, immediate first round and weekly scheduling. The 15 December record confirms integrity and capture migrations and expeditions v6. The 18 December Frontier record confirms the scoreboard migrations, the Slovenian boundary release, the scheduled official Season 1 (from 21 December), the Frontier scheduler and expeditions v7. No evidence here of a completed first live review, official launch or verified official payout. Check [monitoring](testing/m9a-competition-monitoring.md) before relying on settlement.
- **Released per owner.** M10.1 merged at b51a290 and approved simplification at ca11aad. [D30 implementation](m10-1-progression.md) includes progression grants, mastery, receipts and showcase work. Verify installed build/runtime, migration, activation, dry-run versus actual reconciliation and replay per environment before new grants. No independent activation evidence found in that handoff. SHOWCASE-11 is unchecked. [Simplification](../design/simplicity/HANDOFF.md) retains five tabs, Map entry, direct customization/shop and existing Frontier. The approved 72 entries and web comparisons cannot prove native behavior.
- **Implemented with gaps.** At the base, seven frozen features marked implemented (GPS, LIFE, STORE, MAP, ACCESS, PROGRESSION, MASTERY), 70 scenarios. The other 36 have 234 scenarios under planned status, including real adapters and unverified cases. See acceptance/specifications.test.ts and competition.suite.ts under prototype/map. No suites rerun for this audit. M7's pre-deployment review predates the hosted M8 guild evidence. Retention and erasure backend evidence does not close DELETE-01. A [logical restore rehearsal](m9a-environment-and-recovery-plan.md) supersedes the initial no-backup observation without proving production recovery. Recheck M9 blockers, reviewer sign-in, actual push, Apple entry, supported-device matrix, background recovery and lock/reset throughput.
- **Approved direction versus open rules.** Preserve D30 votes 01–06, D24 exclusivity, D25 audience and D26 exceptions. The meeting moves geography and leagues ahead of M10 inspection and duo. Keep existing authorized profile links in the first board. Detailed 07–25 votes remain open except equal splitting in principle. New pet use and Gem requirements set scope beyond M10. [D31](decisions/next.md) distinguishes accepted direction from recommendations, deferrals and trials. No new feature is marked implemented.
- **Conflicts to close.** D27 wording versus SQL individual ties and COMPETITION solo cap wording need S4. Do not silently change either implementation. D30 privacy bars new public highlights without R2. Party leader control, shared trails, remote overlap, proximity, delayed land, scoring and raw evidence need P1–P4. M10 16 daily Gems and 17 illustrative commerce are not approved supply or prices. Paid radius capture would undermine D15/D22/D27. D28 keeps Android public release separate from APK testing. The original meeting numbering is superseded below.

### Dependency map and merge gates

Sequence is integration priority, not a calendar or a requirement to activate unrelated features. Hard feature dependencies are the JSON edges. Each row exits only with the [common evidence](specifications/delivery.md) and the indicated demonstration. Ismar owns client, migration, jobs and distribution. Hanan supplies independent geographic, movement, mode and abuse fixtures and field evidence. Agree shared contracts first. Keep parallel work on separate stacks.

| Wave | IDs in delivery order | Prerequisite and demonstration |
|---|---|---|
| M9 continuing | DELETE, RELEASE | Run launch work alongside planning. Verify M9 privacy, old clients, recovery and load for each touched surface. No production shortcut. |
| M10.1 verify | PROGRESSION, MASTERY, SHOWCASE | Verify grants, upgrade, replay, current appearance privacy and iPhone motion before extending them. |
| M11 first | SCOREBOARD with BETA_ACCESS in parallel | Confirmed transfers and renewals → [municipality and national positions](specifications/competition.md) in Frontier (renamed). Inactive backend slice and reconciled contract in review (D31, change 0042); dataset, UI frames, S5 capture-path isolation and activation open. Reproduce tester login separately. |
| M12.1 | LEAGUES | Verified national score → two reviewed rounds, one transition each, sparse cohort protection. |
| M12.2 | INSPECTION then optional HIGHLIGHTS | Former M10.2 scope. Revealed current owner → permitted gear and personal pin. No league dependency for inspection itself. |
| M13 | STREAK | Verified moving intervals → private 30-day calendar with delayed repair. Reward schedule separately gated. |
| M14 | PARTIES then PARTY_LAND | Consent and independent evidence → [two-phone settlement](specifications/duo.md). One release gate for both. |
| M15, next | PETS then PET_CAPTURE | Moved ahead of M12.2–M14 on 22 December 2026. Existing collection and grants → earned, equipped unicorn → three free trips a day of 30 minutes that capture 20 m around the player (30 m after 500 km), count towards rank and pay no reward. No Gems needed. [Built](unicorn-capture.md) and [active](testing/unicorn-hosted-deployment.md) since 22 December 2026. Phone evidence, a speed limit and the spoofing review are still open. |
| M15 | AUDIO | [Rules](specifications/audio.md) and Settings frames approved 25 December 2026. A new native build → music in six places, onboarding from night to morning, quiet walks, and sounds for confirmed moments, Frontier's giant and the tent, with a recording and battery comparison. |
| M16 | GEMS then SEASON_GEMS | Deletion-safe ledger → [official distribution rehearsal](specifications/economy.md) using isolated fixtures. No beta mint. |
| M17 | PREMIUM and PET_USES | Earned funding path first. Prove cosmetic purchase and extra unicorn captures without billing or scoring delta. |
| M18 | TERRITORY_STYLE | Existing cosmetics and revealed projection → readable owner styling. No dependency on spending. |
| M19 | MAP_EVENTS | Verified transfer filter → safe bounded XP zone and one-time ledger credit. Distinct from EVENT season resets. |
| M20 optional | BILLING | Earned shop, erasure amendment and store approval → sandbox reconciliation. Live activation is a separate later operator decision. |
| M21 | EXPANDED_BETA | Access and ranked gates plus every enabled ID. May advance while optional work is off. No billing prerequisite. |
| M22 | PUBLIC_READY | Expanded cohort and M9 gates → platform-specific go or hold. No automatic release. |

Deferred M10 IDs retain wave 10 for historical grouping where possible. Duo extras use wave 14 because their dependencies moved. Neither is required by the primary sequence. After independent votes revisit THEN_NOW, SERIES, LEGACY, EDITIONS, EARNED_SHOP and SHOP_GIFT, then SWITCHBACK, DUO_HONORS, PORTRAIT, PARTY_SCHEDULE and GUILD_PARTY only after duo evidence. CHEST remains optional. See the [deferred register](decisions/next.md#deferred-vote-disposition).

Read [product experience](09-product-experience.md), [decisions](decisions/README.md),
[specifications](specifications/FEATURES.md), and [delivery/testing](testing/README.md).

## Delivery strategy

Build one integrated player outcome at a time. The first playable outcome is:
**open → map → sign in/start → walk → finish offline → restart → reconnect → receive
confirmed discovery XP → see retained progress.** Territory is added after this is
reliable; discovery XP does not depend on territory capture.

Two developers work concurrently on different parts of the same milestone:
**Hanan** owns GPS, geography, renderer/overlays and capture rules. **Ismar** owns
navigation, accounts, persistence, backend, economy and social/event integration.

**Ownership change (8 December 2026, decided by Ismar).** Ismar owns the whole design
implementation: the World Map presentation (fog renderer, terrain reveal, pending
outline, pixel avatar marker and map controls), the shared UI foundation, native
navigation, authentication and onboarding screens, and every other screen built from
`design/`. Hanan keeps GPS acquisition, the geography and rules module
(`prototype/map/src/rules/`, the evaluator and H3 traversal), the provisional discovery
set the map consumes, and capture rules. Hanan reviews UI PRs, but his approval is not a
prerequisite for implementing the approved visual direction (D17). The owner fields in the
feature catalog name the rules owner and are unchanged; see the
[UI implementation plan](10-ui-implementation-plan.md).
Each reviews the other's changes. Ownership is expertise, not a permanent integration
queue: each PR includes its contract consumer and end-to-end acceptance evidence.

One active implementation task per developer; use small branches/worktrees and merge
reviewed slices frequently. Agree schemas and fixtures first. One owner edits shared
contracts/manifests/migrations per task. Avoid long parallel branches and whole-screen
mock implementations that defer integration. Product behavior and expected results
must be reviewed separately from making implementation output green.

## Milestone 0 — Decisions and reliable development baseline

Required feature IDs: `GEO, GPS`.

**Outcome:** both developers can run the same baseline; high-risk product choices have
owners, evidence criteria and deadlines before dependent implementation.

- Hanan: physical-device GPS spike, H3 size comparison using representative routes,
  signal-gap/recovery fixtures and screen-lock feasibility. Inventory actual test devices.
- Ismar: baseline protection/reporting, shared contract outline, local backend/bootstrap
  plan, migration conventions, secure environment configuration and first navigation map.
- Together: approve public-territory/private-activity policy, define target devices,
  freeze trial thresholds and development performance budgets in D01–D14.
- Deliverables: executable baseline gate; decision register; initial fixture catalog;
  one-command documented local setup for each service as soon as introduced.
- Acceptance: changed/removal/downgrade baseline checks demonstrably fail; scenario
  status report distinguishes pending work. Record GPS spike evidence on actual phones.
- Exit: unresolved choices may remain only if their dependent task has not started.
  No assumed app-store/background capability without a native test.

## Milestone 1 — Map-first shell and recording foundation

Required feature IDs: `MAP, AUTH, NAV, LIFE, STORE, ISOLATION, ACCESS, STARTUP`.

**Outcome:** open through branded loading into the map; browse territory placeholders
only in explicitly labeled development mode; begin a deliberate foreground activity.

- Hanan: explicit idle/waiting/active/paused/interrupted/finished lifecycle, valid-position
  presentation, accepted segmented track, max-sample-gap rules, map style/centering.
- Ismar: Expo Router shell (Map, Activity, Guild, Goals, Profile), session/account flow,
  permission entry points, local auth-backend bootstrap, initial access-control tests,
  incremental local draft persistence and migration 001.
- Shared contract: activity ID, mode, units, segment/sequence, device/account identity,
  recording timestamps and storage adapter. Start with walking; no fake permanent XP.
- Tests now: lifecycle/domain fixtures, permission UI, restart recovery, SQLite migration
  against actual storage, two-account local isolation, first outdoor walk.
- Exit: map opens without network-dependent infinite loading; start is explicit; denial
  allows browsing; recording survives restart; resume cannot bridge a gap.

**Open M1 work after the account PR (#15), 22 November 2026:**

- Accounts: AUTH-02 is covered for email/password (wrong password message; expired or revoked
  session returns to sign-in with a notice; saved walks stay with their owner, tested against
  the local backend and real SQLite). The submission half waits for M2 sync, and AUTH stays
  planned until device evidence exists. Still open: Google
  sign-in via a hosted development Supabase project and `wayborn-field-demo://auth/callback`;
  keyboard layout, secure-store development build and sign-out
  on the iPhone; verify CI on the new PR head.
- Hosted auth infrastructure: private-profile migration `202611220001` is deployed;
  real two-account profile/RLS checks pass and both SMTP code flows were verified
  through a real temporary mailbox and hosted web app. This is not device evidence.
- Storage and identity: the signed-in user now owns account-partitioned SQLite storage on
  native builds (recorder, draft recovery/discard, pending list on Activity; acceptance
  STORE-01, STORE-02 write-failure recovery, STORE-04, ISOLATION-01/02 run against real SQLite).
  STORE-03 now upgrades a frozen version-1 database with pending work (24 November).
  Still open: physical-device restart/termination evidence,
  browser storage (not provided; walks
  are in-memory there) and server-derived identity for expeditions (M2).
- Carried over from `t3/check-m0-start-m1`, ported onto `dev`'s own shell: Activity lists
  every walk completed in the session; browser tests NAV-04 (five tabs, no GPS request)
  and NAV-05 (several finished walks in Activity), added as new scenarios so NAV-03's
  paused-walk expectation is kept; map-document fixes for the tile-job cleanup race and
  pan-only-when-moved; tile-source and cache-open timeouts; unit tests `mapUpdates`,
  `pixelReload` and `tileLoading`. Not ported because `dev` already covers them or the
  layout differs: cached-tile paint ordering (`dev` uses `requestAnimationFrame`), pixel
  status wording, zoom/status controls (the walk panel is outside the map on `dev`).

- 24 November 2026: browser cases now run for MAP-01..03, LIFE-01, LIFE-03,
  ACCESS-03 (new: location-use explanation, labeled 44 px walk controls) and
  STARTUP-01 (saved account opens the map without waiting for a token refresh, behind
  a static branded screen). MAP-04/05 already ran. Still open for M1: every device
  scenario (see [the M1 device evidence record](testing/m1-device-evidence.md)),
  STARTUP-02 (needs notifications), Google sign-in, and AUTH-02's submission half (M2).

- 24 November 2026, device evidence: the owner reported the M1 checklist passing on
  the iPhone 13 Pro Max (iOS 26, development build `8871de65`). STORE, LIFE and MAP
  are now implemented (change record 0012); LIFE-02 and LIFE-01's phone half are
  registered through the evidence-backed adapter `requireDeviceEvidence`. Still planned:
  ISOLATION (ISOLATION-02 needs M2 sync), NAV (NAV-01 finish-cancel and NAV-02
  summary reopen have no cases yet), ACCESS (full-scope VoiceOver and largest-text
  rows not reported), STARTUP (offline cold start needs an embedded-bundle build;
  STARTUP-02 needs notifications) and AUTH (Google sign-in, submission half of AUTH-02).
  When M2 adds discoveries and XP, extend the MAP-01 case to assert them.

- 6 December 2026, Google sign-in: configured in the hosted development project
  (Google Cloud Web client, Supabase Google provider, redirect allow-list for
  `wayborn-field-demo://auth/callback`). The app uses the browser-based Supabase OAuth
  authorization-code flow with PKCE and links a Google identity to an existing account
  with the same verified email. Scenarios AUTH-05..07 are specified (change record 0014);
  AUTH-06 runs as a browser test and also needs its phone result. On 6 December 2026 the
  owner reported AUTH-05, AUTH-06 and AUTH-07 passing on an iPhone with development build
  `bb3ee90b` (new native module `expo-web-browser`); see
  [the evidence record](testing/m1-device-evidence.md). AUTH stays planned until the
  submission half of AUTH-02 (M2). Not tested: Android, and a real Google sign-in from CI.

- 6 December 2026, M1 exit review. NAV-01 now runs as two browser cases (paused walk keeps
  its state and totals, active walk keeps recording) and was checked by breaking the
  behavior. The owner reported the remaining M1 functionality working on the iPhone, which
  closes the full-scope ACCESS rows; ACCESS is implemented (change record 0015). NAV-02
  stays with the M2 activity summary, as agreed. Exit criteria against the evidence:

  | Criterion | Evidence | Status |
  | --- | --- | --- |
  | Map opens without network-dependent infinite loading | MAP-04/05 run the real tile deadline logic; STARTUP-01 browser case; iPhone reported opening normally | Met online. Offline cold start on a phone is not tested (needs an embedded-bundle build) |
  | Start is explicit | LIFE-01, NAV-04 (no GPS request while browsing), ACCESS-03 | Met |
  | Denial allows browsing | LIFE-01 browser case and iPhone | Met |
  | Recording survives restart | STORE-01..04 on real SQLite; STORE-01 iPhone force-quit | Met |
  | Resume cannot bridge a gap | GPS domain cases; LIFE-02 iPhone pause/background/resume | Met |

  Still planned after M1, all by design: AUTH-02's submission half, NAV-02 and ISOLATION-02
  (M2 sync and summary), STARTUP-01's offline phone run, STARTUP-02 (notifications), browser
  walk storage, Android, and independent review of the owner-recorded device rows.

- 6 December 2026, D02/D05 for M2: `h3-walk-segments-v1` with the D05 walking thresholds is
  approved as the M2 rules version, provisional until the
  [geography field test plan](testing/m2-geography-field-test.md) (GEO-06) shows the 50 m
  accuracy limit does not cause excessive discovery.

- 6 December 2026, D07 for M2: `xp-rules-v1` (trial) is 10 XP per newly discovered cell with
  cumulative level thresholds of 50 x n x (n - 1); one player level for every XP reason, no daily
  discovery cap, earned XP permanent. Scenarios XP-05 and XP-06 are specified. Revisit after
  GEO-06 and when capture ships.

- 6 December 2026, D06 for M2: every expedition uploads as ordered hashed chunks plus a
  commit, with trial limits (1,000-sample client chunks, 100,000 samples per expedition).
  Chunk boundaries never break a valid segment (GEO-07) or affect loop capture, the
  identity hash covers all samples in order (API-04, API-05), and the sample cap never
  drops recorded data (SYNC-04). Limits are frozen only after the CPU and finalization
  measurements listed in the decision record.

- 6 December 2026, D16 for M2: any walk age is accepted, `clock_ahead` is retryable, implausible
  times are terminal, and no rejection deletes recorded samples (API-06, SYNC-05).

- 6 December 2026: the proposed split of M2 between Ismar and Hanan, with the interfaces,
  branches and still-open decisions, is in [the M2 work plan](m2-work-plan.md). It does not
  change the M2 outcome or exit below; decisions 5, 7 and 8 there need both developers' approval.

- 6 December 2026, M2 backend: migration `202612060001_expedition_finalization` adds the progress,
  expedition, discovery, reward-ledger and raw-sample tables with owner-only row-level security,
  `finalize_expedition` (one transaction, per-player lock, gap-free cursor) and `progress_changes`.
  Database-layer tests in `prototype/map/acceptance/finalization.test.ts` run against the real local
  Supabase (concurrent awards, retries, conflict, rollback, privileges). They are not registered as
  the XP, API or PRIVACY scenarios: those need the submission endpoints, which do not exist yet.
  The runtime spike passed locally on wall time, with a hosted-runtime check still pending ([results](testing/m2-runtime-spike.md)).

- 6 December 2026, M2 submission, validation and staging (no evaluator): pure request validation
  (`src/contracts/validate.ts`, driven by the contract's fixture cases), migration
  `202612060002_expedition_staging` (`stage_chunk`, `staged_expedition`, `expire_staged_chunks`; finalize
  now clears the expiry of committed chunks), database tests for staging, and
  `scripts/check_runtime_compat.py` enforcing the Deno rules. The HTTP endpoints and the evaluator
  integration wait for Hanan's evaluator.

- 6 December 2026, M2 phone-side sync (branch `t3/m2-sqlite-sync`, no endpoint integration): the chunk
  planner and payload builder, SQLite migration v2 (per-walk mode and rules version, the persisted chunk
  plan, sync state, the confirmed cache), a sync worker over a transport port, a trigger controller
  (sign-in, foreground, finish, manual, retry timers) and Activity states for pending, uploading, held,
  rejected and confirmed walks, with a discard that only the player can ask for. The real transport is
  `null` in `src/sync/submissionTransport.ts`, so the app says "Syncing isn't available in this build yet" and
  keeps every walk on the device; it is wired in when the submission endpoints and Hanan's evaluator land.
  Not covered: the real SYNC-01..05, PROGRESS and NAV-02 scenarios (they need the endpoints), and any phone
  run of the new Activity screen. The worker and controller tests use scripted transports, which are test
  doubles and not evidence for those scenarios.

## Milestone 2 — First complete walking-and-discovery alpha

Required feature IDs: `FOG, API, XP, SYNC, RECONCILE, PRIVACY, PROGRESS`.

**Outcome:** a real account walks offline and receives durable confirmed discovery XP
when reconnecting. A second device can recover the same progress.

- Hanan: approved H3 traversal, personal fog, durable segmented trail versus bounded
  display buffer; provisional-to-confirmed map reconciliation.
- Ismar: extend the local Supabase environment and migrations/RLS with authenticated submission,
  idempotency/result lookup, discovery reward transaction, durable outbox, profile totals
  and basic private expedition history. Move synchronization here from the old wave 5.
- Shared contract: immutable payload/hash, rule version, stable result/rejection codes,
  discovery deltas, reward ledger, pagination/cursor policy and session-expiry behavior.
- Tests now: real local database/RLS in CI; two concurrent expeditions sharing one new
  cell; duplicate request and changed-payload reuse; response loss after commit; restart
  offline; account switching; transaction rollback; second-device synchronization.
- Exit: demonstrate the complete loop on two devices, with zero duplicate rewards and
  no data loss. Capture, coins and social screens remain clearly unavailable, not mocked
  as live features. This is the first playable alpha, not the finished product.

## Milestone 3 — Activity specializations, three modes and screen-lock reliability

Required feature IDs: `MODE, BACKGROUND, CYCLING, SPECIALIZATION`.

**Outcome:** a normal walking/running/cycling session works with the phone in a pocket on
supported native builds. Background execution is limited to an explicitly active session.

- Hanan: mode-specific validation, native background sample ingestion, permission loss,
  delayed/batched fixes, interrupted-session boundaries and outdoor route comparison.
- Ismar: changeable Walker/Runner/Cyclist preference, per-start mode chooser, session
  recovery UX, background permission education, native build configuration,
  local write scheduling, complete support-state messaging and energy/performance evidence.
- Tests: supported iOS/Android devices, lock/unlock, low-power mode, OS interruption,
  revoked permissions, explicit force-quit/restart, two-hour walk/run/ride and network changes.
- Exit: no promise of uninterrupted tracking after OS termination; persisted data is
  recoverable and gaps are explicit. Battery/memory budgets pass. If screen-lock behavior
  fails, remain a clearly labeled foreground alpha; do not ship full v1 as a running app.
- Cycling has its own required M3 validation gate. Do not loosen walking rules to accommodate running or cycling.

**M3 implementation status (10 December 2026, in review, nothing on a device yet):** the mode chooser,
per-mode rules (D20 trial values), mode on the wire and in storage, Walker/Runner/Cyclist specialization in
Settings, per-mode statistics and the mode on Activity cards are built and covered by executable cases
(MODE-01..09, CYCLING-01, SPECIALIZATION-01..03). Still open: every device row of
[the M3 evidence record](testing/m3-device-evidence.md), the hosted deployment, field evidence for the provisional D20
values, and the cycling validation gate. See [M3 activity modes](m3-activity-modes.md).

## Milestone 4 — Territory capture and activity cards

Required feature IDs: `CAPTURE, CLAIM, TERRITORY, ACTIVITY`.

**M4 implementation status (11 December 2026, released to the beta, device validation open):** merged to `dev` with
the continuity hotfix, deployed to the hosted project and published over the air. The iPhone checklist and the
two-player exit trial are pending. See [M4 territory capture](m4-territory-capture.md#release-record).

**Outcome:** run/walk to capture cells, see competitors' territory, and review a card
showing the confirmed captured shape, area and duration.

- Hanan: capture geometry/fixtures; small-loop interior versus route-band rules; partial
  takeover; own/other/guild map layers; territory detail; confirmed shape thumbnail geometry.
- Ismar: atomic capture extension to existing expedition finalization, public bounded
  territory projection, capture-event history, private activity cards and image generation.
- Keep one transaction boundary for final expedition effects. Preserve M2 discovery-only
  payload compatibility via explicit rules versions; no second independent award path.
- Freeze D14 mode-specific capture caps before this milestone’s capture implementation.
- Tests: boundary/large/open/self-crossing/gap cases; two-user overlapping commits; image
  area matches confirmed cell union; public territory reveals no private routes/identity;
  historical cards remain stable after later takeovers or resets.
- Exit: two real players can partially capture each other's zone; only eligible cells
  change. Map, card, server and profile agree after retry and on another device.

## Milestone 5 — Progression, coins, cosmetics and goals

**M5 implementation status (10 December 2026, in review):** built and covered locally against the real backend and a
browser; economy values are proposed (D23), the migration is not deployed and nothing was tried on a phone. See
[M5 progression and economy](m5-economy.md).

Required feature IDs: `PROFILE, CHALLENGE, COSMETIC, WALLET, GOALS, MODE_REWARDS`.

**Outcome:** Profile has confirmed XP/coins, inventory/shop and achievements; Goals
has daily/weekly progress and reliable one-time rewards.

- Hanan: effort-balanced mode rewards (D14), confirmed-event aggregation for achievements and daily/weekly objectives;
  test fixtures for overlapping goals, repeated cells, resets and time boundaries.
- Ismar: immutable coin ledger, server-priced cosmetics catalog, atomic purchase/unlock,
  equip UI, wallet history, goal reward claims and profile presentation.
- Agree catalog version, rounding, server time windows, reward caps and spending policy
  before UI integration. Use earned coins only for v1; no real-money purchase assumptions.
- Tests: insufficient funds; simultaneous spends; duplicate purchase; negative/overflow
  amounts; late offline submissions; day/week rollover; device timezone manipulation;
  one expedition completing several distinct goals; replayed achievement events.
- Exit: balances cannot go negative or duplicate; owned cosmetics sync across devices;
  goals clearly distinguish progress, completion and claimed reward.

## Milestone 6 — Friends, activity sharing and notifications

Required feature IDs: `FRIENDS, FEED, NOTIFY`.

**Outcome:** Activity shows friends' opted-in capture cards; an inbox and optional push
notify a player when their confirmed territory is taken.

- Hanan: map/card filtering, sanitized territory thumbnails, zone-loss grouping and
  geographic event fixtures, historical-versus-current territory presentation.
- Ismar: friendship requests/accept/remove/block, audience-aware feed/pagination,
  image access control, reporting/moderation workflow, notification inbox, push tokens,
  preferences, quiet hours and deep links. A server event outbox drives delivery.
- Tests: friend-only cards cannot be fetched by strangers; revoked friendship/blocking
  also revokes image access; duplicate/failing push deliveries do not duplicate inbox
  events; logout revokes account-bound device tokens; reset causes no takeover-alert storm.
- Exit: a real takeover creates one understandable grouped notification and opens current
  territory detail; it never reveals the attacker's live position or discards an active walk.

## Milestone 7 — Guild membership, progress and territory

Required feature IDs: `TEAM`.

**Outcome:** players join/create a guild, see member contributions and guild territory,
with clear membership and role rules.

- Hanan: guild map aggregation and contribution calculations based on authoritative
  capture events, overlap/double-counting fixtures and membership-change cases.
- Ismar: guild creation/invites, permission roles separate from activity specializations,
  changeable roster badges, join/leave/remove, limits, moderation, roster,
  progress overview and secure guild API. Keep individual ownership as the initial
  source of truth; guild aggregation semantics are frozen in D08 before implementation.
- Tests: removed members lose private access; contribution snapshots do not transfer
  unfairly when switching guilds; archived results are not rewritten; two members'
  overlapping cells are not counted twice in current area.
- Exit: two guilds can inspect accurate progress/territory while privacy and role checks
  hold through membership changes and app restarts.

## Milestone 8 — Competitions, seasons and reset events

Required feature IDs: `EVENT, COMPETITION`.

**Outcome:** Guild shows upcoming competitions/standings; Map shows reset timing; a
season ends predictably while preserving lifetime progress and history.

- Hanan: scoring rules, area snapshots, scoring windows, tie/late-submission cases,
  map transition and season-aware capture fixtures.
- Ismar: scheduled event administration, UTC lifecycle/scheduler, eligibility and roster
  snapshots, leaderboards, archival, idempotent reward distribution, reset job and inbox.
- Tests: reset job retries midway; two workers start it; client clock skew; activity
  crossing cutoff; submission after allowed grace; guild switch; ties; reward rerun;
  notification aggregation and old-result replay after season change.
- Exit: rehearsal with two guilds: publish schedule → compete → freeze/finalize scores
  → award once → reset ownership → start new season. Discovery, lifetime XP, wallet,
  cosmetics and historical cards remain intact. New-season captures use capped seasonal
  rewards, never a replay of first-discovery rewards. This is feature-complete beta.

## Milestone 9 — Launch readiness and product validation

Required feature IDs: `DELETE, RELEASE`.

**Outcome:** the entire requested experience is reliable, understandable and enjoyable
on the supported devices; marketing matches delivered capabilities.

- Hanan: broad outdoor testing, density/poor-signal scenarios, long-session performance,
  readable map overlays, accessibility and synthetic anti-abuse regression fixtures.
- Ismar: retention/deletion, backup/restore rehearsal, deployment rollback, redacted
  observability, push/economy/event operational tools, release signing/distribution and
  landing-page copy handoff. Verify account/image deletion and blocked-user behavior.
- Together: full journey playtest; classify failures, review fairness/reward pacing,
  verify branch protections/required checks, archive evidence against exact builds.
- Performance-testing items carried from M8 (load-test before launch, with realistic player counts):
  - The global territory advisory lock (`wayborn-territory`) is taken first by every capture and by the scheduler, so
    captures are serialised. Measure capture throughput and lock wait at launch-scale concurrency, and decide whether to
    shard it (for example by region) or shorten the held section.
  - Seasonal reset archives and deletes every owned cell in one transaction under that lock. Measure it at launch-scale
    territory (time, lock hold, WAL, effect on concurrent captures) and compare with a season-keyed primary key (O(1) reset)
    or batched archiving; `territory_archive` growth and retention also need a decision.
- Exit: no open data-loss, authorization, duplicate-reward or broken-core-flow defects;
  restoration and reset drills pass; device matrix and decision register are closed for
  launch. Feature flags can disable broken subsystems without corrupting existing data.
- Full v1 includes the requested splash/map/start, capture, XP/coins/shop/achievements,
  guild progress/map/competitions, resets, goals, own/friend cards and takeover alerts.

## Milestone 10 — Original Marks of Mastery scope

**Historical sequence. D30 authorized M10.1. Use the current queue above for all remaining work.** M9 retains its
own launch gates and can close independently. No M10 reward, artwork, service or
purchase capability is required for v1. See the [phased M10 plan](m10-marks-of-mastery.md)
and [owner decisions](m10-marks-of-mastery.md#owner-decisions).

- First establish grant, migration and access evidence. Prioritize level rewards,
  three long-term mastery paths, revealed territory owner inspection and recognition
  of equipped cosmetics. Validate the entire earn → equip → recognize loop.
- Ismar owns the backend, data, art integration and native presentation. Hanan owns
  movement, capture and scoring fixtures and field review. Both verify fairness.
- Scope is frozen. Begin only after M9 stabilization and separate authorization.
  [Duo Parties](m10-group-adventures.md) follow progression and social inspection.
  Equal division is approved in principle. Review takeover, privacy and unranked
  settlement rules before activation. Validate joint play before later slices.
- Later slices cover private territory comparisons, friendly series, guild legacy,
  official editions and the earned shop. Gems and payments stay outside M10.
- Exit requires verified upgrade and replay without duplicate awards, authorized
  projections under fog and blocks, production art, device and rollback evidence.
  No implementation, release, season start or frozen contract change is implied.

## Optional expansion after v1

Exploration chests after eligibility/reward decisions. Cycling is part of full v1
and must pass independent mode/balance/device validation in M3–M5. Paid currency, trading, chat and live friend locations are
not authorized scope by implication. Do not let these delay the requested full experience.

## Milestone acceptance and estimation

Each milestone receives a demonstration on the integrated branch and scenario evidence,
not a percentage inferred from files/screens. PRs identify milestone, feature and scenario
IDs, prerequisites, changed contracts, expected result, red/green evidence and rollback.
Keep a small demonstration dataset with two accounts, two guilds, one contested zone,
one offline expedition, one goal rollover and one upcoming season. Synthetic data only.

Do not invent calendar deadlines. At M0 each developer estimates small tasks after the
spikes; measure actual completion in M1/M2 and forecast the remaining milestones from
that evidence. Re-estimate when decisions change. Leave explicit integration/field-test
capacity within each milestone rather than reserving it for M9.
