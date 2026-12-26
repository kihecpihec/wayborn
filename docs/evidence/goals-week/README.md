# This week apart from today · 25 December 2026

[Approved pictures](../../../design/places/goals/week/README.md) · [Implementation record and differences](../../places-implementation.md#goals) · [Rules of the turns](../../m5-economy.md#goals-that-take-turns)

Each pair has the approved picture on the left and Chromium on the right, at 390 × 844 points. Goals, progress and rewards are fixture data. The browser draws no status bar. This is web evidence only: no phone has shown the board yet.

| Pictures | Comparison | Notes |
| --- | --- | --- |
| A normal day, one finished, the week finished | [board.jpg](board.jpg) | |
| Monday without a pin, today done, the week collected | [quiet.jpg](quiet.jpg) | The browser's Monday is fixture data on another weekday, so the time left differs |
| The three other weeks | [other-goals.jpg](other-goals.jpg) | |
| Left from yesterday, offline, waiting to sync | [states.jpg](states.jpg) | One place waits instead of three |
| Collecting failed, during an adventure, large text | [states-2.jpg](states-2.jpg) | A real recording of a second. The browser has no text size setting, so the test grows the board's own text by 40 % |
| The tear | [tear.jpg](tear.jpg) | One collect, photographed while it runs |

Reproduce from `prototype/map`, with `SUPABASE_WORKDIR` set to a disposable stack and `PLACES_SHOTS` to an output directory: `npx playwright test ui/places-goals.spec.ts`. Set `PLACES_SIZE=375x667` for another phone. The board was also checked at 360 × 740 and 320 × 640: the header and the figures shrink with the phone and stay on one line, and under about 345 points a finished or torn note leaves its picture out.
