# Beta distribution (EAS Build, EAS Update, TestFlight)

Wayborn Beta is a standalone app: it needs no Expo Go and no development server. It is a
distribution mechanism only; it does not change gameplay, rules or the backend.

## Environments

| | development | beta | production (future) |
| --- | --- | --- | --- |
| `APP_VARIANT` | unset | `beta` | `production` |
| Name / bundle ID / URL scheme | Wayborn · Field Demo / `app.wayborn.fielddemo` / `wayborn-field-demo` | Wayborn Beta / `app.wayborn.beta` / `wayborn-beta` | Wayborn / `app.wayborn` / `wayborn` |
| EAS build profiles | `development` | `beta` (iOS, TestFlight), `beta-android` (internal APK) | `production` |
| Update channel | none (dev client) | `beta` | `production` |
| Expo variable environment | n/a | `preview` | `production` |
| Backend | hosted dev | hosted dev | not configured on purpose |

The app is defined in `prototype/map/app.config.ts` (on top of `app.json`) and
`prototype/map/eas.json`. Production deliberately has no backend values: they must be added to the
Expo `production` environment when a production backend exists, so beta can never talk to it.

## How a push to `dev` reaches testers

1. The `Baseline checks` workflow passes on a push to `dev`.
2. Its `beta-distribution` job runs `scripts/beta_distribute.py` (skipped with a notice while the
   `EXPO_TOKEN` secret is missing, and for pushes that only touch docs, design, backend, CI, scripts
   or tests; see `scripts/beta_paths.py`). A manual run of the workflow on `dev` always distributes.
3. For each platform the script computes the native fingerprint of the commit and looks for a beta
   build with that fingerprint, finished or still being built.
4. If one exists it publishes an OTA update to the `beta` channel (seconds, no build cost). Otherwise it
   starts one native build, and iOS is submitted to TestFlight (App Store Connect app 6844953743) when
   the build finishes. A build already underway is never started twice, and the job queue runs one
   distribution at a time.
   Runs of merges close together can finish in any order, and testers get the update published last. So
   nothing is published when they already have a newer commit with the same fingerprint, from an update
   or a build; the job then ends with a notice. A revert is a newer commit and is published.
5. Only iOS is distributed automatically. Android beta builds (`beta-android`, internal APK) are
   disabled for now; run `eas build -p android --profile beta-android` by hand or re-add Android to
   `PLATFORMS` in `scripts/beta_distribute.py` when needed.

Expo Workflows (`eas workflow:run` with the `fingerprint` job) was tried first. Its jobs never
started in this project (a bare fingerprint job stayed in progress for 20 minutes with no logs), so the
orchestration is plain GitHub Actions plus EAS CLI. `.easignore` keeps upload archives small.

`runtimeVersion` uses the `fingerprint` policy, so a binary only receives updates built against the
same native runtime. A JS-only change never costs a native build; a new native module, plugin,
permission or config change produces a new fingerprint and therefore a new build.

The beta environment values (`APP_VARIANT`, `EXPO_PUBLIC_*`) live only in the `beta-base` profile of
`eas.json`; builds and the script's updates both use them. The Supabase URL and publishable key are
public client values (as in the existing `development` profile). Never put a secret key, Google client
secret or signing key in these files.

## Authentication, deep links, location

- The corrected iOS location purpose string (D21: shows you on the map while open, records the route only during
  adventures you start) ships with the M6 native build; it is in `app.json`. Any further purpose-string or plugin change
  changes the native fingerprint and needs a new build.

- Google sign-in uses Supabase PKCE. The app opens the system browser and returns to
  `wayborn-beta://auth/callback`; the Google client secret stays in Supabase.
- Location uses while-using access only. An active adventure keeps recording with the screen locked
  or another app open (D19): an iOS location task with the status-bar indicator, an Android foreground
  service notification. Android `ACCESS_BACKGROUND_LOCATION` stays blocked. Changing the location
  plugin options changes the native fingerprint, so such a change ships as a new TestFlight build, not
  an OTA update.

## Manual steps (cannot be done from the repository)

Expo:
1. `eas login`, then confirm the project (`0bfd9468-…`) is under the intended account/organization.
   `app.json` has `owner: ismar_m`; move to a team organization if Hanan should also publish.
2. Create a robot/personal access token and add it as GitHub secret `EXPO_TOKEN`.
3. In the Expo dashboard, link the GitHub repository (needed for workflow checkout and status).
4. Run `eas update:configure` once if the CLI asks, and confirm the `beta` channel exists
   (`eas channel:list`). It is created with the first beta build/update.

Apple Developer / App Store Connect:
5. Enroll in the Apple Developer Program (paid) and accept current agreements.
6. Register bundle ID `app.wayborn.beta` (the first `eas build -p ios --profile beta` can do this).
7. Create the App Store Connect app record "Wayborn Beta" with that bundle ID.
8. Create an App Store Connect API key (App Manager) and upload it with `eas credentials -p ios`
   (never commit it). Put the new app's numeric Apple ID in `eas.json` as `submit.beta.ios.ascAppId`.
9. Run the first `eas build -p ios --profile beta` interactively once to create distribution
   certificate and provisioning profile, then add internal testers in TestFlight. External testers
   require Beta App Review; keep to internal testers (up to 100 App Store Connect users) for now.

Google / Supabase:
10. In the hosted Supabase project (Authentication, URL configuration) add
    `wayborn-beta://auth/callback` to the redirect URLs. The Google OAuth redirect URI stays the
    Supabase callback, so no new Google client is needed.

Android:
11. Run `eas build -p android --profile beta-android` once to generate the keystore (stored by Expo).
    Share the install page link with testers. No Play Console is needed for internal APKs.

First build (order): after steps 1 to 10, run both platform builds once locally with the commands
above (or push to `dev`). Verify on a physical iPhone and Android: install without Expo Go,
Google sign-in returns to the app, location permission prompt, then push a JS-only change and
check which launch runs the update. New beta binaries allow 500 ms for a compatible update
before using the local bundle. A slower download applies on a subsequent cold launch.
Test a cached account offline against the 3 s startup budget and verify an interrupted walk
remains recoverable. On iOS, terminate the map web content process and verify the map
returns without restarting the app. A stalled document gets one automatic retry before
the existing tile recovery flow takes over.

## Cost notes

Pushes without native changes only run the fingerprint and update jobs. Android and iOS builds happen
once per native fingerprint. Docs-only or test-only pushes still publish an update; that is cheap but
can be restricted with a `paths` filter later. Update the `beta` channel only from `dev`.
