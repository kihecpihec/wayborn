# Wayborn · Scoreboard · approved screens

[Edit in OpenPencil](Scoreboard.fig) · [Frame index](screens.json) · [Contract](../../docs/specifications/competition.md#privacy-and-presentation) · [D31](../../docs/decisions/next.md)

**Approved by Ismar, 18 December 2026 ([D31 revision 9](../../docs/decisions/next.md)).** These 29 frames cover the SCOREBOARD surfaces that the contract marked as blocked on approved OpenPencil frames. Every entry in `screens.json` is `Approved`. SCOREBOARD frames (S01–S22, S27, S28) are the implementation reference. League and guild-league frames (S23–S26, S29) approve the presentation only: LEAGUES still needs its frozen contract reconciled with seven ranks and eight-round seasons before any code. Approval does not activate a season, change live beta rounds or authorize a release.

The frames follow the approved [Simplicity](../simplicity/README.md) pass: the same native components (status bar, tab bar, glass buttons, segmented control, primary and secondary buttons, recording banner), tokens, Nunito and Pixelify Sans, and existing artwork only (character, portraits, guild emblems, mountain band, onboarding map). No new art was made. Names, numbers, places and dates are examples, not seed data. Lucide icons stand in for SF Symbols and Material Symbols, as in the earlier passes.

`Scoreboard.fig` started as a copy of `Simplicity.fig`. Its content pages were removed; the native component library, icons and backdrop library pages remain as sources. Guild · Member and Guild · Discover are copies of approved frames 07 and 08 with one change.

## Frames

| Frame | Shows | Scenarios |
|---|---|---|
| [S01 Frontier · Local](review/S01.png) | Renamed Frontier under Guild, open without membership. Local, National, League and Guilds segments. Municipality picker, round and server time left, activity filter, pixel-avatar podium, your fixed row with the gap to the next place, one list. Only authorized names open profiles. | 01, 07, 09, 10 |
| [S02 Frontier · National](review/S02.png) | Slovenia. List around your own place. A player you blocked keeps their place with no chevron and no profile. Neither side sees a block label. | 05, 14, 27 |
| [S03 Frontier · Guilds](review/S03.png) | Independent guild rank, live movement, gap, contribution, rules and history. Tap the league heading for S24. | COMPETITION |
| [S04 Activity boards](review/S04.png) | Native menu on the filter: All activities (combined, default), Walk, Run, Cycle. The mode boards are kept. | rule 2 |
| [S05 Not placed yet](review/S05.png) | Fewer than ten cells: no rank, "4 cells to qualify". | 14 |
| [S06 Too few players](review/S06.png) | Replaced on 24 December 2026: there is no minimum number of players. Fewer than five published qualifiers: no rivals, count, podium, ranks or gap. Own points remain. | 08 |
| [S07 Hidden from standings](review/S07.png) | Local switched off: private place that only you see, with a link to Settings. | 19 |
| [S08 Offline during an adventure](review/S08.png) | Refresh failed while recording: no rival rows, no predicted rank, last confirmed points, recording banner kept. | 09, 25 |
| [S09 Updating](review/S09.png) | Board unavailable while mapping is incomplete. Never partial. | 11 |
| [S10 In review](review/S10.png) | The 24-hour review after the round: provisional places, final time. | 12 |
| [S11 Round finished](review/S11.png) | Released round: your own result only, next round already underway, history. | 04, 12 |
| [S12 No round yet](review/S12.png) | Before the first registered round, with the Monday start. | 23 |
| [S13 Standings agreement](review/S13.png) | One-time informed agreement sheet: what others see, the local-places warning, what is never shown, Local and National switches (on by default). No weekly prompt. | 13, 18 |
| [S14 Choose municipality](review/S14.png) | Country, search, the suggestion from your location, the full list. Browsing needs no GPS and never moves points. | 20, 22 |
| [S15 Settings](review/S15.png) | Standings shows “Local only”, matching S16. | 19 |
| [S16 Settings · Standings](review/S16.png) | Separate Local and National switches, country and municipality, what turning off does. | 13, 19, 21 |
| [S17 Onboarding · Where you play](review/S17.png) | Fourth onboarding step after location permission: suggested country, then municipality. | 20 |
| [S18 Country not supported](review/S18.png) | No municipality is made up. Explore and capture as usual and browse Slovenia. | 22 |
| [S19 Country changed](review/S19.png) | A confirmed fix in another country switches the country. Maribor stays saved for Slovenia. Unreliable border fixes and offline do nothing. | 21 |
| [S20 Guild · Member](review/S20.png) | Approved frame 07, "Weekly Frontier" renamed "Frontier". | rule 2 |
| [S21 Guild · Discover](review/S21.png) | Approved frame 08, renamed, so players without a guild reach Frontier. | rule 2 |
| [S22 Adventure result · Standing](review/S22.png) | One meaningful confirmed outcome after an adventure, here "Up to 3rd in Maribor". Shown only after server confirmation, never as a guess. | 01, 10 |
| [S23 Frontier · League](review/S23.png) | Individual Silver group. Movement is provisional until review. Guild rank is independent. | LEAGUES |
| [S24 Guild ranks](review/S24.png) | Seven proposed ranks, current guild highlighted, adjacent destinations and eight rounds of progress. | COMPETITION, LEAGUES |
| [S25 Guild season result](review/S25.png) | Round eight promotes Heron from Gold to Platinum. The next season starts two ranks below Platinum at Silver. | COMPETITION |
| [S26 Guilds without membership](review/S26.png) | Find a guild or read the rules. Other Frontier sections remain accessible. | TEAM |
| [S27 Manual area](review/S27.png) | Step four after declining location access, shown after manual selection. Never prefill from a missing fix. | 20 |
| [S28 Cancelled](review/S28.png) | No final places or guessed results. Earlier seasons remain accessible. | 12 |
| [S29 Guild contribution](review/S29.png) | Twelve new territories and six renewals contribute 18 of Heron’s 80 points after guild deduplication. | COMPETITION |

Every frame is 390 × 844 pt with a 780 × 1688 export at 2×.

## Behavior notes for implementation

- The own row is pinned and announced first to screen readers: place, points and gap. Only confirmation changes it, with no motion required (SCOREBOARD-10).
- A row opens a profile only when the profile is authorized. Blocked rows in either direction have no chevron, no profile and no social actions. Focus returns to the row on back.
- Offline and failed refresh never show cached rivals or a predicted place. A stale cursor restarts from the first page.
- The municipality picker and Settings change only the boards opened by default. Points always count where the capture happens.
- Times are shown in the player's time zone. Rounds start Monday 00:00 UTC, which is 01:00 in Slovenia in winter.

## Review decisions and open work

- **Onboarding** keeps the location choice after permission. In this flow, approved steps 41–43 need progress indicators 1/4 through 3/4. The original Simplicity source remains unchanged. Continue to Map even when a country has no supported standings. Publication requires the separate agreement.
- **Settings → Standings** summarizes visibility as “Local & National”, “Local only”, “National only” or “Hidden”. It reflects confirmed choices even when a player has yet to qualify. Before agreement show “Hidden”. Enabling publication then opens S13. Changing the default area never enables publication.
- **Rank proposal** follows [D31 revision 8](../../docs/decisions/next.md). Bronze → Silver → Gold → Platinum → Diamond → Master → Legend leaves two rounds to spare for a first-season climb. Six ranks would leave three. Group size is illustrative. With four qualifiers, rounding 20% gives one up and one down. First attainment wins a tie, so 80 points needs 21 more to overtake 100. Show changes as provisional until settlement. Never infer a solo guild target from player thresholds.
- **Implementation boundaries** keep SCOREBOARD independent of league availability. S03 and S23–26 and S29 illustrate the future league experience. The frozen candidate still has ten ranks and different settlement rules. Reconcile before coding. Preserve individual mode boards, contribution, rules, rewards and history. Retain the original beta race for existing rules.
- **Art and access** use existing guild emblems and native symbols pending distinct tier art. The podium uses sample avatars. Render equipped looks at runtime. Announce placement and movement in words, keep native selection feedback and respect Reduce Motion. Rules detail, enrollment and league-specific loading, review and failure variants still need design review.

## Evidence and limits

OpenPencil MCP source and 2× exports reviewed at design size. Recommended lint produced informational hints only. These frames provide no app, physical device, screen reader, large text, Android, fairness or backend evidence.
