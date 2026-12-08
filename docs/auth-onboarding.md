# Authentication and onboarding UI (plan step 4)

Status: implemented on branch `t3/auth-onboarding-ui`, awaiting Ismar's review and
iPhone test. Not merged. This is step 4 of the [UI implementation plan](10-ui-implementation-plan.md).
It builds on the [UI foundation](ui-foundation.md) and the [native navigation shell](native-navigation.md).

Designs: page 05 Authentication & Onboarding (`design/AUTH-ONBOARDING.md`): ENT-01 (`Be2Ru`),
ENT-02 (`uQLzt`), ENT-03 (`QElap`), ENT-16 (`zxa3n`), ENT-17 (`PHK0P`), ENT-18 (`agfs5`),
ENT-06 (`Y83ppM`), ENT-07 (`yCQ3g`), ENT-11 (`fRaRs`). Scenarios: AUTH-01..04, AUTH-06,
AUTH-08, AUTH-09, AUTH-10 and the new AUTH-11. Decisions: D17 items 1, 2, 3 and 9.

## What changed

| Area | Change |
| --- | --- |
| Account entry | `src/entry/AccountEntry.tsx` replaces the single-card `AccountEntry` in `AccountGate.tsx`. Six screens: Welcome, Sign in, Registration, Verify email, Forgot password, New password. Same Supabase calls as before (`src/auth.ts`); only presentation, validation and resend are new. A session from any path still unmounts entry, so no screen navigates to the Map itself. |
| Where entry opens | First launch: Welcome. After a sign-out or an expired session, and after a Google redirect that came back with an error: Sign in, where the message belongs (`src/entry/entryFlow.ts`). |
| Passwords (D17-2) | 8 characters minimum, client (`src/entry/authRules.ts`) and server (`supabase/config.toml` `minimum_password_length = 8`). A shorter password is refused on the device before any request: no account, no email. The server's `weak_password` error names the same minimum. |
| Resend (D17-3) | "Resend code" on Verify email and New password, unavailable with a visible countdown ("Resend code in 0:42"). Trial cooldown 60 s (see decisions below). When the server answers 429 with its own wait ("after N seconds"), the countdown uses that wait. The rate-limit message says saved walks are kept. Verify email uses `auth.resend({ type: "signup" })`; New password repeats `resetPasswordForEmail`. |
| Unverified sign-in | Signing in to an unverified account opens Verify email with "Verify your email first…" and resend available at once (nothing was sent from this screen). |
| Onboarding (new AUTH-11) | `src/entry/Onboarding.tsx`: after sign-in, before any tab: ENT-06 Location (Allow or Not now), then the intro (ENT-07 Lift the fog, ENT-11 Your world awaits; Skip on the first page). Progress is stored per account on the device (`src/entry/onboardingStorage.ts`, SecureStore on phones, localStorage on web) and resumes at the first missing step; once finished it never shows again for that account on that device. |
| Location permission | Requested only when the player taps Allow location access: a permission request, no position read, no walk. Not now requests nothing. Browsing and recording behave exactly as before (LIFE-01, ACCESS-03 unchanged). |
| Session expiry (L12) | `src/entry/sessionTracker.ts` orders every auth event after the saved-account read, and `src/auth.ts` reads the saved account once at module load, before the Supabase client starts. A revoked saved session is now reported regardless of mount timing, so the root blocks on fonts again (`AppFonts` default) and no system-font flash appears. |
| Launch view (L9) | `StartupScreen` restyled to the navy design-system look (icon, Pixelify "Wayborn", "Opening your map…"). Still not designed. |
| Google label (L5) | `@expo-google-fonts/roboto` (only the 500 Medium face is bundled) for the Google button label, as Google's branding guidelines require. |
| Field errors (L4) | Text field helper error: the alert role is on the message text only, so screen readers and tests read exactly the message. `FormNotice` shows server errors and confirmations above the primary action. |
| Shared components | `TextField` gained `letterSpacing` (code fields) and hides the browser focus ring on web; `AvatarWorldPresence` gained `decorative` and draws a true ellipse; new icons `key`, `send`, `settings`, `fogHidden`, `verified`; new type variants and colour roles for the entry screens. |
| Artwork | Canonical art copied unchanged into `prototype/map/assets/onboarding/`: `first-trail`, `band-mountains`, `band-village`, `band-forest`, `intro-fog`, `mail` (design/assets/onboarding) and `stage-detail` (design/assets/cosmetics). Sparks, rings and positions come from the Pencil frames. |

## Milestone scope and decisions taken

| Item | What was built | Why |
| --- | --- | --- |
| ENT-04 Username | Not built. | M2 creates no display name (m2-work-plan, D15). Naming rules are still open (D17). |
| ENT-05 Specialization | Not built. | SPECIALIZATION is M3 (wave 3). |
| ENT-10 Close the loop | Not built; the intro has two pages. | It explains territory capture (M4). AGENTS.md forbids loop and capture previews before M4. |
| ENT-11 "Trailkeeper · Walker" chip | Omitted. | Needs a display name and a specialization. |
| ENT-06 back button and "Step 3 of 3" | Omitted. | No earlier onboarding step exists in M2, so there is nothing to go back to and nothing to count. |
| ENT-06 "Not now" | Continues to the intro, then the Map without location. | The flow order is Location > Intro > Map; "opens the signed-in map without location" is read as the end state. Needs product confirmation. |
| ENT-03 consent line ("By creating an account you accept the Terms and the Privacy Policy.") | Omitted. | No Terms or Privacy Policy exists in the repository; the app must not claim acceptance of documents that do not exist. Product decision needed before release. |
| Resend cooldown | `RESEND_COOLDOWN_SECONDS = 60`, marked as a trial value. | D17 leaves it open. 60 s is Supabase Auth's hosted default minimum interval between emails to one address, so the client never offers a resend the server would refuse; the server's own reported wait overrides it. Local `max_frequency` stays 1 s for the tests. |
| Onboarding across devices | Stored per account per device. | D17 leaves cross-device onboarding state open; nothing is sent to the server. Consequence: a player who already used the app before this change, or signs in on a new device, sees the location explanation and intro once (both skippable). |

## Visual deviations

Compared at 390×844 points and 2× with the exports: `docs/testing/auth-onboarding/compare-ENT-*.png`
(nine screens), plus error states `web-ENT-02-sign-in-error.png`,
`web-ENT-03-register-short-password.png`, `web-ENT-16-verify-wrong-code.png`. These are
**web renders, not device evidence**.

| # | Deviation | Reason | Needs decision? |
| --- | --- | --- | --- |
| 1 | Web renders have no status bar or safe-area inset, so headers and titles sit about 34 pt higher than in the exports. On a phone the back button sits 4 pt below the safe area, as drawn. | Browser surface. | No. Check on device. |
| 2 | ENT-03 has no consent line. | No Terms or Privacy Policy exists (see above). | Product. |
| 3 | ENT-06 has no back button or step progress; ENT-11 has no "Trailkeeper · Walker" chip; the intro has two page dots, not three. | Milestone scope (see above). | No; returns with M3 and later steps. |
| 4 | Error, success and loading states (wrong credentials, wrong code, rate limit, offline, "We sent a new code.", "Password updated…", button spinners) are not designed. They use the text field helper pattern (`rival-soft` for errors, green for success) above the primary action. | Page 05 lists them as not designed (L4). | Design: draw the states. |
| 5 | Disabled buttons use 45% opacity; the running resend countdown keeps full gold as drawn on ENT-16, with a disabled accessibility state. | Disabled styles not designed (L4). | Design: confirm. |
| 6 | Wordmark uses Pixelify Sans SemiBold; the frame specifies weight 700. | Only the 600 face is bundled (foundation). | No. |
| 7 | Back icon is SF `chevron.left` on iOS and Material `arrow_back` on Android and web; the reason icons are SF/Material equivalents of Lucide `footprints`, `shield-check`, `settings`, `shield`, `badge-check`, `key-round`, `send`, `eye-off`. | Lucide is a mockup stand-in (L3). | Covered by the icon review. |
| 8 | Screen changes inside account entry and onboarding are instant state changes, not native stack pushes; there is no iOS edge-swipe back. Android hardware back steps back through entry. | Entry renders outside the router (`AccountGate` wraps the navigator). Moving entry into Expo Router routes (`Stack.Protected`) would move the session providers and is a separate navigation change. | Product/tech: decide whether to move entry into routes. |
| 9 | Intro pages change with Next and Skip; there is no horizontal swipe between them. | Not specified; kept simple. | Design: confirm. |
| 10 | Text field focus ring is drawn by the component; Android shows its system cursor colour from `cursorColor` (gold). | Platform. | No. |

## Limitations from the UI foundation

| Foundation item | Result in this step |
| --- | --- |
| L4 error, disabled and pressed states | Built with the closest canonical pattern and reported (deviations 4 and 5). Still needs a design task. |
| L5 Google label font | Resolved: Roboto Medium bundled for the Google label only. |
| L9 launch screen | Restyled to the design system; a designed launch screen is still missing. |
| L12 font-blocking root | Resolved: saved-account read before the client starts plus ordered auth events; regression cases in `src/authOnboarding.test.ts` and AUTH-02 browser cases; the root blocks on fonts again. |

## Remaining limitations

| # | Limitation | What to do |
| --- | --- | --- |
| A1 | No device evidence yet. Google sign-in (AUTH-05, AUTH-07) and the permission prompt on ENT-06 behave differently on phones and are only device-testable. | Run the iPhone checklist below and record the results. |
| A2 | The hosted Supabase project still needs `minimum_password_length` 8 (Auth > Providers > Email) to match `config.toml`; until then the hosted server accepts 6 and 7 characters from other clients. | Change the hosted setting (owner of the hosted project). |
| A3 | Resend cooldown, limits and code invalidation remain open D17 items; 60 s is a trial value. | Record the decision, then change `RESEND_COOLDOWN_SECONDS`. |
| A4 | Cross-device onboarding state is open (per device for now). | Decide in D17; store server-side if needed. |
| A5 | Consent line and Terms/Privacy documents. | Product decision before any public release. |
| A6 | Entry is not on the native stack (deviation 8). | Decide whether to move entry into Expo Router routes. |

## Tests and checks

Written first: `src/authOnboarding.test.ts` (unit: 8-character rule and helper, resend
countdown and server wait, countdown format, rate-limit wording, where entry opens,
onboarding resume and M2 steps, three L12 ordering cases) and `ui/entry.spec.ts`
(browser, real local Supabase and mail): AUTH-08, AUTH-09 (client refusal, server
`weak_password`, no email for 7 characters, registration and reset), AUTH-10
(countdown 1:00 and 0:30 with a fake clock, resend after 60 s sends a second email,
server 429 shows the server's wait and the kept-walks message, newest code verifies),
AUTH-11 (onboarding before tabs, resume after reload, Allow makes exactly one
permission probe, finished onboarding not shown after reload or a new sign-in) and a
Not now case with GPS forbidden. AUTH-08..11 are registered in
`acceptance/specifications.test.ts`.

Changed existing browser cases (selectors only, same assertions): the sign-up fixture
now goes Welcome > Create account > Verify > Not now > Skip intro; field labels are
the designed "Email", "Code from your email" and "New password"; AUTH-04 checks for the
Welcome actions ("Continue with Google", "Sign in with email") instead of the old
single "Sign in" button.

Contract change: AUTH gains one rule and AUTH-11 (`docs/specifications/changes/0021-auth-onboarding.json`,
baseline updated). AUTH stays planned.

Results on 8 December 2026 (local, Supabase restarted with `minimum_password_length = 8`):
`npm run typecheck`, `npm run lint`, `npm run test:unit` (186 passing),
`npm run build:web`, all 28 Playwright UI specs, and from the repository root
`check_docs.py`, `specifications.py`, `check_baseline.py --base-ref origin/dev`,
`test_baseline.py`, `check_contract.py`, `check_runtime_compat.py`.
`npm run test:acceptance`: 92 passing, 91 TODO, 13 failing: the same backend cases as
on dev (GEO-01, API-01..06, SYNC-01/02/03/05, RECONCILE-01, real Edge HTTP) because the
local stack runs without the Edge runtime. CI serves the function.

## Testing on an iPhone

One new package, `@expo-google-fonts/roboto` (a font, no native code), so Expo Go for
SDK 58 and existing development builds both work.

1. From `prototype/map`: `npm ci`, then `npm run start:iphone`; scan the QR code with the
   Camera and open it in Expo Go. To see entry from the start, sign out first (Profile).
   Note the iOS version.
2. **Welcome (ENT-01).** Compare with `design/exports/auth-onboarding/Be2Ru.png`: wordmark
   under the Dynamic Island, the first-trail art, gold sparks, avatar on the path, crisp
   pixel edges. Status bar text is white.
3. **Registration (ENT-03, AUTH-09).** Create account with a fresh email you can read and
   a 7-character password: the field turns red with "Use 8 or more characters", a light
   error haptic, no email arrives. Use 8 or more characters: Verify email opens. Check
   that iOS offers a strong password and the keyboard "next" moves to the password.
4. **Verify (ENT-16, AUTH-10).** "Resend code in 1:00" counts down each second and cannot
   be tapped. iOS should offer the emailed code above the keyboard (one-time code). After
   0:00 tap Resend code: "We sent a new code." and a second email. Enter the newest code.
5. **Onboarding (ENT-06, AUTH-11).** "Walk the world, privately." appears with no tab bar.
   Kill the app from the app switcher and reopen: it returns to this screen. Tap Allow
   location access: the iOS "Allow While Using App" prompt appears; choose either answer.
   Lift the fog. appears; kill and reopen: it resumes at Lift the fog. Next, then Enter
   the world: the Map opens with tabs, nothing recording. Kill and reopen: the Map opens
   directly (AUTH-08).
6. **Sign in (ENT-02, AUTH-02).** Sign out from Profile: Sign in opens (not Welcome). Wrong
   password: "The email or password is incorrect." Correct password: the Map, no onboarding.
7. **Recovery (ENT-17, ENT-18, AUTH-03).** Sign out, Forgot password?, Send reset code,
   enter the code and a 7-character password (refused), then 8 or more: "Password
   updated…", sign in with it.
8. **Google (AUTH-05, AUTH-06).** Continue with Google on Welcome, cancel the sheet:
   "Google sign-in was cancelled…" stays on Welcome. Try again and finish: a new account
   goes through onboarding, an existing one opens the Map. Check the button label font.
9. **Not now path.** With a second new account choose Not now and Skip: the Map opens;
   Start walk asks for location then, as before.
10. **Accessibility.** VoiceOver: each screen title is a heading, fields read their labels,
    errors are announced, the art is skipped, Resend reads "available in N seconds".
    Largest text size: every screen scrolls and nothing is cut off. Small phone if
    available.
11. Record device, iOS version, Expo Go or build, pass or fail per step and screenshots in
    the table below; AUTH-05 and AUTH-07 rows also belong in
    [the device evidence record](testing/m1-device-evidence.md).

## Device evidence

| Date | Device and build | What was checked | Result | Reviewer |
| --- | --- | --- | --- | --- |
| — | — | Not yet tested on a device | Not yet reported | — |
