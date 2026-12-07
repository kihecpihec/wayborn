# Guilds and competition (native direction)

Page **08 Guilds & Competition** in `wayborn.pen` (page 19 before the 7 Dec 2026 consolidation). Five screens; 2x exports in
`exports/guilds-competition/`. Follows `DESIGN_GUIDELINES.md` (Native experience. Pixelated world.).
Nothing was tested on a device.

| ID | Screen | Node |
| --- | --- | --- |
| GLD-04 | Guild overview (Guild tab, member) | R7dPv |
| GLD-01 | Discover guilds (Guild tab, no guild) | hivtG |
| GLD-07 | Guild details and members | Yq6ev |
| GLD-03 | Create guild | kc4B9 |
| GLD-12 | Competition and leaderboard (Weekly frontier) | CsaQs |

The IDs are the existing GLD wireframe IDs for the same purposes; the superseded drafts are archived in `archive/wayborn-explorations.pen`, page 11.
Other GLD drafts (requests, leave, territory, rules, archive, new season, empty, access changed)
remain state references.

## Artwork
`assets/guilds/`: six original 16x19 pixel shield emblems (Heron, Northgate, Mossgate, Ember Watch,
Starfall, Riverbend Rovers), matching faction banner scenes, faction territory previews rendered
from the pixel map with stepped fog and zones, and member portraits built from the approved avatar
with different cosmetics. Generators are in `assets/guilds/source/` (absolute paths, adjust before
re-running). Guild names, taglines, members and numbers are synthetic review content.

## Rules reflected (specifications TEAM, COMPETITION, TERRITORY, PRIVACY, SPECIALIZATION)
- Leader, Officer and Member are permission roles; Walker, Runner and Cyclist are a separate badge.
  Changing specialization updates the badge only and never rewrites contributions (TEAM-04).
- Team views show bounded zones only: no raw routes, endpoints or live locations (TEAM-02).
- Removed members lose team-only data (TEAM-01). Block and report are reachable from the more menu.
- Competitions use the published server UTC schedule, scoring, ties, cutoff and offline rules, and
  confirmed events only; standings finalize once (COMPETITION).
- Contributions keep the mode recorded when earned and count for the guild in the roster snapshot,
  so switching guild or specialization cannot move score (COMPETITION-02, -04).

## Proposals (not decided; marked in the designs)
Join by request vs open, invitations, guild settings and moderation tools, custom emblem painting,
emblem colours, name and description rules, the definition of member contribution (shown in ha),
discover filters, points, tie display and rewards. No rewards are shown.

## Not designed yet
Join request sent, request management, leave guild confirmation, territory and rules segments,
archived results, season reset, empty and loading states, access changed, offline.
