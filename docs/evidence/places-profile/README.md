# Profile as the camp · 23 December 2026

[Approved frames](../../../design/places/profile/README.md) · [Implementation record and differences](../../places-implementation.md#profile)

Each pair puts the approved frame on the left and Chromium on the right, at 390 × 844 points. Progress lies in the phone's own database. Everything the server would send is fixture data. The browser draws no status bar and has its own tab bar, 5 points higher than the frames'. This is web evidence only. There is no device evidence yet.

| Frames | Comparison | Notes |
| --- | --- | --- |
| 01 to 04 | [camp.jpg](camp.jpg) | |
| 05 to 08, 25 | [camp-states.jpg](camp-states.jpg) | 08: a browser has no text size setting, so only the layout is compared. 25: other numbers. |
| 09, 10, 12 | [trail.jpg](trail.jpg) | 09: this player has no past rewards |
| 13 to 15 | [records.jpg](records.jpg) | |
| 16 to 20 | [tent.jpg](tent.jpg) | 17, 20: this player previews the Ranger coat |
| 21, 22 | [collection.jpg](collection.jpg) | |
| 23, 26, 27 | [meadow.jpg](meadow.jpg) | |
| 24 | [settings.jpg](settings.jpg) | |
| Shop 25 to 27, your camp, two visits, a trip, choosing a pet | [gear.jpg](gear.jpg) | Built only |
| Rewards and "Reach level 5" | [recolored.jpg](recolored.jpg) | Built only. Same layout as before, new colors. |
| A stranger's visit, frames in the friends list, the default for adventures | [open-profiles.jpg](open-profiles.jpg) | Built only. Taken before the title under the name was removed, also in gear.jpg. |
| Pages under Settings | [pages.jpg](pages.jpg) | Built only. Same layout as before, new colors. |

Frame 11 has no page of its own: a level's reward opens the piece, as in gear.jpg.

Reproduce from `prototype/map`, with `SUPABASE_WORKDIR` set to a disposable stack and `PLACES_SHOTS` to an output directory: `npx playwright test ui/places-profile.spec.ts`. Set `PLACES_SIZE=375x667` for another phone. Before open profiles, all ten cases also passed at 375 × 667 and 430 × 932.
