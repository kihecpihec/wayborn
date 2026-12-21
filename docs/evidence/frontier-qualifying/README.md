# Frontier qualifying bar · 21 December 2026

[Implementation record](../../journeys-implementation.md#frontier-qualifying-bar) · [Standings frames](../../../design/scoreboard/README.md) · [Frontier review frames](../../../design/frontier-review/README.md)

Each pair puts the approved 2× export on the left and Chromium on the right, at 390 × 844 points with the iPhone 14 safe
area. The right side shows a player who has not yet qualified (6 points, 4 cells to go), so it differs from the frame on
purpose. Names, looks and points are fixture data. This is web evidence only; there is no device evidence yet.

| Frame | Comparison | Notes |
| --- | --- | --- |
| S05 Not placed yet | [S05.jpg](S05.jpg) | Unchanged. The bar fills toward ten cells. The frame predates the frontier-review layout and draws no bar. |
| S06 Too few players | [S06.jpg](S06.jpg) | New state. Before qualifying, the waiting row keeps "4 cells to qualify" and now has the bar. The frame shows a qualified player, who still gets no bar. |
| 03 Individual | [03.jpg](03.jpg) | New state. An unplaced player's row says "4 cells to qualify" with the bar instead of "Not placed". The frame shows a placed player, who still gets no bar. |

Reproduce from `prototype/map` with `SUPABASE_WORKDIR` set to a disposable stack and `JOURNEYS_SHOTS` set to an output directory:
`npx playwright test ui/journeys-screenshots.spec.ts -g "Frontier review: Standings|Frontier F3"`.
