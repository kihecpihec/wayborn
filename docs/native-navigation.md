# Native navigation shell and active-adventure banner (plan step 3)

Status: implemented on branch `t3/native-tabs-adventure-banner` and approved by Ismar on 8 December 2026
after testing native navigation and the active-adventure banner on his iPhone. This is step 3 of the [UI implementation plan](10-ui-implementation-plan.md).
It builds on the [UI foundation](ui-foundation.md) and the D17 navigation decisions
(DESIGN_GUIDELINES §2 and §9, decisions 8 and 10).

Designs: M2-15 (`tv4Zj`, Guild placeholder while recording), the banner on M2-09
(`OPh6w`), `M2 / Active adventure banner` (`GgEO1`). Scenarios: NAV-03, NAV-04,
NAV-06, NAV-07 (NAV-01 and NAV-05 re-run unchanged).

## What changed

| Area | Change |
| --- | --- |
| Routes | `src/app/_layout.tsx` keeps the providers (`AccountGate → SyncProvider → WalkSessionProvider`) and now renders a `Stack` with the `(tabs)` group and `auth/callback`. The five tab routes moved into `src/app/(tabs)/`; URLs are unchanged (`/`, `/activity`, `/guild`, `/goals`, `/profile`). The Google callback stays outside the tab bar and reachable. Step 4 moved the providers into `src/app/(app)/_layout.tsx` and the tabs to `src/app/(app)/(tabs)/` behind `Stack.Protected` ([authentication and onboarding](auth-onboarding.md)); URLs are unchanged. |
| Tabs | `src/navigation/AppTabs.tsx`: `NativeTabs` from `expo-router/native-tabs` with SF Symbols and Material Symbols from `src/ui/icons.ts`, selected gold, idle mist. Selection haptic on tab press. `minimizeBehavior="never"` keeps the tabs visible. |
| Banner | `src/navigation/adventureBanner.ts` (pure model), `AdventureBanner.tsx` (reads `WalkSessionProvider`, its only action is `router.navigate("/")`). Shown on every tab except Map while an adventure waits for a fix, records, is paused or is interrupted with recorded ground. Never on the Map. |
| Non-Map tabs | `src/navigation/TabScreen.tsx`: navy screen, Pixelify large title, pinned banner (where no accessory exists), light status bar while focused. Guild and Goals use the M2-15 placeholder; Profile keeps Sign out (secondary button); Activity keeps all existing content, now in design-system text and secondary buttons. |
| Map | Only `edges` gained `"bottom"` in `MapHome.tsx` so its controls stay above a native tab bar that overlays the screen on iOS. The Map restyle is steps 1 and 5. |
| Design system | `shield` icon (Guild tab); `ActiveAdventureBanner` gained `placement` (`panel`, `accessory`, `inline`) and an `icon` override; `placeholderTitle` and `placeholderBody` type variants (M2-15); display type disables common ligatures so Pixelify does not draw the "fi" glyph in "Profile". |

Recording state did not move: the location subscription, active-time clock, durable
sample writer and provisional discovery stay in `WalkSessionProvider` above the
navigator, so switching tabs cannot pause, finish or discard an adventure.
Backgrounding still interrupts recording (LIFE-02); that is unchanged.

## Platform behaviour

| Platform | Tab bar | Banner |
| --- | --- | --- |
| iOS 26 and later | System Liquid Glass tab bar; gold selection tint and glow. `backgroundColor` and `blurEffect` are ignored by the system. | `NativeTabs.BottomAccessory`: the system draws the Liquid Glass capsule above the tab bar; the banner draws no surface of its own (`placement="accessory"`, compact `inline` variant if the system ever collapses it). Mounted only off the Map tab while an adventure is under way. |
| iOS 16.4 to 18 | Standard `UITabBar`, translucent navy `#12203aeb` with `systemChromeMaterialDark` blur, opaque at scroll edges, gold selected, mist idle. Activity uses `figure.walk` below iOS 17, where `shoeprints.fill` does not exist. | Drawn panel pinned directly above the tab bar inside each non-Map screen. |
| Android | Material bottom navigation, opaque navy, labels always shown, selected indicator 12% white over navy, gold ripple tint. | Pinned panel, as on older iOS. |
| Web (dev and Playwright only) | JavaScript bottom tabs in the same navy and gold (`AppTabs.web.tsx`); Expo Router's web native tabs float a pill over the top of the screen. | Pinned panel. |

No dependency was added: Liquid Glass comes from the system tab bar and the bottom
accessory, so `expo-glass-effect` and `expo-blur` are still not needed for this step.

## Visual deviations

Compared at 390×844 with the 2× exports: `docs/testing/native-navigation/compare-M2-15-guild-recording.png`
and `compare-M2-09-activity-banner-paused.png`, plus single renders of every tab. These
are **web renders, not device evidence**.

| # | Deviation | Reason | Needs decision? |
| --- | --- | --- | --- |
| 1 | The tab bar is system-drawn. On iOS 26 its Liquid Glass shape, height and selected lens differ from the mock capsule; on older iOS and Android it is the standard full-width bar. Labels use the system font, not Nunito. | Decision 8 requires platform tabs; the mock approximates them. | No. Confirm on device. |
| 2 | On iOS 26 the banner sits in the system accessory capsule: no navy panel, stroke or shadow of its own, and the capsule height is the system's. | The system owns the accessory surface. | Design check on device. |
| 3 | "Waiting for GPS · Walk" / "Not recording yet" banner during the GPS search, with the acquiring icon on the paused variant. | Not designed; the M2 package keeps tabs usable during M2-11 but the banner variants are recording, paused and attention only. Copy follows the GPS status chip. | Design: draw a waiting variant or confirm. |
| 4 | "Interrupted · Walk" on the attention variant after GPS loss or backgrounding. The design's attention example reads "Recording · weak GPS", but the app has no weak-GPS recording state yet (M2-12 is step 5). | Closest canonical variant; the adventure is not recording. | Revisit in step 5 with M2-12 and M2-14. |
| 5 | Goals placeholder copy ("Goals are on the way", "Goals arrive in a later update", body adapted from M2-15). Profile is not a placeholder: it keeps Sign out without a designed layout. | A-09 and A-40: not designed; M2-15 pattern reused. | Design: confirm copy; coin-free profile is step 8. |
| 6 | Activity content (status lines, saved walks, sync entries) keeps its existing wording and plain layout on the navy shell. | Activity cards are step 7; the copy rename is steps 5 to 7. | No. |
| 7 | The recording icon is SF `record.circle` / Material `radio_button_checked`, not Lucide `circle-dot`. | Lucide is a stand-in (L3). | Covered by the icon review. |
| 8 | The Map tab keeps its old light layout; its controls now end above the tab bar. | Map restyle is steps 1 and 5. | No. |
| 9 | Web renders have no status bar or home indicator inset, so titles sit higher than in the export. | Browser surface. | No. |

## Remaining limitations for subsequent tasks

Steps refer to the [UI implementation plan](10-ui-implementation-plan.md).

| # | Limitation | Resolve in | What to do |
| --- | --- | --- | --- |
| N1 | The approval covers one iPhone; its iOS version was not recorded, so it is not known whether the iOS 26 accessory or the pinned panel (iOS 18 and earlier) was seen. The other path is untested on a device. | 10 (integrated device pass) | Record the iOS version; test both an iOS 26 device and one on iOS 18 or earlier. |
| N2 | Android was not run. The Material bar colours, indicator, ripple, Material Symbols and the pinned banner above the bar are untested. | 10, earlier if an Android phone is available | Run steps 2 to 6 below on the Android reference phone. |
| N3 | The bottom accessory is mounted and unmounted as the player leaves and returns to the Map (stable `NativeTabs.BottomAccessory` API). If the animation proves poor, switch to the unstable `unstable_nativeProps.ios.bottomAccessoryHidden`. | When observed | Watch for flicker on iOS 26. |
| N4 | Liquid Glass adapts to the content beneath, while the banner text is fixed light. The app's `userInterfaceStyle` stays `light` because the account and Map screens are still light. | 4 and 5 (screens restyled to navy) | Revisit `userInterfaceStyle` once no light screens remain. |
| N5 | Banner states that are not designed: waiting for GPS and interrupted (deviations 3 and 4). | Design task; 5 (M2-12, M2-14) | Draw the variants or confirm the copy, then align. |
| N6 | Goals placeholder copy reuses the M2-15 pattern; Profile has only Sign out (deviation 5). | Design confirmation; 8 (Profile) | Confirm the copy; build the coin-free profile. |
| N7 | The minimum Android version is still the open decision 8 item; iOS is handled from 16.4 (Expo SDK 58) to 26+. | Product decision | Record the minimums in the decision register. |
| N8 | Native form sheets with detents (foundation L2) are not added; the root `Stack` now allows `formSheet` routes. | 6 | Present M2-06, M2-07, M2-08 and M2-10 as form sheets. Done: `/adventure/[id]` is a `formSheet` with `fitToContents` ([World Map and adventure](m2-world-map-adventure.md)). |
| N9 | VoiceOver labels on the tabs and banner, the largest Dynamic Type size and the tab haptic were not reported individually. | 10 | Check per step 7 below and record. |
| N10 | Map tab, Activity content and copy ("walk" to "adventure") are not restyled (deviations 6 and 8). | 1, 5, 7 | Adopt the components and rename copy with its change record. |
| N11 | Browser tests exercise the web fallback (`AppTabs.web.tsx`), not `NativeTabs`; native tab behaviour has only device evidence. | Ongoing | Keep NAV-06 and NAV-07 device rows current when navigation changes. |

## Tests and checks

New and changed cases:

- `src/navigationShell.test.ts` (unit): banner states and copy for each lifecycle
  phase, active time and distance formats, tab order, iOS 26 accessory gate, symbol
  fallback below iOS 17.
- `ui/navigation.spec.ts` NAV-06 (new): a streaming GPS stub keeps sending accepted
  samples; on each of Activity, Guild, Goals and Profile the banner reads
  "Recording · Walk" and its time and distance advance while that tab is open; Map
  shows the same adventure still recording, no banner, and nothing finished or queued.
- NAV-07 (new): a paused adventure shows "Paused · Walk" with identical totals on all
  four tabs and after waiting 2.5 s; the banner's Map button returns to the Map with
  Resume, Finish and the same totals; nothing is completed or queued.
- NAV-04 and LIFE-01: placeholder text changed to the M2-15 copy; NAV-04 also checks
  that no banner appears without an adventure. NAV-06 and NAV-07 are registered in
  `acceptance/specifications.test.ts`. No specification contract or baseline changed.

Results on 8 December 2026 (local): `npm run typecheck`, `npm run lint`,
`npm run test:unit` (174 passing), all 23 Playwright UI specs passing, `npm run build:web`,
and from the repository root `check_docs.py`, `specifications.py`, `check_baseline.py`,
`test_baseline.py`, `check_contract.py`, `check_runtime_compat.py`.
`npm run test:acceptance`: 88 passing, 94 TODO, 13 failing; the failures are the
backend cases (GEO-01, API-01..06, SYNC-01/02/03/05, RECONCILE-01, real Edge HTTP)
because the local Supabase stack runs without the Edge runtime, as recorded for the UI
foundation. CI serves the function.

## Device evidence

| Date | Device and build | What was checked | Result | Reviewer |
| --- | --- | --- | --- | --- |
| 8 December 2026 | Ismar's iPhone (iOS version not recorded), Expo Go SDK 58 via Expo tunnel, hosted development backend with a pre-verified test account | Native tab navigation and the active-adventure banner: switching tabs, the banner on non-Map tabs and returning to the Map | Passed: "works great", approved | Ismar |

Not reported individually: which banner placement was shown (accessory or pinned),
the GPS-search and interrupted banners, haptics, VoiceOver and the largest text size
(see N1 and N9). Android was not tested (N2). This is device evidence for the
navigation shell, not for LIFE-02 or any GPS scenario.

## Testing on an iPhone

Expo Go for SDK 58 includes `react-native-screens` native tabs, `expo-symbols` and
`expo-haptics`; no new native module was added, so an existing SDK 58 development
build also works.

1. From `prototype/map`: `npm ci`, then `npm run start:iphone`; scan the QR code with
   the Camera and open it in Expo Go. Sign in.
2. **Idle tabs (NAV-04).** Visit Map, Activity, Guild, Goals, Profile. Expect the native
   tab bar (Liquid Glass on iOS 26, navy bar on older iOS), gold selected tab, a
   selection haptic on each tab tap, no banner anywhere, white status bar text on
   the navy tabs and dark on the Map. Guild and Goals show the placeholder; compare
   Guild with `design/exports/m2-discovery/tv4Zj.png`.
3. **Recording (NAV-06).** Outdoors, on the Map tap Start walk and wait for Recording
   walk. Switch to Activity, Guild, Goals and Profile. On each, the banner shows
   "Recording · Walk" with the active time ticking every second and the distance
   growing as you walk. On iOS 26 it sits in the glass accessory capsule above the
   tab bar; on older iOS it is a navy panel above the bar. Return to Map: still
   recording, same totals plus the time and distance walked meanwhile, no banner.
4. **Paused (NAV-07).** Pause on the Map, then visit every other tab and wait about a
   minute. The banner reads "Paused · Walk" and its time and distance do not change.
   Tap the banner's Map button: the Map shows Resume walk and Finish walk with the same
   totals. Nothing appears as completed in Activity.
5. **GPS search and interruption.** Start a walk indoors (no fix yet) and switch tabs:
   the banner reads "Waiting for GPS · Walk / Not recording yet". Background the app
   while recording, reopen, and visit a tab: "Interrupted · Walk" (LIFE-02 is unchanged).
6. **Finish.** Finish from the Map; the banner disappears from every tab.
7. Accessibility: with VoiceOver, the banner reads its status, time and distance, and
   "Return to the Map" for its button; tabs read their labels. Try the largest text size.
8. Record the results (device, iOS version, Expo Go or build, pass or fail per step,
   screenshots) in the device evidence table above.
