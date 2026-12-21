# Guild options · 21 December 2026

[Approved frames](../../../design/guild-options/README.md) · [Implementation record](../../journeys-implementation.md#guild-options--one-home-for-members-and-territory) · [Decision](../../decisions/next.md)

Each pair puts the 2× export on the left and Chromium on the right, at 390 × 844 points with the iPhone 14 safe area. Names, looks, areas and the territory silhouette are fixture data. Confirmations are the web card that stands in for the native alert. This is web evidence only; there is no device evidence yet.

| Frame | Comparison | Notes |
| --- | --- | --- |
| 01 Officer · Members | [01.jpg](01.jpg) | The join request has no specialization line (U02). |
| 02 About Heron | [02.jpg](02.jpg) | Matches. |
| 03 Report guild | [03.jpg](03.jpg) | Matches. |
| 04 Leave Heron? | [04.jpg](04.jpg) | Matches. |
| 05 Leader · Territory | [05.jpg](05.jpg) | Areas and silhouette are fixture data. |
| 06 Leader · About Heron | [06.jpg](06.jpg) | Matches. |
| 07 Edit guild | [07.jpg](07.jpg) | Matches. |
| 08 Disband Heron? | [08.jpg](08.jpg) | Matches. |
| 09 Leader · Members | [09.jpg](09.jpg) | All six members are listed; the frame draws four. |
| 10 Luka's menu | [10.jpg](10.jpg) | Matches. |
| 11 Transfer leadership? | [11.jpg](11.jpg) | Matches. |
| 12 Remove Luka? | [12.jpg](12.jpg) | Matches. |
| 13 Officer · Territory | [13.jpg](13.jpg) | Fixture areas. |
| 14 About over Territory | [14.jpg](14.jpg) | Matches. |
| 15 Leader · About over Members | [15.jpg](15.jpg) | Matches. |
| 16 Leader · Report | [16.jpg](16.jpg) | Matches. |

Reproduce from `prototype/map` with `SUPABASE_WORKDIR` set to a disposable stack and `JOURNEYS_SHOTS` set to an output directory:
`npx playwright test ui/journeys-screenshots.spec.ts -g "Guild options as an officer"`.
