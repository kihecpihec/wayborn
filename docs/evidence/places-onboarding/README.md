# The road into the world · 24 December 2026

[Approved onboarding frames](../../../design/places/onboarding/README.md) · [Season start](../../../design/places/frontier/README.md) · [Shop on the Profile](../../../design/places/profile/README.md) · [Implementation record and differences](../../places-implementation.md#onboarding)

Each pair puts the approved frame on the left and Chromium on the right, at 390 × 844 points. The browser draws no status bar and has no Apple button. This is web evidence only. There is no device evidence yet.

| Frames | Comparison | Notes |
| --- | --- | --- |
| 01 to 03 | [road.jpg](road.jpg) | 01: without Apple, the gate stands 60 pt lower |
| 04 to 06 | [road-2.jpg](road-2.jpg) | |
| 07, 08, 14 | [signing-in.jpg](signing-in.jpg) | |
| 09 to 12 | [email.jpg](email.jpg) | |
| 13, 15, 16 | [other.jpg](other.jpg) | 15: the browser has no keyboard, so the page is as short as one would leave it |
| 17 to 20 | [where-you-play.jpg](where-you-play.jpg) | |
| 21 | [large-text.jpg](large-text.jpg) | A browser has no text size setting, so only the layout is compared |
| 22 and other steps at 375 × 667 | [small-phone.jpg](small-phone.jpg) | Built only |
| From one stop to the next | [walk.jpg](walk.jpg) | Built only |
| The app starting, and typing on a sign-in screen | [not-drawn.jpg](not-drawn.jpg) | Built only |
| Frontier 41, 42 | [season-start.jpg](season-start.jpg) | |
| Profile 28 | [shop-on-profile.jpg](shop-on-profile.jpg) | |

Reproduce from `prototype/map`, with `SUPABASE_WORKDIR` set to a disposable stack and `PLACES_SHOTS` to an output directory: `npx playwright test ui/places-onboarding.spec.ts`. Set `PLACES_SIZE=375x667` for the small phone. The accounts, codes and saved steps against a real local server are in `ui/entry.spec.ts`.
