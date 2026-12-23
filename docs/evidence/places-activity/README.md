# Activity as the campfire · 23 December 2026

[Approved frames](../../../design/places/activity/README.md) · [Implementation record and differences](../../places-implementation.md#activity)

Each pair puts the approved frame on the left and Chromium on the right, at 390 × 844 points. The adventures lie in the phone's own database. Friends, news and other players are fixture data. The browser draws no status bar and has its own tab bar, 5 points higher than the frames'. This is web evidence only. There is no device evidence yet.

| Frames | Comparison | Notes |
| --- | --- | --- |
| 01 to 05 | [journal.jpg](journal.jpg) | 05: another phone's active time is not known here |
| 06 to 10 | [journal-states.jpg](journal-states.jpg) | 08: the banner replaces the notice. 10: a browser has no text size setting, so only the layout is compared. |
| 11 to 14 | [friends.jpg](friends.jpg) | |
| 15 to 18 | [people.jpg](people.jpg) | 17: on Friends instead of a screen of its own |
| 19 to 22 | [inbox.jpg](inbox.jpg) | 21: the zone is another shape |
| 23 to 26 | [camps.jpg](camps.jpg) | 23, 24: no shelf and no unicorn name yet. 25: another backdrop. |
| Journeys 29, J03 | [recolored.jpg](recolored.jpg) | Only the colors change. The left side is the earlier navy frame. |

The small lightning mark in one image is the development build's reload indicator.

The cases also ran at 375 × 667 and 430 × 932. Short phones get a lower sky and scroll. Nothing is cut off.

Reproduce from `prototype/map`, with `SUPABASE_WORKDIR` set to a disposable stack and `PLACES_SHOTS` to an output directory: `npx playwright test ui/places-activity.spec.ts`. Set `PLACES_SIZE=375x667` for another phone. Report player comes from "Page 06" in `ui/journeys-screenshots.spec.ts`.
