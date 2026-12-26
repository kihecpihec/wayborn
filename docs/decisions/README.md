# Product and engineering decision register

## D31 · Competition and social expansion

**Confirmed priorities and owner requirements, open implementation decisions.** See the [single approval register](next.md) for S1–S5 first, subsequent votes, conflicts with M10 and configurable experiments. D31 changes planning order only. D27–30 continue to govern existing behavior.

A deadline is a milestone entry/exit gate until the team agrees calendar dates.
`Accepted direction` comes from the user's requested flow. `Trial` values permit
repeatable development tests, not a claim of validated production balance. Record
measured evidence, final value, rules version and reviewer before closing a decision.
A blocked dependent feature must not silently invent its own constants.

| ID | Decision and current direction | Owner / review | Deadline | Evidence required |
| --- | --- | --- | --- | --- |
| D01 | Accepted direction: map-first launch, foreground walking alpha; full v1 walking/running/cycling while screen locked. Force-quit is interrupted/recoverable, not uninterrupted tracking. | Hanan / Ismar | Spike M0; release support frozen before M3 exit | Actual iOS and Android devices, lock/permission/termination traces, battery measurements |
| D02 | Accepted 6 December 2026 (resolution and role): H3 resolution 11 for all game geography (discovery, fog, XP, later territory). Segmented GPS coordinates stay the source of truth for activities, routes and distance; H3 cells are derived and need not be drawn as hexagons. Still open: approving `h3-walk-segments-v1` traversal, its 85° support limit and server parity as the M2 production rules version. | Hanan / Ismar | Resolution: closed. Traversal version: before M2 H3 persistence | Accepted by Ismar and Hanan; traversal needs GEO-01/GEO-05 against the M2 server evaluator plus a field walk |
| D03 | Accepted 6 Dec 2026 (D15): a valid closed loop captures and permanently reveals the whole enclosed area; capture earns area-based capture XP, not discovery XP. Trial thresholds from the original design: 25 m closure, 150 m minimum path, 1 ha interior, 1 km perimeter; reject self-crossing interiors. Thresholds remain open. | Hanan / Ismar | Before M4 capture code | Small/large/open/interrupted loops and privacy-consistent map previews |
| D04 | Superseded in part by D15 (6 Dec 2026): territory is visible only inside the viewer's revealed map and shows the current owner's public in-game display name (never a Google/real name or email). Still private: raw tracks, live position, start/end points, exact capture times, activity cards and images (audience-controlled). Decide public update cadence and notice wording. | Ismar / Hanan | Before M4 public API | Two-user access tests, revealed-area filtering, rate/viewport limits, privacy walkthrough |
| D05 | Accepted 6 Dec 2026 as provisional for the M2 walking alpha: 50 m accuracy, 3 m jitter, 4 m/s speed, segment break after more than 15 s. Provisional until the real-world tests in the field test plan show the 50 m accuracy limit does not cause excessive discovery. Running/cycling need separate versions before M3; define wall-clock freshness and quarantine after jumps. | Hanan / Ismar | Walking before M2; running/cycling before M3 | Field test plan (open area, dense streets, stationary jitter, signal interruption) with recorded cell counts; controlled route replay; clock skew, long silence and recovery |
| D06 | Accepted 6 Dec 2026 for M2 as trial values: no fixed activity-duration limit; every expedition uploads as ordered, immutable, hashed chunks plus a final commit (no single-request path). Starting limits: client chunk 1,000 samples, server up to 2,000 samples and 256 KB per chunk, 100,000 samples per expedition, 2 samples/s average density, 5 open uploads and 60 chunk requests/minute per user, uncommitted chunks expire after 7 days. Limits are frozen only after the CPU and finalization measurements below. | Ismar / Hanan | Before M2 submission | Measured per-chunk evaluation CPU, maximum-size finalization time, real payload sizes, one maximum-length route, chunk retry/lost-response and boundary-invariance tests |
| D07 | Accepted 6 Dec 2026 for M2 as trial values (`xp-rules-v1`): 10 XP per newly physically discovered cell; cumulative XP to reach level n is 50 x n x (n - 1). One player level for every XP source; each source is its own ledger reason. No daily discovery cap; earned XP is permanent. Discovery and capture XP are separate reasons (D15). Revisit after GEO-06 field data and again when capture ships. Earned coins only; purchases server-priced and atomic. Define coin sources/sinks, goal/season caps and late offline reward policy before M5. | Ismar / Hanan | XP before M2: closed; capture XP before M4; economy before M5 | Ledger/replay/concurrency tests; GEO-06 cells-per-100-m data for pacing; playtest progression pacing and abuse cases |
| D08 | Trial: one guild per player; individual cell ownership persists, current guild area is a union of current members' cells. Competition roster/contributions snapshot at event start; switching does not move earned competition score. | Ismar / Hanan | Before M7 | Join/leave/remove/overlap fixtures; define all exceptions and eligibility cooldown |
| D09 | Trial: schedules stored UTC and displayed in device timezone; server receipt time determines competition eligibility. No retroactive score from late offline activity; crossing activities need an explicit split/attribution rule. Daily/weekly goal windows and reset cadence must be published. | Ismar / Hanan | Goals before M5; events before M8 | DST/timezone/clock-skew/cutoff/tie cases, offline UX and scheduler retry rehearsal |
| D10 | Trial device budgets: cached map usable within 3 s after launch, local pause feedback within 200 ms, crash loses at most 5 s of accepted samples; two-hour screen-lock session adds at most 10 battery percentage points over idle, with no monotonic memory growth. Measure before promising. | Hanan / Ismar | Initial measurement M1; approved budgets M3 | Named reference devices/OS/build, cold/warm starts and matched idle measurement |
| D11 | Native iOS/Android are target products; web remains demo/inspection until a browser persistence and permission strategy passes the same recovery tests. Select one physical reference device per platform available to the team. | Ismar / Hanan | Before M1 implementation | Device inventory, native development build, documented supported OS range and CI tooling |
| D12 | Decide raw-track retention, deletion completion window, sanitized card/image retention, backup expiry and restore restrictions. No production collection until documented. Use synthetic data in dev/CI. | Ismar / Hanan | Before external beta data collection | Deletion/retention tests and backup/restore drill; document handling of public territory references |
| D13 | Accepted direction: free changeable Walker/Runner/Cyclist preference, displayed in guild separately from permissions. Choose Walk/Run/Cycle at every start; lock recorded mode; v1 switches by finishing and starting a new activity. No retroactive reward/score changes. | Ismar / Hanan | Preference/mode selection M3; guild display M7 | Cross-device preference, independent mode choice, unchanged permissions and immutable offline/retry payload tests |
| D14 | Open numeric balance: equal base first-discovery XP per eligible cell across modes; separate effort-balanced activity/goal rewards, cycling capture limits and mode-aware guild objectives. Define representative equal-duration fixtures, fairness tolerance, caps and exploit checks before formulas ship. No automatic multiplier merely for selecting a mode. | Hanan / Ismar | Mode limits M3; capture caps M4; rewards M5; competition scoring M8 | Representative walks/runs/rides, reviewed expected reward ranges, caps/replay tests and guild contribution playtests |
| D15 | Accepted 6 December 2026: core territory gameplay. See the D15 record below. Amended 12 December 2026 (D24): owners' current appearance is shown with their display name. | Ismar / Hanan | Rules before M2 schema; open points before M4 | Two-user capture/steal fixtures; revealed-area visibility tests |
| D16 | Accepted 6 Dec 2026 as trial for M2: any walk age is accepted; the server stores its receipt time separately from claimed times; finishedAt more than 10 minutes ahead of server time is retryable `clock_ahead`; implausible times are terminal; a rejection never deletes recorded data. See the D16 record. Competition eligibility by server receipt time stays with D09. | Ismar / Hanan | Before M2 submission | Controlled-clock server tests, phone clock-skew walk, restart with a held walk |
| D17 | Accepted 7 Dec 2026 by Ismar (Hanan reviews; his approval does not block UI work): product decisions from the design system. Mandatory authentication, tabs usable during an adventure, M2 starts a Walk directly, recovery is Finish and save or Discard, "adventure" as the player-facing term, the fog reveal style, area display, 8-character passwords, code resend, display names, recapture XP and the first-capture explanation. See the D17 record. | Ismar / Hanan | Navigation, fog, recovery and copy before M2 exit; auth values before M2 exit; capture items before M4 | NAV-06/07, FOG-04/05, PROGRESS-03/04, AUTH-08..10, CAPTURE-05; device evidence for tab switching during a recorded walk |
| D18 | Accepted 9 Dec 2026 by Ismar (product decision; Hanan informed, his approval does not block it): automatic GPS recovery for the foreground walking alpha. Weak or temporarily unavailable GPS never stops the location watcher; rejected samples break the segment (amended 10 Dec 2026: continuity follows reliable reception, see the D05/D18/D22 amendment); 15 s without a fix shows signal lost; 60 s of unreliable reception notifies the player while the search continues; the first valid fix resumes tracking on a new segment; gaps never earn distance, discovery or XP; active time counts only within 15 s of the last valid fix. Manual pause and background interruption are unchanged. See the D18 record. | Ismar / Hanan | Before M2 exit | LIFE-06..10; field walk under cover and in a dense street with recorded segments and active time |
| D19 | Accepted 9 Dec 2026 by Ismar (product decision; Hanan informed): background adventure tracking in native builds, replacing the foreground-only limitation for explicitly started adventures. While-using access only, a user-started tracking task (iOS indicator, Android foreground service), collection only during an active adventure, and a task left by a force-quit is discarded at launch. See the D19 record. | Ismar / Hanan | Before M2 exit | LIFE-11..13; BACKGROUND-01..03 on iPhone and Android: screen lock, another app open, permission revoked, force-quit and recovery |
| D20 | Provisionally accepted for beta testing on 10 Dec 2026 (Ismar; adjustable on real-world evidence, not validated): per-mode movement rules and the mode on the wire. Walking keeps D05. Running (`h3-run-segments-v1`): 50 m accuracy, 3 m jitter, 8 m/s, 15 s gap. Cycling (`h3-cycle-segments-v1`): 50 m accuracy, 3 m jitter, 15 m/s, 10 s gap. The mode is sent with every chunk and the commit; a mode is valid only with its own rules version; conflicts under one expedition ID are refused. First-discovery XP is identical in every mode (D14). See the D20 record. | Hanan / Ismar | Walk/Run/Cycle trial before M3 device testing; final values before M3 exit | MODE-01..09, CYCLING-01; representative walks, runs and rides on both reference phones (GPS speed noise, stop-and-go, tunnels, vehicle rejection); CYCLING-02 device budgets |
| D22 | Agreed 10 Dec 2026 as provisional beta values: territory capture rules `capture-rules-v1`, identical in every mode. Resolves the open parts of D03, D07 (capture XP), D14 (capture caps), D15 and D17 (usernames, explanation timing). See the D22 record. | Hanan / Ismar | Before M4 release | CAPTURE-01..13, CLAIM-01..06, TERRITORY-01, PRIVACY-01; field walks and two-player trial |
| D23 | Accepted 12 Dec 2026 by Ismar, with adjustments (first proposed 10 Dec 2026): M5 economy `economy-v1` as built, plus one shared daily distance goal (Walk 3 km, Run 4 km, Cycle 10 km, proportional), a revisit route for the discovery goal and a 24 h late claim window. See the D23 record. | Ismar / Hanan | Before M5 release (done); Hanan to review | WALLET-01..03, GOALS-01..08, COSMETIC-01..08, CHALLENGE-01, MODE_REWARDS-01..05; playtest pacing |
| D24 | Accepted 12 Dec 2026 by Ismar: extended character personalization (base characters, skin tones, hairstyles, hair colours, eyes, facial hair, details; all free), the Founder's Crown for two named accounts, and owners' current appearance shown with their display names (amends D15). Design page 07b. See the D24 record. | Ismar / Hanan | Before M5 release; Hanan to review | COSMETIC-04..08, TERRITORY-03, PRIVACY-03; two-player check on devices |
| D25 | Accepted 13 Dec 2026 with amendments: M6 social contract. Friends by display name; sharing is Private or Friends only (no public audience) for any confirmed adventure, widened to Everyone by [open profiles](next.md#23-december-2026--open-profiles); shape-only zone snapshots or summaries; grouped takeover events; inbox always complete; real iOS push (new native build) as optional transport. See the D25 record and `docs/m6-social.md`. | Ismar / Hanan | Before M6 release | FRIENDS-01..07, FEED-01..06, NOTIFY-01..11 |
| D26 | Accepted 13 Dec 2026 by Ismar (answers to the M7 consultation; Hanan to review): guild rules `guild-rules-v1`, trial values. One guild per player; join by request or open guild, or by a friend's invitation; Leader/Officer/Member permissions; 30 members; 24 h wait after leaving or removal; contribution is the member's currently held area. Closes the open parts of D08 for M7. See the D26 record and `docs/m7-guilds.md`. | Ismar / Hanan | Before M7 release | TEAM-01..14 |
| D27 | Accepted 14 Dec 2026 by Ismar (approval of the M8 proposal with amendments): competition rules `competition-rules-v1`, trial values. Weekly rounds, claimed-ground scoring with diminishing returns, 15-member size balance, individual boards per mode, 24 h review, coin rewards, protected guild ground, transactional seasonal reset, a beta preseason before an explicitly scheduled official Season 1 (8 weeks). Amends D22 item 6 (no hard XP cap). Revised 14 Dec 2026 (no fixed founding season). See the D27 record and `docs/m8-competitions.md`. | Ismar | Before M8 release | COMPETITION-05..12, EVENT-03..06, CLAIM-07, CAPTURE-17 |
| D21 | Accepted 10 Dec 2026 (Ismar, after the first iPhone review of M3): idle foreground positioning is separate from adventure recording. With permission, the open Map in the foreground reads the position to show and centre the pixel avatar; it is kept in memory only and never records a route, reveals fog or awards XP. Background collection stays limited to active adventures (D19). Opening a screen never asks for permission; recenter may, after an explanation. | Ismar | Beta | MAP-07..10, LIFE rules; iPhone checks in the M3 device evidence |
| D28 | Accepted 14 Dec 2026 by Ismar (M9A audit review): the target is public App Store readiness, and TestFlight continues until the release blockers are resolved. Raw GPS samples are kept at most 90 days (proposed maximum, to be documented with necessity, deletion and backup policies); Sign in with Apple is added alongside Google and email; production gets its own Supabase project and the current project becomes staging; iOS first, Android deferred; beta data is preserved in staging and production starts as a fresh world (no player data is deleted or migrated yet). See the D28 record and `docs/m9a-environment-and-recovery-plan.md`. | Ismar / Hanan | Before the public launch | Policy text, deletion and retention tests (DELETE-01/02), Apple sign-in device test, staging rehearsal, restore drill |
| D29 | Accepted 15 Dec 2026 by Ismar (M9 retention review): daily batched deletion of committed raw GPS samples 90 days after server receipt, with at most one documented 30-day anti-abuse hold per explicitly flagged adventure; future gameplay (including M10 parties) must settle from derived records and may not extend raw retention without a new decision; moderation reports 12 months after resolution; terminal push outbox rows and tickets 30 days; economy records are not kept per player after erasure (only genuinely anonymized aggregates where a need is shown); backups, including our own dumps, expire within 30 days. See `docs/m9-retention-and-erasure.md`. | Ismar / Hanan | Before the public launch | DELETE-01/02, retention suite, hosted schedule only after approval |
| D30 | Accepted 16 December 2026 by Ismar (implementation of M10.1 Progression & Mastery): M10 decisions 01 to 06 unchanged, the six backdrop unlocks of the design handoff, global backdrop customization, and server-owned `progression-v1` rewards. Amends D23 and D25. See the D30 record. | Ismar / Hanan | Before M10.1 release; Hanan to review | PROGRESSION, MASTERY, SHOWCASE; iPhone animation evidence |
| D31 | [Competition and social expansion](next.md). Priorities and future scope confirmed, rules and balancing open. | Ismar / Hanan | S1–S5 before SCOREBOARD, later rows per feature | Catalog fixtures, approved design and delivery gate |

## M10 direction · Accepted for planning on 15 December 2026

Ismar approved Marks of Mastery as the next gameplay expansion, separate from M9.
Prioritize level rewards, mastery and recognition of equipped cosmetics through
authorized territory inspection. [The M10 roadmap](../m10-marks-of-mastery.md)
records the phases, dependencies and [pending product votes](../m10-marks-of-mastery.md#owner-decisions).
Ismar approved equal party splitting in principle and froze the scope. After M9
stabilization, prioritize progression, social inspection and duo Parties before
advanced rivalries and optional economy work. Decision 20 includes the proposed
rival takeovers, partition, delayed settlement and scoring rules, still pending.
This approval leaves D23–D27, existing progress, Founder exclusivity, beta rules,
privacy and competitive eligibility intact. No implementation, commerce, launch,
migration or deployment is approved. Record later decisions against their vote IDs
before changing the corresponding specifications.

## D30 record: M10.1 Progression & Mastery (accepted 16 December 2026)

Ismar approved implementation. The exact schedules are the approved votes 01 to 06 in
[the M10 roadmap](../m10-marks-of-mastery.md#owner-decisions); scope, staging and release
steps are in [M10.1 progression](../m10-1-progression.md).

1. **Votes 01 to 06** are accepted unchanged: level Coins, level equipment, reconciliation of
   existing players, qualifying mastery days, honors and the single pinned objective with
   Triple compass.
2. **Backdrops.** Sunward Meadow is free; Beacon Coast at level 10; Frost Pass at level 50;
   Bloom Grove, Harvest Ridge and Hollow Ruins at 20 Pathfinder, Wayfarer and Loopkeeper days.
   Unlocks are permanent, automatic and retroactive. One equipped backdrop applies to every
   character showcase.
3. **Objectives** that are completed stay pinned until removed or replaced.
4. **Entrances.** The most recently equipped eligible entrance takes priority, except during
   an explicit preview.
5. **Visibility.** An authorized full character profile shows the equipped backdrop. Inventory
   and unlock history stay private.
6. **Activation.** Rewards start only when the operator runs activation on an environment, so
   an app update or a migration alone grants nothing.

Not approved here: Parties, inspection and highlight showcases (votes 07 and 08), later M10
phases, premium currency and payments.

## Decision record format

ID; status (open/trial/accepted/superseded); concrete rule; alternatives and reason;
owner; reviewer; effective rules/schema version; supporting scenario IDs and evidence;
impact on old clients/pending expeditions; rollback or migration; milestone deadline.
Do not fill reviewer/evidence with invented approvals or unperformed device tests.

The product direction is accepted; numeric trial settings and policy details above
remain open until reviewed. Missing background support is a release blocker for full
v1, not permission to quietly narrow the user's requested product.

### D15 accepted: core territory gameplay

Status: accepted, 6 December 2026, by Ismar and Hanan. Supersedes the parts of
D03, D04 and D07 named in their rows.

1. Players permanently discover the world through physical movement. Discovery
   is personal and is never removed.
2. Completing a valid loop captures the enclosed area and reveals it to the player.
3. Players can take the overlapping portion of another player's territory; only
   the overlap changes owner.
4. Territory shows its current owner's display name (see 10), but a player only
   sees territory inside their own revealed map. This replaces the earlier direction of
   anonymous territory visible beyond fog.
5. Losing territory never removes discovery or XP already earned.
6. Discovery XP and area-based capture XP are separate rewards with separate
   reason keys; neither is recalculated when ownership later changes.
7. H3 resolution 11 is the geographic foundation (D02); continuous segmented GPS
   tracks remain the record for routes, distance and Strava-like history.

Clarified and approved the same day:

8. Capturing an area permanently reveals its interior to the capturer, even after
   the territory is lost. This capture reveal is separate from discovery.
9. Capture awards area-based capture XP only, never discovery XP. Physically
   moving through a capture-revealed cell later can still award its one-time
   discovery XP. The visible map is the union of discovered and capture-revealed cells.
10. Territory shows a public in-game display name chosen for Wayborn. It is never
    the Google name, real name or email. Before their first capture, players are
    told that their territory and display name are visible to players who have
    revealed that area.

What M2 builds for this, without building capture: movement discovery rows keyed
by user + cell (the only source of discovery XP); reward rows keyed by user +
reason + key so a later `capture_area` reason needs no migration; fog reconciliation
that can later union a separate capture-reveal set; the full segmented track kept
with each expedition so M4 can evaluate loops server-side; rules versions per
expedition so M2 results never change when capture rules ship. M2 adds no display
name, capture-reveal table or ownership table.

Still open before M4 (do not invent values): capture XP per area, caps, display-name
rules (uniqueness, moderation, changes) and stealing rules (cooldowns, protection)
under D14, plus the exact visibility notice wording.
Spec changes this requires: TERRITORY rules and TERRITORY-01, PRIVACY rule 2 and
PRIVACY-01, and the CAPTURE interior rule. This record and AGENTS.md state D15 in
prose; the feature contracts change in a reviewed specification PR.

### D18 accepted: automatic GPS recovery (foreground walking)

Rules 2 and 5 are amended by the
[continuity amendment](#d05-d18-d22-amendment-signal-continuity-separate-from-movement) of 10 December 2026.

Status: accepted 9 December 2026 by Ismar as a product decision; implemented without
waiting for Hanan's approval, which does not block it. Ismar also approved the 15 s active-time
grace period and the new GPS warning copy on 9 December 2026. Supersedes the 8 December choice
(recorded under D17) that a rejected fix stops the adventure. Contract change record:
`docs/specifications/changes/0024-automatic-gps-recovery.json`.

Rules (lifecycle only; the D05 sample rules, `validWalkFix`, the walking reducer and the
server's recomputation are unchanged):

1. Weak or temporarily unavailable GPS never stops the foreground location watcher or ends
   recording. A watcher error or a failed start is retried while the adventure records or
   searches.
2. A sample the D05 rules reject is not counted and breaks the route segment.
3. 15 s without any fix: the adventure shows signal lost and the segment is broken
   explicitly (D05: more than 15 s is a new segment).
4. 60 s of unreliable reception (rejected samples or no fix): the player is notified
   (map notice and a warning haptic); the search continues. The same applies to the GPS
   search before the first fix, which no longer gives up after 15 s.
5. The first valid fix resumes tracking automatically on a new segment. A gap never
   earns distance, discovery or XP (no bridging).
6. Active time counts only within 15 s of the last valid fix (the D05 gap tolerance). During
   sustained unreliable reception it stops, and it resumes with the next valid fix. The
   clock never runs backwards.
7. Manual pause and the M2 background interruption are unchanged: tracking stops until the
   player resumes, and resuming waits for a valid fix.

Alternatives considered: stopping the adventure on a rejected fix (previous behaviour; one
bad reading under trees ended recording), and requiring several consecutive valid fixes
before resuming (not adopted: the first valid fix already starts an unbridged segment, and
the server recomputes everything). Evidence still required: a field walk under cover and in
a dense street on both reference phones, recording segments, active time and cells.

### D19 accepted: background adventure tracking

Status: accepted 9 December 2026 by Ismar after beta testing on a real iPhone, where leaving the app
stopped tracking and resuming after a pause asked for location again. Supersedes the foreground-only
limitation of D01 and M2 for native builds. Contract change record:
`docs/specifications/changes/0025-background-adventure-tracking.json`.

Rules (the D05 sample rules, D18 recovery, the walking reducer, discovery, storage, the submission
contract and server-side recomputation are unchanged):

1. Native builds keep recording while the screen is locked or another app is open, using Expo
   Location's background task with Expo TaskManager. The browser cannot, and still interrupts the
   adventure when the page is hidden.
2. Only "while using" access is requested. The tracking task is started by the player's explicit
   start or resume (iOS shows its status-bar location indicator; Android runs a visible foreground
   service). Wayborn never requests "Always" or Android background-location access, so ACCESS_BACKGROUND_LOCATION
   stays blocked and the Play background-location review is not triggered. A foreground service
   declaration is still needed for a Play release.
3. Location is collected only between an explicit start or resume and the next pause, finish or
   interruption. Readings that arrive at any other time are discarded unrecorded.
4. Resume after a pause never asks for location again while access is granted. Access revoked
   meanwhile ends tracking visibly at the last accepted point (no silent retry loop).
5. Pause, signal loss, jumps and gaps still break segments; background time earns nothing unless
   valid fixes arrive, and a gap is never bridged.
6. Force-quit, crash or operating-system termination ends tracking. A task left by the earlier
   process is stopped at launch before anything is recorded; the persisted draft is offered for
   recovery as an interrupted adventure and the missing interval is never connected. Android may
   kill the process when the app is swiped from recents on some vendors (dontkillmyapp.com).

Alternatives considered: asking for "Always" access (rejected: a bigger permission, an Android store
review, and not needed because a user-started task works with while-using access), and a
silent-push or significant-change relaunch to continue after termination (not adopted: termination
is recoverable, not uninterrupted, per D01). Evidence still required: lock-screen and other-app
walks on both reference phones, battery measurements, and force-quit recovery traces
(BACKGROUND-01..03).

### D17 accepted: product decisions from the design system

Status: accepted 7 December 2026 by Ismar; Hanan reviews, without blocking implementation.
The fog and reveal style was originally Hanan's call under item 11 of the
[M2 work plan](../m2-work-plan.md). On 8 December 2026 Ismar took ownership of the
whole design implementation, including the fog renderer (see the ownership change in
[the roadmap](../08-development-roadmap.md)). Hanan reviews the PRs, but his approval is
not a prerequisite for implementing this visual direction. Source: `design/DESIGN_GUIDELINES.md` §9 and
`design/DEV-SPEC-CHANGES.md`. Contract change record:
`docs/specifications/changes/0020-design-system-decisions.json`.

1. **Mandatory authentication.** No route renders the Map or a tab without a valid
   session. A valid session skips account entry. New players finish onboarding first.
   Location stays contextual.
2. **Tabs during an adventure.** The five tabs stay visible and usable while an adventure
   waits for a fix, records, is paused or awaits recovery. Only an open finish confirmation
   blocks them. Switching tabs never pauses, finishes or discards. Recording state lives
   in the session layer above the tab routes. Other tabs show an active-adventure banner
   above the tab bar. Backgrounding still interrupts the M2 foreground alpha (LIFE-02).
3. **M2 starts a Walk directly.** Mode selection (design M2-02) arrives in M3 with D13.
4. **Recovery after an interruption** offers Finish and save (finish with totals up to
   the last accepted sample and queue once) or Discard (destructive confirmation). No
   Continue in M2. Dev's recovery already finishes the draft at its last stored sample
   ("Keep this walk"), so this is a copy and placement change. STORE-01's wording
   ("recovery starts a fresh segment") still reads as resume; STORE is implemented, so
   its wording and handler are aligned in the implementation PR, not here.
   **Amended 25 December 2026:** Continue is offered too, until three hours after the
   last reading ([decision](next.md#25-december-2026--continuing-an-interrupted-adventure)).
5. **Terminology.** "Adventure" is the player-facing activity; "Walk" is its type
   (later Run and Cycle). Contracts, storage and APIs keep *expedition*.
6. **Fog reveal.** Revealed ground clears the fog to the unchanged basemap terrain. No
   gold or coloured cell fill. Pending ground has only a thin dashed outline (2 px,
   4 on 4 off); confirmed ground has none. A rejection returns pending-only ground to
   fog and never touches confirmed discovery. Capture-revealed ground looks the same.
   This supersedes the gold treatment in [the M2 fog layer note](../m2-fog-layer.md).
7. **Area and places.** Places (H3 resolution-11 cells) for counts and XP, area for
   headlines and totals. Round to the nearest 100 m²; m² below 10,000 m², otherwise
   hectares with one decimal. Zero new places reads "No new ground this time".
   **Amended 24 December 2026 (Ismar):** ground is a number of cells everywhere ("14 cells"), never m² or
   hectares. The unicorn captures cells too. Only the capture limits still name an area ("4 km²").
8. **Passwords and codes.** At least 8 characters; 6-digit email codes; two-step
   recovery; resend with a visible cooldown and server rate limiting.
9. **Display names.** Usernames are unique, changeable and moderated in-game display
   names, shown on territory.
10. **Capture (M4).** Recapturing your own ground pays no capture XP. The first capture
    shows a one-time ownership explanation (design MAP-24), persisted per account.
11. **Native tabs.** Platform-native tabs with fallbacks on unsupported OS versions.

Decided by Ismar on 8 December 2026 (authentication step, after the first iPhone
review): the resend cooldown is 30 seconds, matched by the hosted project's minimum
interval between emails; onboarding progress belongs to the account (stored in the
account's Supabase user metadata) while location permission stays a per-device
setting; the 8-character minimum applies when a password is set and never blocks an
existing account from signing in. See [authentication and onboarding](../auth-onboarding.md).

Decided by Ismar on 8 December 2026 (World Map and adventure step, after the iPhone
review): the location and safety explanation lives in onboarding (ENT-06, ENT-11), and
the Map shows the same explanation in context only before a location request onboarding
did not settle, with no permanent text on the idle Map (ACCESS-03 changed, change record
0022). Weak GPS kept Hanan's existing behaviour at the time (a rejected fix stopped the
adventure); superseded on 9 December 2026 by D18 (automatic recovery). The adapted states
for an interruption in the same session (M2-14 panel with Resume) and the "Interrupted ·
Walk" recovery banner are approved. See [World Map and adventure](../m2-world-map-adventure.md).

Still open (do not invent values): resend limits per hour, code invalidation on
resend, any password rule beyond length, display-name
rules (characters, length, normalisation, reserved words, moderation, change
frequency), minimum supported iOS and Android versions and the fallback tab and banner
styling, first-capture trigger timing and copy, and which surfaces use area or places
beyond the designs. D15's open points are unchanged.

### D16 accepted: clock skew and late submissions for M2

Decided 6 December 2026 by Ismar (Hanan to review in the PR). Trial values.

- The server accepts a walk of any age. Discovery is personal and permanent and M2 has no
  competition, so lateness harms nobody, and an age limit would discard walks recorded
  during a long period without data. The server stores its own receipt time next to the
  claimed times and never overwrites it; competitions use receipt time later (D09).
- If `finishedAt` is more than 10 minutes ahead of the server's time at commit, the
  commit fails with the retryable `clock_ahead`. The app tells the player to check the
  phone's date and time. The walk stays queued and is accepted once the clocks agree.
- Terminal rejections: `finishedAt` before `startedAt`, `startedAt` before 1 January 2026
  UTC (before the project existed, so zero or garbage timestamps fail), samples outside
  the activity (`sample_outside_activity`) or not strictly increasing (`out_of_order`).
  Terminal rejections change nothing on the server.
- No automatic clock-offset correction; it would break if the player corrects the clock
  between recording and upload.
- Incorrect timestamps never cause recorded activity data to be lost. Sample times come
  from the location provider's fixes, and a recorded sample is stored whatever its time
  looks like. A rejection, terminal or retryable, never deletes the local samples: the
  walk stays stored with its reason until the player discards it, so a later rules
  version, a corrected clock or a repaired walk can still be submitted.
- Timestamps can be faked to slow a fast movement down; this is the accepted anti-cheat
  limit in the architecture and is future work.

### D07 accepted: discovery XP and level schedule for M2

Decided 6 December 2026 by Ismar (Hanan to review in the PR). All values are versioned
trial values, `xp-rules-v1`, not validated production balance.

- A cell physically discovered for the first time by a user is worth 10 XP, a whole
  number. The amount is the same for walking, running and cycling (D14) and is not
  scaled by distance, speed or time of day.
- Cumulative XP to reach level n is 50 x n x (n - 1): level 2 at 100, 3 at 300, 5 at
  1,000, 10 at 4,500, 20 at 19,000. A level is the highest n whose threshold the
  player's total XP has reached; level 1 starts at 0 XP.
- There is one player level. Every present and future XP source (discovery, area-based
  capture, quests, achievements) adds to the same total through its own ledger reason
  and reward key. Reasons never share a key, so a source can be priced, capped or
  retired without touching the others. M2 implements only the discovery reason.
- A ledger row stores its amount and rules version when it is written and is never
  rewritten. Earned XP is permanent: losing territory, a season reset or a later rules
  version never removes it. Level is derived when read from total XP and the stored
  curve version, so a later curve changes levels, not earned XP.
- There is no daily or per-expedition cap on discovery XP in M2. Only unique cells
  earn, and movement is bounded by the D05 speed limit. Caps for capture, quests and
  seasons are decided with those rewards.
- Revisit the amount and curve after GEO-06 field data (cells per 100 m) and again
  when territory capture is implemented. Not decided here: capture XP per area,
  quest/achievement amounts, coin economy.

### D06 accepted: always-chunked upload without a duration limit

Decided 6 December 2026 by Ismar (Hanan to review in the PR). Every number below is a
trial value; none is frozen until the measurements at the end of this record are done.
Supabase Edge Functions allow 2 s CPU, 256 MB memory and 150-400 s wall time per
request (checked 6 December 2026). The binding limit is CPU per request, not activity length.

- Recording has no duration limit. The phone keeps the whole track in SQLite until the
  server confirms the expedition.
- There is one upload protocol. A walk is one or more ordered chunks of contiguous
  sample sequences, each with its own SHA-256, followed by a commit. A short walk is one
  chunk plus the commit. A retry of a chunk with the same hash succeeds; a different
  hash for the same chunk conflicts.
- Starting limits: client chunk 1,000 samples (about 65 KB); server accepts up to 2,000
  samples and 256 KB per chunk; 100,000 samples per expedition (about 28 hours at 1 Hz);
  samples averaging at most 2 per second over the activity; 5 open uploads and 60 chunk
  requests per minute per user; chunks left uncommitted expire after 7 days. Expiry is
  safe because the phone keeps its copy until confirmation.
- Chunks are transport only. The server carries the last accepted fix and segment state
  from one chunk to the next, so a chunk boundary never breaks a valid GPS segment:
  evaluating a track in one pass or split at any sample boundary must give identical
  cells and distance (GEO-07). The segment between the last sample of one chunk and the
  first of the next is evaluated like any other.
- Samples keep their global sequence and segment IDs. Chunk indices and sizes never
  appear in results or rules, so loop-based capture (M4) evaluates the complete ordered
  track at finalization and is not affected by how it was chunked.
- The expedition's identity hash is computed over all samples in order (canonical
  form), not over the chunk list. The commit sends the sample count and that content
  hash; the server recomputes it from the staged chunks and rejects a mismatch. The
  same track sent with different chunk sizes is therefore the same expedition (API-04).
- A commit with a missing chunk is retryable and grants nothing. Only the commit runs the
  atomic discovery and reward transaction, so a partial upload never grants anything.
- The sample cap limits submission, never recording. The recorder keeps writing every
  sample to SQLite and never drops one to stay under a cap. Before an expedition reaches
  the cap the app warns, finishes it safely and continues in a new expedition with its
  own segment and no bridged gap, and tells the player. Every recorded sample is
  eventually submitted (SYNC-04).
- Server limits protect resources, not activity length; they are per chunk and per user.

Measure before freezing the limits (D06 evidence):

1. Evaluation CPU per chunk on the chosen server runtime, for dense street and open
   area tracks, at 1,000 and 2,000 samples.
2. Time and database cost of finalizing a maximum-size expedition (100,000 samples,
   thousands of new cells) in one transaction, including under a concurrent request.
3. Real payload sizes and sample rates from device walks, and one maximum-length route.

### D02 accepted: resolution 11 and the role of H3

Status: accepted for resolution and data role, 6 December 2026. Decided by Ismar
and Hanan together.

- H3 resolution 11 is the single resolution for game geography: personal
  discovery, fog of war, discovery XP and future territory/ownership. Resolution
  10 is not used. IDs remain strings.
- Continuous, segmented GPS coordinates (accepted samples with segment and
  sequence) remain the source of truth for recorded activities, routes, distance
  and future activity-history features. Cells are derived from them by a
  versioned rule; cells are never the stored representation of a route.
- H3 is an internal representation. The map may reveal discovered areas with
  smoothed or merged shapes; visible hexagon borders are not required.
- Alternatives considered: resolution 10 (coarser; fewer distinct cells on the
  synthetic street and park fixtures). Reason: resolution 11 better matches walking.
- Impact: no stored gameplay data exists yet, so there is no migration. The
  sample-only and segment trial versions already use resolution 11.
- Not decided by this record: approval of `h3-walk-segments-v1` (planar line
  approximation between fixes, boundary-touch inclusion, rejection beyond 85°
  latitude) as the production M2 rules version, and D05 walking thresholds.
  Those still need server parity (GEO-01, GEO-05) and a reviewed field walk.
- Evidence: GEO-03 resolution comparison fixtures (see the validation record).
  No field evidence is claimed by this record.

### D02 sample indexing trial

Status is trial. `h3-samples-v1` uses H3 resolution 11 for already accepted GPS
samples in WGS84 decimal degrees. H3 assigns boundary points to a cell. Both sides
of the antimeridian and high latitudes are valid for point indexing. The function
returns unique string IDs in first-seen order. Invalid coordinates and unknown
versions cause explicit rejection without returning partial results.

Resolution 11 distinguishes more cells on the synthetic street and park routes
than resolution 10. This contract indexes only observed positions. It does not
infer path intersections between samples, bridge gaps, project polygons, or
claim captured interiors. GEO-03 and GEO-04 cover sample indexing. Final
resolution, coverage, and client/server parity need Hanan and Ismar review
before M2 persistence. No stored gameplay uses this trial version, so changing the
version during evaluation requires no data migration.

### D02 traversal approved for M2 (provisional)

Decided 6 December 2026 by Ismar (Hanan to review in the PR). `h3-walk-segments-v1`
is the rules version for M2 submission and results, with the D05 walking thresholds and
the edge-touching traversal described below. Provisional means the rules can still
change before launch, as a new version, based on the field test plan:
[M2 geography field test plan](../testing/m2-geography-field-test.md). The question to
answer is whether the 50 m accuracy limit makes discovery excessive. Scenario GEO-06
records that evidence.

- Every result stores its rules version; a change ships as a new version and never
  recomputes stored results. There is no production data yet, so a change before launch
  needs no migration.
- A gap is never bridged: pause, backgrounding, a segment change, a gap over 15 s, a
  rejected fix, or a jump leaves the cells between the two fixes undiscovered. (Amended 10 December 2026: a single rejected fix or
  jump is no longer a gap, and capture alone may join a break resumed in place; see the continuity amendment.)
- Running and cycling get their own rules versions in M3. Walking rules are not loosened
  to accommodate them.

### D02 reliable segment trial

The user selected discovery of every cell crossed by a reliable walking segment.
The new version is `h3-walk-segments-v1`; the sample-only version remains available
for its existing callers and fixtures. Resolution 11 remains a trial choice.

Between accepted fixes, the trial intersects the straight line in locally
unwrapped WGS84 latitude/longitude with H3 cell boundaries. Touching a boundary
counts the adjacent cell. Longitudes wrap over the antimeridian. The current
segment trial explicitly rejects latitudes beyond 85 degrees because it uses
this local planar approximation. Numeric resolution and supported-region
parameters require review before persistent gameplay uses them.

D05 walking limits apply. Accuracy over 50 m breaks continuity. Segment ID changes,
gaps over 15 s, invalid or out-of-order fixes, and speeds above 4 m/s break it too.
Jitter below 3 m is ignored. After a rejected jump, the next valid fix starts
a fresh baseline. Every rejected segment leaves its interior undiscovered.
GEO-05 fixes an equatorial three-cell crossing independently from the production
coverage function and checks the separate Node evaluator against the same result.

The implementation is ready for later client/server integration. It does not
change the current phone map's saved progress, which still awaits M2 discovery.

### D20 trial: running and cycling rules, and the mode on the wire

Status: accepted provisionally for beta testing by Ismar on 10 December 2026, to be adjusted from
real-world evidence. Nothing here is validated: D05 requires field data for running and cycling
before M3 exit. Contract change record: `docs/specifications/changes/0026-m3-activity-modes.json`.

| Rules version | Mode | Accuracy | Jitter | Max speed | Max gap between valid fixes |
| --- | --- | --- | --- | --- | --- |
| `h3-walk-segments-v1` (D05, unchanged) | Walk | 50 m | 3 m | 4 m/s (14.4 km/h) | 15 s |
| `h3-run-segments-v1` | Run | 50 m | 3 m | 8 m/s (28.8 km/h) | 15 s |
| `h3-cycle-segments-v1` | Cycle | 50 m | 3 m | 15 m/s (54 km/h) | 10 s |

Rules:

1. One shared module (`src/rules/modeRules.ts`) holds these values for the phone reducer, the
   discovery preview, the Activity summaries and the server evaluator, so they cannot drift.
2. A pair of fixes faster than the mode's limit is a jump that breaks the segment; a longer gap is a
   new segment. Nothing is bridged and nothing is reclassified: an implausible trace is rejected
   under its selected mode and is never moved to a more lucrative one.
3. Cycling has a shorter gap because one pair at speed already spans up to about 150 m. The geometry
   bound of the evaluator (`coverage_limit`) is checked against that worst case by `modeRules.test.ts`.
4. The mode travels with every chunk (`mode`, optional; absent means walk so M2 clients keep working)
   and with the commit. The server evaluates each chunk under the mode's rules version, refuses a later
   chunk or the commit that names another mode or rules version as `id_conflict` without changing the
   staged or stored expedition, and refuses a mode paired with another mode's rules version
   (`unsupported_rules_version`) and unknown modes (`unsupported_mode`).
5. Rewards: first-discovery XP is 10 XP per new cell in every mode (D07, D14). No mode multiplier
   exists. Effort-balanced activity rewards and cycling capture limits stay with M4/M5.
6. A specialization is only a preselected default (D13). It is stored on the account (user metadata
   `wayborn_specialization`, newest change wins) with a device cache for offline changes. It never
   enters a payload, a reward or a permission.
7. Pace (Walk and Run, min/km) and speed (Cycle, km/h) are averages over active time, shown once at
   least 50 m and 10 s of active movement exist. They are presentation only.

Alternatives considered: speed limits from published world records (rejected: GPS speed noise makes
the margin above human limits the meaningful number), a minimum speed for running or cycling to prevent
a slow walker labelling an activity Run (rejected: selecting a mode is not proof of effort and not a
reward multiplier, so it needs no gate; rewards stay equal across modes until M5), a mode in the
URL or a header instead of the chunk body (rejected: the body already owns the hashed payload fields),
and adding a mode column to chunk staging (not needed: the evaluator checkpoint already records the
rules version of the expedition).

Open points for approval: the three speed limits and the 10 s cycling gap; whether Run needs a
separate accuracy limit; the device energy budgets for CYCLING-02 (D10); and whether a mode label
on a rejected walk should be editable (currently it cannot be).

Adjusting a limit: the values are in `src/rules/modeRules.ts` only. A change needs the Edge function
redeployed and an app update. The server accepts one rules version per mode, so a change under a new
version must also keep accepting the previous one until queued adventures have synced; decide that
with the first adjustment.


### D22 trial: territory capture rules

Status: revised and agreed on 10 December 2026 (Ismar and Hanan's agreed gameplay rules as relayed by
Ismar); every number is a provisional beta value without field evidence. Nothing was released under the
earlier draft of this record. Contract change record:
`docs/specifications/changes/0029-m4-territory-capture.json`.

1. **Same rules** for Walk, Run and Cycle. The mode only decides which fixes count as movement (D20).
2. **Enclosure:** an adventure captures every area its track encloses, anywhere. No return to the start
   and no minimum route length. Implementation: each continuous accepted segment is drawn on a 4 m grid
   as a stroke 12.5 m wide on each side; the holes are the enclosed areas.
3. **Closing tolerance:** passes within 25 m join when the fixes on both are accurate to 25 m or better.
   Otherwise the track must cross or nearly touch (about 6 m) itself. Gaps are never bridged.
4. **Size:** at least 2,500 m² and 20 m mean width; at most 4 km² per enclosed area; 10,000 cells per
   adventure (server protection). An oversized area is warned about while recording and named on the
   result. The warning asks for smaller loops on safe paths and never suggests shortcuts, crossing
   roads or private land; smaller areas inside an oversized one still count.
5. **Cells:** cells whose centres lie inside the area as walked, plus the middle cell if none does.
   Boundary cells are not added, so a small loop is not inflated (about 0.9-1.0 of its area).
   The adventure limit applies in the order loops were completed; it never removes an earlier loop.
6. **XP:** 10 per newly transferred cell, once per player and cell in any rolling 24 hours of server
   time. No steal cooldown or protection window.
7. **Ordering:** the later activity wins: the last recorded fix's time, never later than the finish or
   server receipt; equal times by adventure ID.
8. **Eligibility:** fixed at the start; needs a username. No retroactive capture. Open routes earn
   discovery XP only.
9. **Usernames:** `^[A-Za-z][A-Za-z0-9_]{2,19}$`, unique ignoring case, reserved and blocked words, one
   different name per 7 days, shown on Profile and territory. A moderation replacement is a database
   update.
10. **Explanation:** shown at the first closed loop, before server confirmation.
11. **Territory reads:** revealed cells only, 2,000 per page, 120 requests a minute.

Timestamps come from the phone's GPS fixes; the server bounds them (not after receipt) and cannot prove
them. Falsified clocks remain the accepted anti-cheat limit (D16).

Superseded in the earlier draft: a 150 m minimum loop, per-mode area limits (1 and 2 km²), 5 XP once per
UTC day, and closing detected as loops cut from the path, which missed a second loop sharing a side.

#### D05, D18, D22 amendment: signal continuity separate from movement

Status: accepted on 10 December 2026 by Ismar, who requested it after a field walk and approved release
without waiting for Hanan's review (still welcome). Provisional values without further field evidence. Contract change record: `docs/specifications/changes/0031-gps-continuity.json`.

Evidence: a 2.8 km walk with every fix accurate to 15 m closed two blocks and captured nothing. It was
stored as eight segments: waiting in place looked like a gap (fixes under 3 m were not recorded) and
single noisy fixes ended segments.

1. **Continuity is reception, not movement.** A segment ends when no reliable fix arrives within the
   mode's gap (D05, D20), whether or not the player moves. A stationary phone records a reading about
   every third of the gap. These are ordinary samples: no distance, no discovery, no route point.
2. **Isolated bad readings** are ignored. A single speed jump is set aside and counts only if the next
   reliable fix agrees with it. This replaces D18 rule 2 ("a rejected sample breaks the segment") and
   applies to distance, discovery and capture alike.
3. **The server checks it itself** from sample timestamps and positions. Speed is limited from both the
   last movement and the latest reliable fix, so recorded waiting never permits a teleport.
4. **Manual pause** always ends the segment for distance and discovery, and nothing done while paused
   counts. For capture only it is joined when the player resumes at most 15 m from where they paused,
   both fixes accurate to 25 m, with no time limit: only that short step is drawn. The app marks a pause
   by raising the segment number by 2.
5. **Recovery of a real interruption is for capture only** (replaces "gaps are never bridged" in D22
   item 3): joined when the track resumes at most 25 m on and 120 s after the last confirmed reception,
   both fixes accurate to 25 m, no faster than the mode over the preceding 10 s. A pause follows item 4.
6. Rules ids are unchanged, so installed apps and the wire contract are unaffected, and no stored result
   changes. Samples from older apps carry neither stationary readings nor pause marks: for them a wait
   or a pause in place is treated as an interruption under item 5, up to 120 s.
7. Missed captures are recovered by an operator (`tools/recoverCaptures.ts`) under the normal ordering,
   cooldown and username rules; applied recoveries are listed in `public.capture_recoveries`.

#### D05, D18, D22 amendment 2: poor readings after a break (14 December 2026)

Status: **accepted on 14 December 2026 by Ismar**, with the thresholds below; Hanan's review is still welcome. Not deployed
until the Edge Function and the app update are released together. Provisional values. Contract change record:
`docs/specifications/changes/0038-capture-warmup-join.json`. Record: [M4 incident of 14 December](../testing/m4-incident-2026-12-14.md).
Ismar also confirmed the one-hour pause was intentional and declined any manual recovery of that adventure or extra XP.

Evidence: a 1 h 20 min walk around one block of about 660 x 280 m stored as nine segments and captured nothing.
Three of its five rejected joins were refused by item 5 above ("both fixes accurate to 25 m"): the first readings after a
17 s dropout or a pause were 26 to 42 m accurate while the receiver settled. The decisive break was different and stays
refused: a manual pause of 58 minutes resumed about 50 m from where it began (item 4).

1. **A reading worse than 25 m never joins a break alone**, because it cannot say where the player is. It is held back
   until the first reading accurate to 25 m or better arrives (within 10 s and 8 readings). That reading decides under
   items 4 and 5, either by itself, or when the track continues from the held readings, by the first reading's distance
   plus half the mode's top speed for the time spent settling. Held readings are drawn only when the break is joined
   or the track goes on.
2. **Reception that never settles joins nothing**, and a gap over 120 s (not a pause) is still never joined.
3. Items 4 and 5 otherwise stand: at most 25 m (15 m after a pause) from the last recorded fix, drawn thin when either end
   is poor. Distance, discovery and XP do not join breaks, and are not affected by this amendment.
4. The paused panel says so in one line: "Resume within 15 m of this spot to keep a loop joined. Walking while paused never counts."
5. **The rules id becomes `capture-rules-v2`** (approved by Ismar on 15 December 2026, on condition that confirmed
   adventures and pending offline submissions stay compatible). The server and the database accept `capture-rules-v1` and
   `capture-rules-v2`; any other id is refused. A walk is started with the id of the build that started it, keeps it in
   its queue and sends it unchanged on every retry, so a walk queued before the update commits and a retry after a lost
   response returns the identical stored answer. The server evaluates every capture with the current rules and records
   `capture-rules-v2` for it. Confirmed captures keep their `capture-rules-v1` label and are never re-evaluated. An
   installed app that still sends v1 keeps working. The wire shape is unchanged. Migration
   `202612210001_capture_rules_v2.sql` widens the database check and must be applied before the function is deployed.
6. Stored adventures were re-evaluated: no capture verdict changes, so no recovery run is needed.

#### D22 amendment 3: signal lost while moving (25 December 2026)

Status: **accepted on 25 December 2026 by Ismar**, who asked not to wait for Hanan's review (still welcome). Provisional
values. Contract change record: `docs/specifications/changes/0067-capture-moving-dropout.json`. Measurements:
[GPS audit](../testing/gps-audit-2026-12-25.md).

Evidence: Ismar lost the signal under a railway overpass and the route did not connect. In simulated walks one dropout while
moving is the usual reason a loop fails, and the 25 m of the first amendment can never join a run or a ride.

1. **Distance:** for capture only, a signal interruption is joined when the track resumes at most **60 m on when walking and
   100 m when running or cycling** (was 25 m). This replaces "25 m" in item 5 of the first amendment and item 3 of amendment 2.
2. **Safeguards:** still at most 120 s and an accurate reading decides. Beyond 25 m the player must have been able to cover the
   distance during the silence itself, and the unseen stretch is drawn thin: it connects its two ends and closes nothing nearby.
3. A manual pause keeps its 15 m. Distance, discovery and XP still never join a break, and the map still shows the gap.
4. **The rules id becomes `capture-rules-v3`** under the compatibility terms of amendment 2 item 5: v1 and v2 stay accepted, a
   queued walk keeps its id, every capture is evaluated with the current rules, and confirmed captures are not re-evaluated.
   Migration `202701090001_capture_rules_v3.sql` first, then the function, then the app.

#### D22 amendment 4: captured ground stays captured (26 December 2026)

Status: **accepted on 26 December 2026 by Ismar** with the frames for [certain captures](next.md#26-december-2026--certain-captures-and-your-own-color).
Contract change record: `docs/specifications/changes/0071-certain-captures-and-colors.json`.

Evidence: a loop was read from the finished drawing of the whole track. Walking on through or along a closed loop could split
or fill it, so ground that was shown as captured disappeared again. In simulated street walks this happened about once in five.

1. **What a loop captured stays captured** for the rest of the adventure. Size limits, joins, XP and the cooldown are unchanged.
2. The phone and the server read the track the same way, reading by reading, so the number shown on the way is the number granted.
3. **The rules id becomes `capture-rules-v4`** under the same terms: v1 to v3 stay accepted, every capture is evaluated with the
   current rules, and confirmed captures are not re-evaluated. Migration `202701120001_capture_rules_v4.sql` first, then the
   function `expeditions`, then the app.

### D23 accepted: M5 economy `economy-v1`

Status: **accepted on 12 December 2026 by Ismar**, with the adjustments below. First proposed on 10 December 2026. The
amounts come from the illustrative values in `design/GOALS-REWARDS.md` and `design/PROFILE-COSMETICS.md`, completed
where the designs have none. The full catalog and contract are in [M5 progression and economy](../m5-economy.md).
Hanan has not reviewed it yet; the ledger of what was approved is this record.

1. Coins are earned from goals and achievements only; no real money. Cosmetics change appearance only.
2. **Rewards, shop prices and achievement coins are kept as proposed** (catalog in the M5 document).
3. **One shared daily distance goal**: Walk 3 km, Run 4 km or Cycle 10 km. The three distances are the same effort, so
   mixed activities contribute in proportion (distance divided by that mode's target, added up; one share is 100 %).
   It pays one reward only, 40 XP and 10 coins, however far or in how many modes. Progress uses the recorded mode of
   each adventure (D13/D14), never the saved specialization. Implemented as walking-equivalent metres
   (walk x 1, run x 0.75, cycle x 0.3 of the distance, floor of the sum).
4. **UTC resets are kept. The late claim window is 24 hours** (was 6): an adventure received before the window end
   plus 24 hours still counts, and a completed goal can be claimed until then.
5. **Achievements stay retroactive** (a first visit unlocks and pays what confirmed history already reaches) and
   **achievement-exclusive cosmetics stay exclusive**.
6. **Established players get an achievable alternative to "Discover 20 new places" without a second reward**: one goal,
   one reward (60 XP and 18 coins), reached with new places (1 each) and revisited places (1 for every 5). 100
   revisited places, or 10 new and 50 revisited, complete it.
7. **MODE_REWARDS and fairness are tested** (MODE_REWARDS-01..05, database cases in `economy.suite.ts`). The approved
   fairness tolerance is **zero**: for the equal-effort fixtures (3 km walking, 4 km running, 10 km cycling) goal coins,
   goal XP and first-discovery XP per place are identical in every mode; distance beyond a goal's target earns
   nothing more; goals pay at most 38 coins and 180 XP a day plus 40 coins and 180 XP a week; first-discovery XP
   cannot be repeated by changing mode; capture XP is once per cell per 24 hours in every mode (D22).

Not decided here, so unchanged: nothing about real-money currency, chests, trading or seasons (M8).

### D24 accepted: character personalization and the Founder's Crown

Status: **accepted on 12 December 2026 by Ismar**, after reviewing design page 07b of `wayborn.pen` (COS-05 to COS-07,
COS-01b, COS-08, MAP-25, MAP-25b, ART-01). Hanan has not reviewed it yet.

1. **Appearance is separate from Equipment.** Appearance: two base characters (masculine, feminine), six skin tones,
   eight hairstyles, eight hair colours, five eye colours, four facial hair choices and four face details. Equipment:
   the existing head, outfit and pack items. Both are saved together in one step.
2. **All personal appearance options are free.** They are never sold, never cost coins and are not restricted by base
   character: facial hair and every other option work on both bases. The server validates every value.
3. **The shipped character is the default** for every existing and new account (masculine, peach, explorer crop, ink
   black, umber eyes, no facial hair, no detail). The 100 shipped cosmetics combinations look exactly as before:
   the layered sprites reproduce them pixel for pixel (a test).
4. **The Founder's Crown is exclusive to Ismar and Hanan**, by their immutable account ids, as a permanent cosmetic
   entitlement granted by a database migration. It is in their inventory by default, can be worn and removed freely,
   is visible to other players when worn and gives no gameplay advantage. It is never sold or unlockable, never shows in
   anyone else's catalog, and the server refuses every other way of obtaining it. **Nothing grants it automatically
   to future developers or administrators**: only a new, reviewed migration naming an account can.
5. **D15 is amended**: other players see a territory owner's current customized appearance (worn items and
   character) next to the owner's display name, subject to the same fog rule as the name: only inside the viewer's
   own revealed map. No account id, wallet, inventory, entitlement or timestamp is ever sent with it. There is no
   opt-out.
6. Touch targets: colour swatches are 44 pt discs inside 48 pt targets; eight hair colours wrap to a second row.

### D15 amendment (D24): owners' appearance

D15 point 4 and the D04 row show a territory owner's display name only inside the viewer's revealed map. From
12 December 2026 the owner's current appearance is shown with it, under the same rule (see D24 point 5). Spec changes:
TERRITORY rule 2 and TERRITORY-03, PRIVACY rule 2 and PRIVACY-03.

### D15 amendment (26 December 2026): a color of your own, and the guild's map

Accepted by Ismar ([decision](next.md#26-december-2026--certain-captures-and-your-own-color)). The owner's chosen color is shown with
their appearance, under the same rule. One exception to "only inside the revealed map": the guild's map in the hall shows the
ground of every member, as a picture without places (D26 points 6 and 12).

## D25 record: M6 friends, sharing and notifications (accepted with amendments 13 December 2026)

Status: accepted by Ismar on 13 December 2026 with the amendments marked **(amended)** below. Implemented on a branch (PR #51 to `dev`); nothing is deployed. Limits are provisional beta values.

1. **(amended 25 December 2026: [players to add](next.md#25-december-2026--players-to-add-without-a-search) lists up to
   ten players)** **People are found by display name only** (prefix, at least 2 characters). No email, Google name,
   contacts or suggestions. Players never receive another player's account id; friendship actions use the friendship id or the
   current display name.
2. **Friendship** is explicit: request, accept, decline, cancel, remove. Crossed requests become one friendship.
   Limits: 200 friends, 20 outgoing requests, 60 searches and 30 requests per hour. A declined request stays silent
   for 7 days (the requester sees "Requested" and nothing happens).
3. **(superseded in part on 23 December 2026: [open profiles](next.md#23-december-2026--open-profiles) add Everyone as the default)** **Sharing has two audiences: Private (default) and Friends.** There is no public audience in M6: a public feed of
   strangers' activity has no approved design and is a larger privacy decision. **(amended)** Sharing is per adventure
   and covers any of the player's own server-confirmed adventures, not only captures; it can be revoked at any time.
4. **A shared card is a shape, never a place.** It carries the author's display name and current look, mode, area
   (cell count x the average H3 resolution 11 cell area), active duration, a time rounded down to the hour and a
   32 x 12 one-bit silhouette. **(amended)** An adventure that captured nothing (or too little to draw) shares a summary
   instead: mode, active duration, distance rounded to 100 m and the number of places found, with no shape. It never
   carries cells, coordinates, routes, start or end points or the exact time.
   The silhouette is drawn by the author's device from its own cells and checked by the server only for shape
   (length, characters, not empty); it is cosmetic and carries no gameplay value.
5. **Revocation is immediate on the server.** Every read re-checks the friendship, the block and the audience. A
   client may keep a cached card for at most 5 minutes; on refresh a card that is no longer returned shows "This story
   is no longer shared". There are no image files or URLs: the silhouette travels in the same authorized response.
6. **Blocking** removes the friendship and any request in both directions, hides each player from the other's search
   and cards, and stops push. The blocked player is told nothing: their requests look sent. A territory loss caused by a
   blocked player is still shown to the loser, without naming the taker. Ownership is unaffected.
7. **Reports** (reason: harassment, inappropriate name, cheating, other; note up to 500 characters; 10 per day) are
   stored for an operator and are readable by nobody else. There is no chat. The review procedure is in
   `docs/m6-social.md`.
8. **Territory takeovers** create exactly one inbox event per previous owner and capturing adventure (statement
   trigger on `territory`, in the same transaction as the capture; the event id is stable and a retry cannot duplicate
   it). The event holds the lost cells (ground the player once owned, so already revealed to them) and the capture
   time to the minute; the taker is resolved by current display name when read. Season resets run with the
   `wayborn.territory_reset` setting and create no per-cell events, only one reset notice per affected player.
9. **The inbox is the source of truth.** It always holds every event. Push is an optional transport driven by an
   outbox: preferences (territory, friend requests), quiet hours (device time zone offset) and revoked tokens affect
   only push. A failed or repeated push never changes the inbox. A push says only that something changed and carries
   an in-app path (`/inbox/<id>`, or `/inbox` for several) that opens the inbox, never names, places or positions; the
   unread count is the app badge.
10. **(amended) Real iOS push ships in M6, with a new native build.** The app adds `expo-notifications` (and
    `@react-native-community/datetimepicker` for quiet hours), so this release needs a TestFlight build; automatic OTA
    updates continue on top of that build. Under the [21 December amendment](next.md), the app asks automatically
    on an idle foreground tab after onboarding if the player has yet to decide and alerts are enabled.
    Explicit requests remain available from Notifications or the inbox. After a denial the app explains how
    to enable alerts in iPhone Settings. Each phone registers its Expo push token with the signed-in account.
    A token belongs to one account at a time, is revoked on sign-out and is dropped when the push service
    reports it dead. A delivery worker (Edge
    function `push-worker`, run every minute by the scheduler, shared-secret protected) claims due notifications,
    sends one grouped message per player and category and records the result; a push service outage keeps the
    notification pending for retries (5 attempts). Android push is not part of M6.
10a. **(amended) Quiet hours** use the system time picker; the window follows the phone's clock offset.
10b. **(amended) Show on map** frames only the lost cells that are inside the player's own revealed map; if none are
    revealed on this phone nothing is framed and the button is disabled.
11. **Retention:** read inbox events are kept 90 days, unread ones until read (cleanup is an operator task).
12. **(amended 13 December 2026, owner iPhone feedback; the default is Everyone since [open profiles](next.md#23-december-2026--open-profiles)) Default activity audience.** Settings has Activity sharing with
    two choices for adventures confirmed from then on: Friends or Private. New players start with Friends and the
    screen says what it shares (summary, time, distance, places found, zone shape; never route or place). Every player
    who existed when it shipped is set to Private by the migration and stays so until they choose. A confirmed
    adventure follows the default automatically (best effort, needs a display name, honours friendships and blocks, never
    blocks an expedition). A choice for one adventure always wins and is never overwritten; changing the default never
    changes an existing adventure; older adventures can still be shared by hand. The zone shape stays drawn by the
    author's device and is attached afterwards, only while the adventure is shared. Scenarios FEED-07..11.
13. **(amended 13 December 2026) Faces on small avatars.** Circular chips show a 13 x 13 face crop centred on the eyes,
    and the World Map character draws glasses, freckles, blush, stubble, moustache and beard in whole pixels inside the
    existing 13 x 15 sprite (colours that would vanish against skin or hair use a legible shade of the same palette).
    Scenarios COSMETIC-09, COSMETIC-10.

## D26 record: M7 guilds (accepted 13 December 2026, `guild-rules-v1`)

Status: accepted by Ismar after the M7 consultation (every recommended option was chosen); trial values, adjustable on
playtest evidence. Resolves the "exceptions and eligibility cooldown" of D08 and the guild display of D13. Hanan
reviews the contribution and competition-snapshot semantics before M8 scoring builds on them.

1. **Membership.** A player is in at most one guild. A guild is *by request* (a Leader or Officer approves) or *open*
   (instant join), chosen by the Leader, who may change it later. A Leader or Officer can invite a friend by display
   name (non-friends cannot be invited). A pending request or invitation is withdrawn when the player joins any guild.
2. **Roles.** Leader (exactly one): edits description, emblem and joining policy, promotes and demotes Officers,
   removes anyone, transfers leadership, disbands. Officer (at most 5): approves or declines requests, invites friends,
   removes Members. Member: leaves. A Leader cannot leave while others remain; they transfer leadership first (the old
   Leader becomes an Officer). A Leader who is alone may leave, which disbands the guild. There is no automatic
   succession. Walker, Runner and Cyclist is a separate badge the member sets (D13); it never grants permissions.
3. **Limits.** 30 members; 10 outgoing requests per player; 50 pending requests and 20 pending invitations per guild; name
   3 to 24 letters, digits, spaces, apostrophes and hyphens, unique ignoring case among active guilds, fixed after
   creation; description up to 140 characters; six original emblems (custom painting is not built).
4. **Switching.** After leaving or being removed a player waits 24 hours before joining or creating a guild. A guild
   disbanded by its Leader or an operator does not impose the wait. The wait is stored server-side by account.
5. **Territory.** Individual cell ownership stays the source of truth (D15). A guild's area is the union of its current
   members' currently owned cells; each cell has one owner, so nothing is counted twice. A member's contribution is the
   area of the cells they currently own. When a member leaves, their cells leave the guild area at once and move to no
   one; when a cell is recaptured by another member the contribution moves with it. Area uses the average-cell rule of
   D25 (about 2,150 m2 per cell).
6. **Visibility.** Roster, roles, contributions, requests and guild ground are members-only. Others see name, emblem,
   description, joining policy, leader, member count, held area and the mix of badges. Guild ground is returned only
   where the viewer has already revealed the map (D15), and never as coordinates, routes or live positions. A removed or
   departed member loses all of it at once. **Amended 26 December 2026:** the map on the hall's wall and the Guild territory
   page show the ground of every member in their own color, also where the viewer has never been. The server draws it, so the
   phone receives squares and names but no place ([decision](next.md#26-december-2026--certain-captures-and-your-own-color)).
7. **History.** Joins, leaves, removals and role changes are logged. A roster snapshot (for M8 event start) is
   immutable and holds roster and areas at that moment; later membership changes never rewrite it.
8. **Safety.** Blocking applies as in M6 (no requests, invitations or visibility across a block). Players report a guild
   or a player; an operator can disband a guild or remove a member (procedure in `docs/m7-guilds.md`).
9. **Notifications.** Invitation, request, acceptance and removal create inbox events; push is generic ("Guild news")
   and follows a new Guild preference, quiet hours and blocks. The inbox stays complete whatever push does.

10. **Blocking (amendment 13 December 2026, owner).** A block never changes who is in a guild. Members who block each
   other stay, still see each other's names, roles and contributions, but not each other's appearance or profile, and
   have no direct interaction (no block or report shortcuts either). Leader and Officer management (roles, removal,
   transfer) is unaffected. Outside the guild a block still hides it and refuses requests. A request from a player the
   Leader blocked is not shown to that Leader; other staff still decide it.
11. **Identity (amendment).** A player's guild (name and emblem) appears on their profile for friends and fellow members
   only. Strangers see nothing new.
12. **Map layer (amendment).** An optional layer (Settings > Map & display > Guild territory, on by default, per device)
   draws the viewer's guild ground in one guild colour (blue). Owners keep their own names, portraits and shapes; the
   viewer's own ground keeps its green fill with a guild-coloured edge. Only ground inside the viewer's revealed map is
   ever drawn, and individual ownership remains the source of truth. **Since 26 December 2026** everyone's ground, the
   viewer's included, has the color its owner chose; the guild keeps the blue edge. Until M8, "Your share" replaces weekly standings.

Not decided and not built: competitions, standings and rewards (M8), custom emblems, guild chat, rename, inactivity
rules and automatic succession.

## D27 record: M8 competitions and seasons (accepted 14 December 2026, `competition-rules-v1`)

Revised the same day after the owner's beta decision: there is no fixed founding season. Wayborn is in TestFlight, so
play starts in a beta preseason and official Season 1 starts only when it is explicitly scheduled.

1. **Rounds.** A round is 7 days, Monday 00:00 UTC to Monday 00:00 UTC. Rosters lock at round start; only guilds with at
   least 2 members compete, one guild per player. A player who joins later counts for themselves and the boards, and
   for the guild from the next round.
2. **Seasons.**
   - *Beta preseason:* created by the migration, open-ended (no end date, no reset) and carrying today's ownership.
     Operators may run test competitions in it. Beta rounds pay the normal round coins, recorded as
     `competition_beta_reward` and flagged `beta` in the history; beta seasons never grant season items or the
     champion's 300 coins.
   - *Official Season 1:* eight weekly rounds by default, scheduled only by `season_launch_official` with the
     confirmation `LAUNCH OFFICIAL SEASON`, a Monday 00:00 UTC start at least 24 hours ahead, and only once. The beta
     preseason ends (and ownership resets) when its first round starts; official seasons after it are created
     automatically, eight weeks each, a week before the previous one ends.
   - *Items:* named by the official season's number (`s1_cap`, `s1_pennant`, `s1_laurel`), not its database id.
3. **Test controls.** Simulated clocks, single-round runs, accelerated beta seasons and partial resets need a row in
   `competition_settings` that only the database owner can write (a development database sets it; a hosted one never
   does), only act on beta seasons, and are refused while an official season is active. No argument enables them and
   the scheduler's real-time tick never needs them. Starting, finishing or resetting an official season is possible only
   through the real-time tick and the explicit launch.
4. **Scoring (claimed ground).** A cell scores once per guild per round: its first claim from unowned or rival ground,
   by server receipt time (`clock_timestamp()` at commit, half-open window). A player's points are
   `min(n, 200) + floor(max(n - 200, 0) / 4)` for n eligible cells; there is no hard cap. A guild's score is the sum of
   its 15 best member scores. Example: 250 cells score 200 + 12 = 212; 188 cells score 188.
5. **Deduplication across modes.** A cell scores once per player and once per guild in a round whatever the mode. Its
   mode is the mode of the first claim, which decides the individual board it belongs to; walking, cycling or running
   it back adds nothing. A player's guild points use all their cells; each board counts only that mode's cells.
6. **Boards and visibility.** Individual boards per recorded mode (walk, run, cycle), at least 10 cells to place.
   Visible to you, friends, guild mates and players who opted in to global boards (off by default). Blocks hide both
   ways. Guild standings are public (name, emblem, points). One guild division.
7. **Ties.** Points, then ground held at freeze, then the earlier last claim; identical on all three share a rank.
8. **Review and disqualification.** Results freeze at round end and are held 24 hours. A disqualification before release
   removes the subject and re-ranks. After release it only flags the result: no re-rank, no clawback.
9. **Rewards and eligibility.** Guild places 100/60/40 coins; participation 15 (at least 10 cells); board places
   60/40/25. A player gets one guild-or-participation reward plus their best single board reward per round. Only the
   guild's *score* counts 15 members: every rostered member with at least 10 cells earns the guild's place reward, and
   members outside the top 15 count toward season items. The champion guild's qualifying members receive 300 coins
   once per official season.
10. **Season champion and items.** Season totals are the sum of a guild's round points over released rounds (cancelled
    rounds and disqualified subjects excluded). The champion is the guild with the most points, and there must be at
    least two scoring guilds; equal totals share the title, the top three guilds share the podium. A member
    qualifies for their guild when they scored at least 10 cells for it in two released rounds. Qualifying champion
    members receive the laurel and 300 coins, qualifying top-three members the pennant, and any player with 10 cells in
    two rounds the cap. Items are earned only and stay after the season.
11. **Protected guild ground.** Capture never transfers a cell between members of the same guild. A loop still takes
    unowned and rival ground; discovery through friendly ground is unchanged.
12. **Capture XP (amends D22 item 6).** No total seasonal cap. A first-ever payment for a player and cell is 10 XP; if it
    was paid in an earlier season (the beta preseason counts), 5. Repeats within a season pay 5, then 2, then 0. The 24
    hour rule remains. Permanent progress is never removed.
13. **Reset.** Ownership is archived (`territory_archive`) and cleared in one idempotent transaction under the territory
    lock when a season ends. Discovery, reveals, XP, coins and cosmetics are untouched. One inbox notice per player.
    An adventure claimed before the current season started takes no ground. Clients treat cached territory as stale
    when the season differs, or when the season's end plus 2 hours has passed. The scheduler should run every
    5 minutes. If it runs late, advance the season under the territory lock before accepting new ground.
    A later scheduler pass must preserve valid new-season captures.
14. **Rosters and settlement.** A round's roster is the membership at its published start, reconstructed from the
    membership log, so a late scheduler never adds later joiners or drops later leavers. A season whose last round was
    cancelled is settled by the next scheduler pass (`seasons.rewards_paid_at`). Guild place rewards in official seasons
    need at least two scoring guilds in the round.

## D28 record: M9A launch-readiness decisions (accepted 14 December 2026)

Source: the [M9A audit](../m9a-launch-readiness-audit.md), approved by Ismar with these answers to its decisions D1 to D6.

1. **Target and sequencing.** Public App Store readiness. TestFlight stays the distribution channel until every release blocker (audit P0) is resolved.
2. **Retention (D12, partly closes it).** Raw GPS samples: at most 90 days. The maximum is a proposal that must be documented with the necessity for the data, how deletion works, and how backups expire before any public collection. Derived cells, totals and the ledger are not raw tracks and follow their own rule in the privacy policy. Still open: card and image retention, the backup-expiry period, and the exact wording.
3. **Authentication.** Sign in with Apple is added next to Google and email. Both providers follow the same account-linking rule (one verified email, one profile). Requires a design frame and a new native build.
4. **Environments.** Production is a new Supabase project. The current project becomes staging and keeps its data. Test controls are allowed only on staging and never on production.
5. **Platform.** iOS first. Android is deferred to its own milestone (device matrix, push, Play review).
6. **Beta data.** Preserved in staging. Production starts fresh. No beta player data is deleted or migrated until a later decision; any carry-over, coin burn or founder grant is decided separately.
7. **Process.** No paid service is provisioned without explicit approval; no hosted destructive operation, official season launch or change to `main` is part of this decision.

## D29 record: retention numbers (accepted 15 December 2026)

Answers by Ismar to the retention decisions of the M9A data inventory. Implementation and evidence: [M9 retention and erasure](../m9-retention-and-erasure.md).

1. **Raw GPS samples.** Daily batched cleanup, at most 90 days from the server receipt of the adventure.
2. **Anti-abuse hold.** Allowed for an explicitly flagged adventure, documented with a reason, once, for at most 30 more days (120 days in total). It cannot be placed after the 90 days and cannot be repeated or extended. The retention policy text must state it.
3. **No gameplay extension.** Future gameplay must not unnecessarily extend raw GPS retention. M10 Parties (cooperative territory splitting) settle from derived records within their own bounded window (upload cutoff 48 hours after the window plus a 24-hour processing allowance), far inside 90 days.
4. **Moderation reports.** Proposed and accepted as 12 months after resolution.
5. **Economy records.** Genuinely anonymized records are preserved where necessary. Today nothing needs them per player: wallet and ledger are deleted together, so supply totals still reconcile. An anonymous aggregate may be added only with a stated need.
6. **Push records.** Terminal outbox rows and tickets: 30 days.
7. **Backups.** Recommended and adopted as the working rule: every backup, including our own logical dumps, lives at most 30 days; erased data may remain in a backup until it expires; after any restore the erasures are re-applied from opaque tombstones kept 35 days.

