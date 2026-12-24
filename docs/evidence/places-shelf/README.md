# Pick what is on your shelf · 24 December 2026

[Approved frames 29 to 34](../../../design/places/profile/README.md#pick-what-is-on-your-shelf) · [Implementation record and differences](../../places-implementation.md) · [Change 0056](../../specifications/changes/0056-pick-your-shelf.json)

Each pair puts the approved frame on the left and Chromium on the right, at 390 × 844 points. The browser draws no status bar. This is web evidence only. There is no device evidence yet.

| Frames | Comparison | Notes |
| --- | --- | --- |
| 29, 30, 32, 33 | [shelf.jpg](shelf.jpg) | |
| 31, 34 | [camp-and-honors.jpg](camp-and-honors.jpg) | |
| Nothing earned yet, and another player's shelf | [not-drawn.jpg](not-drawn.jpg) | Built only |

Reproduce from `prototype/map`, with `SUPABASE_WORKDIR` set to a disposable stack and `PLACES_SHOTS` to an output directory: `npx playwright test ui/places-profile.spec.ts`. Set `PLACES_SIZE=375x667` for the small phone. The rules on a real local server are in `acceptance/progression.suite.ts`, "a shelf the player picks".
