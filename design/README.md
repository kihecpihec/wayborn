# Wayborn design (approved direction 2026-12-06): Native experience. Pixelated world.

**Approved post-M10.1 UX.** Start with the [Simplicity implementation handoff](simplicity/HANDOFF.md) for all 72 affected views. It takes precedence over earlier layouts and copy for those views.

Native navigation, sheets, controls, gestures and transitions around a pixel-art world. Pixel maps,
fog, avatars, cosmetics and branding are preserved. Read `DESIGN_GUIDELINES.md` first;
`NATIVE_EXPERIENCE.md` has the technical approach. `FINAL_DESIGN_AUDIT.md` lists open findings and
`REVIEW-CORRECTIONS.md` the corrections still to apply (including mandatory authentication, §3).

## M10 · Marks of Mastery

[Unified gameplay design](marks-of-mastery/README.md) · [Offline interactive gallery](marks-of-mastery/gallery.html) · [Phases and pending approvals](../docs/m10-marks-of-mastery.md)

[Proposed Group Adventures study](marks-of-mastery/parties.html) · [Design rationale and rules](../docs/m10-group-adventures.md)

The direction is approved for planning. These studies do not change canonical frames,
production art or current contracts. Earlier explorations are retained for research
and comparison only. See [Progression v2](progression-v2/README.md),
[Living Atlas](living-atlas/README.md) and [the first mastery study](frontier-rpg/README.md).

## Documents (consolidated 2026-12-07)

**`wayborn.pen` contains only canonical material.** Every canonical screen has exactly one frame here.
For Milestone 2 implement page 04b only; see `M2-DESIGN-PACKAGE.md`.

| Page | Content | Doc |
| --- | --- | --- |
| 01 Screen Inventory & Flows | Canonical inventory board (all 53 screens, node IDs, missing states) | `screen-inventory.md` |
| 02 Visual Foundation | Palette, territory colors, typography; Lucide and HUD rules marked superseded | `DESIGN_GUIDELINES.md` |
| 03 Native Design System & Shared Components | Native, Auth & onboarding, Pixel world and M2 discovery component boards | `DESIGN_GUIDELINES.md` §6 |
| 04 World Map & Adventure | Ten MAP screens, including the MAP-24 first-capture sheet. **M4 reference (capture)** | `WORLD-MAP-ADVENTURE.md` |
| 04b M2 Movement & Discovery | Sixteen M2-xx frames: discovery-only walking, sync, GPS and recovery states. **Build these in M2**, except M2-02 (mode selection, reserved for M3) | `M2-DESIGN-PACKAGE.md` |
| 05 Authentication & Onboarding | Twelve ENT screens | `AUTH-ONBOARDING.md` |
| 06 Activity & Adventure History | ACT-01, ACT-04, ACT-11, SOC-01 | `ACTIVITY-HISTORY.md` |
| 07 Profile & Cosmetics | PRF-01, COS-01 to COS-04 | `PROFILE-COSMETICS.md` |
| 08 Guilds & Competition | Five GLD screens | `GUILDS-COMPETITION.md` |
| 09 Goals & Rewards | Five GOL screens | `GOALS-REWARDS.md` |
| 10 Social & Notifications | SOC-02 to SOC-04, SOC-13, SOC-14 | `SOCIAL-NOTIFICATIONS.md` |
| 11 Settings & Account | Seven SET screens and sheets | `SETTINGS-ACCOUNT.md` |

**`archive/wayborn-explorations.pen` holds everything else** and is never an implementation reference:
earlier world-map directions (pages 01 to 04), the old atlas (05), superseded pixel-HUD components (06),
the superseded draft wireframes and state references for every area (07 to 14), the rejected profile pass 1
(15), profile pass 2 (16), the old profile and avatar flow (17), the old cosmetics pages (18), avatar
integration (19) and the native experience concepts NAT-01 to NAT-04 (20). The full page map is in
`DESIGN_GUIDELINES.md` §5 and `screen-manifest.json` (`consolidation.pageMap`). Archived frames were copied
with component instances flattened and image paths rewritten to `../assets/...`; renders were compared
pixel by pixel with the originals before the pages were removed from `wayborn.pen`. Evidence and the old-to-new node ID map: `consolidation/CONSOLIDATION-REPORT.md` and `consolidation/node-id-map.json`.

## Start here

1. Open `wayborn.pen` in Pen.dev and start at page 01. Canonical feature pages contain editable frames
   that instantiate the page 03 components.
2. Use `screen-manifest.json` for stable IDs, canonical node IDs, pages, exports, feature references,
   proposed routes and pending corrections. `canonical: false` means no native design exists yet; the
   `node` then points to a draft state reference in the archive. `screen-inventory.md` is the readable index.
3. `flows.json` lists review journeys and, per journey, which steps are canonical and which are still
   draft-only. `prototype.html` is a historical walkthrough of the superseded draft exports.
4. Review `interaction-contracts.md` (draft intent) and the specifications before implementing any screen.

## Tokens and assets

Pencil variables are the single editable source of truth. `tokens.json` is their
read-only exported snapshot: change variables in Pencil and re-export the JSON.
Do not independently maintain another palette. `font-display` = Pixelify Sans;
`font-body` = Nunito. The app uses [Jersey 20 and Signika](places/fonts/README.md)
instead of both since 24 December 2026. Semantic surface, text, action, status, focus, fog and minimum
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

Check the [feature catalog](../docs/specifications/FEATURES.md) for current status
and the [Expo Router tree](../prototype/map/src/app/) for implemented routes.
Feature references are family-level traceability, not claims that every scenario
is fully represented by one frame. Consult every applicable Given/When/Then case.

Confirmed product scope includes all five tabs, all three movement modes for v1,
cosmetics with earned coins, goals, friends, guilds, notifications and seasons.
The app supports email verification and password recovery. Check the decision
register for guild permissions, rewards and retention before using mockup copy.
Chests are optional M10 and intentionally excluded from launch navigation. Payments,
chat, trading and live friend tracking are excluded. Do not invent these features.

## Exports and review evidence

Canonical exports are the 2× PNGs listed per screen in `screen-manifest.json` (`exports/<area>/<node>.png`).
`exports/app/<SCREEN-ID>.png` contains 115 PNGs at 2× (780×1688) of the superseded draft pass; their
source frames are now in `archive/wayborn-explorations.pen`. They are not the current reference. `flows.json` connects review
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

## History

The sections below record earlier passes. Their page names refer to the document before the 2026-12-07
consolidation; those pages are now in the archive. PRF-A/B/C are rejected, PRF2-A/B/C and the PRF-01/AVT-01
avatar flow are superseded by PRF-01 and COS-01 to COS-04 on page 07, and the draft wireframes are state
references only.

### Focused Character Profile exploration (rejected pass 1, archive page 15)

See `PROFILE-EXPLORATION.md` for composition rationale, research sources, interaction
intent and open decisions. The rejected profile references are
`exports/profile/PRF-A.png`, `PRF-B.png` and `PRF-C.png`. Previous CHR screens remain
draft wireframes. None of these rejected concepts may be implemented; the canonical profile is PRF-01.

Open `profile-comparison.html` for a side-by-side or enlarged comparison of the three
profile concepts. All three are on archive page 15.
