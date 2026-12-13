# M6 push notifications: credentials and deployment setup

State checked on 13 December 2026 with `eas credentials -p ios` (logged in as `ismar_m`, not signed in to Apple, no
changes made).

## What exists

| Item | State |
| --- | --- |
| Expo account | `ismar_m`, project `@ismar_m/wayborn-field-demo` (`0bfd9468-d134-4fb5-872c-6eaf677f9b36`) |
| Apple team | `6XM5756L9R` (Ismar Mujezinovic, Individual) |
| iOS distribution certificate (profile `beta`) | valid until 13 May 2027 |
| iOS provisioning profile (profile `beta`) | active, expires 13 May 2027 (it will be regenerated for the push capability) |
| APNs push key | **One key exists on the Expo account: ID `Q88J27KH4U`, team `6XM5756L9R`, created about 7 months ago, assigned only to the project `@ismar_m/pare`. It is not assigned to Wayborn.** |

Not verifiable without an Apple login: whether `Q88J27KH4U` is still enabled for APNs at developer.apple.com, and whether
the App IDs `app.wayborn.beta`, `app.wayborn` and `app.wayborn.fielddemo` already have the Push Notifications capability.

## Manual steps (Apple Developer and Expo), in order

1. **Pick the push key.** A push key belongs to the team, not an app, so one key can serve every Wayborn app and `pare`
   too (Apple allows two keys per team).
   - Check at developer.apple.com > Certificates, IDs & Profiles > Keys that `Q88J27KH4U` is listed with
     "Apple Push Notifications service (APNs)" enabled. If it is missing or revoked, create a new APNs key there.
   - In `prototype/map` run `npx eas-cli credentials -p ios`, choose the build profile `beta`, sign in to Apple when
     asked, then Push Notifications > "Use an existing push key" > `Q88J27KH4U` (or "Add a new push key"). Repeat for
     the profile `production` before the production app ships.
2. **Capability.** The `expo-notifications` plugin adds the push entitlement. On the next interactive
   `npx eas-cli build -p ios --profile beta` EAS signs in to Apple, enables Push Notifications on the App ID and
   regenerates the provisioning profile. Say yes to the capability and profile prompts.
3. **Build.** `npx eas-cli build -p ios --profile beta` (TestFlight, `distribution: store`). The build includes the
   corrected location purpose string. Install it from TestFlight; older installed builds do not receive this update
   because the fingerprint changed.
4. **Backend (after you have reviewed the screenshots and approve deployment).** Run from the repository root:
   ```sh
   npx --yes supabase@2.122.1 db push --project-ref hltnlqwlfswepktnkcvp          # applies 202612140001_social.sql
   npx --yes supabase@2.122.1 secrets set PUSH_WORKER_SECRET=<random 32+ characters> --project-ref hltnlqwlfswepktnkcvp
   npx --yes supabase@2.122.1 functions deploy push-worker --project-ref hltnlqwlfswepktnkcvp --no-verify-jwt
   ```
   Then run `supabase/operations/push-worker.sql` once in the SQL editor with the same secret (stores it in Vault and
   schedules the worker every minute). Optional hardening: turn on "Enhanced push security" in the Expo project and add
   its token as `EXPO_ACCESS_TOKEN`.
5. **Verify on the phone.** Sign in on the TestFlight build, open Profile > Settings > Notifications > Turn on alerts,
   accept the prompt, then have a second account take a zone. Expect one "Part of your territory changed hands."
   notification within about a minute, the badge, and a tap opening the inbox event, including from a killed app.
   `select status, count(*) from public.push_outbox group by 1;` should show `sent`.

## Receipt handling

Sending only proves the push service accepted a message. `push-worker` saves each accepted ticket, asks for its receipt
15 minutes later, drops a device reported `DeviceNotRegistered`, forgets answered tickets, retries unanswered ones and
expires them after 24 hours (the service keeps receipts for that long). Receipt errors that mean a broken key
(`InvalidCredentials`) are counted in the worker's response, so an operator sees them.
