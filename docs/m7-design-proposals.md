# M7 design notes and proposals

Canonical M7 frames used: GLD-01 Discover (`hivtG`), GLD-03 Create guild (`kc4B9`), GLD-04 Guild overview (`R7dPv`), GLD-07
Guild details and members (`Yq6ev`). GLD-12 is M8. Pencil MCP was not available in this session, so exact values came from the
manifest, `design/GUILDS-COMPETITION.md` and the 2x exports; `wayborn.pen` is unchanged. Screenshots and side-by-sides are in
`docs/m7-screenshots/` (web render at 390 x 844 against the real local backend; not device evidence).

These needs have **no canonical native design** (only archived drafts, which must not be built from). Each was built from existing
components and patterns. The owner approved the visual direction of the Guild screens, the roster and the profile integration (13 December 2026); the frames below still need canonical designs in a design task.

| # | Need | What is built now | Proposal for a canonical frame |
| --- | --- | --- | --- |
| 1 | **Join requests** (draft GLD-09) | In Members, a "N JOIN REQUESTS" panel for Leader and Officers: player row with Accept and Decline below it. A banner on the overview opens it. | A frame for the panel, the empty state and the banner. |
| 2 | **Invitations received** | Cards at the top of Discover: invitation text, Accept, Decline; tapping the card opens the guild. Also an inbox row. | A frame for the card and for "invitation expired". |
| 3 | **Request sent / waiting** (draft GLD-05) | A card in Discover: "Request sent to X" with Cancel; the guild's About shows Cancel request. | Frame for the state. |
| 4 | **Invite a friend** | A pushed list of friends with Invite or Withdraw. | A frame in the SOC-03 list pattern. |
| 5 | **Member menu** (promote, demote, make Leader, remove, block, report) | The shared pop-up menu of M6 on each roster row. | A native action sheet with detents. |
| 6 | **Leave, disband, remove confirmations** (draft GLD-10) | Native action sheets through the existing confirm helper. Text states the 24 hour wait and that territory stays yours. | Frames for each. |
| 7 | **Edit guild** | The Create form, name locked, saved with "Save changes". | A frame. |
| 8 | **Territory segment** (draft GLD-11) | The zone shape from the player's revealed ground, zones count, total area and "Show on map" (frames the revealed guild ground, as M6's takeover). | Frame; confirm that revealed-only is the wanted rule (D26 point 6). |
| 9 | **Waiting period** | A notice in Discover; Create guild disabled. | A frame. |
| 10 | **Offline, loading, empty, access changed** (draft GLD-18) | `Notice` surfaces (title, text, Try again); "Guild not available" when a guild is gone or hidden. | One frame per state. |
| 11 | **Guild alerts** | A "Guild news" switch under Notifications. | Add the row to SET-05. |
| 12 | **Report guild** | The four report reasons in the M6 picker. | A sheet with optional note. |
| 13 | **Guild territory on the Map** | Optional layer (Settings > Map & display > Guild territory, on by default): the viewer's guild ground in one guild blue; the viewer's own ground keeps its green fill with a blue edge. Owner tags (name, portrait), shapes and taps are unchanged. | A frame for the layer and its setting. |
| 14 | **Guild on profiles** | A guild chip (emblem, name) under the avatar on the player profile (friends and fellow members) and on the own Profile; it opens the guild. | A frame for the chip. |
| 15 | **Blocked member in the roster** | "Blocked" instead of the portrait, no profile, block or report shortcuts; management unchanged. | A frame for the row. |

## Visual deviations from the canonical frames

- **GLD-04**: the "Weekly Frontier" card and "#2 this week" are not drawn (M8, competitions). The third stat is "Your share"
  (the member's held area) instead. The guild territory card shows the revealed ground as green pixel blocks on navy (the same
  shape renderer as M6 cards), not the pixel map with blue polygons: a map would draw ground the player has not revealed.
  No upcoming-feature footer is shown; "Your share" stays until M8.
- **Territory preview**: the Territory tab still draws the zone shape (green blocks). The real pixel terrain is on the Map ("Show on map",
  guild layer on); an embedded second renderer in the tab was considered and not built (a second Leaflet instance with live tile traffic
  inside a scrolling screen, and its own fog handling) and is left to a design decision.
- **GLD-04 header**: the design has a banner scene behind the header; the app shows the emblem, name and chips on the tab's navy
  background (no new art).
- **GLD-01**: no featured large card; every guild is a row with its banner thumbnail, and "Near you" is a chip. Inline Request
  buttons are not drawn; a guild's page has the Join or Request button. No "PROPOSAL" tags (D26 settled them).
- **GLD-03**: the description is a single-line field with a counter (the shared text field is single-line). There is no "Preview"
  button; the live preview card replaces it.
- **GLD-07**: members use the shared 48 pt portrait; the contribution bar is relative to the largest member. The "Invite a friend"
  button is shown to Leader and Officers only and is not a "proposal".
- Emblem artwork is reused unchanged from `design/assets/guilds`; banner thumbnails use `banner-*.png`.
- Icons: SF Symbols stand-ins from `src/ui/icons.ts` (the "+" of Create guild is the flag icon; no plus symbol exists there).

## Handoff

Contracts, rules and operations: `docs/m7-guilds.md`, D26, and the TEAM-05..14 scenarios. Final review: `docs/m7-final-review.md`.
