# Wayborn final design audit

Date: 7 December 2026. Status: **for human review**. Audit only: no mockups, artwork, `wayborn.pen`
nodes, manifests, application code or branches were changed. Nothing was committed or pushed.

> **Page numbering note (7 December 2026 consolidation).** This audit was written before the Pen.dev
> documents were consolidated. Page numbers below refer to the old layout. Canonical pages 15→06,
> 16→04, 17→05, 18→07, 19→08, 20→09, 21→10 and 22→11 are now in `wayborn.pen`. The native component
> boards (old pages 16 and 17) and the avatar and Owner Tag components (old pages 03 and 12) are on page
> 03 Native Design System & Shared Components. Old pages 00 (atlas), 02, 04 to 14, Archive / REJECTED and
> Native Experience Exploration are in `archive/wayborn-explorations.pen` (pages 05 to 20). The
> consolidation partly addresses A-58 (canonical reference is now the primary manifest entry), A-61
> (flows and walkthrough labelled), A-62 (archive references recorded) and A-60 (README and inventory
> rewritten). Findings are otherwise unchanged; approval metadata (A-58) is still open.

> **Reconciliation status (7 December 2026).** See `SPEC-RECONCILIATION.md` for the findings resolved
> or partly resolved in the mockups (A-30, A-31, A-32, A-35/A-42, A-45, part of A-36, A-57 and A-59), the
> findings still open, and the decisions awaiting approval. Required dev specification changes are in
> `DEV-SPEC-CHANGES.md`.

## Scope and method

Audited material:

- `wayborn.pen` (25 pages), read-only through Pencil MCP. Covered all text of the 51 canonical frames
  on pages 15–22, image-fill references, fonts, variables, small text and clipping.
- All canonical PNG exports (`exports/activity-history`, `world-map-adventure`, `auth-onboarding`,
  `profile-cosmetics`, `guilds-competition`, `goals-rewards`, `social-notifications`,
  `settings-account`), reviewed visually as a contact sheet.
- Every design document in `design/` (README, DESIGN_GUIDELINES, NATIVE_EXPERIENCE, per-area docs,
  REVIEW-CORRECTIONS, interaction-contracts, screen-inventory), plus `screen-manifest.json`,
  `flows.json`, `tokens.json`, `prototype.html` and `profile-comparison.html`.
- The repository on `origin/dev` (`4561766`, PR #25). The design worktree is based on `69474a0`,
  which is **48 commits behind dev**. Reviewed on dev: decision register (D02, D05–D07, D15, D16),
  `features.json`, `docs/09-product-experience.md`, `docs/m2-fog-layer.md`, the M2 roadmap,
  `src/auth.ts`, `src/AccountGate.tsx`, `src/MapHome.tsx`, `src/app/_layout.tsx`, `package.json`
  and the profile migration.

The 51 canonical screens are ACT-01, ACT-04, ACT-11, SOC-01 (page 15); MAP-01..06, 08..10 (16);
ENT-01..07, 10, 11, 16, 17 (17); PRF-01, COS-01..04 (18); GLD-01, 03, 04, 07, 12 (19);
GOL-01..05 (20); SOC-02..04, 13, 14 (21); SET-01, 02, 04..06, 08, 09 (22).

Priorities:

- **P0:** must be resolved before the affected feature is implemented. The affected milestone is named.
- **P1:** important supporting designs or decisions.
- **P2:** optional refinements and future improvements.

Finding IDs (`A-nn`) are stable so the checklist and review comments can refer to them.

---

## Summary

The visual direction is consistent and strong. All canonical screens share the navy native chrome,
the gold single primary action, the pixel world and one avatar. Every image reference in
`wayborn.pen` resolves (84 of 84). The main problems are not visual:

1. **Dev has moved ahead of the designs.** Authentication (email/password with **code** verification
   and recovery, plus Google with PKCE and automatic linking) is implemented. Accounts are
   **required before the map** (AUTH-04). This was confirmed as a product decision on
   7 December 2026, so guest browsing in the designs is superseded (A-35). Expo Router with JavaScript `Tabs` is in place. D15 and
   D07 were accepted. Several design documents still describe the pre-dev state.
2. **The next milestone (M2: walking discovery and sync) has almost no canonical design.** Every
   canonical recording screen shows capture, which M2 must not show. The sync, offline, rejection,
   weak-GPS and finish-confirmation states exist only as superseded draft wireframes.
3. **Gameplay numbers and visibility in the mockups contradict accepted decisions.** Level and XP
   figures do not follow D07. MAP-04 leaks information about territory still under fog (D15).
   SOC-02 still shows the anonymous owner that REVIEW-CORRECTIONS already ruled out.
4. **The handoff metadata is ambiguous.** The manifest marks every canonical screen `not-approved`
   with `implementationReference: false`. The walkthrough and flows show superseded drafts. The
   whole `design/` folder is untracked and exists on no branch.

Counts: 82 findings: 21 P0, 45 P1, 16 P2.

---

## 1. Missing screens and important interaction states

### P0

**A-01 · M2 discovery-only adventure flow has no canonical design (M2).**
MAP-03, MAP-05, MAP-08 and MAP-10 all show capture (`Zone captured`, `≈ +120 XP capture`,
`4.1 ha taken from Luka M.`). The M2 exit criterion says: "Capture, coins and social screens remain
clearly unavailable, not mocked as live features." The following need a canonical native design:
active walk without a capture preview, and a completion sheet with discovery only (new cells or area,
discovery XP estimate, saved locally, syncing).
*Resolve:* add discovery-only variants of MAP-03 and MAP-05. Do not alter the approved capture
versions; they stay the M4 reference.

**A-02 · Sync lifecycle states (M2: SYNC-01..05, NAV-02).** Only the drafts MAP-13 (Sync pending),
MAP-14 (Sync confirmed), MAP-21 (Save failed) and MAP-23 (Pending account work) exist. These are
needed:
- pending → confirmed, and how an estimate is replaced by the server value;
- retryable failure;
- terminal rejection, where the walk is kept until the player discards it (D16);
- held `clock_ahead` ("check your phone's date and time", retried automatically);
- the sample-cap rollover into a new expedition (SYNC-04, D06);
- the Journal card in each of these states (ACT-01 shows only "Saved on this device").

**A-03 · Recording edge states (M1/M2: LIFE, GPS, STORE).** These states are drafts only or absent:
- acquiring a first valid fix (dev already shows "Waiting for a valid GPS fix…" and "Cancel GPS search");
- weak or lost GPS (MAP-07);
- permission denied before start, and permission lost while recording (MAP-22);
- interrupted adventure recovery after restart (MAP-15);
- offline recording (MAP-12);
- storage unavailable (dev: "Storage is unavailable. Retry before starting a walk.").

**A-04 · Finish confirmation (NAV-01).** NAV-01 requires a finish confirmation whose Cancel restores
the exact state. WORLD-MAP-ADVENTURE says "Finish adventure uses a native confirmation (not drawn)".
Specify it at least as an action sheet: title, destructive or primary role, copy and Cancel. Also
state where Finish lives while recording: MAP-03 shows only Pause, but the doc says "Pause primary,
Finish secondary".

**A-05 · Active-adventure access across tabs (docs/09).** `docs/09-product-experience.md` requires
"an active-activity banner accessible across tabs". The canonical rule hides the tab bar during
recording, and there is no design for leaving the map while recording (for example, opening an
inbox alert, which SOC docs say "keeps the recording"). Decide whether the tab bar is hidden or a
banner or `NativeTabs.BottomAccessory` is used, and design it.

**A-06 · Authentication states for the implemented flow (AUTH-02, AUTH-03, AUTH-06).** Dev already
has these states, but none has a canonical design:
- code entry for email verification and password reset;
- "Choose a new password";
- wrong credentials, rate limit, offline;
- Google cancelled or failed (AUTH-06: stays on sign-in with a message);
- session expired with saved walks kept (ENT-14 is a draft only);
- password updated.

**A-07 · First-capture visibility notice (D15 rule 10, M4).** Before their first capture, players must
be told that their territory and display name are visible to players who have revealed that area.
No screen exists, and the wording is still an open D15 item.

### P1

**A-08 · Empty, loading and error states per area.** Each area doc lists them as "Not designed yet":
- Activity: empty journal, rejected adventure card and detail, ACT-11 pending variant, filter sheet, audience sheet.
- Goals: claim pending, claim failed, empty week, level-up (GOL-06).
- Guild: request sent, request management, leave confirmation, access changed, Territory and Rules segments.
- Social: empty inbox, report and block flows, remove-friend confirmation, non-friend profile.
- Settings: username edit, specialization picker, blocked list, deletion requested, notification permission off at system level.
- Profile and cosmetics: Outfit and Pack tabs, save pending or failed, purchase pending, succeeded, insufficient coins, price changed, already owned.

A single shared **state pattern board** (empty, loading, offline, error-retry, pending, rejected) would
cover most of these without drawing every screen.

**A-09 · M2 placeholder tabs.** Guild, Goals and Profile must appear "clearly unavailable" in the
alpha. Dev has placeholder routes; there is no canonical "coming in a later release" pattern.

**A-10 · Launch and loading (STARTUP-01/02).** There is no branded loading or restore screen,
offline map preview, or "Map unavailable" state (MAP-17 draft; MAP rule: retry after 3 s).

**A-11 · Notification permission prompt and pre-prompt** (STARTUP-02, NOTIFY) are missing. SET-05
needs a "system notifications off" variant.

**A-12 · Season reset and archived competition** (GLD-15, GLD-16 drafts; docs/09 point 11) are
needed before M8.

**A-13 · Territory filters and layers sheet** (MAP-16 draft). SET-04 has map filters; the in-map
entry point (layers button on MAP-01) has no destination design.

### P2

**A-14 · Achievements and Records segments** on PRF-01 (CHALLENGE). **A-15 · Last-week goals view.**
**A-16 · Browse preview without a fix** (MAP-18): partly covered by the dev "Ljubljana map preview" label.

---

## 2. Inconsistent components, typography, spacing, navigation and terminology

### P0

**A-17 · Tab bar implementation contradicts dev (M2 shell).** The design requires system
`NativeTabs`: Liquid Glass on iOS 26+, SF Symbols or Material icons, navy and gold. Dev uses the
JavaScript `Tabs` from `expo-router`: light `#f4f2ec` bar, gold active background, icons hidden,
dark status bar. `expo-symbols`, `expo-haptics` and `expo-glass-effect` are not dependencies.
Agree on the tab-bar migration (owner, dependency change, development build) before more tabs are
built. Otherwise mark the dev tab bar as an interim implementation.

### P1

**A-18 · Activity terminology: "adventure", "walk", "expedition", "activity".** The designs say
*adventure*. Dev UI says *walk* ("Start walk", "Finish walk"). Contracts say *expedition*; docs say
*activity*. Choose one player-facing term per concept. Suggested: *adventure* in UI, *expedition* in
contracts. Add the choice to a glossary in DESIGN_GUIDELINES.
*Decided 7 Dec 2026:* Adventure in UI, Walk as the activity type, expedition in contracts (DESIGN_GUIDELINES §9, decision 13).

**A-19 · Discovery unit: "places", "cells", "ha".** XP is per H3 cell (D07). The designs mix:
- `1.3 ha newly discovered` (MAP-05);
- `38 places · +76` (ACT-11);
- `Discover 20 new places` (GOL-01/02);
- `12.6 ha Discovered, lifetime` (PRF-01);
- `1 event · 9 places` (SOC-13).

Decide what the player sees (area, places = cells, or both) and use it everywhere. This is P0 for the
M2 completion sheet (see A-01).

**A-20 · Specialization label.** ENT-05 says **"Cycler"**. Everywhere else (GLD-07, SOC-03, D13,
SPECIALIZATION spec) says **"Cyclist"**. ENT-05 also says "Change it any time in Profile settings".
The control lives in Settings (SET-01) and the Profile pull-down (NAT-03), so name one place.

**A-21 · Username or display name.** ENT-04 and SET-02 say "Username" ("Your username is your
in-game display name"). D15 says "public in-game display name". SOC-04 says "public display name".
Pick one term. The validation copy ("3 to 20 characters. Letters, numbers and underscores") is a
proposal; D15 leaves uniqueness, moderation and change rules open.

**A-22 · Pixel typography rule is not followed.** The guidelines reserve Pixelify Sans for titles
that name a place or player, level, records, prices and reward numbers, and say "avoid all-caps
pixel labels for ordinary UI text". Canonical screens set generic large titles in Pixelify:
*Activity, Settings, Notifications, Privacy, Shop, Collection, Goals, Inbox, Completed, Rewards,
Discover*. Uppercase pixel labels also appear (`HEAD`, `OUTFIT`, `PACK`, `TOTAL · ESTIMATED`,
`PROPOSAL`). Either amend the rule ("all large titles use Pixelify") or restyle at implementation.
Do not leave it ambiguous.

**A-23 · Tokens disagree with the guidelines.** `sheet-radius` = **0** (guidelines: 34).
`target-min` = **48** (guidelines: 44; interaction-contracts: 48). Semantic surface tokens are
light-era (`surface-default #f3f4ee`) while every canonical screen is dark navy. There are no tokens
for glass, elevated card (`#1d3254`), estimate dashes or pending states. Canonical pages contain
about **480 text nodes with hard-coded hex colours** (page 22 alone: 120). `tokens.json` matches the
Pencil variables (52 = 52); the content is what is stale.

**A-24 · Sheet construction is not a component.** The guidelines say sheets "share one construction
pattern". There is no reusable sheet component on the native board (page 16 lists status bar,
buttons, chips, stat, player chip, tab bar). MAP-02/04/05/06/09, COS-04, GOL-03 and SET-08/09 are
each drawn by hand. Add `Native / Sheet` and grouped-list row components so implementation maps to
one wrapper (NATIVE_EXPERIENCE §4: a single `TerritorySheet`/`Sheet` helper).

**A-25 · Inbox naming and entry point.** The screen title is "Inbox" (SOC-13), the settings row is
"Notifications", and docs/09 says "shared inbox button". Confirm the bell entry exists on every
tab that needs it, not only MAP-01, and use one name.

**A-26 · Owner display names look like real names.** The canonical owner and friend names are
"Luka M.", "Maja K." and "Tine R.". D15 says the territory name is "never the Google name, real name
or email". Use handle-style display names (like "Trailkeeper") in territory and social mocks so
implementers do not copy a first-name-plus-initial pattern.

### P2

**A-27 · Frame naming.** SET-04's frame is named "Appearance and map", but its title and docs say
"Map & display".

**A-28 · Labels for estimated values.** "≈ +118 XP", "provisional", "pending", "estimate" and
"syncing" all describe one pending state. Choose a short set: `≈` + "Estimated" for values,
"Syncing" for transport.

**A-29 · Activity segment wording.** The segment is "Journal / Friends" inside the Activity tab; the
Activity tab also hosts SOC-01. Fine, but the feed is numbered SOC-01 inside the ACT area. Keep it,
and add the cross-reference to the manifest.

---

## 3. Gameplay contradictions (visibility, ownership, discovery, XP, sync)

### P0

**A-30 · Level and XP numbers contradict accepted D07 (M2).** D07 (`xp-rules-v1`): 10 XP per newly
discovered cell; cumulative XP for level n is 50·n·(n−1). Level 12 therefore starts at **6,600** and
level 13 at **7,800**. The mocks show "Level 12 · 2,545 / 3,000 XP" (MAP-05, PRF-01, GOL-01, GOL-04,
ACT-11) and 2 XP per place (ACT-11: "38 places +76"). M2 implements exactly this curve and amount.
Amounts are labelled illustrative, but they are internally impossible under the accepted rule.
*Resolve:* replace them with D07-consistent illustrative values when the screens are next touched,
or annotate the frames "pre-D07 numbers". Never derive production constants from mocks.

**A-31 · MAP-04 leaks information about territory under fog (D15, M4).** D15 rule 4: "a player only
sees territory inside their own revealed map." MAP-04 shows *Zone total 4.1 ha* and *You see 78%*.
Both tell the viewer the size of the hidden part, and therefore that more territory exists under the
fog. The copy "its owner stays hidden" also conflicts with "Held by Luka M." shown above it.
*Resolve:* show only the visible area, and decide whether a partially visible zone shows its owner.
Record the decision in D15's open points.

**A-32 · SOC-02 still shows the anonymous owner (D15).** "Another explorer · Name shown only if they
make it public" and "Plan an adventure here" remain on canonical SOC-02, although REVIEW-CORRECTIONS
§1–2 already ruled them out. SOC-02 also shows *Taken · 0.9 ha*, which is fine only if the taken
part lies inside the viewer's revealed map. The mock shows it hatched next to "Undiscovered" fog;
confirm it is not drawn over fog.

**A-33 · Specifications still contradict D15 (dev).** On dev, TERRITORY ("anonymous ownership by
default"), TERRITORY-01 ("show anonymous territory" in an unexplored viewport) and PRIVACY rule 2
("public… anonymous by default even outside personal fog") still state the superseded policy. D15
lists the required spec changes. Until that spec PR lands, designs and acceptance tests contradict
each other. The design README's "Gameplay authority" section should cite D15 instead of
"Repository … D03/D04 retain older, conflicting policies."

**A-34 · Discovery rendering differs between design and dev (M2).** Design: opaque, stepped
pale-blue fog that clears along accepted movement; gold = accepted route and primary action; green =
mine or confirmed. Dev (`docs/m2-fog-layer.md`, PR #25): softened basemap, **confirmed cells solid
gold**, provisional cells dashed navy outline with a lighter fill, plus a legend. This breaks the
colour semantics in the guidelines (§3) and the "fog clears" model. Decide one model for confirmed
and provisional discovery and update either the guideline or the renderer.

**A-35 · Browse-first versus account-first (M1/M2).** These directly contradict each other:
- Design: ENT-01 "Explore the map first"; ENT-06 "Not now · browse the map first"; AUTH-ONBOARDING:
  "Browsing never requires an account"; DESIGN_GUIDELINES §7.
- Dev spec NAV: "browsing is available before account/permission prompts… Require authentication
  to record durable rewarded activities, not to browse."
- Dev spec AUTH-04 (change 0009: "Player requests mandatory accounts before gameplay"): "show
  account entry before any gameplay or location request". The implemented `AccountGate` follows
  AUTH-04.

The specifications contradict themselves, and the designs follow the losing side.

**Decided 7 December 2026: authentication is mandatory.** Unauthenticated users cannot access the
World Map or gameplay, and guest browsing is no longer supported. Returning users with a valid
authenticated session bypass sign-in; new users complete onboarding before reaching the map. AUTH-04
and the implemented `AccountGate` match the decision. The following are superseded and marked for
later correction (full list in `REVIEW-CORRECTIONS.md` §3):
- the "Explore the map first" option on ENT-01 and ENT-02, and "browse the map first" on ENT-06;
- AUTH-ONBOARDING's browse-first rule and flow line;
- the NAV browse rules, STARTUP's contextual account request and docs/09 step 3 (account part).

Recorded in `DESIGN_GUIDELINES.md` §7. Remaining P0 work: correct those mockups and the
specification text before onboarding and shell work.

### P1

**A-36 · Capture reveal is not visualised (D15 rules 8–9).** Capture permanently reveals the
interior even after loss. The visible map is the union of discovered and capture-revealed cells, and
walking a capture-revealed cell can still earn discovery XP. MAP-09 says "Discovered by you,
permanently" for a captured zone. That is true only if it was walked, so the copy conflates the two.
Decide whether "revealed by capture" and "discovered" look different, and fix MAP-09, MAP-05
("Interior revealed") and SOC-02 ("Discovery kept 100%").

**A-37 · Partial ownership on ACT-04 and ACT-11.** "Captured 4.2 ha · you hold 3.1 ha now" is
correct (historical card versus current state). ACT-01's Castle Hill card shows "4.2 ha" without
saying whether that is captured area, new ground (2.1 ha on ACT-04) or held area. docs/09 says cards
show "confirmed area", so label which one.

**A-38 · Goals counting rules are open.** These are shown as proposals, which is correct:
- the late-arrival rule;
- unclaimed rewards after the window closes;
- manual or automatic claim (GOL-05 "Complete · not claimed", "Synced late · not eligible").

D09 must decide before M5. Until then, GOL-05 depicts a rule that does not exist.

**A-39 · Mode, guild contributions and scoring.** GLD-07 shows contribution in ha, and GLD-12 shows
points plus "Your contribution 3.1 ha · Recorded as Walk". The contribution metric (D08, D14) is
undecided. The designs mark this correctly; carry it into the decision register.

**A-40 · Coins appear in M2-era mocks.** PRF-01, GOL-01 and the shop show a 410-coin balance. The
coin economy is undecided (D07: "economy before M5"). Fine for M5 references, but the M2 profile
(PROFILE-01: confirmed totals and pending estimates) needs a coin-free variant. See A-09.

### P2

**A-41 · SET-04 "Owner names" toggle** (hide owner names) is a proposal. Under D15, names are part
of the game board, so check whether hiding them is a personal display preference only.

---

## 4. Unresolved product decisions and proposed functionality

Items shown as proposals in canonical designs. None may be implemented as a production rule
without a recorded decision.

| ID | Decision | Where shown | Register | Priority |
| --- | --- | --- | --- | --- |
| A-42 | Account required versus browse-first (see A-35). **Decided 7 Dec 2026: authentication is mandatory, no guest browsing.** Mockups and specifications still need correcting. | ENT-01, ENT-02, ENT-06 | AUTH-04 kept; NAV superseded | **P0 (M2)** |
| A-43 | Discovery display unit and fog/discovery visual model (A-19, A-34) | MAP, ACT, PRF, GOL | D02/D07 follow-up | **P0 (M2)** |
| A-44 | Display-name rules: uniqueness, moderation, changes, validation copy | ENT-04, SET-02, SOC-04 | D15 open | **P0 (M4; ENT-04 before onboarding build)** |
| A-45 | Visibility notice wording and partial-zone owner display (A-07, A-31) | MAP-04, new notice | D15 open | **P0 (M4)** |
| A-46 | Tab bar: `NativeTabs` versus current `Tabs`; supported OS baseline and fallback look | all tabs | new; NATIVE_EXPERIENCE §7 | **P0 (shell)** |
| A-47 | Light versus dark appearance: designs are dark navy; `app.json` `userInterfaceStyle: light`; STARTUP rule says "landing-page cream/navy/gold" | all | new | P1 |
| A-48 | Capture XP per area, caps, stealing rules (cooldowns, protection) | MAP-05/10, ACT-11 | D03/D14/D15 | P1 (before M4) |
| A-49 | Goal types, amounts, windows, late-arrival rule, manual or automatic claim | GOL-01..05 | D07/D09 | P1 (before M5) |
| A-50 | Coin sources, sinks, prices, catalog and unlock sources | COS-01..04 | D07 economy | P1 (before M5) |
| A-51 | Guild join policy, invitations, emblem rules, contribution metric, points, ties, rewards | GLD-01..12 | D08/D09/D14 | P1 (before M7/M8) |
| A-52 | Public profile stats and non-friend view; discoverability; request limits; suggestions | SOC-04, SOC-14, SET-06 | new | P1 (before M6) |
| A-53 | Signed-in devices and remote sign-out; data export; typed deletion confirmation and re-authentication; retention (D12) | SET-02, SET-06, SET-09 | D12 | P1 |
| A-54 | Units (km/mi), quiet-hours schedule, per-category alerts, hiding owner names | SET-04, SET-05 | new | P2 |
| A-55 | Sign in with Apple (store requirement when Google sign-in is offered on iOS) | ENT-01..03 | new | P1 (before iOS release) |
| A-56 | Custom emblem painting; "Plan an adventure here" (no spec support) | GLD-03, SOC-02 | — | P2 (remove or keep as proposal) |

---

## 5. Outdated specifications and differences from the dev branch

### P0

**A-57 · Email verification and recovery use codes on dev, links in the designs (AUTH).** Dev
(`auth.ts`, `AccountGate.tsx`, Supabase templates) verifies sign-up and resets passwords with an
**emailed code** (`verifyOtp`, "Code from your email", "Send reset code", "Choose a new password").
Canonical ENT-16 says "We sent a verification link… The link opens Wayborn" ("Open email app").
ENT-17 says "We'll email you a link… Send reset link". There is no set-new-password screen.
*Resolve:* revise ENT-16/17 to the code flow and add code-entry and new-password states (A-06), or
record a decision to move dev to links.

**A-58 · Canonical status metadata blocks a clean handoff.** In `screen-manifest.json`:
- every canonical screen still has `approval: "not-approved"`, `implementationReference: false` and
  `status: native-design-pending-review`;
- the top-level `designStatus` is `"draft-wireframes-except-established-map-flow"`;
- ACT-01, ACT-04 and SOC-01 have an **empty** `nativeDesign.status`;
- for 47 entries, the top-level `node`, `page` and `export` still point to the **superseded** frame,
  with the canonical frame nested under `nativeDesign`.

A coding agent that follows the manifest (as README step 3 instructs) gets the superseded
reference. Record the approval (date, approver) and make the canonical node primary.

### P1

**A-59 · Stale statements about the implementation:**
- AUTH-ONBOARDING: "The code has no authentication implementation… Methods are not decided."
  Outdated: email/password + Google is implemented (AUTH-05..07, change 0014).
- SET-02: "Sign-in methods follow the authentication flow you choose. Linking and passwords are
  proposals." Outdated: AUTH-07 links Google to an existing verified email automatically.
  "Email and password · Not set" may now be a real state; decide whether a Google-only user can add
  a password.
- NATIVE_EXPERIENCE §1: "`expo-router` is not installed… the demo is one `App.tsx`." Outdated:
  `expo-router ~58.0.32` is installed with `src/app/` routes (index, activity, guild, goals,
  profile, auth/callback); `expo-dev-client` is present.
- README "Scope and implementation mapping": "Only accepted GPS samples are… implemented… single
  `prototype/map/App.tsx` screen; the proposed routes… do not exist." Outdated: MAP, ACCESS, STORE
  and LIFE are implemented with device evidence (changes 0012, 0015).
- README "Gameplay authority" and REVIEW-CORRECTIONS cite D03/D04 conflicts. D15 now resolves the
  rule; only the spec text is pending (A-33).
- interaction-contracts.md is still "draft interaction intent". It has pre-native dimensions:
  48-pixel targets, 84-pixel navigation, 64-pixel list rows, a custom "Navigation Primary" component.

**A-60 · Layered README contradicts itself.** `README.md` stacks historical sections that contradict
the approved direction:
- "Working direction: 04 Refined World Map";
- "PRF2-A/B/C… All three await human review";
- "No profile concept is approved for implementation";
- "Email/password… is a design proposal".

`screen-inventory.md` still lists AVT-01 as "Working direction", ENT-16/17 and SOC-13/14 as
"pending review", and orders ENT-17 before ENT-16. Rewrite the README top-down around the canonical
pages and move history to a changelog section.

**A-61 · `flows.json` and `prototype.html` show superseded drafts.** `prototype.html` loads only
`exports/app/*.png` (115 superseded frames). `flows.json` "Appearance" uses CHR drafts instead of
PRF-01/COS-01..04. "Goals" puts GOL-07 before the claim. "Social" omits SOC-13/14. No flow includes
ACT-11. README says 115 screens; the manifest has 125. `profile-comparison.html` compares the
rejected PRF-A/B/C.

**A-62 · Missing manifest entries.** NAT-01..04, AVT-01 (superseded by COS-01, only in
`currentAvatarFlow`) and the AVI boards are not screen entries. The SET-03→SET-04 and SET-07→SET-06
folds are noted in docs only. `currentAvatarFlow` still points at page 12 nodes.

**A-63 · Design worktree is 48 commits behind dev and untracked.** `design/` exists only as untracked
files in worktree `t3-72773c2b` (branch `t3/check-pencil-mcp-access` at `69474a0`). It is on no
branch, including `dev` and `main` (dev has only the historical `docs/mockups/`). Losing that
worktree loses every canonical design. Decide how it gets into version control: rebase onto dev,
use Git LFS or another store for the 4.7 MB `.pen` and 66 MB of PNGs, then commit through a PR.
This audit did not commit.

### P2

**A-64 · Proposed SF Symbol names, the SDK 58 doc citations and the Expo Go note** (dated
2026-10-15) should be re-verified when the tab migration starts.

---

## 6. Asset portability, paths, duplicates and references

Verified: all **84** image-fill URLs in `wayborn.pen` are relative and resolve. Fonts are
`$font-display` (Pixelify Sans), `$font-body` (Nunito), plus 24 Inter nodes on non-canonical pages
and 1 Roboto (Google button stand-in).

### P1

**A-65 · Absolute paths in seven generator scripts.** Each hard-codes
`/home/ismarm/.t3/worktrees/wayborn/t3-72773c2b/design/...`:
- `assets/cosmetics/source/build.py:4`, `grid.py:3`, `mini2.py:43`
- `assets/guilds/source/emb.py:3`, `terr.py:5`
- `assets/goals/source/icons.py:2`
- `assets/social/loss.py:5`

They break in any other checkout and leak a local username. Replace them with paths relative to
`__file__`.

**A-66 · Canonical exports are named by opaque node IDs** (`exports/world-map-adventure/fZwfz.png`).
Only the superseded `exports/app/` uses screen IDs. Export canonical frames as `<SCREEN-ID>.png` in
one folder, or add an index, so implementers and the walkthrough can find them.

**A-67 · Duplicate and ambiguous files.** These are byte-identical:
- `archive/assets/*` duplicates 9 files in `assets/`, and `archive/generated.png` = `generated.png`.
  This may be an intentional archive copy; document it.
- `exports/app/MAP-01..05.png` = `exports/avatar-flow/MAP-01..05.png`.
- `exports/avatar-integration/tVYyt.png` = `exports/cosmetics/u9tKZ.png`.
- `assets/social/loss-thumb.png` = `loss-riverbend.png` (loss-thumb is unused).

These are near-duplicates: `exports/onboarding/` and `exports/onboarding-review/` (same seven names,
different bytes).

There is a stray **directory** named `exports/onboarding/ENT-01.png/` containing `K4fTcY.png`.

**A-68 · Same portrait, different people.** These portraits are byte-identical:
- `assets/activity/portrait-luka.png` = `assets/guilds/portrait-tine.png`
- `assets/activity/portrait-tine.png` = `assets/guilds/portrait-jure.png`

Across screens the same face is labelled as different players. Fix naming before these become
sample fixtures.

### P2

**A-69 · Unclear provenance.** `generated.png`, `generated-1.png` and `generated-2.png` sit at the
design root, are referenced 7 times, and have non-descriptive names. Rename them and move them under
`assets/` with a provenance note.

**A-70 · 21 unused asset files**, for example:
- `activity/f-luka.png`, `j-old.png`, `t-castle.png`
- `cosmetics/hat-goggle-cap.png`, `outfit-ranger-coat.png`, `mini-beanie.png`, `mini-ranger.png`
- `guilds/banner-ember.png`, `banner-northgate.png`, `full-eva/lucija/luna.png`
- legacy map crops and `ljubljana-reference.webp`; `onboarding-pixel.glsl` is also not referenced

Keep or archive them deliberately. Note: `mini-beanie` and `mini-ranger` are the only gameplay-scale
sprites besides the default, and they are unused. COS-04's "On map" preview therefore does not use a
map-scale sprite of the item (see A-77).

**A-71 · Licensing notes.** `ljubljana-reference.webp`, OSM-derived pixel crops and
`google-g.png` (Google brand asset) need a short source and licence note in `design/README.md`.

---

## 7. Accessibility and native platform compatibility

### P1

**A-72 · No Android renderings.** Every canonical frame is iOS: 9:41 status bar, Liquid Glass tab
bar, home indicator, sheet grabbers, "This iPhone". Android needs at least one reference set (Map
idle, a sheet, a pushed screen, the tab bar) covering:
- Material tab bar, back gesture and predictive back (`predictiveBackGestureEnabled: false` today);
- edge-to-edge insets;
- Android form-sheet limits: max 3 detents, no grabber, no header in sheet screens;
- Material Symbols.

**A-73 · No fallback appearance for pre-iOS 26 or non-glass devices.** Liquid Glass and `GlassView`
are iOS 26+. The tinted solid fallback for chips, round buttons and the tab bar is described but
not drawn.

**A-74 · Sheets over the WebView map.** NAT-02 and MAP-04/09 rely on an undimmed medium detent with
an interactive map. This is unproven over `react-native-webview`, so the device spike in
NATIVE_EXPERIENCE §7 should happen before territory-sheet work.

**A-75 · Large text and Dynamic Type.** All frames are default size. These need large-text checks:
- the dense stat rows (ACT-04, PRF-01, GLD-04);
- the HUD (MAP-03: distance, time and mode in one glass bar);
- sheets with fixed medium detents (MAP-04/05/06);
- the two-column shop grid.

Sheets must scroll or expand. At least one large-text reference for the HUD and the completion
sheet is advisable.

**A-76 · Map attribution missing or unclear on several surfaces.** MAP-05 (completion sheet) has
**no** "© OpenStreetMap contributors" text; MAP-01..04/06/08..10 do. Map-derived imagery (journal
route previews, ACT-04 hero, SOC-02 loss map, guild territory previews, SET-04 style previews,
intro art) also has no attribution. The MAP spec requires it "in all styles".

**A-77 · Colour-only meaning and contrast on the map.** Territory meaning (green mine, blue guild,
red rival, gold contested) must be paired with labels or emblems (interaction-contracts). Owner tags
are small pixel labels on busy tiles; check outdoor contrast on device. Text below 11 pt is used in
canonical frames (tab labels, attribution, item-category labels, "PROPOSAL"). Tab labels are
system-drawn in implementation; the rest should be at least 11 pt.

**A-78 · Google button branding in implementation.** The design uses Google's approved light button
(Roboto standing in for Google Sans). Dev renders a custom button labelled "Continue with Google".
Check that it matches Google's branding rules (official G, colours, label) or uses the SDK button.

**A-79 · Screen-reader semantics are undefined for:**
- the approximation sign (`≈ +85 XP` should read "estimated 85 XP");
- pixel numerals and level badges;
- map tags;
- segmented controls;
- the dashed provisional styling, which needs a text equivalent ("pending").

Dev already uses `accessibilityLiveRegion` for auth messages. Add a short accessibility annotation
per canonical screen.

### P2

**A-80 · Clipping in Pencil.** The checks found real clipping: PRF-01 segment label "Records"
partially clipped and GOL-02 "5 to go" key clipped. The other reported clips are intentional scroll
overflow (cards below the fold) and map crops.

**A-81 · Haptics and Reduce Motion are described only.** That is acceptable, but add the
haptic/motion annotation to each canonical frame (the checklist item in DESIGN_GUIDELINES §8.7) so it
reaches implementation.

**A-82 · Keyboard avoidance and focus order on ENT-02/03/04/17 and GLD-03** are described in
interaction-contracts but not shown. Add one keyboard-up reference.

---

## 8. Screens without an unambiguous canonical reference

**Has a canonical reference** (page 15–22 frame + export + doc), but metadata is ambiguous (A-58):
ACT-01, ACT-04, ACT-11, SOC-01; MAP-01..06, 08..10; ENT-01..07, 10, 11, 16*, 17*; PRF-01, COS-01..04;
GLD-01, 03, 04, 07, 12; GOL-01..05; SOC-02†, 03, 04, 13, 14; SET-01, 02‡, 04, 05, 06, 08, 09.
- \* ENT-16/17 contradict the implemented code flow (A-57).
- † SOC-02 has unapplied corrections (A-32).
- ‡ SET-02 sign-in-methods copy is outdated (A-59).

**No canonical reference (draft wireframe or nothing):**

| Area | Screens or states without a canonical reference | Priority |
| --- | --- | --- |
| Map / recording | Discovery-only active and completion (A-01); acquiring fix; MAP-07 weak GPS; MAP-11 finish confirmation; MAP-12 offline; MAP-13/14 sync; MAP-15 interrupted; MAP-21 save failed; MAP-22 permission lost; rejection / `clock_ahead` (A-02) | **P0 (M2)** |
| Map / recording | Active-adventure banner across tabs (A-05) | **P0 (M2/M3)** |
| Map | MAP-16 layers; MAP-17 map unavailable; MAP-18 browse preview; MAP-23 pending account work | P1 |
| Map / capture | MAP-19 overlapping capture; MAP-20 invalid loop; first-capture visibility notice (A-07) | **P0 (M4)** |
| Auth | Code entry, set new password, error/rate-limit/offline, Google cancelled, ENT-14 session expired (A-06) | **P0 (auth hardening; already implemented without design)** |
| Auth | ENT-08/09 (folded into ENT-05/06?), ENT-12 could not sign in, ENT-13 location off, ENT-15 service unavailable | P1; confirm ENT-08/09 are retired |
| Shell | Launch/loading, M2 placeholder tabs (A-09, A-10) | P1 |
| Activity | ACT-02/03 empty states; ACT-05 private route; ACT-06 saved on device; ACT-07 not accepted; ACT-08/09; ACT-10 audience sheet; ACT-11 pending variant | ACT-06/07 **P0 (M2)**; others P1 |
| Profile & cosmetics | Outfit/Pack tabs, save/purchase states, Achievements/Records segments; CHR-03..08, 12, 14, 15 | P1 (M5) |
| Guild | GLD-02, 05, 06, 08..11, 13..18 | P1 (M7/M8) |
| Goals | GOL-06 level-up; GOL-07 waiting for confirmation; GOL-08 new day | P1 (M5); GOL-06 level-up may be needed in M2 because levels ship then |
| Social | SOC-05..12 (request, share, empty, manage, report, private, unavailable); notification preferences | P1 (M6) |
| Settings | SET-10/11 deletion confirm/requested; SET-12 blocked list; SET-13 your data; SET-14 change password; username edit; specialization picker | P1; SET-14 is now relevant because passwords exist |

---

## Prioritized completion checklist

Ordered by the milestone each item unblocks. Tick only with a reviewer and date.

### P0: before implementing the affected feature

Decisions (both developers; record in `docs/decisions/README.md`):
- [x] **A-35/A-42** Decision: authentication is mandatory, no guest browsing (7 Dec 2026; recorded in DESIGN_GUIDELINES §7 and REVIEW-CORRECTIONS §3).
- [ ] **A-35/A-42** Correct ENT-01/02/06 and AUTH-ONBOARDING, and the NAV, STARTUP and docs/09 text, per REVIEW-CORRECTIONS §3. *(blocks: onboarding, M2 shell)*
- [ ] **A-34/A-43** One discovery visual model (fog clearing versus gold confirmed cells) and one discovery unit (area, places or cells). *(blocks: M2 map and summary)*
- [ ] **A-17/A-46** Tab bar: `NativeTabs` migration or the interim JS `Tabs`; supported OS baseline. *(blocks: further shell work)*
- [ ] **A-44** Display-name term and rules. *(blocks: ENT-04, SET-02 username edit, M4/M6)*
- [ ] **A-45/A-31** Partial-zone visibility and the D15 notice wording. *(blocks: M4)*

Designs needed (native, from page 16 components; no restyling of approved frames):
- [x] **A-01** Discovery-only active-walk HUD and completion sheet (M2). *Designed 7 Dec 2026: M2-03, M2-06 (page 04b), awaiting review.*
- [x] **A-02** *Designed 7 Dec 2026 (M2-06 to M2-10, `M2 / Sync status`, `M2 / Adventure card`, sample-cap notice), awaiting review.* Sync state set: pending, confirmed, retryable failure, terminal rejection, `clock_ahead`, sample-cap rollover; Journal card per state (ACT-06/07) (M2).
- [x] **A-03** *Designed 7 Dec 2026 (M2-11, M2-11b, M2-12, M2-13, M2-14, `M2 / Map notice`), awaiting review.* Acquiring fix, weak GPS, permission denied or lost, interrupted recovery, offline recording, storage unavailable (M2).
- [x] **A-04** *Designed 7 Dec 2026 (M2-05; Finish lives on the flag button and the paused sheet), awaiting review.* Finish confirmation, and where Finish lives during recording (NAV-01).
- [x] **A-05** *Decided and designed 7 Dec 2026: native tabs stay visible while recording and paused; banner on other tabs (`M2 / Active adventure banner`, M2-09, M2-15); see `DESIGN_GUIDELINES.md` decision 10.* Active-adventure banner across tabs, or an explicit decision against it (M2/M3).
- [ ] **A-06/A-57** Revise ENT-16/17 to the emailed-code flow; add code entry, new password, error, rate-limit, Google-cancelled and session-expired states.
- [ ] **A-07** First-capture visibility notice (M4).

Corrections and metadata:
- [ ] **A-30** Replace or annotate pre-D07 level and XP numbers (MAP-05, PRF-01, GOL-01/04, ACT-11).
- [ ] **A-31** Remove fog-leaking "Zone total" and "You see %" from MAP-04 or redefine them.
- [ ] **A-32** Apply REVIEW-CORRECTIONS §1–2 to SOC-02 and SOC-13 (owner display name; "Show on map" primary).
- [ ] **A-33** Land the D15 specification PR (TERRITORY, TERRITORY-01, PRIVACY rule 2 / PRIVACY-01, CAPTURE interior rule).
- [ ] **A-58** Record approval in `screen-manifest.json`: canonical node, page and export primary; approval date and approver; fill empty statuses for ACT-01/04 and SOC-01.
- [ ] **A-63** Decide the version-control path for `design/` (rebase onto dev, LFS or other store, PR). Separate step; not done by this audit.

### P1: important supporting work

- [ ] **A-59/A-60** Rewrite `README.md`, `screen-inventory.md`, AUTH-ONBOARDING, SET-02 copy, NATIVE_EXPERIENCE §1 and interaction-contracts for the current dev state and the approved direction.
- [ ] **A-61/A-62** Regenerate `flows.json` and `prototype.html` from canonical exports; add NAT, AVT and AVI entries and the SET folds to the manifest; retire `profile-comparison.html` or label it historical.
- [ ] **A-18..A-21, A-25, A-26** Glossary: adventure / expedition / walk; places / cells / ha; Cyclist; display name; Inbox; handle-style sample names.
- [ ] **A-22/A-23/A-24** Typography rule decision; fix `sheet-radius` and `target-min`; add dark-surface, glass and pending tokens; add `Native / Sheet` and list-row components; replace hard-coded colours over time.
- [ ] **A-36/A-37** Distinguish capture-revealed from discovered; label the area metric on Journal cards.
- [ ] **A-38..A-40, A-47..A-53, A-55** Record the open decisions listed in §4, including light/dark appearance and Sign in with Apple.
- [ ] **A-08..A-13** State pattern board (empty, loading, offline, error, pending, rejected), then area-specific states as each milestone approaches.
- [ ] **A-65..A-68** Relative paths in generator scripts; screen-ID export names; remove the stray `exports/onboarding/ENT-01.png/` directory and duplicates; fix the portrait identity mix-up.
- [ ] **A-72..A-79** Android reference set; non-glass fallback; WebView sheet spike; large-text references; attribution on MAP-05 and map-derived images; map contrast and minimum text size; Google button compliance; screen-reader annotations.

### P2: optional refinements

- [ ] **A-14..A-16** Achievements and Records, last-week goals, browse preview.
- [ ] **A-27..A-29, A-41** Frame naming, estimate vocabulary, segment cross-references, owner-name toggle.
- [ ] **A-54, A-56** Units, quiet-hours UI, custom emblems, "Plan an adventure here".
- [ ] **A-64** Re-verify SDK and SF Symbol references at migration time.
- [ ] **A-69..A-71** Rename the `generated*.png` files; archive unused assets; add licence notes.
- [ ] **A-80..A-82** Fix the two real clips; haptic and motion annotations; keyboard-up reference.

## Evidence limits

- Screen text was extracted from Pencil (resolved instances, enabled nodes only). Visual review used
  2× exports at reduced size, so fine pixel issues and exact contrast ratios were not measured.
- Dev comparison is against `origin/dev` at `4561766` on 7 December 2026. Device behaviour, backend,
  RLS and the real Google flow were not exercised by this audit.
- No `.pen` node, export, manifest or application file was modified. Files written: this audit; and
  on 7 December 2026, the mandatory-authentication decision added to `DESIGN_GUIDELINES.md` §7 and
  `REVIEW-CORRECTIONS.md` §3.
