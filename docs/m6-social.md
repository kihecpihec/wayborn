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
| `capture_audience_set(p_expedition, p_audience, p_silhouette)` | Share or unshare an own capture. |
| `capture_audience_get(p_expedition)` | The player's own audience for one adventure. |
| `friends_feed(p_before_at, p_before_id, p_limit)` | Friends' cards, keyset pagination (stable under new events). |
| `inbox_view(p_kind, p_before, p_limit)` / `inbox_unread()` / `inbox_read(p_ids)` | Inbox. |
| `territory_loss_detail(p_event)` | Current owner of each lost cell. |
| `notification_prefs_get()` / `notification_prefs_set(...)` | Preferences and quiet hours. |
| `push_token_register(...)` / `push_token_revoke(p_token)` | Device tokens (inert until a native build). |
| service role: `push_claim(p_limit)`, `push_complete(...)`, `territory_reset_notice(p_season)` | Outbox and reset. |

## Report review procedure

Reports are rows in `public.reports` (status `open`). An operator reviews them in the Supabase dashboard:
`select * from public.reports where status = 'open' order by created_at`, then sets `status` to `actioned` or
`dismissed` and records `reviewed_at`. Actions on a player (renaming via `profiles.display_name = null`, which hides
their territory) are taken by hand and recorded in the decision log. There is no automatic penalty.

## Deployment notes

The migration is additive and the app calls only new RPCs, so installed apps keep working. Apply the migration before
publishing the OTA update. No Edge function changes. No new native dependency.
