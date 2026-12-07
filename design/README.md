# Design direction (approved 2026-12-06): Native experience. Pixelated world.

Native navigation, sheets, controls, gestures and transitions around a pixel-art world. Pixel maps,
fog, avatars, cosmetics and branding are preserved. Read `DESIGN_GUIDELINES.md` first;
`NATIVE_EXPERIENCE.md` has the technical approach. Older designs that conflict with it are marked
SUPERSEDED (banner on each page in `wayborn.pen`, status in `screen-inventory.md`); their artwork and
components remain valid. Newest work: page **Native Experience Exploration** (NAT-01..04) and page
**15 Activity & Adventure History** (ACT-01, ACT-04, ACT-11, SOC-01; see `ACTIVITY-HISTORY.md`) and **16 World Map & Adventure** (nine canonical map and gameplay screens plus reusable native components; see `WORLD-MAP-ADVENTURE.md`) and **17 Authentication & Onboarding** (eleven canonical screens; see `AUTH-ONBOARDING.md`) and **18 Profile & Cosmetics** (five canonical screens; see `PROFILE-COSMETICS.md`) and **19 Guilds & Competition** (five canonical screens; see `GUILDS-COMPETITION.md`) and **20 Goals & Rewards** (five canonical screens; see `GOALS-REWARDS.md`) and **21 Social & Notifications** (five canonical screens; see `SOCIAL-NOTIFICATIONS.md`) and **22 Settings & Account** (seven canonical screens; see `SETTINGS-ACCOUNT.md`). Corrections recorded for the final review are in `REVIEW-CORRECTIONS.md`.

# Current working flow

Main Profile is now based on PRF2-B. PRF2-C has become a separate Customize Avatar
screen. Current editable screens are **PRF-01 / Main Profile** and
**AVT-01 / Customize Avatar** on **12 Profile & Avatar Flow**. The five original
refined map screens use the same equipped avatar, including the HUD. See
`AVATAR-FLOW.md`, `avatar-flow.json` and `exports/avatar-flow/`.

# Current profile direction — pass 2

The first Profile Exploration pass is **REJECTED / OBSOLETE**. Its illustrative
character and fantasy scenery must not be used for implementation. Current concepts
are PRF2-A, PRF2-B and PRF2-C on **11 Profile Exploration**. See
`PROFILE-V2.md` and `profile-v2-manifest.json`. All three await human review.

# Wayborn application design

Working direction: **04 Refined World Map**. Editable source: `wayborn.pen`.
The mass-generated application screens are **DRAFT WIREFRAMES**, not approved
implementation references. Structural coverage did not establish visual quality.
The original five-screen refined map flow remains the established working direction.
This session adds only three high-fidelity Character Profile explorations on
**11 Profile Exploration**; all three await human comparison and approval.

## Start here

1. Open `wayborn.pen` in Pen.dev. Feature pages contain editable frames, text,
   icons, map paths and shared component references.
2. Open `prototype.html` locally for ten connected review journeys. Select any
   of the 115 inventory screen IDs or use Next/Back. The walkthrough uses PNG references;
   editing remains in Pencil, and it does not simulate account or gameplay actions.
3. Use `screen-manifest.json` for stable IDs, node IDs, feature references,
   proposed routes, export paths and review status. `screen-inventory.md` is the
   readable index; the inventory page is its canvas counterpart.
4. Review `interaction-contracts.md` before implementing any screen.

## Document organization

- 00 Screen Inventory & Flows
- 01 Foundation
- 02 Entry & Onboarding
- 03 Shared Components
- 04 Refined World Map
- 05 Activity & Journal
- 06 Character & Shop
- 07 Guild & Competition
- 08 Goals & Rewards
- 09 Social & Notifications
- 10 Settings & Account
- 11 Profile Exploration — PRF-A / Starlit Wanderer; PRF-B / Travelers Folio; PRF-C / The Living Standard

Explorer, Conqueror and Adventurer are archived in
`archive/wayborn-explorations.pen`, with their relative assets. The saved source was
copied byte-for-byte, compared, and opened through MCP to verify all concept pages
before removing the concepts from the main document. The archive intentionally
preserves historical semantics and must not be used as an implementation reference.
Unused legacy component definitions were removed; referenced supporting components
remain alongside the foundation. The refined library lives on page 03.

## Tokens and assets

Pencil variables are the single editable source of truth. `tokens.json` is their
read-only exported snapshot: change variables in Pencil and re-export the JSON.
Do not independently maintain another palette. `font-display` = Pixelify Sans;
`font-body` = Nunito. Semantic surface, text, action, status, focus, fog and minimum
target tokens supplement the retained brand palette. Use semantic roles in code;
brand variables support illustration and territory overlays.

Map assets are nearest-neighbour crops of the established wayborn.app geography,
not production tiles, H3 cells or real user tracks. The inherited portrait is concept
art. Territory names, coin amounts, XP schedules and competition scores are synthetic
review content; never copy them into production rules or seed live player state.

## Gameplay authority

The latest user-confirmed design rules govern these designs:

- Undiscovered areas hide territories and owners. Opaque stepped fog masks them.
- Visible territories identify their current owner.
- Valid continuous closed loops reveal and capture enclosed territory.
- Overlaps transfer only the affected territory, leaving the remainder intact.
- Discovery XP and area-based capture XP are separate reward reasons.
- Estimates do not become confirmed XP, spendable coins or final ownership until
  authoritative validation. Discovery persists after takeover and season reset.
- Pause, bad signal, jumps and interruptions break segments. Never bridge them.

Repository PRIVACY/TERRITORY/FOG/CAPTURE specifications and D03/D04 retain older,
conflicting policies. This task changes no gameplay contracts. Reconcile those
contracts explicitly before implementing capture, owner visibility or reward logic.

## Scope and implementation mapping

Only accepted GPS samples are currently marked implemented in the feature catalog.
The current app is a single `prototype/map/App.tsx` screen; the proposed routes in
this manifest do not exist. Navigation owners must agree final Expo Router paths.
Feature references are family-level traceability, not claims that every scenario
is fully represented by one frame. Consult every applicable Given/When/Then case.

Confirmed product scope includes all five tabs, all three movement modes for v1,
cosmetics with earned coins, goals, friends, guilds, notifications and seasons.
Email/password with verification/recovery is a design proposal because the repository
has not selected authentication methods. Guild approval requests, emblem selection,
precise rewards and retention copy remain proposals or unresolved decisions.
Chests are optional M10 and intentionally excluded from launch navigation. Payments,
chat, trading and live friend tracking are excluded. Do not invent these features.

## Exports and review evidence

`exports/app/<SCREEN-ID>.png` contains 115 PNGs at 2× (780×1688).
The source frames remain editable. Historical exports outside `app/` predate this
application pass and are not the current reference. `flows.json` connects review
journeys; `prototype.html` contains the same journey data for offline browsing.

Screenshots were inspected for journal, profile, pause, active tracking, results,
sign-in, guild, goal claim and notification settings. Revisions corrected tracking
control widths, HUD number overflow, recovery-link semantics, map attribution under
sheets, selected navigation colors and preview-location semantics. Pencil bounds
checks cover all nodes; this does not prove accessibility or device behavior.
Large text, keyboard avoidance, screen readers, dynamic safe areas, dark appearance,
real device outdoor contrast and animation remain implementation validation work.
No device testing, backend testing or production UI implementation is claimed.

## Coding-agent handoff

Start with a human-reviewed screen ID and scoped roadmap task. Read root and nested
AGENTS instructions, specifications and decisions. Map shared components to existing
Expo architecture without incidental dependency/renderer changes. Preserve account
isolation, durable finish/outbox semantics, attribution and private raw routes.
Implement the M1/M2 discovery loop before M4 capture. Use real service adapters,
loading/empty/error/recovery states and acceptance tests; never wire these synthetic
screens to fake live gameplay. Update tokens in Pencil first and regenerate exports.
Never treat this document or a successful web build as milestone completion.

## Focused Character Profile exploration

See `PROFILE-EXPLORATION.md` for composition rationale, research sources, interaction
intent and open decisions. Current high-fidelity profile references are
`exports/profile/PRF-A.png`, `PRF-B.png` and `PRF-C.png`. Previous CHR screens remain
draft wireframes. No profile concept is approved for implementation.

Open `profile-comparison.html` for a side-by-side or enlarged comparison of the three
profile concepts. All three are available on the dedicated Pencil exploration page.
