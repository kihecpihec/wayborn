# Activity and adventure history (native direction)

Page **06 Activity & Adventure History** in `wayborn.pen` (page 15 before the 7 Dec 2026 consolidation). Four screens; 2x exports in
`exports/activity-history/`. Follows `DESIGN_GUIDELINES.md` (Native experience. Pixelated world.).

| ID | Screen | Node |
| --- | --- | --- |
| ACT-01 | Your adventures (journal) | Fy8DV |
| ACT-04 | Adventure details | W1DSa |
| ACT-11 | Rewards breakdown | aKhab |
| SOC-01 | Friends activity feed | y8l2H |

These replace the draft wireframes ACT-01, ACT-04 and SOC-01 now archived in `archive/wayborn-explorations.pen`, pages 09 and 13. ACT-11 is new.
Draft states ACT-02, 03, 05-10 and SOC-02-12 remain flow references and need native versions.

## Content and assets

- Route and zone previews are rendered from the existing pixel map (`assets/map-wide.png`) with a
  stepped gold route, stepped fog around the visited area, and a stepped zone. Generated PNGs live in
  `assets/activity/`. They are illustrative geometry, not real tracks or H3 cells.
- Friend portraits are heads of the approved avatar with other cosmetics (`portrait-*.png`).
- Content is realistic but synthetic: Ljubljana places, December 2026 dates, sample distances and XP.
  Amounts are illustrative; production reward values are not decided.

## Behavior

**ACT-01 Journal.** A record of memorable adventures. Large native title, segmented Journal / Friends
inside the Activity tab, section headers by recency, month summary. Cards show a private route and
fog preview, recorded mode, confirmed area, active duration, XP. Pending: "Saved on this device"
chip, dashed estimated XP and a provisional zone. History paginates with stable card IDs.

**ACT-04 Details.** Pushed from a card; tab bar hidden; swipe back. Route hero is private. Gold line is
accepted movement; pauses stay disconnected and are not counted. Active and elapsed time are labeled
separately. Territory separates what was captured then from what is held now. Audience is Private by
default; Share opens a native sheet (Private, Friends, Public) and shares only a zone snapshot.

**ACT-11 Rewards.** Total XP with a before/after level bar; coins shown separately. Discovery XP
counts a place once per account across modes; places already known earn nothing. Capture XP is based
on confirmed area; current ownership is shown but is not a reward. Goal rewards are a separate reason.
Mode is never a multiplier. Pending variant (not drawn): all values prefixed with an approximation sign,
"Estimated, syncing", excluded from totals and balance until the server confirms.

**SOC-01 Friends feed.** Only what authors chose to share, as zone snapshot, area, duration and mode.
No routes, endpoints or live location. Audience is enforced on cards and images, not only in the UI.
Unshared, blocked or removed content disappears; a cached card becomes a placeholder until refresh. No
chat or reactions.

## Not designed yet

Rejected-adventure card and detail, empty journal, loading and error states, offline, audience sheet,
pending variant of the rewards screen, filter and calendar sheet, friends empty state. Haptics and
motion follow the guidelines but were not prototyped. Nothing was tested on a device.
