# M7 — Guilds

The screens were replaced on 24 December 2026 by the [guild hall](places-implementation.md#guild). Rules and server did not change.

Scope: roadmap milestone 7 (`TEAM`), decision D26 (`guild-rules-v1`, accepted 13 December 2026 after the owner's consultation).
Designs: GLD-01 Discover (`hivtG`), GLD-03 Create guild (`kc4B9`), GLD-04 Guild overview (`R7dPv`), GLD-07 Guild details and
members (`Yq6ev`). GLD-12 (Competition and leaderboard) is M8 and is not built. Backend:
`supabase/migrations/202612160001_guilds.sql`. Tests: `prototype/map/acceptance/guild.suite.ts` (real local Supabase, run in
a child process with a 384 MB heap cap by `exerciseGuild.ts`) and `src/guildModel.test.ts`.

## Rules (D26)

One guild per player. Join by approved request, open guild or a friend's invitation. Leader, Officer (up to 5) and Member
permissions. 30 members. 24 hours' wait after leaving or being removed (none after a disband). A member's contribution is the
area of the cells they currently own; a guild's area is the sum over its members, so no cell is counted twice. Roster,
contributions, requests and guild ground are members-only. On the Map guild ground stays inside the viewer's own revealed map; the guild's map in the hall
shows all of it as a picture without places (change 0071).

## Contract (server)

All RPCs are `security definer`, derive the caller from `auth.uid()` and are granted to `authenticated` only. Tables have row
level security and no client grants.

| RPC | Purpose |
| --- | --- |
| `guild_state()` | Own membership, role, badge, waiting join requests (staff), the wait in ms, pending requests and invitations. |
| `guild_discover(p_query, p_sort, p_offset)` | 20 guilds: `near` (guild ground inside the viewer's revealed map first), `active` (members with an adventure in 7 days), `new`. Hides guilds whose Leader is blocked either way. |
| `guild_view(p_guild)` | Public summary for anyone; the roster with contribution only for members. |
| `guild_territory(p_after, p_limit)` | Member only. Guild ground inside the caller's revealed map, paged (cell, owner name, mine) with the guild's total area. |
| Edge function `POST /functions/v1/guild-map` | Member only. The picture for the hall: rows of letters for the wall (48 × 30) and the table (96 × 60), and `members` in the order of the letters with `name`, `you`, `areaM2` and `flag`. Never a cell, a coordinate or an account id. Reads `guild_map_ground(p_user)`, which only the service role may call. 60 a minute. |
| `guild_name_check`, `guild_create`, `guild_edit` | Create (name fixed afterwards), edit description, emblem and joining policy (Leader). |
| `guild_request`, `guild_request_cancel`, `guild_requests_view`, `guild_request_respond` | Join requests (open guilds admit at once). |
| `guild_invite`, `guild_invite_cancel`, `guild_invite_respond` | Friend invitations by Leader or Officer. |
| `guild_leave`, `guild_remove`, `guild_role_set`, `guild_transfer`, `guild_disband` | Membership and roles. |
| `guild_specialization_set` | The member's Walker/Runner/Cyclist badge (display only). |
| `guild_report` | Report a guild (stored as a report against its Leader, note starts `guild:<id> <name>`). |
| `notification_guild_set` | The Guild alerts preference (`notification_prefs_get` now also returns `guild`). |
| service role: `guild_admin_disband(p_guild)`, `guild_snapshot_take(p_guild, p_label)` | Operator disband; immutable roster snapshot for M8. |

Statuses are strings (`ok`, `forbidden`, `full`, `wait` ...); a blocked pair gets `not_found`, so a block never reveals itself.
Concurrency: every admission goes through `guild_admit`, which locks the guild row, so 30 is never exceeded and an invitation is
accepted once. Account deletion passes leadership to the longest-serving Officer or Member and disbands an emptied guild.

## Amendments (13 December 2026, before merge)

- **Blocking**: a block never changes membership. `guild_view` always works for members; across a block the roster entry has
  `blocked: true` and no `look`, `player_profile` is `not_found`, the Block/Report shortcuts are not offered, but role changes,
  removal and transfer are unchanged. A leader-blocked request is not shown to that Leader (other staff decide). Outside the guild a
  block still hides it.
- **Profile**: `player_profile` returns `guild: {id, name, emblem}` for friends and fellow members only. The Profile tab and the player
  profile show it in a `GuildChip`.
- **Map layer**: `GuildProvider` loads the revealed guild ground (`guild_territory`) and exposes `mapLayer`; `territoryOverlay` marks
  owners in the viewer's guild (`guild: true`), `mapDocument` draws the guild colour, since change 0071 as an edge around the owner's own color. Map & display has the switch (per device and account,
  default on). No server change. Territory still arrives only through `territory_view`, i.e. inside the viewer's revealed map; `guild_territory`
  is used to decide which owners are guild mates, never to draw ground.
- **Map framing (bug fixed)**: "Show on map" could be undone by the recenter logic in the same update, and `fitBounds` could land at zoom 15, below
  the zoom (16) from which the pixel world is drawn, leaving an empty map. It now keeps the framing and never goes below zoom 16.
- **Web test seam**: the web build has no durable storage (`walkDatabase.ts` returns null), so sync never ran in browser tests and no server
  territory or revealed cell ever reached the map there. That, not the renderer, was why the guild ground was missing in the earlier screenshots
  (a fixture limitation, not a product bug: phones use SQLite). `walkDatabase.ts` now uses a database provided on `globalThis.__waybornWalkDatabase`
  if there is one; `ui/sqliteBridge.ts` backs it with real SQLite in Node, so the unchanged sync worker, storage, fog and renderer run end to end.
  Nothing is injected into the map. Shipped builds never set it.

## Compatibility with installed apps (OTA)

The migration is additive. `inbox_view` returns the new kinds only for the new filters `every` and `guild`; the filters an
installed app sends (none, `territory`, `friends`) return what they always did. `notification_prefs_set` is unchanged and the new
`guild` column defaults to on. `push_claim` has the new `guild` category (generic text "You have news from your guild.", own
preference, quiet hours and blocks apply). An updated app against a server without the migration shows "Can't reach Wayborn" on the Guild
tab and keeps everything else working. Apply the migration before publishing the OTA update. No native module was added, so the
fingerprint is unchanged and the update reaches the current TestFlight build.

## Moderation procedure

Reports are rows in `public.reports` (see `docs/m6-social.md`). For a guild report the note begins `guild:<guild id>`. An operator
can end a guild with `select public.guild_admin_disband('<guild id>')` (service role): all members leave at once without a wait, nothing in
their discovery or territory changes. A player is handled as in M6.

## Not built, by decision or by design gap

Competitions and standings (M8; GLD-04's Weekly Frontier card and "#2 this week" are omitted; "Your share" stays until then), custom emblems, chat, rename,
inactivity rules, automatic succession.

## Handoff

See `docs/m7-final-review.md` for test evidence, design deviations and the open items.
