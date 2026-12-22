# UI foundation (plan step 2)

Status: implemented on branch `t3/shared-ui-foundation` and approved by Ismar on
8 December 2026 after testing the component showcase on his iPhone.
This is step 2 of the [UI implementation plan](10-ui-implementation-plan.md). It adds the
shared design system in `prototype/map/src/ui/` and a development-only showcase. It does
not change navigation, screens, copy or gameplay. Existing screens keep their current
look until their own plan step adopts these components.

## What exists

| Module | Design source (page 03 unless noted) | Notes |
| --- | --- | --- |
| `tokens.ts` | `design/tokens.json` plus component values | Raw palette and spacing mirror `tokens.json` (a unit test fails on drift). Semantic roles (`color`, `radius`, `layout`, `shadow`) are what components use. |
| `typography.ts` | Type used by page 03, M2, auth and settings frames | One font family per weight (Android ignores `fontWeight` on custom fonts). Pixelify Sans SemiBold for display, Nunito 400/600/700/800 for everything functional. `assertDisplaySafe` blocks "≈" in Pixelify. |
| `AppFonts.tsx` | — | Loads all design-system fonts at the root (`src/app/_layout.tsx`) without blocking it (see L12); the showcase uses the blocking mode. A font failure falls back to system fonts. |
| `icons.ts`, `Icon.tsx` | Lucide stand-ins in the mockups | SF Symbols on iOS, Material Symbols on Android and web (`expo-symbols`). Each entry names the Lucide icon it replaces. Names are type-checked against both symbol sets. |
| `haptics.ts` | DESIGN_GUIDELINES §2 | selection, primary action (light impact), confirmed (success, server-confirmed only), failure. No-ops on web and never throw. |
| `AppText.tsx` | — | The text primitive: variant, semantic tone, Dynamic Type caps for fixed-height chrome. |
| `Button.tsx` | `Native / Primary button`, `Secondary button`, `Glass round button`, `Google button` | Primary (light-impact haptic), secondary, destructive (M2-14 "Discard adventure…"), glass round (44 pt visual, 48 pt hit area), text link, Google, "or" divider. Loading and disabled states. |
| `Chip.tsx` | `Chip · glass`, `Chip · gold`, `M2 / Sync status`, `M2 / GPS status` | Status chips take their label from the caller; `syncCopy.ts` stays the owner of sync wording. |
| `TextField.tsx` | `Native / Text field` | Label, leading icon, focus ring, valid check, password reveal, helper (info, success, error). |
| `Headers.tsx` | M2-09, SET-01 | Large title, pushed-screen header with glass back button, section header, grouped-list label. |
| `List.tsx` | SET-01 | Grouped list with inset separators, icon tiles, values, chevrons. |
| `Surfaces.tsx` | M2-06, M2-14, M2-09 | Screen background with glow, card, raised surface, floating panel, sheet content, icon tile. |
| `Progress.tsx`, `xpBar.ts` | Player chip, M2-06, `Step progress`, `Page dots`, `Native / Stat` | XP bar draws the confirmed fill and a separate dashed estimate segment; it never merges them and does not compute levels (rules module owns `xp-rules-v1`). |
| `Avatar.tsx` | Player chip, `Avatar / Equipped identity`, `Avatar / World presence` | Uses the canonical artwork copied unchanged into `assets/ui/`. |
| `Discovery.tsx`, `statusAppearance.ts` | `M2 / Map notice`, `M2 / Active adventure banner`, `M2 / Adventure card` | Presentational only (strings and callbacks in). Wiring is plan steps 3, 5, 6 and 7. |

Rules for new UI code: import from `src/ui` (index), use semantic roles rather than hex,
use `AppText` rather than `Text`, one gold primary action per surface, and render
estimates ("≈") only in Nunito variants.

## Interface motion

Added after step 2, in `motion.tsx`, `motionTiming.ts` and `reduceMotion.ts`. It is React Native's own `Animated`;
no dependency was added. Every part rests exactly where the approved frame draws it, so a still screen looks the same
as before.

| Component | Used for |
| --- | --- |
| `Tap` | Every pressable control. `press`: `row` only dims, `card` gives to 98%, `control` to 93%. Use it instead of a hand-written pressed style (a unit test fails on new ones). |
| `Appear` | Content that arrives or replaces other content (a segment, a loaded list): a 240 ms fade and an 8 pt rise. A new `key` plays it again. |
| `Pop` | A check, dot or tab mark that appears because of a choice. Never on a screen's first drawing. |
| `Fill`, `useCountTo` | A progress track or the coin balance moving to its next confirmed value. The accessible value is exact from the first frame. |
| `SlidingPill`, `Turn` | The chosen segment sliding, a disclosure chevron turning. |
| `useSheet` | A Map sheet rising. Where the sheet can be closed, its handle can be dragged down to close it. |
| `SheetModal` | The same for a sheet over a dimmed screen (action sheets, first capture). iOS presents a `Modal` later than its content mounts, so there the sheet waits for `onShow` before it rises. |
| `Land`, `Breathe` | The collected coin landing once; the GPS search and loading lists while waiting. |
| `LoadingText` (`Surfaces.tsx`) | "Loading…", shown only after 180 ms so that a quick load does not flicker. |

Rules:

- Interface motion answers an action or a change and stays under 600 ms. Only `Breathe` repeats, and only while waiting.
- Reduce Motion replaces all of it with the finished state at once. `useReduceMotion` is one shared store, so a screen
  knows the setting on its first frame.
- A `GlassView` must not sit under an opacity below 1: use `dim={false}` on a `Tap` around glass and do not put glass in
  an `Appear`.
- Motion never carries meaning alone and never shows a reward the server has not confirmed. Game motion (showcases, the
  reward burst, the map) keeps its own timing.

Deviations: pressed controls dim to 72% and may shrink slightly (item 6 below used 82% opacity). A text field keeps
its 2 pt border at all times, so focusing it no longer moves the text by half a point.

Checked in a browser (`ui/motion.spec.ts`: rise, drag, Reduce Motion) and, for the components alone, in Expo Go on an
iPhone 17 simulator (iOS 27.2) with Reduce Motion off and on. Open: any physical device, Android, dragging a sheet by
finger next to the system gestures, and haptic timing.

## Dependencies and assets added

- `expo-symbols ~58.0.5` and `expo-haptics ~58.0.8`, installed with `npx expo install`.
  This settles the `expo-symbols` part of the open "native tabs" item in the plan for
  icons. `expo-glass-effect` and `expo-blur` were not added.
- `assets/fonts/PixelifySans-SemiBold.ttf`: a static wght 600 instance of the bundled
  OFL variable font (`fontTools.varLib.instancer`), because the designs use weight 600
  and Android cannot select a variable-font weight. Same licence (`assets/fonts/OFL.txt`).
- `assets/ui/`: `char-default.png`, `mini-default.png`, `profile-player-v2.png` and
  `google-g.png` copied unchanged from `design/assets/`.

## Visual deviations

Compared at 390 pt and 2× against the component boards and M2-06 (see
`docs/testing/ui-foundation/`). The comparison images are web renders, which are not
device evidence.

| # | Deviation | Reason | Needs decision? |
| --- | --- | --- | --- |
| 1 | No backdrop blur on glass chips, glass buttons, banner and notices (the design uses a 22 pt blur). | No blur module added; translucent fills alone stay legible. | Design/product: adopt `expo-blur` or `expo-glass-effect` (iOS 26) later. |
| 2 | Sheets and floating panels are opaque `ink` instead of `#16243ef7` with a 30 pt blur. | Without blur the 3% translucency only made content ghost through. | No, revisit with item 1. |
| 3 | Icons are SF Symbols and Material Symbols, not Lucide. Closest matches chosen; Material glyphs differ more (for example `signal_cellular_alt_2_bar` for weak GPS). `shoeprints.fill` needs iOS 17+ and shows an empty slot on older versions. | DESIGN_GUIDELINES §2: Lucide is a mockup stand-in. | Design review of the mapping in `icons.ts`. |
| 4 | Google button label uses Nunito SemiBold, not Roboto Medium. | Roboto is not bundled. | Product: confirm with Google branding guidelines or bundle Roboto. |
| 5 | Text field error state (2 pt `rival-soft` stroke, alert icon, `rival-soft` helper). | Not drawn in the design (ENT-02/16/17 describe errors only in text). Closest canonical pattern: rejected status uses `rival-soft`. | Design: draw the error state. |
| 6 | Disabled buttons use 45% opacity; pressed state is 82% opacity. | Not drawn in the design. | Design: confirm. |
| 7 | Pixel art is scaled by the platform image filter, not strictly nearest-neighbour. The sources are higher resolution than the drawn size, so edges stay sharp in practice. | React Native `Image` has no nearest-neighbour mode on iOS. | Check on device; `expo-image` would be a later dependency decision. |
| 8 | Raw token conflicts: `tokens.json` has `sheet-radius` 0 while the guidelines and frames use 34; `target-min` is 48 while the guidelines say at least 44. The app uses 34 for sheets and 48 for targets. Component values `#8ea3c6`, `#c3d4ec` (near `mist`) and the translucent fills are not Pencil variables. | Reported, not resolved silently. | Design task: update the Pencil variables and re-export `tokens.json`. |
| 9 | The font-loading view before the app starts is plain navy. | No launch screen is designed. | Already listed as "not designed" in the plan. |

## Device evidence

| Date | Device and build | What was checked | Result | Reviewer |
| --- | --- | --- | --- | --- |
| 8 December 2026 | Ismar's iPhone, Expo Go (SDK 58), `npm run showcase:iphone` via Expo tunnel | Visual quality of every showcase section against the design | Passed: visual quality approved | Ismar |

Haptics, VoiceOver, the largest Dynamic Type size and Android were not reported
individually; they stay open in the limitations below. This is evidence for the shared
components only, not for any screen or specification scenario.

## Remaining visual limitations for subsequent tasks

Each item names the plan step expected to resolve or re-check it. Steps refer to the
[UI implementation plan](10-ui-implementation-plan.md).

| # | Limitation | Resolve in | What to do |
| --- | --- | --- | --- |
| L1 | No backdrop blur on glass surfaces (chips, round buttons, banner, notices); sheets and floating panels are opaque. | 3 (native tabs) or a dedicated design-polish task | Decide on `expo-blur` or `expo-glass-effect` (iOS 26 Liquid Glass) together with the native-tabs decision, then restore the translucent `#16243ef7` sheet fill if blur is adopted. Step 3: the tab bar and the iOS 26 banner accessory use system Liquid Glass without a new dependency; other glass surfaces are unchanged ([native navigation](native-navigation.md)). M2 World Map: resolved with `GlassSurface` (`expo-glass-effect` on iOS 26+, `expo-blur` elsewhere, opaque with Reduce Transparency) on chips, round buttons, notices, the banner panel, floating panels and the HUD; sheets stay opaque ([World Map and adventure](m2-world-map-adventure.md)). |
| L2 | Sheets are only drawn content (`SheetSurface`); there is no native form sheet with detents yet. | 3, then 6 | Present M2-06, M2-07, M2-08 and M2-10 as Expo Router `formSheet` routes with detents and the system grabber; keep `SheetSurface` for content only. Done in the M2 World Map work (`/adventure/[id]`, `fitToContents`, system grabber). |
| L3 | Icons are the closest SF and Material symbols, not the Lucide shapes in the mockups; `shoeprints.fill` needs iOS 17 or later. | 3 (tab icons) and design review | Confirm the mapping in `src/ui/icons.ts`; set the supported minimum iOS version (open decision) and choose a fallback for older versions. Check Android glyphs on a device. Step 3: tab icons use these symbols; Activity falls back to `figure.walk` below iOS 17. |
| L4 | Text field error state, disabled and pressed styles are not designed. | 4 (authentication) | Ask design to draw them in a design task before the ENT screens ship; adjust `TextField` and `Button` to match. Step 4: built with the closest canonical pattern (helper error, `FormNotice`) and reported; the design task is still open ([authentication and onboarding](auth-onboarding.md)). |
| L5 | Google button label uses Nunito instead of Roboto Medium. | 4 | Check Google's branding requirements; bundle Roboto Medium if required. Step 4: resolved, Roboto Medium bundled for the Google label only. |
| L6 | Token conflicts and unlisted values: `sheet-radius` 0 vs 34, `target-min` 48 vs 44, translucent component colours and `#8ea3c6` are not Pencil variables. | Design task before 5 | Update the Pencil variables, re-export `tokens.json`, then update `src/ui/tokens.ts` (the drift test will require it). |
| L7 | Pixel art uses the platform image filter, not guaranteed nearest-neighbour. Looked sharp on the iPhone at the showcase sizes. | 1 (map avatar) | Recheck the world-presence sprite at map scale on both reference phones; consider `expo-image` only as a recorded dependency decision. |
| L8 | Haptics, VoiceOver labels and the largest Dynamic Type size were not individually verified on the device; Android was not tested at all. | 10 (integrated device pass), earlier per screen | Verify per screen as each step adopts the components; record results in the device evidence table. |
| L9 | No launch or font-loading screen design; the font loader shows plain navy. | 3 or 4 | Use the nearest canonical pattern when the launch/restore screen is built (listed as not designed). Step 3 did not add a launch screen; still open for step 4. Step 4: the startup view now uses the navy design-system look; a designed launch screen is still missing. |
| L10 | Existing screens (map HUD, Activity, Profile, AccountGate) still use the old light styling and were not migrated. | 4 to 9 | Each screen step adopts `src/ui` components and attaches its own 2× comparison. |
| L11 | "Walk" to "adventure" copy rename including `syncCopy.ts` is still pending. | 5 to 7 | Change the copy with its assertions and a change record when the screens adopt the new components. Resolved in the M2 World Map work: player-facing copy, `syncCopy.ts` and store errors renamed with their assertions; no specification text changed. |
| L12 | Fonts load without blocking at the app root, so design-system text can show the system font for a moment on a cold start. A blocking gate is not possible yet: `AccountGate` sets `signedIn` only after `savedAccountId()` resolves, so if its Supabase subscription starts after the startup token refresh has failed, the "Your session expired" notice is lost (AUTH-02 "reopening with a revoked saved session", caught by CI on this PR). | 4 (authentication) | Make the saved-account check independent of mount timing (for example read it before subscribing), add a regression case, then the root may block on fonts or show the designed launch screen. Step 4: resolved. The saved account is read before the Supabase client starts and auth events wait for it (`src/entry/sessionTracker.ts`); the root blocks on fonts again. |

## Not done in this step (deferred)

- The "adventure" copy rename including `syncCopy.ts` (listed in plan step 2). It
  changes visible strings and their copy assertions, so it moves with the screens that
  adopt the components (steps 5 to 7), with a change record.
- Native tabs, the active-adventure banner on tabs and form sheets with detents (step 3).
- No existing screen was restyled.

## Testing on an iPhone

The showcase is mounted only when `__DEV__` is true and `EXPO_PUBLIC_UI_SHOWCASE=1`.
It reads no account, walk or sync data. Release builds never show it.

1. Install Expo Go for SDK 58 on the iPhone (the existing `start:iphone` flow).
   `expo-symbols` and `expo-haptics` are part of Expo Go. A development build made before
   this branch does not contain them: rebuild it (`eas build --profile development`)
   before opening the showcase in that build.
2. From `prototype/map`: `npm ci`, then `npm run showcase:iphone`.
3. Scan the QR code with the iPhone Camera and open it in Expo Go.
4. Check, section by section, against `design/exports/m2-discovery/components/CHaN0.png`
   and the page 03 boards: colours, Pixelify and Nunito rendering, SF Symbols, the gold
   shadow on primary buttons, the dashed XP estimate segment, the avatar edges.
5. Device-only checks: the haptics section (selection, light impact, success, error;
   silent in Low Power Mode), VoiceOver labels on glass buttons, chips, banners, the XP
   bar and the password reveal; Settings > Accessibility > Display & Text Size > Larger
   Text at the largest size; the system alert and the sheet preview.
6. Stop the server and run `npm run start:iphone` to return to the normal app.

## Checks run

From `prototype/map`: `npm run typecheck`, `npm run lint`, `npm run test:unit` (168
passing, including 12 new tests in `src/uiFoundation.test.ts`), `npm run build:web`.
From the repository root: `check_docs.py`, `specifications.py`, `check_baseline.py`,
`test_baseline.py`, `check_contract.py`, `check_runtime_compat.py`, and all 21 Playwright
UI specs (`ui/`) against the local backend. Locally, 13 backend acceptance cases (API,
GEO-01, SYNC, RECONCILE, real Edge HTTP) fail because the local Supabase stack runs
without the Edge function; SYNC-01 fails the same way on unmodified `origin/dev`, and CI
serves the function itself. The first CI run also failed AUTH-02 ("reopening with a
revoked saved session"): a real regression from blocking the root on font loading,
fixed by the non-blocking root mode (L12). No specification contract changed;
the frozen baseline is untouched.
