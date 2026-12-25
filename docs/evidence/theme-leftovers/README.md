# Goals controls and the last pages of the older design · 25 December 2026

[Decision](../../decisions/next.md#25-december-2026--goals-controls-in-wood-and-the-last-pages-of-the-older-design) · [Implementation record](../../places-implementation.md)

Each pair puts the approved mockup on the left and Chromium on the right, at 390 × 844 points. The mockups are on the page "Theme check · for approval" in Ismar's `Places-recovered.fig`. Names, numbers and progress are fixture data. This is web evidence only. There is no device evidence yet.

| Screens | Comparison |
| --- | --- |
| Goals, Mastery, Trials, Completed goals | [goals.jpg](goals.jpg) |
| Loopkeeper, a goal, Trials opened from its pin | [goals-more.jpg](goals-more.jpg). Not drawn, they follow the same colors. |
| Unicorn, More equipment, Activity sharing, Scoreboard settings, All adventures | [leftovers.jpg](leftovers.jpg) |

## Differences from the mockups

| Screen | Difference | Reason |
| --- | --- | --- |
| Activity sharing | The privacy note breaks its line one word later | The app's own notice and text size |
| Unicorn | The line under "Reach level 5" is lighter | The app's explanation text |
| More equipment | Fewer rows, larger pieces beside the names | The test catalog is small. Lists of gear use one size, as in Collection. |
| More equipment | A server without progression titles the page Collection and its list "Equipment" | The list then holds everything, not only starter and shop gear |
| All | The browser has its own tab bar and draws no status bar | As in the other places |

Reproduce from `prototype/map`, with `SUPABASE_WORKDIR` set to a disposable stack and `PLACES_SHOTS` to an output directory: `npx playwright test ui/places-goals.spec.ts ui/places-profile.spec.ts ui/places-activity.spec.ts`.
