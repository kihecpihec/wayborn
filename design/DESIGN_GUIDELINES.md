# Wayborn design guidelines

**Design philosophy (approved 2026-12-06): Native experience. Pixelated world.**

Wayborn is a premium native iOS and Android app that contains a pixel-art game world. The platform
owns navigation, gestures, sheets, controls and transitions. Wayborn owns the world: pixel maps, fog
of war, territory, characters, cosmetics and branding. This supersedes the earlier direction in which
square pixel frames and custom game menus were applied to every interaction.

Source exploration: page **Native Experience Exploration** in `wayborn.pen` and `NATIVE_EXPERIENCE.md`
(four approved concepts NAT-01 to NAT-04). Applied first on page **15 Activity & Adventure History**.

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
| Navigation | System bottom tabs (Expo Router `NativeTabs`): Liquid Glass on iOS 26+, Material bar on Android. Five tabs: Map, Activity, Guild, Goals, Profile. Native stack push with the iOS edge-swipe back; Android back. No custom tab bar. |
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
- **Typography:** Pixelify Sans for the wordmark, screen titles that name a place or player, level,
  records, prices and reward numbers. Nunito for everything functional: labels, rows, buttons,
  captions, forms. Avoid all-caps pixel labels for ordinary UI text.
- **Spacing:** 20px screen margins, 12-16px between cards, minimum 44px touch targets, comfortable
  line height. One focal point per screen.
- **Color meaning:** green = mine/confirmed, blue = friends/guild, red = rivals, gold = accepted
  movement and primary action, pale fog blue = undiscovered. Do not reuse these for decoration.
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

## 5. Status of earlier designs

Nothing was deleted. Superseded pages carry a visible "Direction status" banner in `wayborn.pen` and a
status in `screen-inventory.md` / `screen-manifest.json`. Reuse their artwork and components freely.

| Page | Status | Keep | Replace |
| --- | --- | --- | --- |
| 02 Entry & Onboarding | **Superseded** by page 17 | Art source: pixel world, avatar, specialization poses, story | Fields, buttons, navigation (replaced) |
| 17 Authentication & Onboarding | **Canonical** native references | Eleven screens and auth components | Drafts ENT-08, 09, 12-15 still to migrate |
| 03 Shared Components | Chrome superseded | Map, fog, territory, avatar components | Custom nav, buttons, sheets |
| 04 Refined World Map | **Superseded** by page 16 | Original art source: map, fog, territory, tags, avatar marker | HUD, buttons, navigation, sheets (replaced by canonical MAP screens) |
| 16 World Map & Adventure | **Canonical** native references | Native components and all nine screens | Draft states MAP-07, 11-23 still to migrate |
| 05 Activity & Journal | **Superseded** by page 15 | Draft state ideas | All ACT-01/04, SOC-01 drafts; remaining states pending native versions |
| 06 Character & Shop | **Superseded** by page 18 | Draft states as references | CHR chrome |
| 07 Guild & Competition | **Superseded** by page 19 | Draft states as references | GLD chrome |
| 19 Guilds & Competition | **Canonical** native references | Five screens, emblems, banners | Remaining GLD states still to draw |
| 08 Goals & Rewards | **Superseded** by page 20 | GOL-06 to 08 as state references | GOL chrome |
| 20 Goals & Rewards | **Canonical** native references | Five screens, goal icons, reward burst | Level-up, pending, error states still to draw |
| 09 Social & Notifications | **Superseded** by pages 15 and 21 | SOC-05 to 12 as state references | SOC chrome |
| 21 Social & Notifications | **Canonical** native references | Five screens, loss map art | Preferences, report, block, empty states still to draw |
| 10 Settings & Account | **Superseded** by page 22 | SET-03, 07, 10 to 14 as state references | SET chrome |
| 22 Settings & Account | **Canonical** native references | Seven screens and sheets | Remaining SET states still to draw |
| 18 Profile & Cosmetics | **Canonical** native references | Five screens | Outfit/Pack tabs and states still to draw |
| 11 Profile Exploration, 12 Profile & Avatar Flow | **Superseded** by page 18 | Avatar art, `Avatar / Equipped identity`, `Avatar / World presence` | Profile layout, controls |
| 13 Cosmetics & Shop, 14 Avatar Integration | **Superseded** by page 18 (AVI-04 logic board still valid) | All item art, sprites, state logic | Square borders, custom navigation (see NAT-04) |
| Archive / REJECTED, archive/ | Historical | Reference only | Do not implement |

New or restyled screens must start from the native components and keep the pixel world intact.

## 6. Native components

Reusable components live on page 16 (board "Native components (reusable)"): status bar, home
indicator, glass round button, glass and gold chips, primary and secondary buttons, stat, player chip,
Map tab bar. New screens instantiate them and override text, icon and fill; do not redraw chrome.
Sheets use a grabber, 34px top corners and a detent-appropriate height (small about 0.42, medium about
0.5, large about 0.65). Recording mode (active, paused, loop, capture) hides the tab bar.

## 7. Authentication components and rules

Page 17 adds `Native / Text field`, `Google button`, `Step progress` and `Page dots`. The Google button must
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
