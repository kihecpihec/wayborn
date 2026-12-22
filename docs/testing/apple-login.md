# AUTH-12 · Native Apple entry

D28 adds Apple on iOS. The app supplies the SHA-256 nonce digest to Apple and exchanges the identity token and original nonce with Supabase. Existing auth state handling restores the session and selects onboarding or the Map. There is no client-side email lookup or profile merge.

## Before testing

- Enable Sign in with Apple for the intended Apple App ID and regenerate its provisioning profile. Build a fresh iOS binary with the matching environment. An OTA update cannot add the module or entitlement.
- Enable Apple in the matching Supabase Auth project and allow the native bundle ID as a client ID. Development uses `app.wayborn.fielddemo`, beta uses `app.wayborn.beta`, production uses `app.wayborn`. Keep staging and production separate. See [Supabase Apple setup](https://supabase.com/docs/guides/auth/social-login/auth-apple) and [identity linking](https://supabase.com/docs/guides/auth/auth-identity-linking).
- Use a disposable test account. Never record identity tokens, authorization codes or personal addresses in evidence.

## Pending physical iPhone evidence

1. Compare Welcome, Sign in and Create account at 390 × 844 with A01–A03. Check scrolling, VoiceOver, busy state, cancellation and retry. Confirm email and Google remain reachable.
2. Cancel, then interrupt connectivity during exchange. Verify the app remains signed out, displays a recoverable notice and preserves queued walks.
3. Share the same verified email as an existing profile. Verify the same Supabase user and saved progress after sign-in and cold restart. Repeat with a new identity and verify onboarding. A different Hide My Email relay address must never trigger a guessed merge.
4. Record device, OS, build, tester, reviewer, date and result before promoting AUTH-12. Verify Apple authorization revocation during account deletion separately under DELETE-01 before release.
