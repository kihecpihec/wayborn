# M6 design proposals (for review)

Canonical M6 frames used: SOC-01 (Friends feed, `y8l2H`), SOC-02 (`DxlrG`), SOC-03 (`Fpsaa`), SOC-04 (`T0jnb`),
SOC-13 (`YKlyx`), SOC-14 (`ShsZh`), SET-05 (`nrsE0`). Pencil MCP was not available in the build session, so exact node
values were read from `design/screen-manifest.json` and the 2x exports only. `wayborn.pen` is unchanged.

These screens are needed for M6 but have **no canonical native design** (their only designs are archived drafts, which
must not be built from). Each was built only from existing components and native patterns, so nothing is invented
visually. Please approve, change or replace each proposal in a design task; none is final.

| # | Need | What is built now | Proposal for a canonical frame |
| --- | --- | --- | --- |
| 1 | **Audience chooser** (draft ACT-10 / SOC-06) | One row at the end of a confirmed adventure's result sheet: lock icon, "Only you can see this", a secondary button "Share with friends" / "Stop sharing". Two audiences only (D25 point 3). | A native action sheet with Private (default), Friends, and a footnote "Friends see a shape, the area and your name. Never the route or where it is." Same sheet from the adventure detail (ACT-04). |
| 2 | **Report a player** (draft SOC-09/10) | A pop-up list of four reasons (harassment, inappropriate name, cheating, something else), then a confirmation line. No free-text note. | A sheet with the four reasons, an optional 500-character note and a "Report received" state. |
| 3 | **Blocked players** (draft SET-12) | Settings > Social > Blocked players: a list with an Unblock button, and an empty state. | A grouped list in the SET-xx pattern, with a swipe action for Unblock. |
| 4 | **Inbox entry point** | A bell button (with a gold unread dot) next to the Friends button in the Activity header. SOC-13 only defines the screen. | Confirm the bell in the Activity header, or place it on the Map header. |
| 5 | **Non-friend profile** (SOC-14 shows a friend) | Name, current look and relation, plus "Friends see more" and an Add friend / Accept button. | Add a frame for a non-friend and a pending-request state. |
| 6 | **Offline, loading and empty states** for every M6 screen | `Notice` surfaces (title, text, Try again). | Add one frame per state to the M6 package. |
| 7 | **Quiet-hours time picker** (SET-05 shows From/Until rows) | **(updated)** Tapping From or Until opens the system time picker: on iPhone the row expands to the native spinner and saves when closed; Android uses the system dialog; web uses the browser's time field. | Confirm the expanding-row pattern or ask for a sheet with detents. |
| 8 | **Alert permission** (no frame) | **(new)** A `Notice` at the top of Notifications: "Get alerts on this iPhone" with a Turn on alerts button (shows the iOS prompt), "Alerts are off in iPhone Settings" with Open Settings, or "Alerts are on". The prompt is never shown at launch. | A frame for each state, and a decision whether to offer the prompt at a better moment (for example after the first friend request). |
| 9 | **Shared adventure without a zone** (SOC-01 only shows a zone card) | **(new)** The card drops the snapshot and shows the mode chip, distance (rounded to 100 m), time and the number of places found; its title reads "Finished a walk". | A frame for the summary card. |

## Visual deviations from the canonical frames

- **Zone snapshot** (SOC-01): the card draws the 32 x 12 silhouette as green pixel blocks on the deep navy, not the pixel
  basemap with the blue zone. A basemap would reveal where the zone is. A shape is all a friend may see (D25 point 4).
- **Territory loss** (SOC-02): the "map" is the same block shape, red for taken and green for still yours, not the pixel map
  with polygons. **"Show on map" now frames the lost ground**: it opens the Map tab and fits the box around the lost cells
  that are inside the player's own revealed map (the button is disabled when none are revealed on this phone, so fog is
  never uncovered). Recentering on the player ends it. Place names ("River Bend") do not exist in the data, so the title
  is "Territory changed". Needs a design and product decision.
- **Areas** use the app's formatter (m2 below one hectare), so 0.9 ha reads "9,000 m2".
- **Inbox** (SOC-13): the header has the sliders button of the design (it opens Notification settings); "Mark all read" is a text link under the filters because the design has no place for it. Territory, Friends and All filters only. Guild (M7), Competitions and Goal events have no source in M6,
  so their filter, rows and settings switches are not shown. The inbox has no map thumbnail on a takeover card.
- **Profile** (SOC-14): the guild and specialization chips are omitted (guilds are M7; specialization is account-local).
  "Shared with friends" shows full cards, not thumbnails. "Which public stats appear" follows D25: non-friends see name and
  look only.
- **Notifications** (SET-05): only Territory changes and Friend requests exist. The permission notice is proposal 8.
- **Friends** (SOC-03): no guild badges (M7) and no Runner/Walker label; the menu is a centred pop-up, not anchored to the row.
- **Find players** (SOC-04): results only; incoming and sent requests are on the Friends screen. No Nearby or guild hints.
- **Territory loss** (SOC-02): no Taken / Still yours / Discovery kept stat tiles, only the legend.
- **Friends** (SOC-03): the request summary shows one name, not stacked avatars.
- **Players are drawn with the shared portrait renderer** at 44 pt in a gold ring, as the other portraits in the app.

## Screenshots

`docs/m6-screenshots/` holds one capture of each new screen (390 x 844, web build, seeded data from
`ui/m6-screenshots.spec.ts`) and `compare-*.png` side-by-sides with the 2x canonical exports for SOC-01, SOC-02,
SOC-03, SOC-04, SOC-13, SOC-14 and SET-05. They are web renders, not device evidence. The share row on the confirmed
result sheet, the iOS permission prompt, the native time picker and push banners cannot be shown in a browser (the web
build never syncs adventures, so the confirmed sheet is unreachable there); they need the new build on a phone.

## Handoff

- Contracts: `docs/m6-social.md`, D25 (accepted with amendments), `FRIENDS`/`FEED`/`NOTIFY` scenarios and change record
  `0033-m6-social.json`.
- Migration: `supabase/migrations/202612140001_social.sql` (additive; apply before the OTA update). New Edge function
  `push-worker` and the scheduler step in `supabase/operations/push-worker.sql`.
- Native build: this release adds `expo-notifications` and `@react-native-community/datetimepicker`, so it needs a new
  TestFlight build and an Apple push key on the Expo project. Push registration, delivery, deep links and the time picker
  are untested on a device until that build exists.
- Not done, by decision: a public audience; chat; place names; Android push.
