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
2. Its `beta-distribution` job starts `.eas/workflows/beta-distribution.yml` on Expo (skipped with a
   notice while the `EXPO_TOKEN` secret does not exist).
3. The workflow computes the native fingerprint of the commit for each platform.
4. If a beta build with that fingerprint exists, it publishes an OTA update to the `beta` channel
   (seconds, no build cost). Otherwise it builds once and, for iOS, submits to TestFlight.
5. Android builds are internal APKs, installed from the Expo build page link.

`runtimeVersion` uses the `fingerprint` policy, so a binary only receives updates built against the
same native runtime. A JS-only change never costs a native build; a new native module, plugin,
permission or config change produces a new fingerprint and therefore a new build. Adding
`expo-updates` itself changes the fingerprint, so the first beta needs one build per platform.

`EXPO_PUBLIC_*` and `APP_VARIANT` values are repeated in the workflow because inline values must
match between build profile, fingerprint and update jobs; `src/appConfig.test.ts` fails if they drift.
The Supabase URL and publishable key are public client values (as in the existing `development`
profile). Never put a secret key, Google client secret or signing key in these files.

## Authentication, deep links, location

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
confirm the app picks up the update after a second launch.

## Cost notes

Pushes without native changes only run the fingerprint and update jobs. Android and iOS builds happen
once per native fingerprint. Docs-only or test-only pushes still publish an update; that is cheap but
can be restricted with a `paths` filter later. Update the `beta` channel only from `dev`.
