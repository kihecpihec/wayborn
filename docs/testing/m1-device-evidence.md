# M1 physical-device evidence

Record what was actually observed on a phone. A browser test, a unit test or a
successful export is not device evidence. Leave a row as "Not yet reported" until the
tester reports it; never fill it in from expectations.

Device-level scenarios of implemented features are registered in
`prototype/map/acceptance/specifications.test.ts` through `requireDeviceEvidence`
(`acceptance/deviceEvidence.ts`). That adapter only checks this record: the build
table must be complete and the scenario's row must start with "Passed". It is not
an automated device test; reviewing the rows below is what makes them evidence.
Record a new build in a new section or replace the table and rows together.

## Build under test

| Field | Value |
| --- | --- |
| Build | iOS development build `8871de65` (commit `fcd055f`) |
| JavaScript | Current `dev` through Metro: `npx expo start --dev-client --tunnel` |
| Backend | Hosted Supabase development project (`prototype/map/.env`) |
| Device | iPhone 13 Pro Max (owner) |
| iOS version | iOS 26 (minor version not reported) |
| Rules version | D05 walking trial thresholds (50 m accuracy, 3 m jitter, 4 m/s speed, 15 s continuity) |
| Tester | Ismar (owner) |
| Reviewer | Ismar (owner, also the tester); no independent review |
| Date | 24 November 2026 |

## Checks

Use synthetic or sanitized routes; do not attach real tracks or exact home locations.

| Scenario | Steps | Result |
| --- | --- | --- |
| AUTH-01 | Create an account with an emailed code; close and reopen the app | Passed. Owner's report for the whole checklist: "everything works properly"; no per-check notes. |
| AUTH (keyboard) | Sign-up and sign-in fields stay visible above the keyboard | Passed. Owner's report for the whole checklist: "everything works properly"; no per-check notes. |
| AUTH (secure store) | Session survives a full app restart; sign-out returns to sign-in | Passed. Owner's report for the whole checklist: "everything works properly"; no per-check notes. |
| AUTH-02 | Wrong password message; walks stay on the device after sign-out | Passed. Owner's report for the whole checklist: "everything works properly"; no per-check notes. |
| STARTUP-01 | Reopen while signed in with poor or no network; map shows within 3 s, nothing records | Not tested. The development build loads its JavaScript from Metro, so an offline cold start cannot be tried; needs a build with the bundle embedded. |
| LIFE-01 | Fresh install, deny location at Start walk; denial message shown, map and tabs still usable, no walk listed | Passed. Owner's report for the whole checklist: "everything works properly"; no per-check notes. |
| LIFE-02 | Active walk: pause, background, return, resume; no gap distance, new segment | Passed. Owner's report for the whole checklist: "everything works properly"; no per-check notes. |
| ACCESS-01 (map only) | VoiceOver: location explanation is read; Start/Pause/Finish reachable and named | Passed. Owner's report for the whole checklist: "everything works properly"; no per-check notes. Covers only the map and walk controls in this row, not the whole scenario. |
| ACCESS-02 (map only) | Largest text size and narrow layout: map controls and walk actions still reachable | Passed. Owner's report for the whole checklist: "everything works properly"; no per-check notes. Covers only the map and walk controls in this row, not the whole scenario. |
| STORE-01 | Record a walk, force-quit, reopen; keep or discard the draft offered | Passed. Owner's report for the whole checklist: "everything works properly"; no per-check notes. |
| ISOLATION-01 | Sign out with a pending walk, sign in as a second account; the first account's walk is not shown | Passed. Owner's report for the whole checklist: "everything works properly"; no per-check notes. |
| GPS (poor signal) | Walk indoors or under cover; no distance from inaccurate fixes, signal-loss notice | Passed. Owner's report for the whole checklist: "everything works properly"; no per-check notes. |

The 24 November report was one summary for the whole checklist after PR #18
(JavaScript from Metro; the exact commit was not recorded). Nothing behaved unexpectedly. The ACCESS rows
above were narrower than ACCESS-01/02, and the tester could not say whether sign-up
or the other tabs were covered. The full-scope rows were reported on 6 December 2026, see below.

When a row is reported, also note the rules version (D05 trial thresholds), the
observed result in the tester's words, any artifact location and limitations.

## Google sign-in build (6 December 2026)

A new build was needed because Google sign-in adds the native module `expo-web-browser`.
The earlier development build `8871de65` fails to start with this code
(`Cannot find native module 'ExpoWebBrowser'`); the owner reinstalled the new build.

| Field | Value |
| --- | --- |
| Build | iOS development build `bb3ee90b` (commit `6c97519`) |
| JavaScript | Current `t3/5eaeb38a` through Metro: `npx expo start --dev-client --tunnel` |
| Backend | Hosted Supabase development project, Google provider enabled |
| Device | iPhone (owner's; model not re-reported for this run, the 24 November record names an iPhone 13 Pro Max) |
| iOS version | iOS 26 (copied from the 24 November record; not re-reported for this run, correct it if different) |
| Rules version | Not applicable (sign-in only) |
| Tester | Ismar (owner) |
| Reviewer | Ismar (owner, also the tester); no independent review |
| Date | 6 December 2026 |

| Scenario | Steps | Result |
| --- | --- | --- |
| AUTH-05 | Continue with Google, finish Google's sign-in, force-quit and reopen; the map opens under one profile and the same account is restored | Passed. Owner's report: "I checked all three" (AUTH-05, AUTH-06, AUTH-07); no per-check notes. |
| AUTH-06 | Cancel the Google sheet, then close it with the back gesture; the sign-in screen shows a message and nothing is signed in | Passed. Owner's report: "I checked all three" (AUTH-05, AUTH-06, AUTH-07); no per-check notes. |
| AUTH-07 | With a saved walk under an email/password account, sign in with a Google account that has the same verified email; the same account and walk open, and Supabase shows one user | Passed. Owner's report: "I checked all three" (AUTH-05, AUTH-06, AUTH-07); no per-check notes. |

Not tested: Android, and sign-in with a Google account that is not on the consent
screen's test-user list.

## Remaining M1 checks (6 December 2026)

The owner reported manually checking the rest of the M1 functionality after the Google
sign-in run. The build was not named in the report; the development build installed at
that time was `bb3ee90b`, so the record assumes it. Correct it if a different build was used.

| Field | Value |
| --- | --- |
| Build | iOS development build `bb3ee90b` (commit `6c97519`), assumed: the owner did not name the build |
| JavaScript | Current `t3/5eaeb38a` through Metro (assumed, as above) |
| Backend | Hosted Supabase development project |
| Device | iPhone (owner's; model not re-reported, the 24 November record names an iPhone 13 Pro Max) |
| iOS version | iOS 26 (copied from the 24 November record; not re-reported, correct it if different) |
| Rules version | D05 walking trial thresholds (50 m accuracy, 3 m jitter, 4 m/s speed, 15 s continuity) |
| Tester | Ismar (owner) |
| Reviewer | Ismar (owner, also the tester); no independent review |
| Date | 6 December 2026 |

| Scenario | Steps | Result |
| --- | --- | --- |
| ACCESS-01 | VoiceOver from a fresh install: create an account and sign in, hear the location explanation, start, pause and finish a walk | Passed. Owner's report: "I checked the remaining M1 functionality and everything works"; no per-check notes, and the owner did not list which checks were run. |
| ACCESS-02 | Largest text size: open sign-in, sign-up, Map, Activity, Guild, Goals and Profile; every essential text and action is readable and reachable | Passed. Owner's report: "I checked the remaining M1 functionality and everything works"; no per-check notes, and the owner did not list which checks were run. |

Not tested: the STARTUP-01 offline cold start. The development build loads its JavaScript
from Metro, so it cannot be tried until a build with the bundle embedded exists; its
row above stays "Not tested". STARTUP-02 needs notifications (M6) and Android was not tested.
