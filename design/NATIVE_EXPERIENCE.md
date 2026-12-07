# Native Experience Exploration

Status: **APPROVED 2026-12-06** as Wayborn's overarching visual direction; see `DESIGN_GUIDELINES.md`.

Design direction: **Native experience. Pixelated world.** (Native mobile experience x pixel-art adventure RPG.)
Wayborn should feel like a premium native iOS and Android app that contains a pixel-art world, not
a retro game menu applied to every interaction.

Archived on page **20 Exploration · Native experience** in `archive/wayborn-explorations.pen` (formerly page Native Experience Exploration in `wayborn.pen`; node IDs below are the archive nodes). Four concepts only; exports in
`exports/native-experience/`. Nothing here is implemented, no application code was changed, and none
of it was tested on a device. This is a proposal for human review.

| ID | Concept | Node |
| --- | --- | --- |
| NAT-01 | Refined World Map with native bottom navigation | uhV3h |
| NAT-02 | World Map with draggable territory sheet | vcjz8 |
| NAT-03 | Main Profile with native controls and the pixel avatar | xZTK3 |
| NAT-04 | Cosmetics shop with native item preview and purchase sheet | M66GH |
## 1. Current project and what the platform offers

Inspected `prototype/map/package.json` and `app.json`:

- `expo ~58.0.25`, `react-native 0.88.1`, `react 19.3.0`, `react-native-webview 14.0.1`,
  `react-native-safe-area-context ~5.11.1`, `expo-location`, `expo-font`.
- **`expo-router` is not installed.** There is no `src/app/` and no router entry; the demo is one
  `App.tsx`. `app.json` has `userInterfaceStyle: "light"` and `android.predictiveBackGestureEnabled: false`.
- The map is rendered through a WebView. `expo-glass-effect`, `expo-symbols`, `expo-haptics`,
  `react-native-reanimated`, `react-native-gesture-handler` and `react-native-screens` are not dependencies.

Checked against the SDK 58 docs (https://docs.expo.dev/versions/v58.0.0/ and linked pages), read on
2026-12-06. "Not confirmed" means the pages I read did not state it; verify before building.

| Capability | Finding | Source |
| --- | --- | --- |
| Expo Router | Recommended `expo-router ~58.0.34`. Install with `npx expo install expo-router react-native-safe-area-context react-native-screens expo-linking expo-constants expo-status-bar`; `"main": "expo-router/entry"`; plugin `"expo-router"`. | router/installation, sdk/router/native-tabs |
| Native tabs | `import { NativeTabs } from 'expo-router/native-tabs'` (SDK 54-57 used `unstable-native-tabs`). Stable in SDK 58. API: `NativeTabs`, `.Trigger`, `.Trigger.Icon` (`sf`, `md`, `src`), `.Trigger.Label`, `.Trigger.Badge`, `.BottomAccessory`. | sdk/router/native-tabs, expo.dev/changelog/sdk-58 |
| Liquid Glass tab bar | On iOS 26 the system draws the tab bar with Liquid Glass. `minimizeBehavior="onScrollDown"` etc. is iOS 26+. `backgroundColor`/`blurEffect` have no effect on iOS 26+. | router/advanced/native-tabs |
| Android tab bar | Max 5 tabs (platform Material component). Exact native classes (UITabBarController / Material) are not named in the docs. | router/advanced/native-tabs |
| Icons | `sf` = SF Symbols (iOS), `md` = Material Symbols (Android). In SDK 58 `expo-symbols` is an optional peer; install it for Android `md` icons. `SymbolView` takes `{ios, android, web}` names. | router/migrate/sdk-57-to-58, sdk/symbols |
| Liquid Glass views | `expo-glass-effect`: `GlassView`, `GlassContainer`, `isLiquidGlassAvailable()`. iOS 26+ only; falls back to a plain `View` elsewhere; no Android glass. | sdk/glass-effect |
| Bottom sheets (React Navigation / Expo Router Stack) | `presentation: 'formSheet'` with `sheetAllowedDetents` (`'fitToContents'` or fractions; Android max 3), `sheetInitialDetentIndex`, `sheetGrabberVisible` (iOS), `sheetCornerRadius`, `sheetLargestUndimmedDetentIndex`, `sheetExpandsWhenScrolledToEdge` (iOS), `sheetElevation` (Android), `sheetDetentChange` event. Android: no nested stack and no header in sheet screens. The Expo Router Stack page lists these options, but its platform column conflicts with React Navigation's; the SDK 58 Router API page did not list them. Treat support as likely but verify. | reactnavigation.org native-stack, router/advanced/stack |
| Expo UI sheets | SwiftUI `BottomSheet` (`isPresented`, detents and drag indicator via modifiers) and Jetpack Compose `ModalBottomSheet` (no detents prop, drag handle). Both documented as "Included in Expo Go". | sdk/ui/swift-ui/bottomsheet, sdk/ui/jetpack-compose/bottomsheet |
| Haptics | `expo-haptics`: `impactAsync` (Light/Medium/Heavy/Rigid/Soft), `notificationAsync` (Success/Warning/Error), `selectionAsync`. Android: `performAndroidHapticsAsync`. Disabled by iOS Low Power Mode and system settings. | sdk/haptics |
| Transitions and gestures | Router navigation transitions are experimental in SDK 58. iOS swipe-back: `gestureEnabled` (default true), `fullScreenGestureEnabled`. `animation`: `default`, `fade`, `slide_from_bottom`, `slide_from_right` etc. Android predictive back is `android.predictiveBackGestureEnabled` in app config (currently false here). | router/advanced/navigation-transitions, native-stack |
| Reanimated, Gesture Handler | Pages exist for SDK 58; not confirmed as template defaults. | sdk/reanimated, sdk/gesture-handler |
| Expo Go | Changelog (2026-10-15) said Expo Go for SDK 58 was coming "within a few weeks". Native tabs, glass and symbols should be assumed to need a **development build** until confirmed. | expo.dev/changelog/sdk-58 |

## 2. Principles

1. **Native chrome, pixel world.** Tabs, sheets, segmented controls, menus, list rows, back gesture,
   status bar and haptics are platform behavior. Pixel art is reserved for the world and for
   moments of identity: map, fog, territory, avatar, items, the coin, and numerals/titles that carry
   game meaning (name, level, area, price).
2. **Round where the platform rounds.** Continuous-corner sheets, capsule controls and cards replace
   the square 3px borders. Square pixel frames remain only inside pixel artwork.
3. **Two typefaces, two jobs.** Pixelify Sans: wordmark, screen titles that name the player or the
   place, level, records, prices, sheet titles. Nunito: everything functional (labels, buttons, rows,
   captions). Palette is unchanged: navy, gold, mist, with territory colors on the map.
4. **One primary action per surface**, a gold capsule: Start adventure, Customize avatar, Buy.
5. **Do not become a fitness app.** The map, fog, avatar and territory stay the hero; no rings or
   activity dashboards were introduced.

## 3. Navigation

**Confirmed 7 Dec 2026 (decision 8):** platform-native tabs with fallbacks for unsupported platform versions.
The supported OS minimums and fallback styling are still to define. Dev currently uses the JavaScript `Tabs`
from Expo Router (see `DEV-SPEC-CHANGES.md`).

- Five tabs, in the existing order: Map, Activity, Guild, Goals, Profile. Five also fits the Android limit.
- Implementation: `NativeTabs` from `expo-router/native-tabs`, one route group per tab, a `Stack`
  inside each tab. No custom tab bar.
- iOS 26+: system Liquid Glass tab bar (the mock approximates it with a tinted blurred capsule and a
  selected "lens"). Older iOS and Android: the system bar tinted with Wayborn navy and gold selection.
- Icons: SF Symbols on iOS, Material Symbols on Android; the mockups use Lucide as stand-ins.

  | Tab | SF Symbol (proposed) | Material Symbol (proposed) |
  | --- | --- | --- |
  | Map | `map.fill` | `map` |
  | Activity | `figure.walk` | `directions_walk` |
  | Guild | `shield.lefthalf.filled` | `shield` |
  | Goals | `flag.fill` | `flag` |
  | Profile | `person.crop.circle.fill` | `account_circle` |

  Symbol names are proposals; check them against the installed SF Symbols and Material Symbols sets.
- `minimizeBehavior="onScrollDown"` suits scrolling lists (Profile, Shop, Collection). It is not used
  on the Map, where the map owns all gestures.
- Back: native stack with the iOS edge-swipe; Android back (consider enabling predictive back after
  testing). Pushing Customize avatar, Collection and Shop uses the default platform transition; the
  purchase and territory details are sheets, not pushes.

## 4. Interaction behavior

### NAT-01 Map
- The map is full-bleed under the system status bar and the floating controls. Pan and pinch are never
  intercepted by navigation.
- Controls float as glass capsules: player chip (portrait, level, XP), notifications, layers, recenter.
  Start adventure is a gold capsule above the tab bar.
- Player marker is the equipped avatar at gameplay scale with a shadow ring; the heading wedge appears
  only with a reliable heading. Panning or recentering the camera never moves the gameplay position or
  grants progress. OSM attribution stays visible and above the action.
- Haptics: selection tick on tab change; light impact on Start adventure; none for map gestures.

### NAT-02 Territory sheet
- Tapping a visible territory selects it (outline) and presents a form sheet.
- Detents: medium (default, about 0.43) and large (about 0.9). The map stays interactive beside the
  medium detent (`sheetLargestUndimmedDetentIndex`). Drag down or the close button dismisses; the
  Android back gesture dismisses.
- Content is static summary only; owners beyond the fog stay hidden (existing fog and ownership rules).
- Haptics: selection feedback when the outline snaps on; soft impact when the sheet settles.
- If form sheets prove unreliable over a WebView map, fall back to Expo UI `BottomSheet` (SwiftUI) /
  `ModalBottomSheet` (Compose), or a gesture-handler sheet, behind one `TerritorySheet` wrapper.

### NAT-03 Profile
- Pull-down menu for specialization (changes the default activity mode only; cosmetics and guild
  permissions are separate and mode of an activity stays immutable once started).
- Segmented control: Achievements / Collection / Records. Grouped list rows with system chevrons.
- Customize avatar is the single gold entry; the tile beside it shows the same equipped look at map scale.
  Profile shows only the saved appearance, never a preview.
- Haptics: selection tick on segment and menu changes.

### NAT-04 Shop and purchase sheet
- Tapping an item presents a form sheet at the large detent over a dimmed shop. The preview renders
  the item on the player's actual avatar; On map shows the gameplay sprite; a segmented control swaps
  Preview and Equipped look.
- Buy sends the purchase with a stable idempotency key. Price and balance shown are previews; the
  server debits and unlocks atomically. Buying does not equip; Customize avatar applies appearance.
- Haptics: light impact on open; success notification after server confirmation; error notification on
  failure. Do not fire success before the server answers.
- Coin amounts and the item are illustrative proposals.

## 5. Game-specific motion (proposals)

- Avatar: a two-frame idle bob on the map marker while tracking; no motion without GPS movement.
- Fog reveal: stepped pixel dissolve along the accepted trail; respects reduced motion by cutting to the end state.
- Territory capture: outline draw, then a brief fill pulse; paired with a success haptic only after
  server confirmation of the capture, not on the local estimate.
- Preview try-on: swap the item with a 120ms pixel-snap (no smooth scale) so the sprite stays crisp.
- Reduce Motion: replace all of the above with instant state changes.

## 6. Technical approach (when implementation is approved)

1. Add the router: `npx expo install expo-router react-native-screens expo-linking expo-constants`
   (plus the existing safe-area/status-bar), set `main`, add the plugin. Keep non-route code outside
   `src/app/`. Migrate `App.tsx` into a Map route without changing GPS, fog or capture logic.
2. Add `expo-symbols`, `expo-haptics`, `expo-glass-effect` through `npx expo install`; build a
   development build (`npx expo run:ios|android` or EAS). Do not rely on Expo Go for these.
3. Build `NativeTabs` with five triggers. Keep a thin theme layer for tint colors only.
4. Form sheets via `presentation: 'formSheet'` for the territory and item screens; one shared
   `Sheet` options helper for detents and corner radius. Prototype it over the WebView map first.
5. Glass chrome (chip, round buttons) uses `GlassView` on iOS 26+ and a tinted solid view otherwise;
   gate on `isLiquidGlassAvailable()`.
6. Haptics through one `useHaptics` wrapper that no-ops on web and in Low Power Mode.
7. Tests: gameplay, persistence, authorization and sync tests are unaffected; add interaction tests
   for sheet dismissal, purchase idempotency and appearance save. Device evidence required for
   gestures, sheets over the map, tab bar and haptics.

## 7. Risks and open questions

- A WebView map can fight sheet and tab gestures; needs an early device spike.
- Native tab, glass and symbol behavior varies by OS version; define the supported iOS and Android
  baselines and the fallback look.
- The Expo Router sheet-option platform support is unclear in the docs.
- The tab bar and sheets are system-drawn, so the mockup blur, spacing and lens are approximations.
- SF Symbols are Apple-licensed for Apple platforms only; Android and web use Material Symbols or
  project art. Pixel-art icons (coin, items, compass motifs) remain custom assets.
- Light vs dark: the exploration uses a dark navy native look for Profile and Shop and the existing
  light map. `userInterfaceStyle` is currently `light`; a deliberate appearance decision is needed.
- Gameplay, privacy, fog, capture and economy rules are unchanged by this exploration.

## 8. Not in scope

Existing approved artwork and screens were not modified; the map screens are copies with a new
interface layer. No application code, dependencies or manifests were touched.
