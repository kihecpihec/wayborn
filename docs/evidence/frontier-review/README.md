# Frontier, Guild and Map review · 21 December 2026

[Approved frames](../../../design/frontier-review/README.md) · [Implementation record](../../journeys-implementation.md#frontier-review--standings-leagues-guild-and-map) · [Decision](../../decisions/next.md)

Each pair puts the 2× export on the left and Chromium on the right, at 390 × 844 points. Frontier and Guild use the iPhone 14 safe area. The Map shot uses the Map journey fixture, so its terrain, level and territory differ from the frame. Its HUD, side buttons, Play, credit line and tabs land on the frame's coordinates. The credit line covers x 37.5 to 352.5 and y 717 to 728 in both. Names, looks, points, areas and the territory silhouette are fixture data. This is web evidence only; there is no device evidence yet.

| Frame | Comparison | Notes |
| --- | --- | --- |
| 01 Local | [01.jpg](01.jpg) | Matches. The leader's look is fixture data. |
| 02 National | [02.jpg](02.jpg) | Matches. |
| 03 Individual | [03.jpg](03.jpg) | Matches. Rules and Season history follow the rows. |
| 04 Guild | [04.jpg](04.jpg) | Matches. |
| 05 Members | [05.jpg](05.jpg) | The join request has no specialization line (U02). Avatars are default looks. |
| 06 Territory | [06.jpg](06.jpg) | Areas and silhouette are fixture data. |
| 08 Map | [08.jpg](08.jpg) | Fixture terrain. Play, the buttons, the credit line and the tabs match. |

Reproduce from `prototype/map` with `SUPABASE_WORKDIR` set to a disposable stack and `JOURNEYS_SHOTS` set to an output directory:
`npx playwright test ui/journeys-screenshots.spec.ts -g "Frontier review|review 05|Page 01: Map"`.
