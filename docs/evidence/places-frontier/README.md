# The summit · 24 December 2026

[Approved Frontier frames](../../../design/places/frontier/README.md) · [Approved navigation](../../../design/places/navigation/README.md) · [Implementation record and differences](../../places-implementation.md#frontier)

Each pair puts the approved frame on the left and Chromium on the right, at 390 × 844 points. Everything the server would send is fixture data. The browser draws no status bar and has its own tab bar. The frames still show the old header with a back button and no tab bar, which the navigation design replaced. This is web evidence only. There is no device evidence yet.

| Frames | Comparison | Notes |
| --- | --- | --- |
| 01 to 03 | [standings.jpg](standings.jpg) | 03: the fixture puts you second instead of third |
| 04 to 06 | [standings-states.jpg](standings-states.jpg) | |
| 07, 08, 12 | [your-place.jpg](your-place.jpg) | 12 changed: there is no minimum number of players any more |
| 09, 10 | [adventure-large-text.jpg](adventure-large-text.jpg) | 10: a browser has no text size setting, so only the layout is compared |
| 11, 13, 14 | [round.jpg](round.jpg) | |
| 15 to 17 | [round-states.jpg](round-states.jpg) | 17: without an answer the app doesn't know the round |
| 18 to 20, 36 | [loading-areas.jpg](loading-areas.jpg) | 36: the test server has three municipalities |
| 21 to 23 | [league.jpg](league.jpg) | |
| 24, 26 | [all-leagues.jpg](all-leagues.jpg) | |
| 25, 27, 28 | [guild-league.jpg](guild-league.jpg) | |
| 29 to 32 | [league-states.jpg](league-states.jpg) | |
| 33 to 35 | [season.jpg](season.jpg) | 35: the Map has no tiles and no fixture level here |
| 37 to 40 | [pages.jpg](pages.jpg) | |
| One player, nobody yet, Standings rules | [one-player.jpg](one-player.jpg) | Built only |

Reproduce from `prototype/map`, with `SUPABASE_WORKDIR` set to a disposable stack and `PLACES_SHOTS` to an output directory: `npx playwright test ui/places-frontier.spec.ts`. Set `PLACES_SIZE=375x667` for another phone.
