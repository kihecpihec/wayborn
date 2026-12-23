# Goals as a notice board · 23 December 2026

[Approved frames](../../../design/places/goals/README.md) · [Implementation record and differences](../../places-implementation.md#goals)

Each pair puts the approved frame on the left and Chromium on the right, at 390 × 844 points. Goals, progress and rewards are fixture data. The browser draws no status bar and has its own tab bar, 5 points higher than the frames'. This is web evidence only. There is no device evidence yet.

| Frames | Comparison | Notes |
| --- | --- | --- |
| 01 to 05 | [board.jpg](board.jpg) | 04: two goals were collected that day, so their stubs follow under the pin |
| 06 to 11 | [offline.jpg](offline.jpg) | 06: one place waits instead of three. 08: no switch, because progression never loaded. 09: a real recording of one second. |
| 12, 13, 14, 17 | [note.jpg](note.jpg) | |
| 15, 16, 18, 19 | [collected.jpg](collected.jpg) | 15, 16: Done sits lower, because the browser has no home indicator |
| 20 to 22 | [mastery.jpg](mastery.jpg) | 22: taken while the mantle's entrance plays |
| 23, 24 | [trials.jpg](trials.jpg) | |
| Journeys 15, 49, G04, G05, 16 | [recolored.jpg](recolored.jpg) | Only the colors change. The left side is the earlier navy frame. |

The small lightning mark in some images is the development build's reload indicator.

The cases also ran at 375 × 667 and 430 × 932. Short phones scroll, and nothing is cut off.

Reproduce from `prototype/map`, with `SUPABASE_WORKDIR` set to a disposable stack and `PLACES_SHOTS` to an output directory: `npx playwright test ui/places-goals.spec.ts`. Set `PLACES_SIZE=375x667` for another phone. Mastery unlocked comes from "Page 16" in `ui/journeys-screenshots.spec.ts`.
