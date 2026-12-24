# The market stall · 24 December 2026

[Approved Shop frames](../../../design/places/shop/README.md) · [Implementation record and differences](../../places-implementation.md#shop)

Each pair puts the approved frame on the left and Chromium on the right, at 390 × 844 points. The goods, coins and answers are fixture data. The browser draws no status bar and has its own tab bar and icons. The frames still show the old tab bar with Goals. This is web evidence only. There is no device evidence yet.

| Frames | Comparison | Notes |
| --- | --- | --- |
| 01 to 04 | [stall.jpg](stall.jpg) | |
| 05 to 08 | [rails.jpg](rails.jpg) | |
| 09, 10 | [owned.jpg](owned.jpg) | |
| 11 to 13 | [trouble.jpg](trouble.jpg) | |
| 14 to 16 | [trouble-2.jpg](trouble-2.jpg) | |
| 17 to 20 | [opening-adventure-large-text.jpg](opening-adventure-large-text.jpg) | 20: a browser has no text size setting, so only the layout is compared |
| 21 to 24 | [coins.jpg](coins.jpg) | |
| Collection out of date, a shop item from Collection, achievement gear | [not-drawn.jpg](not-drawn.jpg) | Built only |
| 25 to 27 | [Profile evidence](../places-profile/README.md) | Built with Profile |

Reproduce from `prototype/map`, with `SUPABASE_WORKDIR` set to a disposable stack and `PLACES_SHOTS` to an output directory: `npx playwright test ui/places-shop.spec.ts`. Set `PLACES_SIZE=375x667` for another phone. Buying and wearing against a real local server is in `ui/economy.spec.ts`.
