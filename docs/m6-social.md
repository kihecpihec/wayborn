# M6 — Friends, activity sharing and notifications

Scope: roadmap milestone 6 (`FRIENDS`, `FEED`, `NOTIFY`), decision D25. Designs: SOC-01 (Friends feed), SOC-02,
SOC-03, SOC-04, SOC-13, SOC-14, SET-05. Backend: `supabase/migrations/202612140001_social.sql`. Tests:
`prototype/map/acceptance/social.suite.ts` (real local Supabase) and `src/social*.test.ts`.

## Contract (server)

All RPCs are `security definer`, derive the caller from `auth.uid()`, and are granted to `authenticated` only.
Tables have row-level security enabled and no client grants.

| RPC | Purpose |
| --- | --- |
| `social_search(p_query)` | Prefix search by display name, 2+ characters, 20 results, rate limited. Returns name, look and relationship. |
| `players_to_add()` | At most ten players who can be added, own guild first, then the newest: name, look, level and whether they share the guild. See [change 0068](specifications/changes/0068-players-to-add.json). |
| `friend_request(p_name)` | Send a request. Crossed requests accept. Silent for blocked/declined. |
| `friend_respond(p_friendship, p_accept)` | Accept or decline an incoming request. |
| `friend_cancel(p_friendship)` / `friend_remove(p_friendship)` | Cancel an outgoing request / remove a friend. |
| `friends_view()` | Friends with their level, incoming and outgoing requests. |
| `player_block(p_name)` / `player_unblock(p_name)` / `blocks_view()` | Block management. |
| `player_report(p_name, p_reason, p_note)` | File a report. |
| `player_profile(p_name)` | Profile with look, title, backdrop, the shelf the player filled, the pet with its name, level, year and the cards shared with everyone. Friends also get the cards shared with friends, and the hour of each instead of the day. |
| `capture_audience_set(p_expedition, p_audience, p_silhouette)` | Set any own confirmed adventure to `everyone`, `friends` or `private`; the shape is kept only when it captured ground. |
| `capture_audience_get(p_expedition)` | The player's own audience for one adventure. |
| `friends_feed(p_before_at, p_before_id, p_limit)` | Friends' cards, keyset pagination (stable under new events). |
| `inbox_view(p_kind, p_before, p_limit)` / `inbox_unread()` / `inbox_read(p_ids)` | Inbox. |
| `territory_loss_detail(p_event)` | Current owner of each lost cell. |
| `notification_prefs_get()` / `notification_prefs_set(...)` | Preferences and quiet hours. |
| `push_token_register(...)` / `push_token_revoke(p_token)` | Device tokens (iOS Expo push tokens; a token belongs to one account at a time). |
| service role: `push_claim(p_limit)`, `push_complete(p_outbox, p_ok, p_error)`, `push_tokens_drop(p_tokens)`, `territory_reset(p_season, p_cells)` | Outbox, dead tokens and season reset. |

## Card privacy and time

The client withholds sharing controls until it verifies the audience. The feed and player
profile discard cards on blur, backgrounding and after five minutes. A failed refresh
cannot extend access. Pagination compares the rounded sharing time and expedition ID.

Migration `202612200002_activity_duration.sql` stores active milliseconds on the expedition.
The evaluator counts reliable spans within a segment, including stationary time. For older
checkpoints the migration sums adjacent samples in each segment within the v1 gap limit.
Historical records with no remaining samples or counter retain the elapsed-time fallback.
The card still exposes only rounded minutes.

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

Receipts: each accepted ticket is stored (`push_tickets`) and checked 15 minutes later; a device reported
`DeviceNotRegistered` is dropped, answered tickets are forgotten, unanswered ones are leased and retried, and all expire
after 24 hours. Setup and credentials: `docs/m6-push-setup.md`. Android push is not set up.

## Deployment notes

1. Apply the migration (additive; installed apps call only new RPCs).
2. Deploy the worker and schedule it (`supabase/operations/push-worker.sql`):
   `supabase secrets set PUSH_WORKER_SECRET=...` then `supabase functions deploy push-worker --no-verify-jwt`.
3. Push needs an Apple push key assigned to the Expo project (`eas credentials`; see `docs/m6-push-setup.md`), a new TestFlight build that includes
   `expo-notifications` and `@react-native-community/datetimepicker`, then OTA updates continue on that build.
   The fingerprint changes, so builds without the modules do not receive this update and keep running their current
   version; testers must install the new build to get M6 at all.
4. This native build also carries the corrected iOS location purpose string (approved; now in `app.json`).
5. Operator cleanup: delete read inbox events older than 90 days (statement in the operations file).

## Open profiles (23 December 2026)

Migration `202701020001_open_profiles.sql`, [change 0052](specifications/changes/0052-open-profiles.json). It replaces the
Friends default below with Everyone.

- `capture_shares` and `sharing_prefs` accept `everyone`. No row in `sharing_prefs` means Everyone. Rows with `chosen = false`
  move to Everyone, rows with `chosen = true` stay. No row of `capture_shares` changes.
- `friends_feed`, `friend_story` and `friends_view` treat `everyone` like `friends`. There is no feed of strangers.
- `profile_league` shows the tier unless the player chose otherwise. `social_look` carries the chosen frame.
- Deploy it before the app. An app without this change can't read `everyone` and says it couldn't check who sees an
  adventure. The new app on an older server shows the old profile and can't save Everyone.
- Rollback: set `everyone` back to `friends` in both tables, restore the two constraints and the index, and restore the
  functions from their last migrations.

## Hotfix: automatic sharing and faces (13 December 2026)

Migration `202612150001_activity_sharing.sql` (additive): table `sharing_prefs` (no row = Friends; existing users backfilled
Private with `chosen = false`), RPCs `sharing_prefs_get`, `sharing_prefs_set`, `capture_shapes_pending`, `capture_shape_attach`
and the insert trigger `expedition_auto_share` on `expeditions` (exceptions are swallowed so an expedition is never
affected). The client attaches the shape from its own cells (`src/social/ShareShapeSync.tsx`). Settings > Activity sharing
(`/profile/sharing`) uses the Specialization list pattern because no dedicated design exists (report to design).
Chips use `faceUri`/`faceSprite` (rows 5 to 17, columns 4 to 16 of the full sprite); the map sprite is `mapGrid`.
Review images: `docs/m6-screenshots/hotfix-*.png`. Not verified on a device.
