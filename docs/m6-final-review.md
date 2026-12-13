# M6 final review (draft PR #51 into `dev`; nothing deployed)

Decision D25 was accepted by Ismar on 13 December 2026 with amendments; see `docs/decisions/README.md`.

## What was built

- **Sharing:** any server-confirmed adventure can be shared to Friends or kept Private (default) and revoked at any time.
  Captures share a 32 x 12 shape; other adventures share a summary (mode, minutes, distance to 100 m, places found).
- **Friends:** search by display name, requests, accept/decline/cancel/remove, block, report, profiles.
- **Inbox:** the source of truth for territory loss (one grouped event per capture), season resets, friend requests,
  accepted requests and shares.
- **Push (iOS):** `expo-notifications` registration with explicit permission, denied and granted states, badge, safe tap
  routing including cold start, token revoke on sign-out, preferences, quiet hours with the system time picker, and the
  `push-worker` Edge function (grouped, generic text, retries, dead-token drop).
- **Show on map:** frames the lost ground (only cells the server says the player has revealed).

## Evidence (local Supabase, Edge functions served, memory-capped)

| Check | Result |
| --- | --- |
| `tools/test-capped.sh acceptance` | 338 tests: 297 pass, 0 fail, 41 todo (planned scenarios) |
| `tools/test-capped.sh unit` | 274 pass, 0 fail |
| `acceptance/social.test.ts` (database) | 25 pass |
| `npx playwright test` (whole browser suite) | 62 pass, 1 skipped (the screenshot task) |
| `tsc --noEmit`, `eslint .`, `npm run build:web` | pass |
| `check_docs.py`, `specifications.py`, `check_baseline.py --base-ref origin/dev`, `test_baseline.py` | pass |
| Real Edge `push-worker` against a fake push service | 401 without the secret; one generic message to the live device, dead device dropped, row marked sent (this found and fixed an empty-body parse bug) |
| `beta_distribute.py --dry-run` | `-> build` (new native fingerprint, as approved) |

The earlier ~40 acceptance failures were the Edge runtime not being served (HTTP 503), not code: with
`npx supabase functions serve --no-verify-jwt` running the whole suite is clean.

## Not verified

- Anything on a device: the iOS permission prompt, a real Expo push token and delivery, notification banners, badge,
  cold-start deep link from a notification, the native time picker, and the share row on the confirmed result sheet
  (the browser build never syncs adventures, so that sheet is unreachable on the web).
- Expo delivery receipts are not polled (see `docs/m6-social.md`).
- Android push is not configured.

## Before hosted deployment

1. Apple push key on the Expo project (`eas credentials`), then a new TestFlight build (decide on `WAYBORN_NATIVE_NEXT`).
2. Apply `202612140001_social.sql`; deploy `push-worker` with `PUSH_WORKER_SECRET`; run `supabase/operations/push-worker.sql`.
3. Publish updates only after builds match the new fingerprint.
