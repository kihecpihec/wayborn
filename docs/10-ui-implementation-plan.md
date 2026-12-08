# UI implementation plan (M2 alpha onward)

Status: proposal, 7 December 2026, for Ismar and Hanan. It orders the UI work that
turns the merged design system (`design/`, see the root `AGENTS.md`) into the app. It
does not change the [roadmap](08-development-roadmap.md) or the
[M2 work plan](m2-work-plan.md). Product rules come from the
[feature catalog](specifications/FEATURES.md) and the
[decision register](decisions/README.md) (D17 holds the design decisions).

## Current application (dev at f5ae29a)

- Expo SDK 58, Expo Router 58, React Native 0.88. Routes in
  `prototype/map/src/app/`: `_layout.tsx` wraps everything in
  `AccountGate → SyncProvider → WalkSessionProvider → Tabs`.
- `AccountGate.tsx` is a single-screen email/password and Google flow with
  `login | register | verify | forgot | reset` modes. There is no onboarding step.
- Navigation is the JavaScript `Tabs` with a light bar and hidden icons; the design
  requires native tabs (D17). Replaced in step 3 by `NativeTabs` (see
  [native navigation](native-navigation.md)).
- Recording already lives above the tabs in `WalkSession.tsx`
  (`useForegroundWalk`, `walkRecorder`, account walk store). `useForegroundWalk`
  interrupts on backgrounding, as LIFE-02 requires. This is the right place for the
  tab-switching rules; the work is to keep it there and add the banner.
- The map is Leaflet in a WebView (`mapDocument.ts`, `pixelRenderer.ts`,
  `MapView.tsx`). The marker is an inline generic SVG hero with a gold halo.
  Discovery is drawn as gold confirmed cells and navy-outlined provisional cells,
  which D17 supersedes.
- `MapHome.tsx` holds the HUD, status text and finish confirmation. Activity lists
  walks with "Keep this walk" and "Discard this walk". Guild and Goals are
  placeholders; Profile has only Sign out.
- Fonts: Pixelify Sans is bundled; Nunito is loaded only by the demo `App.tsx`.

## Sequence

Each step is one PR with its specification scenarios, acceptance handlers written
first, a side-by-side comparison with the design exports and a visual deviation
list.

**Ownership (changed 8 December 2026, decided by Ismar).** Ismar owns the entire design
implementation: every step below, including the World Map presentation (fog renderer,
terrain reveal, pending outline, pixel avatar marker), the shared UI foundation, native
navigation, and the authentication and onboarding screens. This replaces the earlier split
in which Hanan owned renderer and map layers (roadmap and M2 work plan, both updated).
Hanan keeps the GPS and geography rules module (`src/rules/`, the evaluator, H3
traversal and the provisional discovery set the map consumes) and capture rules; UI
work consumes those interfaces unchanged and any change to them is agreed with him.
Hanan reviews UI PRs, but his approval is **not** a prerequisite for implementing the
approved visual direction (D17). The feature catalog's owner fields name the rules
owner and are unchanged.

| # | Task | Owner | Designs | Scenarios | Depends on |
| --- | --- | --- | --- | --- | --- |
| 1 | **World Map reveal and avatar marker** (implemented with steps 5 to 7 and approved on iPhone 8 Dec 2026; see [World Map and adventure](m2-world-map-adventure.md)) | Ismar | M2-01, M2-03, M2-07, component `Avatar / World presence` | FOG-04, FOG-05, MAP-01, MAP-03 | This PR merged; `DiscoveryView` interface unchanged |
| 2 | **UI foundations** (implemented and approved 8 Dec 2026, see [UI foundation](ui-foundation.md); copy rename deferred to steps 5 to 7): tokens module from `design/tokens.json`, root font loading (Pixelify Sans, Nunito), core components (primary and secondary button, glass round button, chips, stat, notice, sheet wrapper), "adventure" copy rename including `syncCopy.ts` | Ismar | Page 03 boards | Existing copy assertions updated by change record | This PR |
| 3 | **Native navigation shell** (implemented and approved on iPhone 8 Dec 2026, see [native navigation](native-navigation.md)): native tabs with symbols, tabs usable during an adventure, active-adventure banner on non-Map tabs | Ismar | M2-09, M2-15, `M2 / Active adventure banner` | NAV-06, NAV-07, NAV-03, NAV-04 | 2; Expo Router 58 native tabs docs; supported OS versions (open) |
| 4 | **Authentication and onboarding** (implemented and approved on iPhone 8 Dec 2026, see [authentication and onboarding](auth-onboarding.md); M2 onboarding is Location plus a two-page intro): ENT screens as Expo Router routes behind `Stack.Protected` over the existing Supabase flows, 8-character minimum (client, `supabase/config.toml` and hosted), 30 s resend cooldown, account-level onboarding, session bypass | Ismar | ENT-01..07, 10, 11, 16..18 (page 05) | AUTH-08, AUTH-09, AUTH-10, AUTH-04, AUTH-06 | 2; cooldown value and M2 onboarding steps (blockers) |
| 5 | **Adventure tracking states** (implemented and approved on iPhone 8 Dec 2026; STORE-01 wording not yet aligned): GPS search, HUD, GPS status, weak GPS, offline, paused panel, finish confirmation, recovery with Finish and save or Discard | Ismar (uses Hanan's GPS and rules interfaces) | M2-03, M2-04, M2-05, M2-11, M2-11b, M2-12, M2-13, M2-14 | LIFE-01..05, NAV-01, STORE-01 (wording aligned), GPS display | 1, 2, 3 |
| 6 | **Completion and sync results** (implemented as a native form sheet and approved on iPhone 8 Dec 2026): pending, confirmed, rejected, clock check | Ismar | M2-06, M2-07, M2-08, M2-10, `M2 / Sync status` | NAV-02, SYNC-01..05 display, XP-03, PROGRESS-03 | 2, 5 |
| 7 | **Activity** (cards with sync states and the result sheet implemented and approved 8 Dec 2026; no separate detail screen): adventure cards with sync states, banner, detail entry | Ismar | M2-09, `M2 / Adventure card`, ACT-01 states | NAV-02, NAV-03, NAV-05, PROGRESS-02, PROGRESS-03 | 3, 6 |
| 8 | **Profile (M2, coin-free)** (implemented and approved on iPhone 8 Dec 2026; see [Profile and Settings](m2-profile-settings.md)): confirmed level and XP bar, discovered area and places, sign out | Ismar | PRF-01 minus M5 content (no coin-free design, A-40) | PROGRESS-04, XP-03, PROGRESS-02 | 2, 6 |
| 9 | **Supported settings** (implemented with step 8, approved on iPhone 8 Dec 2026): account email and sign out, map style, location permission status with a system-settings link, map attribution and licences, about | Ismar | SET-01 subset (page 11) | ISOLATION-02 on sign-out, MAP-03 attribution | 3, 8 |
| 10 | **Integrated visual and device pass** on both reference phones | Ismar (Hanan reviews and assists with field walks) | All M2 frames | LIFE-02, NAV-06/07 device evidence | 1–9 |

### 1. World Map reveal and avatar marker (first task)

Scope: in the WebView map layer only.

- Fog appearance matches the canonical frames: stepped, pale fog blue over
  undiscovered ground, as drawn in M2-01 and M2-03.
- Revealed cells (confirmed or pending) clip the basemap through the fog, so the
  real pixel terrain shows unchanged. No gold or coloured fill and no gold legend.
- Pending ground adds only a thin dashed ink outline (2 px, 4 on 4 off) around its
  outer edge. Confirmed ground has none. Rejected pending-only ground returns to fog;
  confirmed ground never changes.
- Replace the inline SVG hero and gold halo with the pixel avatar sprite from
  `Avatar / World presence` (art in `design/assets/`, nearest-neighbour scaling).
  Weak GPS shows the avatar at the last accepted position with a dashed uncertainty
  ring (M2-12).
- Keep provider attribution and the unavailable-tile state. Panning and recentering
  grant nothing.

Acceptance: FOG-04 and FOG-05 handlers (red first), the existing MAP and renderer
tests, and a 390×844 comparison of M2-01, M2-03 and M2-07. Out of scope: territory,
owner tags, capture previews, HUD restyling (step 5).

## Blockers and open decisions

- Hanan's review of D17 is requested but **does not block** any step. Report his
  comments as follow-ups; changes to the rules module or `DiscoveryView` still need
  his agreement.
- **Native tabs**: minimum supported iOS and Android versions, the fallback styling,
  and whether `expo-symbols` or `expo-glass-effect` are added (package owner).
  Confirm the native tabs and bottom accessory APIs in the Expo Router 58 docs before coding.
- **Authentication values**: resend cooldown, resend limits, whether a new code
  invalidates the previous one.
- **M2 onboarding content**: D15 says M2 adds no display name, and specialization is
  M3, so what "complete onboarding" means in M2 is undecided. Until decided, the
  location explanation (ACCESS) is the only post-sign-in step. Step 4 shows the
  location explanation plus the two M2-safe intro pages (ENT-07, ENT-11 without the
  specialization chip), recorded as AUTH-11; confirm or trim.
- **STORE-01 wording**: dev's recovery already finishes the draft at its last stored
  sample, matching Finish and save. STORE-01 still says "recovery starts a fresh
  segment"; STORE is implemented, so its wording and handler are aligned in step 5.
- **Not designed** (use the nearest canonical pattern and report it): launch and
  restore screen, coin-free M2 Profile, sign-out with pending work, second-device
  first sync, the pending outline on the standard basemap.
- Pencil MCP was unavailable during this integration; frame details come from the
  manifest, documents and exports.
