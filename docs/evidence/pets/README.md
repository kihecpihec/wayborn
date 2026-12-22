# Unicorn · 22 December 2026

[Approved frames](../../../design/pets/README.md) · [Implementation record](../../unicorn-capture.md) · [Decision](../../decisions/next.md#22-december-2026--the-unicorn)

Each pair puts the approved frame on the left and Chromium on the right, at 390 × 844 points. Names, levels, areas and territory are fixture data. The browser draws no status bar. This is web evidence only. There is no device evidence yet.

| Frame | Comparison | Notes |
| --- | --- | --- |
| 01 Reward | [01.jpg](01.jpg) | Adds the level's Coins to the subtitle. |
| 02 Choose a pet | [02.jpg](02.jpg) | Save waits for a change, as elsewhere in Customize. |
| 03 Profile | [03.jpg](03.jpg) | The fixture player has no guild or league. |
| 04 Unicorn | [04.jpg](04.jpg) | No Gem row until Gems exist. |
| 05 Before level 5 | [05.jpg](05.jpg) | Matches. |
| 06 Map | [06.jpg](06.jpg) | No circle on the open Map. No running round, so no countdown. |
| 07 Capture here? | [07.jpg](07.jpg) | Matches. |
| 08 Captured | [08.jpg](08.jpg) | Territory keeps the app's own outline, tint and label place. |
| 09 During a walk | [09.jpg](09.jpg) | No circle. The fixture walk has no loop to close, so its sheet is shorter. |
| 10 Taking a rival's place | [10.jpg](10.jpg) | Another street and rival place. |
| 11 None left | [11.jpg](11.jpg) | Close replaces the Gem button until Gems exist. |
| 16 Finding your spot | [16.jpg](16.jpg) | Matches. |
| 17 Already yours | [17.jpg](17.jpg) | Territory as in 08. |
| 18 Offline | [18.jpg](18.jpg) | Taken on ground already held. |
| 19 Checking | [19.jpg](19.jpg) | The platform's own spinner. |

Frames 12 to 15 belong to PET_USES and are not built.

Reproduce from `prototype/map`, with `SUPABASE_WORKDIR` set to a disposable stack that serves its functions and `PETS_SHOTS` set to an output directory: `npx playwright test ui/pets-screenshots.spec.ts`.
