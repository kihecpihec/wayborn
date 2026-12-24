# Authentication and onboarding UI (plan step 4)

> Since 24 December 2026 these screens are [one road from night to morning](places-implementation.md#onboarding). The
> rules, routes and server settings below still apply. The artwork, the ENT frames and `/onboarding/world` do not.

Status: implemented on branch `t3/auth-onboarding-ui`. First round: visual quality
approved by Ismar on his iPhone on 8 December 2026. Second round (this revision, same
day, from that review): 30-second resend cooldown matched on the hosted server, the
8-character minimum on the hosted server, native Expo Router transitions with iOS
swipe-back, account-level onboarding, and fixed (non-scrolling) screens. The second
round was tested and approved by Ismar on his iPhone on 8 December 2026 ("everything
works great") and merged into `dev` through its pull request after CI passed. The limitations below stay
open. This is step 4 of the
[UI implementation plan](10-ui-implementation-plan.md). It builds on the
[UI foundation](ui-foundation.md) and the [native navigation shell](native-navigation.md).

Designs: page 05 Authentication & Onboarding (`design/AUTH-ONBOARDING.md`): ENT-01 (`Be2Ru`),
ENT-02 (`uQLzt`), ENT-03 (`QElap`), ENT-16 (`zxa3n`), ENT-17 (`PHK0P`), ENT-18 (`agfs5`),
ENT-06 (`Y83ppM`), ENT-07 (`yCQ3g`), ENT-11 (`fRaRs`). Scenarios: AUTH-01..04, AUTH-06,
AUTH-08, AUTH-09, AUTH-10 and the new AUTH-11. Decisions: D17 items 1, 2, 3 and 9, and
the 8 December 2026 decisions recorded under D17 in the [decision register](decisions/README.md).

## Navigation

All of account entry and onboarding are Expo Router routes on native stacks, so screens
push with the platform animation and iOS edge-swipe goes back. The root layout
(`src/app/_layout.tsx`) uses `Stack.Protected` so exactly one group is available:

| Group | Available when | Routes (URL) |
| --- | --- | --- |
| `(auth)` | No session | `/welcome` (ENT-01), `/sign-in` (ENT-02), `/register` (ENT-03), `/verify` (ENT-16), `/forgot-password` (ENT-17), `/new-password` (ENT-18) |
| `onboarding` | Signed in, onboarding not finished | `/onboarding` (resumes at the first missing step), `/onboarding/location` (ENT-06), `/onboarding/intro` (ENT-07), `/onboarding/world` (ENT-11) |
| `(app)` | Signed in, onboarding finished | The tabs, moved to `src/app/(app)/(tabs)/`; URLs unchanged (`/`, `/activity`, …) |

`auth/callback` stays outside the guards. Opening a protected URL redirects to the
current group's start (`redirectTo`). `src/app/(app)/_layout.tsx` now holds
`AccountProvider → SyncProvider → WalkSessionProvider`, keyed by account, still above
the tab routes, so tab switching never touches recording. `src/entry/AuthSession.tsx`
replaces `AccountGate` and keeps its rules (saved session opens at once; unrequested
loss of a session is an expiry).

Within entry: Welcome pushes Sign in or Registration; Sign in and Registration swap
with each other (replace, so the stack does not grow); Forgot password and New
password push; "Back to sign in" and a finished reset dismiss back to Sign in. After a
sign-out or an expired session, Sign in is pushed over Welcome, so Back returns to
Welcome. Within onboarding: Location replaces itself with the intro once answered (a
finished explanation is not swiped back to); the second intro page is pushed and can
be swiped back. Finishing onboarding switches to the app group.

## What changed

| Area | Change |
| --- | --- |
| Account entry | `src/entry/EntryScreens.tsx`: the six approved screens unchanged in artwork and layout, now one route each with a small `EntryProvider` that carries the email address and resend timing between screens. Same Supabase calls as before (`src/auth/auth.ts`). |
| Passwords (D17-2) | 8 characters minimum on the client (`src/entry/authRules.ts`), in `supabase/config.toml` and on the hosted project (`password_min_length` 8, set 8 December 2026). The minimum applies when a password is set; sign-in never checks length, so older shorter passwords keep working (tested). |
| Resend (D17-3) | 30 s cooldown (`RESEND_COOLDOWN_SECONDS`), the same as the server's minimum interval between emails to one address: local `max_frequency = "30s"`, hosted `smtp_max_frequency` 30. The server enforces it independently (tested), and a wait the server reports overrides the countdown. The rate-limit message says saved walks are kept. |
| Hosted email codes | The hosted project sent **8-digit** codes (`mailer_otp_length` 8), contradicting D17's 6-digit codes and the app; set to 6 on 8 December 2026, matching `config.toml`. |
| Onboarding | `src/entry/Onboarding.tsx` routes. Progress belongs to the account: stored in the account's Supabase user metadata (`wayborn_onboarding`, only which explanations were finished), written after a small per-account device copy so a step finished offline is not lost and is uploaded on a later start (`src/entry/onboardingStorage.ts`). A player who finished on one phone never sees it on another; an unfinished onboarding resumes at its first missing step anywhere. |
| Location permission | Device-specific and never stored with the account. Allow requests the operating-system permission only (no position, no walk); Not now requests nothing. The start flow still asks and explains refusal as before (LIFE-01). |
| Fixed screens | `FitScrollView` (`src/entry/EntryScaffold.tsx`): scrolling, bounce and the indicator are off while a screen fits, and turn on only when it does not (small display, large text) or while the keyboard is up. Spacing was tightened to the drawn values so every screen fits the reference iPhones. |
| Session expiry (L12) | Unchanged from round 1: the saved account (now with its metadata) is read before the Supabase client starts and auth events wait for it. |
| Test support | `src/entry/TestSafeArea.tsx`: development web builds only, lets browser tests supply an iPhone's safe-area insets (Expo Router's web root always reports zero). Never read on phones or in release builds. |

## Milestone scope and decisions taken

| Item | What was built | Why |
| --- | --- | --- |
| ENT-04 Username, ENT-10 Close the loop, the "Trailkeeper · Walker" chip, ENT-06 back button and "Step 3 of 3" | Not built | Display names (D15) are not built, capture is M4. ENT-05 was added in M3 ([M3](m3-activity-modes.md)) and numbers the steps 1 and 2 of 2. |
| ENT-06 "Not now" | Continues to the intro, then the Map without location. | Flow order Location > Intro > Map. Needs product confirmation. |
| ENT-03 consent line | Omitted. | No Terms or Privacy Policy exists. Product decision needed before release. |
| Resend cooldown | 30 s | Decided by Ismar, 8 December 2026. |
| Onboarding across devices | Account-level | Decided by Ismar, 8 December 2026. Stored in Supabase user metadata (user-writable, harmless: it only skips explanations and grants nothing). A `profiles` column would need a migration and a validated write path; not needed for this flag. |

## Visual deviations

Compared at 390×844 points and 2× with the exports, with iPhone 14 safe areas emulated:
`docs/testing/auth-onboarding/compare-ENT-*.png` (nine screens), plus error states
`web-ENT-02-sign-in-error.png`, `web-ENT-03-register-short-password.png`,
`web-ENT-16-verify-wrong-code.png`. These are **web renders, not device evidence**.

| # | Deviation | Reason | Needs decision? |
| --- | --- | --- | --- |
| 1 | ENT-03 has no consent line. | No Terms or Privacy Policy exists. | Product. |
| 2 | ENT-06 has no back button or step progress; ENT-11 has no "Trailkeeper · Walker" chip; the intro has two page dots. | Milestone scope. | No; returns with M3 and later steps. |
| 3 | Error, success and loading states are not designed; they use the text field helper pattern (`rival-soft` errors, green success) above the primary action. | Page 05 lists them as not designed (L4). | Design: draw the states. |
| 4 | Disabled buttons use 45% opacity; the running resend countdown keeps full gold as drawn, with a disabled accessibility state. | Not designed (L4). | Design: confirm. |
| 5 | Wordmark uses Pixelify Sans SemiBold (frame: 700). | Only the 600 face is bundled. | No. |
| 6 | SF/Material symbols replace the Lucide stand-ins (back chevron, footprints, shield-check, settings, shield, badge-check, key-round, send, eye-off). | L3. | Icon review. |
| 7 | Verify email and New password: the link row sits 10 pt closer to the button than its 44 pt touch target would place it; ENT-11's button sits 8 pt lower than drawn. | Keeps 44 pt targets while every screen fits the reference iPhones without scrolling. | No. |
| 8 | The intro pages change with Next (push) and swipe-back, not a horizontal pager. | Not specified. | Design: confirm. |
| 9 | The switch between groups (entry → onboarding → app) is the router's redirect, not a designed transition. | Not designed; behaviour on iOS to be checked in the review. | Check on device. |

## Limitations from the UI foundation

| Foundation item | Result |
| --- | --- |
| L4 error, disabled and pressed states | Built with the closest canonical pattern and reported; design task still open. |
| L5 Google label font | Resolved: Roboto Medium for the Google label only. |
| L9 launch screen | Restyled; a designed launch screen is still missing. |
| L12 font-blocking root | Resolved. |

## Remaining limitations

| # | Limitation | What to do |
| --- | --- | --- |
| A1 | Approved on one iPhone (iOS version not recorded). Not individually reported: second-device onboarding, VoiceOver, largest text size, Google sign-in (AUTH-05, AUTH-07, device-only); Android not tested. | Cover in the integrated device pass (plan step 10) and record in the device evidence record. |
| A2 | Resend limits per hour and code invalidation stay open (D17). The hosted project allows 30 emails per hour (`rate_limit_email_sent`). | Record a decision when needed. |
| A3 | Consent line and Terms/Privacy documents. | Product decision before any public release. |
| A4 | Onboarding progress in user metadata is writable by the player's own session (by design for this flag). If onboarding ever gates rewards, move it to a validated server path. | Revisit if its meaning changes. |
| A5 | Hosted auth settings are changed through the Supabase Management API, not from `config.toml` (pushing the whole file would overwrite the hosted SMTP and redirect settings). | Keep both in step by hand; values listed above. |

## Tests and checks

Unit (`src/authOnboarding.test.ts`): 8-character rule and helper, 30 s cooldown and
countdown, server wait, countdown format, rate-limit wording, where entry opens,
onboarding resume, account-level progress that never records a permission result,
offline progress that must reach the account, M2 steps, three L12 ordering cases.

Browser (`ui/entry.spec.ts`, real local Supabase and mail):

- AUTH-08: returning player opens the Map with no entry, onboarding or location request.
- AUTH-09: 7 characters refused on registration and reset (client and server
  `weak_password`, no email, no change); 8 proceed. New: an account whose 6-character
  password predates the minimum still signs in.
- AUTH-10: countdown 0:30 and 0:15 under a fake clock; the server itself refuses an
  early resend (429); after 30 s a second email is sent; a server 429 shows its own wait
  and the kept-walks message; the newest code verifies.
- AUTH-11: onboarding before any tab; resume after reload; Allow makes exactly one
  permission probe; the account metadata holds only `{version, location: "done", intro:
  "done"}`; a second browser context (another device) signs in straight to the Map;
  onboarding started on one device resumes on another at the intro; Not now with GPS
  forbidden.
- Entry layout, on iPhone 14 (390×844, 47/34), iPhone 15 (393×852, 59/34) and iPhone 16
  Pro (402×874, 62/34) with emulated safe areas: Welcome, Sign in, Forgot password, New
  password, Registration, Verify email, Location, both intro pages fit and are locked
  (no scrolling); at 320×480 the same screen scrolls and its action stays reachable.

Changed existing browser cases (selectors only, same assertions): fields are found
among visible elements (the web stack keeps earlier screens mounted but hidden), and a
few steps wait for the next screen's heading before typing (web transition timing).

Contract: AUTH rules updated and AUTH-11 extended to a second device
(`docs/specifications/changes/0021-auth-onboarding.json`, baseline updated). AUTH stays
planned.

Results on 8 December 2026 (local Supabase restarted with `minimum_password_length = 8`
and `max_frequency = "30s"`): `npm run typecheck`, `npm run lint`, `npm run test:unit`
(188 passing), `npm run build:web`, all 33 Playwright UI specs, and from the repository
root `check_docs.py`, `specifications.py`, `check_baseline.py --base-ref origin/dev`,
`test_baseline.py`, `check_contract.py`, `check_runtime_compat.py`.
`npm run test:acceptance`: 92 passing, 91 TODO, 13 failing; the failures are the backend cases that need the Edge runtime
(GEO-01, API-01..06, SYNC-01/02/03/05, RECONCILE-01, real Edge HTTP) fail locally as on
dev because the local stack runs without it. CI serves the function.

Hosted checks (8 December 2026): `password_min_length` 8, `smtp_max_frequency` 30,
`mailer_otp_length` 6 read back from the Management API; a 7-character sign-up is
refused with `weak_password`; an existing account signs in.

## Testing on an iPhone

No new native module since round 1 (`@expo-google-fonts/roboto` is a font), so Expo Go
for SDK 58 works. From `prototype/map`: `npm ci`, `npm run start:iphone`, open the QR code
in Expo Go. Note the iOS version.

1. **Transitions.** From Welcome tap Sign in with email: Sign in slides in from the right.
   Swipe from the left edge: back to Welcome, following your finger. Same for Create
   account, Forgot password?, and from Verify email back to Registration. "Already a
   traveler? Sign in" swaps screens without growing the stack.
2. **Fixed screens.** On every entry and onboarding screen, dragging up or down does
   nothing (no bounce). Tap a field: the keyboard appears and the screen can now scroll to
   the button. Largest text size: screens scroll instead of cutting off.
3. **Registration and 30 s resend.** New email you can read, 7 characters refused, 8 or
   more proceed. Verify shows "Resend code in 0:30" counting down; resend after 0:00
   sends a second email; verify with the newest code.
4. **Onboarding.** Location appears after Verify (check how the switch animates). Allow shows the iOS prompt; then
   Lift the fog. Next slides to Your world awaits; swipe back returns to Lift the fog.
   Kill and reopen mid-way: it resumes. Enter the world opens the Map.
5. **Another device.** Sign in to the same account on a second phone or after deleting
   and reinstalling Expo Go: the Map opens directly, no onboarding. Location is asked
   only when you start an adventure there.
6. **Sign out and in.** Sign out: Sign in appears (Back goes to Welcome). Wrong password
   shows the error; the right one opens the Map with no onboarding.
7. **Recovery.** Forgot password?, Send reset code, code plus a new password; "Password
   updated…" on Sign in.
8. **Google.** Cancel shows the message on the screen you started from; finishing signs in.
9. Record device, iOS version, pass or fail per step and screenshots below.

Later change (8 December 2026, World Map step, decided by Ismar): the ENT-06 location detail
now reads "Only while it records with the app open. Never to browse." (later reworded, D21: see [M3](m3-activity-modes.md)) and the ENT-11 safety
line "Stay aware. Routes aren't checked for safety or access.", because onboarding now
carries the location explanation that ACCESS-03 used to require on the Map (change record
0022, [World Map and adventure](m2-world-map-adventure.md)).

## Device evidence

| Date | Device and build | What was checked | Result | Reviewer |
| --- | --- | --- | --- | --- |
| 8 December 2026 | Ismar's iPhone (iOS version not recorded), Expo Go SDK 58 via Expo tunnel, hosted development backend | Round 1: visual quality of the authentication screens | Passed: visual quality approved | Ismar |
| 8 December 2026 | Ismar's iPhone (iOS version not recorded), Expo Go SDK 58 via Expo tunnel, hosted development backend | Round 2: native transitions and swipe-back, fixed screens, 30 s resend, account-level onboarding, the updated sign-in and onboarding flow | Passed: "everything works great", approved | Ismar |

Not reported individually in either round: the iOS version, VoiceOver, the largest
text size, the second-device check (AUTH-11) and Google sign-in (AUTH-05, AUTH-07), and
Android, which was not tested. This approval is device evidence for the authentication
and onboarding UI only; it does not complete the AUTH feature or any device-level
scenario in [the device evidence record](testing/m1-device-evidence.md).
