# M9A launch-readiness audit (14 December 2026)

Branch `t3/m9a-launch-readiness-audit`, from `origin/dev` at `78d84cb` (M8 beta start merged). This is an audit: no application
code, migration, dependency or hosted setting was changed, nothing was deployed, and Official Season 1 was not launched.

## How to read this

Every item carries one status. A missing device record is never reported as a defect.

| Status | Meaning |
| --- | --- |
| **Confirmed** | Seen directly in the code, configuration, CI logs or the repository. Reproducible by anyone. |
| **Suspected** | Reasoned from the code or a partial symptom. A named experiment decides it. |
| **Untested** | Behaviour that has never been exercised where it matters (phone, hosted backend, launch scale). No evidence either way. |
| **Decision** | Needs an owner decision before work can start. |

**Assumption that sets the priorities.** "Launch" means a public App Store release to people the team does not know. If the
launch is only a wider TestFlight beta, P0-1 to P0-5 relax to P1 (the legal and store items still apply to external TestFlight
review). Please confirm; it is the first decision below.

**What I did and did not do.** Read `AGENTS.md`, the roadmap, the decision register (D01 to D27), `features.json` (270
scenarios), the M1 to M8 review and deployment records, the design gap lists, the migrations (5,539 lines), the Edge functions,
the sync, auth, tracker and map code, `eas.json`, `app.config.ts` and the CI workflow, and pulled GitHub Actions history. I did **not** run the
test suites (dependencies are not installed here and the brief asked to avoid full regressions), did not touch the hosted
project, and had no phone. Every device, hosted and scale statement below is therefore from documents and code, not from running them.

## Review outcome (14 December 2026)

Approved by Ismar with decisions D1 to D6 answered; recorded as D28 in the decision register. Follow-up work: [environment and recovery plan](m9a-environment-and-recovery-plan.md),
[competition monitoring](testing/m9a-competition-monitoring.md), and the AUTH-02 fix (P1-1). New facts found while preparing them, all from read-only checks:
the hosted project has **no restorable backup** (P0-5 is more urgent than the audit assumed); the staged-chunk cleanup cron does exist; the `expeditions` function was deployed by hand but matches the repository;
the repository's function imports app source, so Hanan's refactor must be checked against the function build.

## Overall position

M0 to M8 are built and covered by executable tests against a real local Supabase (the M7 review counts 355 acceptance passes,
289 unit tests and 64 browser tests; I did not re-run them). The privilege model is the strongest part:
none of the roughly 134 `security definer` declarations lacks a pinned `search_path` (scripted check of the migrations), every user-id-taking function is service-role only, and internal
functions are explicitly revoked. What is **not** ready for a public launch is everything around the game: erasure and
retention, store-policy items, production environment and recovery, load behaviour, and nearly all phone evidence from M3
onward. None of this contradicts the beta being open.

## Scenario ledger (what "TODO" really means)

270 scenarios; 233 have a registered adapter and 37 are `test.todo`. Feature-level `status` in `features.json` still reads
`planned` for 35 of 40 features, including ones that are built, so the catalogue understates reality. The 37 split into:

| Group | Scenarios | Reading |
| --- | --- | --- |
| Behaviour tested elsewhere, adapter missing | XP-01..06, FOG-01..03 (named "db layer" cases in `finalization.test.ts`); EVENT-01 and COMPETITION-05..14 cover the reset and settlement behaviour; PROFILE-01/02, RECONCILE-02/03, PROGRESS-01/02, CHALLENGE-02 (partly) | **Registry debt**, P2-1. Verify each mapping before registering; do not weaken. |
| Superseded by M8's own scenarios | COMPETITION-01..04, EVENT-02 | Reconcile with a change record (retire or rewrite). |
| Genuinely not built | DELETE-01/02, RELEASE-01..03, NAV-02, SYNC-04 (client warning at the sample cap), CHEST-01/02 (post-v1) | Backlog below. |
| Needs a phone or field data | BACKGROUND-01..03, CYCLING-02, STARTUP-02, GEO-06 | P0-6, P1-9. |

Device records: M1 is reported "everything works" by the owner without per-check notes (independent review still planned). M3
(19 rows), the background GPS test (10 rows), M4 and M5 to M8 are all "Not yet reported / Not run".

---

## P0: release blockers (public launch)

### P0-1 Account deletion does not exist (DELETE-01) — Confirmed
- **Evidence.** No Delete-account row in Settings (`profile.spec.ts:49` asserts its absence); no deletion Edge function or RPC; no
  `DELETE-01` adapter; `docs/m2-profile-settings.md` R5 "not implemented". The database half is ready: more than 45 foreign keys to
  `auth.users` are `on delete cascade` (ledger deletion is tested in `economy.test.ts:291`), guild leadership hands over (`guilds.sql:149`), and
  competition history keeps rows with the player cleared (`on delete set null`).
- **Affects.** App Store Guideline 5.1.1(v) (in-app deletion is mandatory), GDPR erasure, every account's raw tracks.
- **Fix.** A service-only Edge function `delete-account`: authenticate, require recent re-authentication, then delete `auth.users`
  (the cascade does the rest) and revoke push tokens. Client: SET-09 sheet, typed confirmation, block while a walk is unsynced unless
  the player chooses to discard it, purge the local account partition and SecureStore. Decide what happens to shared surfaces: guild
  leadership, friend inbox events naming the player, captured ground (it becomes unowned), season history.
- **Verification.** Database test: every table is empty for the id; a second player's data is unchanged; guild handed over; ledger totals
  reconcile (`DELETE-01`). Browser case for the sheet. Device: delete with a pending walk, then confirm sign-in is impossible and
  the local database is empty. Remember an issued access token stays valid for up to its lifetime (1 hour by default): the function must
  not trust it after deletion (the Edge function already validates remotely; PostgREST calls would only see empty data).

### P0-2 Retention, privacy and legal surface are undecided (D12, DELETE-02) — Confirmed
- **Evidence.** D12 is open ("No production collection until documented"), yet the hosted project already holds raw tracks. No
  retention job exists for raw samples (`expedition_samples` and chunks); only staged-chunk expiry and a commented-out inbox cleanup
  (`push-worker.sql:17`). The app has no privacy policy, terms, support contact or report-abuse contact: the only external links are the three
  map-licence pages (`SettingsScreens.tsx:259`). Players create public text (display names, guild names).
- **Affects.** Store submission (privacy policy URL, privacy labels for precise location, user content terms under Guideline 1.2), GDPR,
  trust.
- **Fix.** Decide and record D28: raw-track retention (recommendation: keep derived cells and totals forever, delete raw samples after 90
  days or on deletion), image/card retention, backup expiry. Implement the retention job and DELETE-02. Write the privacy policy, terms/EULA and a support address;
  link them in sign-up, Settings and App Store Connect; complete the privacy labels. This is owner/legal work first, code second.
- **Verification.** DELETE-02 database test (old samples removed, totals unchanged); a documentation checklist mapping each data class to a
  retention rule; review of the store privacy answers against the code.

### P0-3 Sign in with Apple is absent while Google sign-in ships — Confirmed absence, Suspected requirement
- **Evidence.** `design/FINAL_DESIGN_AUDIT.md:370` (A-55) calls it a store requirement and `design/AUTH-ONBOARDING.md:50` records
  "no decision". No Apple provider in code or the plan. App Review Guideline 4.8 requires an equivalent privacy-preserving login when a
  third-party login is the primary account method; verify the current wording before building.
- **Affects.** App review outcome, onboarding design, a native module (new native build, so an OTA is not enough).
- **Fix.** Decision first: add Sign in with Apple (Supabase supports it; needs Apple Developer key and a design frame) or drop Google
  sign-in for launch (email codes remain). Adding it extends the existing PKCE/identity-linking rules (AUTH-05..07).
- **Verification.** New AUTH scenarios with a change record; device test of first sign-in, hidden-email relay, linking to an
  existing account, cancel and failure paths; App Review dry run through TestFlight external review.

### P0-4 Production environment and release pipeline are not separated — Confirmed
- **Evidence.** One hosted project (`hltnlqwlfswepktnkcvp`) serves development builds, beta and the competition rehearsal
  (`eas.json` lines 12, 29). The `production` profile sets no backend variables (`eas.json:37-42`); whether they come from an EAS
  "production" environment is not recorded. Every push to `dev` ships an OTA to beta testers (`checks.yml`, `beta_distribute.py`).
  `main` is untouched since PR #12 (153 commits behind `dev`), so the release merge is untried. The repository is public with no branch protection
  and no rulesets (`gh api .../protection` returns 404, `rulesets` is `[]`). There is no staging backend, so no migration, reset or
  Season 1 launch has ever been rehearsed against a hosted database with real timers; the M8 rehearsal used a local database with test controls that must never run
  on hosted.
- **Affects.** Every launch step: data isolation, safe migrations, rollback, the roadmap's "verify branch protections and required checks".
- **Fix.** Create a staging Supabase project that mirrors hosted; decide whether the current project becomes production (cleaned) or
  production is a new project; set production variables and verify the `production` build contacts only production; give promotion
  an explicit dev to main to production path with a manual gate; enable branch protection and required checks on `dev` and `main`.
- **Verification.** Staging rehearsal of the migration chain, the M8 reset and an official-season launch with the operator checklist; a
  production build installed on a phone alongside beta and confirmed against the right backend; a protected-branch push test.

### P0-5 No backup/restore drill, rollback rehearsal or kill switches (RELEASE-02) — Confirmed
- **Evidence.** `RELEASE-02` is a TODO; `docs/testing/README.md:88` says "Add backup/restore and kill switches before beta" and no record shows
  it done; the only rollback text is M3's OTA note. No feature flag or kill switch exists in code or SQL (grep). The permanent economy
  (coins, ownership, cosmetics) lives in this database.
- **Affects.** Data loss and duplicate rewards after a bad migration or a runaway job; ability to stop one subsystem without taking the app down.
- **Fix.** Confirm the plan's point-in-time recovery, then run a restore drill on staging and time it. Add a small server-side
  `feature_switch` table read through an RPC (capture, sync intake, competitions, push, sign-up) with client behaviour for "paused"; the roadmap
  exit requires disabling a broken subsystem without corrupting data.
- **Verification.** Restore drill record (what was restored, how long, row counts and checksums as in the M8 deployment record); a test that
  each switch stops writes yet keeps recorded walks queued on the phone.

### P0-6 The core loop has no device evidence after M2 — Untested (not a defect)
- **Evidence.** Rows not reported: M3 (19), background GPS (10 incl. BACKGROUND-01..03), M4 (permission reuse, Allow Once, no false capture,
  capture hotfix verification noted in memory as awaiting the owner), cycling (CYCLING-02), push delivery, first real goal claim, guild and
  friends flows on two phones, STARTUP-01 offline cold start. AGENTS.md: GPS/lifecycle changes require physical-device evidence; a milestone is
  not complete on a web build.
- **Affects.** Whether recording, background tracking, capture and sync work in a pocket, in poor signal and after a restart.
- **Fix.** One scripted session on the reference iPhone from the current beta build, then a second device. Use the existing records
  (`m3-device-evidence.md`, `background-gps-device-test.md`, `m4-device-evidence.md`) and add M5 to M8 rows (Section "Device matrix"). File each failure as its own item.
- **Verification.** Records filled by the tester, reviewed by a second person, tied to build and OTA ids; `requireDeviceEvidence` adapters for
  BACKGROUND-01..03 and CYCLING-02 once their rows pass.

---

## P1: important before public launch

### P1-1 AUTH-02 intermittent failure, and CI diagnosability — Confirmed product defect (fixed in M9A, 14 December)
- **Evidence.** `ui/session.spec.ts:50` failed in CI runs 49133438086 (13 Dec) and 49268297517 (14 Dec) with the "Your session expired" alert missing after `page.reload()`.
  Focused reproduction on 14 December: the case passed 6 of 6 untraced (2.6 s each) and failed 6 of 6 with Playwright tracing on (8 s each), so it depends on startup timing. Temporary logging in
  the session tracker showed the cause: after the failed startup refresh the app receives **two** null-session events. The first is judged correctly (`expired = true`); the second finds the tracker already
  signed out and publishes `expired = false`, wiping the notice. The audit's first hypothesis (a test race with the auto-refresh tick) was wrong: no refresh happened before the reload in the trace.
- **Affects.** A real player whose session was revoked or expired while the app was closed, on a slow start, lands on Welcome with no explanation. It was never a test-only problem.
- **Fix (done).** `sessionTracker.ts` keeps the verdict of the first signed-out event; only a session clears it. Unit case "a repeated signed-out event does not erase the expiry notice" fails before the
  change and passes after. The browser case passes under the slow traced conditions that failed before. `playwright.config.ts` now retains a trace on failure and CI uploads `test-results/` and the function log
  as the `failure-evidence` artifact for 7 days, so the next flake is diagnosable.
- **Still open.** `TEAM-17` (`guild-map.spec.ts:99`, framing centre 0.09 degrees off once on 13 December) may be the same timing class. Reproduce it with traces on before changing the map.

### P1-2 `territory_view` does not scale, and silently truncates — Confirmed (by reading), Untested at scale
- **Evidence.** `202612170001_competitions.sql:1143`: the page scans `public.territory` by cell from the cursor and applies two `EXISTS` probes per row against the viewer's
  discoveries and reveals, so a player with little revealed ground scans the whole table to fill one page. It evaluates `economy_appearance_json` per row twice. The client
  re-downloads the entire revealed projection on every sync pass (`syncWorker.ts:187`, start, foreground, finish, manual and retry triggers), up to 25 pages
  of 2,000. After 25 pages the loop ends without an error and saves a partial map (about 50,000 cells, roughly 100 km² at resolution 11). Hosted today has 1,752 territory cells.
- **Affects.** Database load and map-open cost for every player once territory is large; correctness of the map for heavy explorers and cyclists.
- **Fix.** Drive from the viewer's own revealed cells (join `discoveries`/`capture_reveals` to `territory`) so cost follows what the player has seen, not the world. Add an
  incremental contract (a territory change cursor like `progress_changes`, or season-versioned deltas with a full refresh only on season change). Treat hitting the page cap as
  an explicit "incomplete" state, never a silent save.
- **Verification.** `EXPLAIN (ANALYZE, BUFFERS)` with a synthetic 5 million cell territory and 100,000 profiles; p95 below an agreed budget at 1 request per player per minute;
  a unit case that a 26-page response is reported incomplete.

### P1-3 Global territory lock and the seasonal reset at launch scale — Untested (roadmap carry-over)
- **Evidence.** `pg_advisory_xact_lock(hashtextextended('wayborn-territory'))` is taken by every capture and every scheduler pass (10 call sites). The reset archives and deletes every owned
  cell in one transaction under that lock. Roadmap M9 lists both as measurements to make; none has been made.
- **Affects.** Capture latency at concurrency; players blocked during a reset; WAL volume; `territory_archive` growth.
- **Fix.** Measure first. Options in order of cost: shorten the held section, shard the lock by region (H3 parent), key territory by season (O(1) reset), or batch the archive.
- **Verification.** Load test on staging with 50 and 500 concurrent finalizations and a reset at 1 million and 10 million owned cells; record lock wait, reset duration, WAL and the effect on concurrent captures.

### P1-4 Hosted Edge runtime limits for large submissions — Untested
- **Evidence.** `docs/testing/m2-runtime-spike.md`: wall time measured locally, "hosted runtime ... not done". The commit step loads every staged chunk, hashes them and runs capture
  evaluation in one request (the commit branch of `expeditions/index.ts`). D06 limits are still "trial". Commit and result lookups have no rate limit; only chunk uploads call `take_submission_slot`.
- **Affects.** Whether long rides or two-hour walks finish on hosted; abuse cost.
- **Fix.** Measure CPU and memory on staging at 7,200, 30,000 and 100,000 samples; if close to the 2 s CPU limit, evaluate capture incrementally per chunk or move it to the database; add rate limits to commit.
- **Verification.** Staging run with CPU/heap numbers, CAPTURE-12 against the hosted function, a rejected over-limit case that keeps the phone's samples.

### P1-5 Observability and first live settlement — Confirmed gaps
- **Evidence.** No crash reporter, analytics or structured server logging (only one `console.error` in `push-worker`). pg_cron jobs (`wayborn-competition-tick`, `wayborn-push-worker`,
  and the staged-chunk cleanup, whose hosted creation I could not confirm) have no failure alert. Round 1 ends 21 December 00:00 UTC and its results release 24 hours later: the first
  live finalization, reward payout and weekly publish will run on hosted for the first time with real players.
- **Fix.** Sentry (or Expo-supported equivalent) with location data scrubbed; a nightly check that each cron job succeeded in the last interval, with a message to the operator; document the exact
  hosted verification queries for 21/22 December. **Time-boxed: before 21 December.**
- **Verification.** A forced crash and a forced job failure each reach the operator; the 22 December checklist (counts, ledger sums, one reward per player) is run and recorded.

### P1-6 Operator tooling and runbook for abuse and operations — Confirmed gap
- **Evidence.** Reports exist (`reports` table, in-app report), but there is no queue, no way to remove a name, guild name or disqualify a player except hand-written SQL, and no runbook. D26/D27
  say "report-then-operator".
- **Fix.** A short runbook with audited, service-only SQL functions (hide name, disqualify, ban, disband guild, take down shared card) and a read-only reports view. Not an admin app.
- **Verification.** Each action tested in `acceptance/*.test.ts` for authorization and audit row; a dry-run by someone who did not write it.

### P1-7 Anti-abuse regression fixtures — Suspected
- **Evidence.** The server recomputes cells and capture from the samples and applies speed, accuracy and gap rules, which blocks naive teleporting. It cannot tell a spoofed but plausible
  route (mock-location apps, emulator, scripted walking speed) from a real one, and since M8 competition coins and season items depend on claimed ground.
- **Fix.** Synthetic hostile fixtures (constant-speed straight lines, perfectly periodic timestamps, repeated identical tracks, impossible shared device ids); flag-for-review rather than auto-ban; a per-player daily claim ceiling is already part of capture rules.
- **Verification.** Fixture catalogue with expected verdicts; review the false-positive rate against the real walks already collected in beta.

### P1-8 Hosted Auth configuration audit — Untested (the hosted dashboard is outside the repository)
- **Evidence.** The repo documents the intent (8-character minimum, 30 s resend, redirect list) but hosted settings are not versioned. `config.toml` is the local copy.
- **Fix.** Record and review: server password length and leaked-password protection, email rate limits and the sender domain, sign-up abuse protection (CAPTCHA or attestation), JWT lifetime, redirect allow list for the `wayborn` scheme, Google client, unconfirmed-user cleanup.
- **Verification.** A dated settings snapshot in `docs/`, checked against AUTH-09/10 on the production project.

### P1-9 Performance, battery and memory budgets (D10, RELEASE-03, CYCLING-02) — Untested
- **Evidence.** D10 budgets (two-hour lock-screen walk ≤ 10 battery points, no monotonic memory growth, pause feedback under 200 ms, cached map under 3 s) have never been measured. The map is a WebView
  running Leaflet and the pixel renderer; low-end iOS and every Android WebView are unmeasured. `watchPositionAsync` and the background task use `Accuracy.High`; `timeInterval` only applies on Android, so the iOS
  sampling rate and its battery effect are set by the OS.
- **Fix.** Run the measurements on the reference devices (a two-hour walk, a long ride, a dense city with 20,000 revealed cells), profile the WebView, and tune accuracy and distance filters only with data.
- **Verification.** Evidence rows in the device records with device, OS, build, battery start/end, peak memory, frame rate; a regression threshold added to the device checklist.

### P1-10 Data export and signed-in devices (design A-53) — Confirmed missing
- **Evidence.** Designed (SET-02, SET-06, SET-09) but not built; GDPR access and portability apply to EU players.
- **Fix.** An authenticated export function returning the player's own profile, expeditions summary, discoveries and ledger as a file; keep raw tracks as an option. A signed-in-devices list is optional and can follow.
- **Verification.** Test that the export contains only the caller's rows and no other player's identifiers; manual review of size limits.

### P1-11 Beta data policy at launch — Decision
- **Evidence.** The beta preseason pays real wallet coins (`competition_beta_reward`), ownership carries into Season 1 until its first round starts, and test players have XP. Hosted users are test accounts (5 users, XP 20,930).
- **Decide.** Wipe and start clean, or carry progress? If carried: are beta coins burned or kept? Are beta-only items honoured?
- **Verification.** Migration rehearsal on staging with before/after checksums.

### P1-12 Android scope — Decision
- **Evidence.** D11 says native iOS and Android are targets, but there is no Android evidence at all: no Android device row, no FCM or push configuration, `beta-android` builds an internal APK only, the foreground-service declaration for Play is not prepared,
  and `ACCESS_BACKGROUND_LOCATION` is blocked (as intended).
- **Recommendation.** Launch iOS first and say so; schedule Android as its own milestone with a device matrix, push and the Play review. Otherwise add Android to every P0-6 and P1-9 row.

### P1-13 Branch protection, required checks and repository hygiene — Confirmed
- **Evidence.** See P0-4. Public repository: only the publishable key is committed (by design). One tester mailbox appears in `docs/auth-email-setup.md:175`.
- **Fix.** Protect `dev` and `main`, require the two CI jobs, require PRs, forbid force pushes, enable secret scanning; move the tester address out of docs.
- **Verification.** A rejected direct push to `dev`; a PR without checks cannot merge.

---

## P2: polish and improvements

| ID | Item | Status and evidence | Recommended solution | Verification |
| --- | --- | --- | --- | --- |
| P2-1 | Specification registry reconciliation | Confirmed. 37 TODO, 35 features still `planned`, superseded COMPETITION-01..04/EVENT-02 | Register adapters for scenarios already proven elsewhere, retire superseded ones with change records; set truthful feature statuses | `python3 scripts/specifications.py`, `check_baseline.py` on the PR; reviewers inspect every removal and downgrade |
| P2-2 | Accessibility on device for M5 to M8 | Untested. Only M1 rows exist (ACCESS-01/02 by report); 250 accessibility props and Reduce Motion handling are in code | VoiceOver and largest-text sweep of Goals, Shop, Guild, Frontier, Friends, Inbox; check focus order in sheets | Evidence table per screen with a second reviewer; Accessibility Inspector on the simulator is a supplement only |
| P2-3 | Loading, empty, error and offline states for M5 to M8 | Partly confirmed. M5 notes say several states have only short notices | Walk each screen offline, with a 500, with an expired session and with no data; list gaps for Astra (A-5) | Browser cases with routes aborted; device check |
| P2-4 | Economy and goal balance | Untested. D23 prices are "proposed"; Hanan's review is pending; beta pays coins even for one scoring guild (`competitions.sql:790`) | Playtest earn rates against shop prices; decide whether lone-guild beta payouts stay | A balance table from beta data; owner sign-off recorded as D23 amendment |
| P2-5 | Hosted job verification | Untested. Confirm the staged-chunk cleanup cron exists; schedule the inbox retention (90 days) | Query `cron.job`; add the retention job and `territory_archive` retention | Output recorded in the deployment doc |
| P2-6 | Raw sample storage growth | Suspected. Stored as chunked jsonb, forever until P0-2: at about 1,800 samples per walk and 10,000 daily walks this is on the order of 100 GB per year | Retention (P0-2), TOAST/compression check, optional partitioning | Size projection from hosted data |
| P2-7 | CI duration and stability | Confirmed. Jobs take 10 to 13 minutes serially; two live flakes (AUTH-02, TEAM-17) plus two fixture collisions in four days (CLAIM-06 and the round-number clash, both fixed in `259bb1f`) | Split browser and database suites, keep one worker for Playwright only | Median and failure rate over 30 runs |
| P2-8 | Idle dev code in production bundle | Confirmed. `LocationSpikeScreen` and `ComponentShowcase` are imported unconditionally by `app/_layout.tsx` | Lazy `require` behind the flags; confirm in the web bundle inspection | Bundle analysis shows neither |
| P2-9 | Rate limiting beyond chunk upload | Confirmed gap. Commit and lookup unlimited; limits are per player, none per network | Add limits and Supabase network restrictions where available | Burst test |
| P2-10 | iPad | Confirmed. `supportsTablet: true`, design is 390 × 844 | Either disable tablets or review layout at iPad sizes | Screenshot sweep |
| P2-11 | Stale comment and variant naming | Confirmed. `app.config.ts` comment still says "first alpha is foreground walking" | Update; production display name check | Review |

## P3: safe to defer until after launch

| ID | Item | Why it is safe |
| --- | --- | --- |
| P3-1 | CHEST-01/02, exploration chests | Roadmap marks it optional expansion after v1 |
| P3-2 | SYNC-04 warning at the sample cap | 100,000 samples is about 28 hours at 1 Hz, so it is academic; the server rejects without data loss |
| P3-3 | Pixel-terrain preview inside the Territory tab | M7 chose not to build; the Map shows it through "Show on map" |
| P3-4 | Light/dark appearance | Currently fixed `light`; a design decision with no launch dependency |
| P3-5 | Localization | English only by rule; Slovenian can follow |
| P3-6 | Android push (FCM) | Follows P1-12 |
| P3-7 | Browser walk storage | Web is an inspection build (D11) |
| P3-8 | Level-up celebration | Not designed; progress is already shown |

---

## Area by area (what each focus area looks like)

| Area | Read | Items |
| --- | --- | --- |
| Authentication and recovery | Solid on email and Google (device-reported). AUTH-02 flake is a test race (suspected). Apple sign-in, hosted settings and deletion are the gaps | P0-1, P0-3, P1-1, P1-8 |
| GPS, background, interruptions, offline sync | Per-sample durable writes, account-partitioned SQLite, idempotent chunked upload, hold/retry and discard all tested locally. Phone evidence missing | P0-6, P1-4, P1-9 |
| Fog, discovery, capture, guild protection | Rules versioned and tested against the real backend; guild ground protection (D27 item 11) and discovery permanence are covered. Territory fetch scalability is the concern | P1-2, P1-3, P1-7 |
| Economy, cosmetics, goals | Server-priced, append-only ledger, concurrency tests. Balance and beta payouts unreviewed | P2-4 |
| Friends, notifications, guilds | Block/report/audience tests pass locally. Real push never delivered; no operator tooling | P0-6, P1-6 |
| Competitions, seasons, reset, settlement | Extensively tested locally with boundary and retry cases. Hosted first settlement 21/22 December; no staging; reset scale unmeasured | P0-4, P1-3, P1-5 |
| Errors, loading, empty, accessibility | Sync and auth states are explicit; M5 to M8 state coverage and device accessibility unverified. No crash reporting | P1-5, P2-2, P2-3 |
| Security and privacy | Database privilege model is strong and test-covered. Missing: deletion, retention, export, legal text, hosted Auth audit, abuse fixtures | P0-1, P0-2, P1-7, P1-8, P1-10 |
| Production readiness | Variants and OTA exist; no staging, recovery, switches or protection | P0-4, P0-5, P1-13 |

## Dependencies and parallelism

```
Owner decisions (D1 launch scope, D2 retention D12, D3 Apple sign-in, D4 production topology, D5 Android, D6 beta data)
   ├─ P0-2 legal/retention ──► P0-1 deletion ──► P1-10 export
   ├─ P0-4 staging + environments ──► P0-5 restore drill ──► P1-3 / P1-4 load tests ──► P1-5 live ops
   ├─ P0-3 Apple sign-in (design ─► native build ─► device test)
   └─ P0-6 device matrix  (independent; start now)
Independent now: P1-1 (CI), P1-13 (branch protection), P1-2 design of the query, P2-1, P2-8, Astra design tasks
```

Migration ownership: one owner per migration chain. P0-1, P0-2 (retention), P1-2 and the kill-switch table all add migrations: serialise their numbering through Sonnet task S1 and rebase the rest.

## Recommended execution order

1. **Now (owner, parallel):** decisions D1 to D6; start P0-6 on the reference iPhone; before 21 December arrange P1-5 monitoring and the 22 December checklist.
2. **M9B (Sonnet, backend and privacy), parallel tracks:**
   - S1 deletion, retention and export (P0-1, P0-2 implementation, P1-10).
   - S2 environments and recovery (P0-4, P0-5, P1-13), staging first because S3 depends on it.
   - S3 scale (P1-2 first, then P1-3 and P1-4 on staging).
   - S4 test reliability (P1-1, P2-1, P2-7, P2-8), independent of everything.
3. **M9C (Sonnet, operations):** observability, kill switches, operator runbook, hosted Auth audit, abuse fixtures (P1-5 to P1-8) after S2.
4. **M9D (Astra design, parallel with M9B/M9C), then Sonnet implements** the screens that the P0 items need.
5. **Release candidate:** one serial regression on a clean stack, the device matrix re-run on the exact build, a staging rehearsal of the Season 1 launch, then the owner's explicit go-ahead.

## Sonnet tasks vs Astra tasks

| Sonnet (implementation, tests, records) | Astra (design) |
| --- | --- |
| S1 Delete account, retention job, export (P0-1, P0-2, P1-10) | A1 Delete account with re-auth and pending-walk case (SET-09 exists: confirm), Export, Signed-in devices (A-53) |
| S2 Staging, environment split, branch protection, restore drill, kill switches (P0-4, P0-5, P1-13) | A2 Sign in with Apple entry and Terms/Privacy consent on sign-up (A-55) |
| S3 `territory_view` redesign and load tests (P1-2 to P1-4) | A3 Legal screens: Privacy policy, Terms, Support, Map data and licences (currently undesigned) |
| S4 CI and spec registry (P1-1, P2-1, P2-7) | A4 Launch/loading screen (L9) and text field error, disabled and pressed states (L4) |
| S5 Observability, runbook, abuse fixtures (P1-5 to P1-7) | A5 Banner variants "Waiting for GPS" and "Interrupted" (N5); Profile unknown-progress states (PROGRESS-06) |
| S6 Sign in with Apple build and tests after A2 (P0-3) | A6 Economy states: wallet history, achievements, records, offline/loading/failed (M5 gap list); level-up celebration (optional) |
| S7 Device evidence records and `requireDeviceEvidence` adapters (P0-6) | A7 "Paused feature" state for kill switches (P0-5) and "Incomplete map" notice (P1-2) |
| | A8 Visual consistency sweep: side-by-side device screenshots of M5 to M8 against the exports, iPad decision (P2-10), long names and largest-text wrapping, map avatar item legibility (map tube vs bedroll), goal detail art crop, app icon and store assets |

I did not inspect screens by eye in this audit; the Astra list comes from the deviation tables the milestones recorded (`docs/ui-foundation.md`, `docs/native-navigation.md`, `docs/m2-profile-settings.md`,
`docs/m5-economy.md`, `design/FINAL_DESIGN_AUDIT.md`). A device screenshot sweep (A8) will turn some of them into confirmed items and may add new ones.

## Device matrix (P0-6 checklist)

Reference iPhone first (the current beta build), then a second phone. Each row: build, OTA id, device, OS, tester, reviewer, date, result.

1. Recording: permission denial and Allow Once, start/pause/resume, 10-minute lock, another app for 5 minutes, force-quit recovery, location revoked mid-walk, poor signal, tunnel, low-power mode (BACKGROUND-01..03, M3 rows 1 to 19).
2. Modes: walk, run and cycle with the same route compared against distance (MODE-01, CYCLING-02).
3. Sync: finish offline, restart, reconnect; second device sign-in shows the same progress (PROGRESS-01/02, ISOLATION-02).
4. Capture: loop and open route, own and rival ground, retry after lost response (M4 rows).
5. Economy and goals: first claim from a real walk, shop, equip, restart.
6. Social: friend request, share, takeover push to a second phone, quiet hours, token revoked at sign-out (M6).
7. Guild and competition: create/join, guild layer on the Map, Frontier countdown, round 1 settlement on 21/22 December (M7 and M8).
8. Accessibility: VoiceOver on every tab and sheet, largest text, Reduce Motion (ACCESS rows for M5 to M8).
9. Battery and memory over two hours (D10).
10. Account: sign-out with pending work, delete account (after P0-1), Apple sign-in (after P0-3).

## Owner decisions needed

| # | Decision | Recommendation |
| --- | --- | --- |
| D1 | What "launch" means: App Store or wider TestFlight | State it; it moves P0-1 to P0-5 between P0 and P1 |
| D2 | D12 retention and legal entity and policy owner | Raw samples 90 days, derived data kept, deletion within 30 days |
| D3 | Sign in with Apple or drop Google | Add Apple (keeps Google's convenience, meets Guideline 4.8) |
| D4 | Production backend: promote current project or new | New project plus staging; keep the current one as staging |
| D5 | Android at launch | iOS first |
| D6 | Beta data at launch (coins, ownership, XP) | Reset ownership as designed, keep XP and cosmetics, burn beta coins or document them as kept |

Next task after approval: S4 (CI reliability) and S2 (staging and protection) have no dependencies and unblock the rest.
