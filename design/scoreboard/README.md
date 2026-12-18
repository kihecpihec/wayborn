# Wayborn · Scoreboard · proposed screens

[Edit in OpenPencil](Scoreboard.fig) · [Frame index](screens.json) · [Contract](../../docs/specifications/competition.md#privacy-and-presentation) · [D31](../../docs/decisions/next.md)

**Proposed, 18 December 2026. Not approved for implementation.** These 22 frames cover the SCOREBOARD surfaces that the contract marks as blocked on approved OpenPencil frames. Once the owner approves them, mark each entry in `screens.json` as `Approved` and update the SCOREBOARD readiness in [delivery.md](../../docs/specifications/delivery.md#scoreboard-readiness).

The frames follow the approved [Simplicity](../simplicity/README.md) pass: the same native components (status bar, tab bar, glass buttons, segmented control, primary and secondary buttons, recording banner), tokens, Nunito and Pixelify Sans, and existing artwork only (character, portraits, guild emblems, mountain band, onboarding map). No new art was made. Names, numbers, places and dates are examples, not seed data. Lucide icons stand in for SF Symbols and Material Symbols, as in the earlier passes.

`Scoreboard.fig` started as a copy of `Simplicity.fig`. Its content pages were removed; the native component library, icons and backdrop library pages remain as sources. Guild · Member and Guild · Discover are copies of approved frames 07 and 08 with one change.

## Frames

| Frame | Shows | Scenarios |
|---|---|---|
| [S01 Frontier · Local](review/S01.png) | Renamed Frontier under Guild, open without membership. Local, National and Guilds segments. Municipality picker, round and server time left, activity filter, pixel-avatar podium, your fixed row with the gap to the next place, one list. Each name opens the authorized profile. | 01, 07, 09, 10 |
| [S02 Frontier · National](review/S02.png) | Slovenia. List around your own place. A player you blocked keeps their place with no chevron and no profile. The blocked player sees the same row for you, without the label. | 05, 14, 27 |
| [S03 Frontier · Guilds](review/S03.png) | The existing guild race (approved frame 52) moved into the third segment, unchanged in content. | COMPETITION |
| [S04 Activity boards](review/S04.png) | Native menu on the filter: All activities (combined, default), Walk, Run, Cycle. The mode boards are kept. | rule 2 |
| [S05 Not placed yet](review/S05.png) | Fewer than ten cells: no rank, "4 more cells to place". | 14 |
| [S06 Too few players](review/S06.png) | Fewer than five published qualifiers: no rivals, podium, ranks or gap. Own points remain. | 08 |
| [S07 Hidden from standings](review/S07.png) | Local switched off: private place that only you see, with a link to Settings. | 19 |
| [S08 Offline during an adventure](review/S08.png) | Refresh failed while recording: no rival rows, no predicted rank, last confirmed points, recording banner kept. | 09, 25 |
| [S09 Updating](review/S09.png) | Board unavailable while mapping is incomplete. Never partial. | 11 |
| [S10 In review](review/S10.png) | The 24-hour review after the round: provisional places, final time. | 12 |
| [S11 Round finished](review/S11.png) | Released round: your own result only, next round start, history. | 04, 12 |
| [S12 No round yet](review/S12.png) | Before the first registered round, with the Monday start. | 23 |
| [S13 Standings agreement](review/S13.png) | One-time informed agreement sheet: what others see, the local-places warning, what is never shown, Local and National switches (on by default). No weekly prompt. | 13, 18 |
| [S14 Choose municipality](review/S14.png) | Country, search, the suggestion from your location, the full list. Browsing needs no GPS and never moves points. | 20, 22 |
| [S15 Settings](review/S15.png) | Approved Settings with one new row, Standings. | 19 |
| [S16 Settings · Standings](review/S16.png) | Separate Local and National switches, country and municipality, what turning off does. | 13, 19, 21 |
| [S17 Onboarding · Where you play](review/S17.png) | Fourth onboarding step after location permission: suggested country, then municipality. | 20 |
| [S18 Country not supported](review/S18.png) | No municipality is made up. Explore and capture as usual and browse Slovenia. | 22 |
| [S19 Country changed](review/S19.png) | A confirmed fix in another country switches the country. Maribor stays saved for Slovenia. Unreliable border fixes and offline do nothing. | 21 |
| [S20 Guild · Member](review/S20.png) | Approved frame 07, "Weekly Frontier" renamed "Frontier". | rule 2 |
| [S21 Guild · Discover](review/S21.png) | Approved frame 08, renamed, so players without a guild reach Frontier. | rule 2 |
| [S22 Adventure result · Standing](review/S22.png) | One meaningful confirmed outcome after an adventure, here "Up to 3rd in Maribor". Shown only after server confirmation, never as a guess. | 01, 10 |

Every frame is 390 × 844 pt with a 780 × 1688 export at 2×.

## Behavior notes for implementation

- The own row is pinned and announced first to screen readers: place, points and gap. Only confirmation changes it, with no motion required (SCOREBOARD-10).
- A row opens a profile only when the profile is authorized. Blocked rows in either direction have no chevron, no profile and no social actions. Focus returns to the row on back.
- Offline and failed refresh never show cached rivals or a predicted place. A stale cursor restarts from the first page.
- The municipality picker and Settings change only the boards opened by default. Points always count where the capture happens.
- Times are shown in the player's time zone. Rounds start Monday 00:00 UTC, which is 01:00 in Slovenia in winter.

## Deviations and open questions for review

1. **Onboarding step count.** S17 and S18 add a fourth step, so the approved frames 41–43 would read 1/4–3/4. Alternative: put the choice on the first Frontier visit instead.
2. **Guilds segment.** The guild race moved from the Weekly Frontier page into a segment. The League segment from D31 is left out until LEAGUES is approved; the segment control has room for it.
3. **Blocked label.** S02 shows "Blocked" under a player you blocked. The blocked player sees no label. Confirm or remove.
4. **Podium looks.** The podium uses the existing character art, so the example players look alike. In the app each player appears in their own equipped look.
5. **Settings value.** S15 shows "Shown"; with one board off it would read "Local only" or "National only".
6. **Rules sheet.** The info button opens rules on demand. Its content follows the contract and is not drawn here.

## Evidence and limits

Drawn and exported with OpenPencil 0.18.0 over MCP. `lint` reported no errors or warnings (layout and radius hints only, as in the earlier passes). The exports were reviewed visually. No device, screen reader, large text or Android check was done, and no app code changed.
