# Unicorn · 22 December 2026

[Approved frames](../../../design/pets/README.md) · [Implementation record](../../unicorn-capture.md) · [Decision](../../decisions/next.md#22-december-2026--the-unicorn)

Each pair puts the approved frame on the left and Chromium on the right, at 390 × 844 points. Names, levels, areas and territory are fixture data. The browser draws no status bar. This is web evidence only. There is no device evidence yet.

| Frame | Comparison | Notes |
| --- | --- | --- |
| 01 Reward | [01.jpg](01.jpg) | Adds the level's Coins to the subtitle. Trips replace "Free captures". |
| 02 Choose a pet | [02.jpg](02.jpg) | Save waits for a change, as elsewhere in Customize. |
| 03 Profile | [03.jpg](03.jpg) | The fixture player has no guild or league. |
| 05 Before level 5 | [05.jpg](05.jpg) | Matches. |
| T01 Send | [T01.jpg](T01.jpg) | No Gem button until Gems exist. |
| T02 On its way | [T02.jpg](T02.jpg) | A browser has no alerts to turn on, so "Keep playing" replaces the bell. The trail starts at another point. |
| T03 Map while it's away | [T03.jpg](T03.jpg) | Another part of the city. No running round, so no countdown. |
| T04 Check on it | [T04.jpg](T04.jpg) | The trail starts at another point. The player has walked on. |
| T05 During a walk | [T05.jpg](T05.jpg) | Taken seconds after sending, so the trail is still all dashes. The fixture walk has no loop to close, so its sheet is shorter. |
| T07 Back | [T07.jpg](T07.jpg) | Territory keeps the app's own outline, tint and label place. |
| T08 Someone was faster | [T08.jpg](T08.jpg) | The trip was sent from another street. |
| T09 Nothing left | [T09.jpg](T09.jpg) | Sent from another street, as the third trip of the day. |
| T10 No trips left | [T10.jpg](T10.jpg) | Other ground. No Gem button until Gems exist. |
| T11 Unicorn page | [T11.jpg](T11.jpg) | 47 km instead of 51 km together. |
| T12 It grew | [T12.jpg](T12.jpg) | Matches. |
| T13 Inbox | [T13.jpg](T13.jpg) | Three trips in the fixture inbox. |
| 16 Finding your spot | [16.jpg](16.jpg) | "Trip" in place of "capture". |
| 17 Already yours | [17.jpg](17.jpg) | Territory as in T07. |
| 18 Offline | [18.jpg](18.jpg) | Taken on ground already held. |
| 19 Checking | [19.jpg](19.jpg) | The platform's own spinner. |

T06, the notification, is drawn by the phone. Its text is checked in PET_CAPTURE-16. The trips replace frames 04 and 06 to 11.

Frames 12 to 15 belong to PET_USES and are not built.

Reproduce from `prototype/map`, with `SUPABASE_WORKDIR` set to a disposable stack that serves its functions and `PETS_SHOTS` set to an output directory: `npx playwright test ui/pets-screenshots.spec.ts`.
