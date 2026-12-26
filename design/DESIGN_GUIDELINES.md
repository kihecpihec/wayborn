# Wayborn design guidelines

**Design philosophy (approved 2026-12-06): Native experience. Pixelated world.**

Wayborn is a premium native iOS and Android app that contains a pixel-art game world. The platform
owns navigation, gestures, sheets, controls and transitions. Wayborn owns the world: pixel maps, fog
of war, territory, characters, cosmetics and branding. This supersedes the earlier direction in which
square pixel frames and custom game menus were applied to every interaction.

Source exploration: NAT-01 to NAT-04 (four approved concepts), archived on page 20 of `archive/wayborn-explorations.pen`, and
`NATIVE_EXPERIENCE.md`. Canonical feature designs are on pages 04 to 11 of `wayborn.pen` (see §5).

## 1. What stays pixel

- The pixel map, fog of war, territory fills and owner tags.
- The pixel avatar, gameplay-scale map sprite, cosmetics (hats, outfits, packs), the coin.
- Route and zone previews: stepped gold route, stepped fog, stepped zones on the pixel map.
- Branding: Wayborn wordmark, palette, Pixelify Sans moments.
- Stage and scenery art for avatar, shop and rewards moments.

Pixel assets keep their hard edges, nearest-neighbour feel and chunky outlines. Never smooth them,
round them off, or replace them with generic vector illustrations.

## 2. What is native

| Area | Rule |
| --- | --- |
| Navigation | Platform-native bottom tabs (confirmed decision 8): Expo Router `NativeTabs`, Liquid Glass on iOS 26+, Material bar on Android, and the standard system tab bar tinted navy and gold on older supported versions. Five tabs: Map, Activity, Frontier, Guild, Profile. Goals opens from the Map (24 December 2026). Native stack push with the iOS edge-swipe back; Android back. No custom tab bar. |
| Sheets | Contextual detail and purchase use native form sheets with detents and a grabber (territory details, item preview and buy, audience choice). The map stays interactive beside the medium detent. |
| Controls | Segmented controls, pull-down menus, grouped list rows, capsule buttons, system switches and pickers. One gold primary action per surface. |
| Icons | SF Symbols on iOS, Material Symbols on Android for interface icons. Lucide is only a mockup stand-in. Game icons (coin, items, markers) stay pixel art. |
| Haptics | Selection on tab and segment changes, light impact on primary actions, success after server confirmation only, error on failure. Never fire reward haptics on local estimates. |
| Motion | Native transitions and gestures first. Game-specific motion (fog reveal, capture outline, try-on swap) is pixel-snapped and optional; Reduce Motion replaces it with instant state changes. |

## 3. Visual rules

- **Shape:** continuous rounded corners on sheets (about 32-34), cards (22-28) and capsules. Square
  3px borders belong only inside pixel artwork. No retro bevels on forms, lists or navigation.
- **Surfaces:** deep navy `#16243e` base, elevated cards `#ffffff12` to `#1d3254`, glass chrome for
  floating map controls. Gold `#ffcc43` is the single accent and primary action.
- **Typography:** since 24 December 2026 the app uses [Jersey 20 and Signika](places/fonts/README.md) where
  this guide says Pixelify Sans and Nunito. Pixelify Sans for the wordmark, screen titles that name a place or player, level,
  records, prices and reward numbers. Nunito for everything functional: labels, rows, buttons,
  captions, forms. Avoid all-caps pixel labels for ordinary UI text.
- **Spacing:** 20px screen margins, 12-16px between cards, minimum 44px touch targets, comfortable
  line height. One focal point per screen.
- **Color meaning:** green = mine/confirmed, blue = friends/guild, red = rivals, gold = accepted
  movement and primary action, pale fog blue = undiscovered. Do not reuse these for decoration.
  Territory is the exception since 26 December 2026: it has the color its owner chose ([Map frames 41 to 43](places/map/README.md)),
  and green for mine and red for rivals only without a choice.
  Discovered ground is never tinted or covered with gold or coloured cells: the fog clears and the
  pixel-art terrain shows (confirmed decision 5).
- **Not a fitness app:** the map, fog, avatar and territory lead. No rings, medals dashboards or
  generic activity charts as the hero.

## 4. Product-truth rules that design must keep

- Pending, accepted and rejected results look different. Pending values are estimates (marked
  with an approximation sign) and never merge into confirmed totals or the spendable balance.
- Discovery XP, territory capture XP, goal rewards and coins are separate reward reasons. Mode is not
  a multiplier. Production amounts are not final; mockup numbers are illustrative.
- Private by default. Own routes are visible only to the owner. Friends see shared zone snapshots, never
  routes, endpoints or live location. Revoked content disappears or becomes a placeholder.
- Appearance never changes gameplay. Previews never reach Profile or the map until saved.
- Panning or recentering the map never moves the gameplay position or grants progress. Keep OSM
  attribution visible.

## 5. Document structure and status of earlier designs

Consolidated 7 December 2026. Nothing was deleted: superseded material moved to the archive document
with its artwork intact, and every screen ID is unchanged. `screen-manifest.json` records the canonical
reference for each ID and, where one exists, its superseded archive reference.

**`wayborn.pen` (canonical only)**

| Page | Content |
| --- | --- |
| 01 Screen Inventory & Flows | Canonical inventory board: every canonical screen, its node and the states still missing |
| 02 Visual Foundation | Palette, territory colors and typography (valid); its Lucide iconography and HUD component rules are superseded, as its banner says |
| 03 Native Design System & Shared Components | Native components, Auth & onboarding components, Pixel world components (Owner Tag, Avatar / Equipped identity, Avatar / World presence) |
| 04 World Map & Adventure | MAP-01 to MAP-06, MAP-08 to MAP-10, MAP-24 (M4 capture reference) |
| 04b M2 Movement & Discovery | M2-01 to M2-14 and M2-11b: discovery-only walking alpha (build in M2; `M2-DESIGN-PACKAGE.md`) |
| 05 Authentication & Onboarding | ENT-01 to ENT-07, ENT-10, ENT-11, ENT-16 to ENT-18 (corrected 7 Dec 2026 for mandatory authentication and email codes) |
| 06 Activity & Adventure History | ACT-01, ACT-04, ACT-11, SOC-01 |
| 07 Profile & Cosmetics | PRF-01, COS-01 to COS-04 |
| 08 Guilds & Competition | GLD-01, GLD-03, GLD-04, GLD-07, GLD-12 |
| 09 Goals & Rewards | GOL-01 to GOL-05 |
| 10 Social & Notifications | SOC-02 to SOC-04, SOC-13, SOC-14 |
| 11 Settings & Account | SET-01, SET-02, SET-04 to SET-06, SET-08, SET-09 |

**`archive/wayborn-explorations.pen` (never an implementation reference)**

| Archive page | Former location | Keep | Do not reuse |
| --- | --- | --- | --- |
| 01 to 04 | Earlier archive: Foundation, Explorer/Conqueror/Adventurer directions, old inventory, first refined map | History | Everything |
| 05 Application atlas and journeys | Main 00 | Draft atlas and journey boards as history | Statuses shown on the boards |
| 06 Pixel HUD chrome components | Main 03 | History of the HUD language | Custom navigation, buttons, list rows, HUD badges |
| 07 Entry & Onboarding drafts | Main 02 | Art source: pixel world, avatar, specialization poses, story; ENT-08, 09, 12 to 15 as state references | Fields, buttons, navigation, guest browsing |
| 08 Refined World Map and MAP drafts | Main 04 | Original map, fog, territory and marker art; MAP-07, 11 to 23 as state references | HUD, buttons, navigation, sheets |
| 09 to 14 Activity, Character & Shop, Guild, Goals, Social, Settings drafts | Main 05 to 10 | Draft states as references (ACT, CHR, GLD, GOL, SOC, SET) | Pixel-HUD chrome |
| 15 Rejected profile pass 1 | Main Archive / REJECTED | History | Everything |
| 16 to 19 Profile pass 2, Profile & Avatar flow, Cosmetics & Shop, Avatar integration | Main 11 to 14 | Item art, sprites and the AVI-04 state logic | Square borders, custom navigation, profile layouts |
| 20 Native experience | Main Native Experience Exploration | NAT-01 to NAT-04 as the direction source | Treating them as screen references |

Archived frames were copied with component instances flattened into plain layers, so they no longer
update when a component changes. New or restyled screens must start from the page 03 components and
keep the pixel world intact.

## 6. Native components

Reusable components live on page 03 Native Design System & Shared Components: the board "Native
components (reusable)" (status bar, home indicator, glass round button, glass and gold chips, primary and
secondary buttons, stat, player chip, Map tab bar), the board "Auth & onboarding components (reusable)"
and the board "Pixel world components (shared, reusable)" (Owner Tag, Avatar / Equipped identity,
Avatar / World presence), and the board "M2 discovery components (reusable)" with the variant sets `M2 / Sync status`,
`M2 / GPS status`, `M2 / Active adventure banner`, `M2 / Map notice` and `M2 / Adventure card`. New screens
instantiate them and override text, icon and fill; do not redraw chrome.
Sheets use a grabber, 34px top corners and a detent-appropriate height (small about 0.42, medium about
0.5, large about 0.65). Native tabs stay visible during an adventure, recording or paused (decision 10). Other tabs
show the active-adventure banner above the tab bar, and switching tabs never pauses, finishes or discards the adventure.

## 7. Authentication components and rules

Page 03 also holds `Native / Text field`, `Google button`, `Step progress` and `Page dots`. The Google button must
use Google's approved colors, multicolor G, pill shape and an approved label, at least as prominent as
other sign-in options; never recolor the G. Authentication and onboarding never show the tab bar.
Auth methods remain proposals until decided.

**Authentication is mandatory (confirmed product decision, 7 December 2026).** Unauthenticated users
cannot reach the World Map, any tab or any gameplay. Guest browsing is not supported.

- Returning players with a valid authenticated session bypass sign-in and open the Map. Partial setup
  resumes at the first missing onboarding step.
- New players sign in or register, then complete onboarding, and only then reach the Map.
- No screen may offer "Explore the map first", "browse the map first" or any other unauthenticated
  path into the map. A location prompt never appears before authentication.
- This supersedes the earlier rule "Account creation is not required to browse" and every design or
  specification that allows anonymous browsing. Conflicting mockups and specifications are listed in
  `REVIEW-CORRECTIONS.md` §3 and are corrected in a later pass. Until then, this rule wins.

## 8. Checklist for a new screen

1. Is navigation system-owned (tab, push, sheet)? 2. Is the only pixel content world content?
3. One gold primary action? 4. Pending, empty, error, offline states designed? 5. Private data
shown only to its owner? 6. Reward values labeled illustrative and estimates marked? 7. Haptic and
reduce-motion behavior stated? 8. Rendered screenshot inspected at 2x?

## 9. Confirmed product decisions (7 December 2026)

These are approved by the product owners and govern every design. Development changes they require are
listed in `DEV-SPEC-CHANGES.md`. Items marked *to define* are implementation details that still need a
recorded rule; designs must not invent them.

| # | Decision | Design consequence |
| --- | --- | --- |
| A | Authentication is mandatory; no guest browsing. A returning player with a valid session skips login; new players complete onboarding. | No "Explore the map first" path. ENT-06 "Not now" opens the signed-in map without location. |
| B | Specializations are changeable and set only the default activity. | Labels are **Walker, Runner, Cyclist** everywhere (decision 1). Activity modes stay Walk, Run, Cycle. |
| C | Discovery is personal and permanent. Undiscovered areas hide territories and owners; visible territories show the current owner's in-game display name. | Nothing under fog is outlined, measured or named (MAP-04, SOC-02). |
| D | A valid closed loop reveals the enclosed territory; an overlapping capture transfers only the overlap; recapturing your own territory awards no additional capture XP; discovery XP and capture XP are separate. | Capture estimates never apply to ground the player already owns. |
| 2 | Minimum password length is 8 characters. | ENT-03 and ENT-18 show "Use 8 or more characters". |
| 3 | Email codes can be resent with a cooldown and rate limiting. | ENT-16 shows "Resend code in 0:42"; ENT-18 offers "Resend code". *To define:* exact cooldown, attempts per hour, and the rate-limit message. |
| 4 | Discovery is shown as both area and places (H3 cells), whichever is more meaningful in context. | Area for lifetime totals and journeys (PRF-01, ACT-04, MAP-05 headline), places for counts and XP (ACT-11, goals, MAP-05 detail "6 places"). 1 place = 1 res-11 cell, about 0.2 ha. |
| 5 | Discovery clears the fog to reveal the actual pixel-art terrain; H3 is the underlying geography. | No solid gold or coloured discovery cells. Provisional discovery may only be marked subtly (for example a dashed edge), never by covering terrain. |
| 6 | Capture-revealed terrain looks the same as terrain revealed by movement. | One visual for revealed ground; the discovery and capture mechanics stay separate in rewards and copy. |
| 7 | The first capture gets a short visual explanation of territory ownership, permanent discovery and competitive ownership changes. | MAP-24 (`cXicS`), shown once at the first valid loop. *To define:* trigger timing (at loop closure or after server confirmation) and final copy. |
| 8 | Platform-native tabs, with fallbacks for unsupported platform versions. | See §2. *To define:* supported minimum iOS and Android versions and the exact fallback styling. |
| 9 | Usernames are unique, changeable and moderated in-game display names. | ENT-04 and SET-02 say so without inventing rules. *To define:* allowed characters and length, case rules, reserved words, moderation policy and appeal, change frequency, and the history shown to others. |
| 10 | Native tabs stay accessible while an adventure is recording or paused (7 Dec 2026). Switching tabs never pauses, finishes or discards it. | A persistent active-adventure banner above the tab bar on every other tab shows the status, active time and distance, with a quick return to the Map (`M2 / Active adventure banner`, M2-09, M2-15). Paused and recovery states are floating panels above the tab bar. MAP-03, MAP-06, MAP-08 and MAP-10 must adopt this before M4. |
| 11 | M2 starts walking directly (7 Dec 2026). Movement mode selection arrives in M3. | Start adventure on M2-01 begins a Walk and goes to M2-11. M2-02 is kept as the M3 design. |
| 12 | Interrupted adventure recovery offers Finish and save or Discard (7 Dec 2026). | M2-14 has Finish and save (primary) and a destructive Discard; no Continue. Totals stop at the last accepted sample. **Since 25 December 2026** Continue is offered too, for three hours: [Map frames 32 to 35](places/map/README.md). |
| 13 | "Adventure" is the player-facing activity term; "Walk" is the activity type (7 Dec 2026). | "Start adventure", "Finish adventure", "Adventure not accepted"; card titles "Walk · Today, 18:20"; banner "Recording · Walk". Contracts keep *expedition*. |
| 14 | Pending discovery uses a thin dashed outline (7 Dec 2026). | Revealed terrain unchanged; pending ground has a 2 px ink outline, dash 4 on 4 off; confirmed ground has none; rejected pending ground returns to fog. |
| 15 | Area display (7 Dec 2026). | Round to the nearest 100 m². Below 10,000 m² show square metres ("8,600 m²"), otherwise hectares with one decimal ("1.3 ha"). |


## 10. Content and information hierarchy

Lead each screen with the player’s question. On the Map show where to go, during recording show
time and distance, and after finishing show total XP with a discovery and capture breakdown.
Goals lead with remaining progress and rewards. Profile shows lifetime exploration. Guild shows
current territory. Weekly Frontier shows rank and the gap when the adjacent scores are visible.
Contributions explain how the player helped. Settings explain the consequence of a choice.

- Give each section one dominant metric. Use Pixelify Sans for display numbers and names, Nunito
  for instructions and estimates. Let fog, zone shapes, characters and Summit podiums tell the story.
- Keep primary actions, privacy boundaries, deadlines, destructive consequences and recovery steps
  visible. Put detailed calculations in Rules or expandable sections. Avoid repeating a selected
  option in a separate notice. Use labelled rows for comparisons.
- Say adventure, Walk / Run / Cycle, Walker / Runner / Cyclist and place. Use “places claimed”
  for competition, “points” or “pts” for rank, and “XP” for progression. Keep technical terms in
  diagnostics. Discovery stays visible, territory can change hands, and points belong to a round.
- Distinguish saved, syncing and confirmed progress. Never imply that an estimate has been awarded.
  Under review means rankings may change. Reveal rewards only after release. Explain the difference
  between a score counting toward the guild total and eligibility for rewards.
- Use the selected audience and actual platform capabilities in privacy copy. Separate the private
  journal and route from shared summaries, zone shapes and opt-in individual standings.
