# M6 — Friends, activity sharing and notifications

Scope: roadmap milestone 6 (`FRIENDS`, `FEED`, `NOTIFY`), decision D25. Designs: SOC-01 (Friends feed), SOC-02,
SOC-03, SOC-04, SOC-13, SOC-14, SET-05. Backend: `supabase/migrations/202612140001_social.sql`. Tests:
`prototype/map/acceptance/social.test.ts` (real local Supabase) and `src/social*.test.ts`.

## Contract (server)

All RPCs are `security definer`, derive the caller from `auth.uid()`, and are granted to `authenticated` only.
Tables have row-level security enabled and no client grants.

| RPC | Purpose |
| --- | --- |
| `social_search(p_query)` | Prefix search by display name, 2+ characters, 20 results, rate limited. Returns name, look and relationship. |
| `friend_request(p_name)` | Send a request. Crossed requests accept. Silent for blocked/declined. |
| `friend_respond(p_friendship, p_accept)` | Accept or decline an incoming request. |
| `friend_cancel(p_friendship)` / `friend_remove(p_friendship)` | Cancel an outgoing request / remove a friend. |
| `friends_view()` | Friends, incoming and outgoing requests. |
| `player_block(p_name)` / `player_unblock(p_name)` / `blocks_view()` | Block management. |
| `player_report(p_name, p_reason, p_note)` | File a report. |
| `player_profile(p_name)` | Public profile; friends additionally see level, year and shared cards. |
| `capture_audience_set(p_expedition, p_audience, p_silhouette)` | Share or unshare any own confirmed adventure; the shape is kept only when it captured ground. |
| `capture_audience_get(p_expedition)` | The player's own audience for one adventure. |
| `friends_feed(p_before_at, p_before_id, p_limit)` | Friends' cards, keyset pagination (stable under new events). |
| `inbox_view(p_kind, p_before, p_limit)` / `inbox_unread()` / `inbox_read(p_ids)` | Inbox. |
| `territory_loss_detail(p_event)` | Current owner of each lost cell. |
| `notification_prefs_get()` / `notification_prefs_set(...)` | Preferences and quiet hours. |
| `push_token_register(...)` / `push_token_revoke(p_token)` | Device tokens (iOS Expo push tokens; a token belongs to one account at a time). |
| service role: `push_claim(p_limit)`, `push_complete(p_outbox, p_ok, p_error)`, `push_tokens_drop(p_tokens)`, `territory_reset(p_season, p_cells)` | Outbox, dead tokens and season reset. |

## Report review procedure

Reports are rows in `public.reports` (status `open`). An operator reviews them in the Supabase dashboard:
`select * from public.reports where status = 'open' order by created_at`, then sets `status` to `actioned` or
`dismissed` and records `reviewed_at`. Actions on a player (renaming via `profiles.display_name = null`, which hides
their territory) are taken by hand and recorded in the decision log. There is no automatic penalty.

## Push delivery

`push_claim` applies preferences, blocks, quiet hours and the token's current owner, leases rows for 5 minutes and
returns one group per player and category (`tokens`, `title`, `body`, `badge`, `link` = in-app path). The Edge function
`supabase/functions/push-worker` sends the groups to the Expo push service and reports back through `push_complete`
and `push_tokens_drop`; the shared logic is `prototype/map/src/social/pushDelivery.ts` (tested against the real
database with a fake push service). The app opens `link` only when it is `/inbox` or `/inbox/<uuid>`
(`src/social/pushRoute.ts`). Quiet hours hold a notification until the window ends; they never drop it.

Known limits: Expo delivery receipts (a second look at tickets later) are not polled, so a token that only fails at
the platform is dropped the next time the service reports it in a ticket. Android push is not set up.

## Deployment notes

1. Apply the migration (additive; installed apps call only new RPCs).
2. Deploy the worker and schedule it (`supabase/operations/push-worker.sql`):
   `supabase secrets set PUSH_WORKER_SECRET=...` then `supabase functions deploy push-worker --no-verify-jwt`.
3. Push needs an Apple push key on the Expo project (`eas credentials`), a new TestFlight build that includes
   `expo-notifications` and `@react-native-community/datetimepicker`, then OTA updates continue on that build.
   The fingerprint changes, so builds without the modules do not receive this update and keep running their current
   version; testers must install the new build to get M6 at all.
4. Since this build is native anyway, decide whether it also carries the corrected iOS location purpose string that
   `app.config.ts` holds back (`WAYBORN_NATIVE_NEXT=1`, see `docs/beta-distribution.md`). The build and every later
   update must use the same setting, or the fingerprints differ and updates stop matching the build.
5. Operator cleanup: delete read inbox events older than 90 days (statement in the operations file).
