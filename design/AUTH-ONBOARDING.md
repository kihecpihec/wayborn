# Authentication and onboarding (native direction)

Page **05 Authentication & Onboarding** in `wayborn.pen` (page 17 before the 7 Dec 2026 consolidation). Eleven screens; 2x exports in
`exports/auth-onboarding/`. Follows `DESIGN_GUIDELINES.md` (Native experience. Pixelated world.).
No tab bar appears anywhere in this flow. Nothing was tested on a device.

| ID | Screen | Node |
| --- | --- | --- |
| ENT-01 | Welcome | Be2Ru |
| ENT-02 | Sign in | uQLzt |
| ENT-03 | Registration | QElap |
| ENT-16 | Verify email (conditional) | zxa3n |
| ENT-17 | Password recovery | PHK0P |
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
The code has no authentication implementation. AUTH is `planned`; architecture names Supabase Auth, and
the roadmap puts auth in M1 with two-user RLS tests. Methods are not decided, so email/password,
verification and recovery are **design proposals**. Rules that are specified and reflected here:
- Identity derives from authentication; a single profile is created (AUTH-01).
- Invalid credentials or an expired session give a useful error and preserve pending work (AUTH-02).
- Recovery regains only the player's own account (AUTH-03).
- Browsing never requires an account or a permission prompt; sign in is contextual (NAV, STARTUP).
- Permission alone is not a valid fix; location is requested through the start flow and denial allows browsing (LIFE-01).
- Specialization is free to change, preselects the default activity only, defaults to Walker if skipped (SPECIALIZATION).
- Access: foreground location use and privacy are explained (ACCESS-01).

## Google branding
The button uses Google's pre-approved assets from developers.google.com/identity/branding-guidelines:
light theme (fill #FFFFFF, 1px stroke #747775, text #1F1F1F), the official multicolor G (cropped from the
iOS pill asset at `assets/onboarding/google-g.png`), pill shape, the approved texts "Continue with Google",
"Sign in with Google", "Sign up with Google", and equal prominence with the email option. Google Sans is not
installable in Pencil, so Roboto stands in for the label; use Google's own button or SDK in implementation.
No Sign in with Apple is drawn: no decision is recorded, and store requirements need checking.

## Flow
Welcome (Google, email, Create account, Explore the map first) > Sign in or Registration > Verify email
(only if the final flow verifies) > Username > Specialization > Location > Intro 1-3 > Map.
Existing players skip completed steps: a returning signed-in player with a username, specialization and
a recorded location choice goes straight to the Map; partial setup resumes at the first missing step.
Intro pages can be skipped; Location can be postponed ("Not now").

## Not designed yet
Error and loading states (wrong credentials, offline, rate limit, username taken or invalid, expired
reset link), reset-confirmation and set-new-password screens, permission-denied and limited-location
states, notification permission, account-exists and Google-cancelled states. Motion and haptics follow
the guidelines but were not prototyped.
