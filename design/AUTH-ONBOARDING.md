# Authentication and onboarding (native direction)

Page **05 Authentication & Onboarding** in `wayborn.pen` (page 17 before the 7 Dec 2026 consolidation). Twelve screens; 2x exports in
`exports/auth-onboarding/`. Follows `DESIGN_GUIDELINES.md` (Native experience. Pixelated world.).
No tab bar appears anywhere in this flow. Nothing was tested on a device.

| ID | Screen | Node |
| --- | --- | --- |
| ENT-01 | Welcome | Be2Ru |
| ENT-02 | Sign in | uQLzt |
| ENT-03 | Registration | QElap |
| ENT-16 | Verify email (conditional) | zxa3n |
| ENT-17 | Password recovery (step 1: send reset code) | PHK0P |
| ENT-18 | Choose a new password (step 2: code plus new password; title "New password") | agfs5 |
| ENT-04 | Choose username | r8fUk |
| ENT-05 | Choose specialization | Ac1v2 |
| ENT-06 | Location permissions | Y83ppM |
| ENT-07 | Intro 1 of 3 · Lift the fog | yCQ3g |
| ENT-10 | Intro 2 of 3 · Close the loop | Bg4nu |
| ENT-11 | Intro 3 of 3 · Enter the world | fRaRs |

IDs ENT-01 to ENT-07 are stable and keep their old numbers and meaning, except that the old ENT-02/03
"wireframe" titles were already replaced by Sign in and Registration in the previous pass. ENT-10 and
ENT-11 reuse draft IDs for the new intro pages (old drafts were "Discover. Enclose. Claim." and
"Your first steps"); ENT-16 and ENT-17 are new. The superseded Entry & Onboarding page is archived as the art source in `archive/wayborn-explorations.pen`, page 07.

## What the repository supports
Dev (`4561766`) implements Supabase Auth with email/password and Google (browser OAuth with PKCE, automatic
linking by verified email, AUTH-05 to AUTH-07). Sign-up verification and password recovery use a
6-digit emailed code, valid for 1 hour. Recovery has two steps: email, then code plus new password.
Authentication is mandatory (decision of 7 Dec 2026). Rules reflected here:
- Identity derives from authentication; a single profile is created (AUTH-01).
- Invalid credentials or an expired session give a useful error and preserve pending work (AUTH-02).
- Recovery regains only the player's own account (AUTH-03).
- There is no guest browsing: account entry comes before the map (AUTH-04). A returning player with a valid
  session skips it, and new players complete onboarding. The NAV browse-first rule on dev is superseded (`DEV-SPEC-CHANGES.md` §1).
- Permission alone is not a valid fix; location is requested through the start flow; denial still opens the signed-in map without recording (LIFE-01).
- Specialization (Walker, Runner, Cyclist) is free to change, preselects the default activity only, defaults to Walker if skipped (SPECIALIZATION).
- Passwords need at least 8 characters. Verification and reset codes can be resent after a visible cooldown with
  server rate limiting; the exact cooldown is to define. Usernames are unique, changeable and moderated in-game
  display names; character rules and moderation policy are to define (confirmed decisions, 7 Dec 2026).
- Access: foreground location use and privacy are explained (ACCESS-01).

## Google branding
The button uses Google's pre-approved assets from developers.google.com/identity/branding-guidelines:
light theme (fill #FFFFFF, 1px stroke #747775, text #1F1F1F), the official multicolor G (cropped from the
iOS pill asset at `assets/onboarding/google-g.png`), pill shape, the approved texts "Continue with Google",
"Sign in with Google", "Sign up with Google", and equal prominence with the email option. Google Sans is not
installable in Pencil, so Roboto stands in for the label; use Google's own button or SDK in implementation.
D28 and the 21 December 2026 entry approval add Continue with Apple above Google on Welcome, Sign in and Create account (A01–A03). The existing exports predate this change. On supported iOS devices use the native white button at the shared button height, with the same gap as the other actions. The additional row shifts lower actions down. Preserve scrolling and all email and Google actions. See the [device checklist](../docs/testing/apple-login.md).

## Flow
Welcome (Google, email, Create account) > Sign in or Registration > Verify email with the 6-digit code
(ENT-16, after email registration) > Username > Specialization > Location > Intro 1-3 > Map.
Recovery: Sign in > Forgot password (ENT-17, send reset code) > Choose a new password (ENT-18, code plus
new password) > Sign in.
Existing players skip completed steps: a returning signed-in player with a username, specialization and
a recorded location choice goes straight to the Map; partial setup resumes at the first missing step.
Intro pages can be skipped; Location can be postponed ("Not now", which opens the signed-in map without location).

## Not designed yet
Error and loading states (wrong credentials, offline, rate limit, username taken or invalid, wrong or
expired code), resend-code behaviour (not on dev), permission-denied and limited-location
states, notification permission, account-exists and Google-cancelled states. Motion and haptics follow
the guidelines but were not prototyped.
