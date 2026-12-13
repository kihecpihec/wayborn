# Social and notifications (native direction)

Page **10 Social & Notifications** in `wayborn.pen` (page 21 before the 7 Dec 2026 consolidation). Five screens; 2x exports in
`exports/social-notifications/`. Follows `DESIGN_GUIDELINES.md` (Native experience. Pixelated world.).
Nothing was tested on a device.

| ID | Screen | Node |
| --- | --- | --- |
| SOC-13 | Notifications inbox (new ID) | YKlyx |
| SOC-02 | Territory loss details | DxlrG |
| SOC-03 | Friends | Fpsaa |
| SOC-04 | Find players and requests | T0jnb |
| SOC-14 | Public player profile (new ID) | ShsZh |

SOC-01 was already used for the native friends feed (page 06 Activity & Adventure History), so the inbox and the public profile
get new IDs instead of reusing an unrelated one. SOC-02 to SOC-04 keep their draft IDs. SOC-05 to
SOC-12 stay as state references, archived in `archive/wayborn-explorations.pen`, page 13.

## Artwork
`assets/social/loss-*.png`: the territory-loss map, rendered from the pixel map with the kept zone
(green), the taken part (red, hatched) and stepped fog beyond discovered ground. Generator:
`assets/social/loss.py`. Extra player portraits and full avatars in `assets/guilds/`.

## Rules reflected (NOTIFY, FRIENDS, FEED, TEAM, TERRITORY, PRIVACY)
- The inbox lists persisted server events with stable IDs; push is optional transport.
- Several cells taken in one adventure become one grouped territory event (NOTIFY-01). Ownership
  resets never create per-cell storms. Opening an alert during a recording keeps the recording.
- Territory loss shows only your discovered ground, with no attacker route or live position. The
  new owner is anonymous unless their visibility policy publishes a name.
- Discovery is permanent and said so; the event is not ownership truth, the map is.
- Friendship is explicit request and accept; pending requests can't see friend-only activity.
  Remove, Block and Report are separate actions; blocking revokes social access and notifications.
- Profiles show public identity and only voluntarily shared zone snapshots. Routes, discovered area,
  live location and unshared adventures never appear.
- No messaging, reactions or live location sharing.

## Review corrections
Applied 7 Dec 2026 (`SPEC-RECONCILIATION.md`): SOC-02 names the current owner of the taken part by in-game display name (Luka M., with portrait), and its primary action is "Show on map" with a "View Luka M.'s profile" link. "Plan an adventure here" is removed. SOC-13 reads "Luka M. took part of River Bend".

## Proposals (not decided; marked in the designs)
Which public stats appear (level, join year, shared
count), discoverability settings, player suggestions, request limits, inbox grouping beyond territory,
and the "Plan an adventure here" action.

## Not designed yet
Notification preferences and quiet hours, empty inbox, report and block flows and confirmations,
remove-friend confirmation, request sent, non-friend profile variant, blocked state, offline.
