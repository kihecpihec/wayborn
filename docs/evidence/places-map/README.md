# The Map in symbols · 24 December 2026

[Approved frames](../../../design/places/map/README.md) · [Implementation record and differences](../../places-implementation.md#map)

Each picture has the approved frames on top and Chromium below, at 390 × 844 points. The browser draws no status bar and has its own tab bar and icons. Most synthetic walks go straight north through empty land, so the map shows more trees than the frames. This is web evidence only. There is no device evidence yet.

| Frames | Comparison | Notes |
| --- | --- | --- |
| 01 to 04 | [before.jpg](before.jpg) | |
| 05 to 11 | [adventure.jpg](adventure.jpg) | 07 shows the new places first; the pace follows after 10 seconds |
| 12 to 18 | [problems.jpg](problems.jpg) | 12, 16 and 18 have no picture |
| 19 to 22 | [sending.jpg](sending.jpg) | 20 and 21 were sent to a real local server. 22 has no picture. |
| 23 to 26 | [waiting.jpg](waiting.jpg) | 25 has no picture |
| 27, 28 | [activity.jpg](activity.jpg) | The last two are a waiting adventure and large text |
| 29 to 31 | [unicorn.jpg](unicorn.jpg) | |

The states are walked through in `ui/map.spec.ts`, `ui/modes.spec.ts`, `ui/capture.spec.ts`, `ui/places-activity.spec.ts` and `ui/pets-screenshots.spec.ts`, run from `prototype/map` with `SUPABASE_WORKDIR` set to a disposable stack.
