# UX simplification: comparison with the approved frames

Each sheet shows four screen IDs. Left is the approved export from `design/simplicity/review`,
right is the web build at 390 × 844 pt (2×) on an isolated local backend with test accounts.
Names, numbers and map ground are test data.

| IDs | Sheet |
|---|---|
| 01–04 | [sheet](01-04.jpg) |
| 05–08 | [sheet](05-08.jpg) |
| 09–12 | [sheet](09-12.jpg) |
| 13–16 | [sheet](13-16.jpg) |
| 17–20 | [sheet](17-20.jpg) |
| 21–24 | [sheet](21-24.jpg) |
| 25–28 | [sheet](25-28.jpg) |
| 29–32 | [sheet](29-32.jpg) |
| 33–36 | [sheet](33-36.jpg) |
| 37–40 | [sheet](37-40.jpg) |
| 41–44 | [sheet](41-44.jpg) |
| 45–48 | [sheet](45-48.jpg) |
| 49–52 | [sheet](49-52.jpg) |
| 53–56 | [sheet](53-56.jpg) |
| 57–60 | [sheet](57-60.jpg) |
| 61–64 | [sheet](61-64.jpg) |
| 65–68 | [sheet](65-68.jpg) |
| 69–72 | [sheet](69-72.jpg) |

71 of the 72 states are captured. **59 (large text) needs a device**, because the browser has no
text scale. **None of this is device evidence.**

## Differences that come from the browser

- There is no status bar or home indicator, so content sits about 47 pt higher than in the frames
  (27 pt in onboarding), and the tab bar is the web one.
- Interface icons are Material Symbols; the frames use Lucide as a stand-in.
- Native page sheets (26, 29, 39, 47, 48) are drawn by the app and sit about 48 pt lower.
- 40 shows the browser's location note instead of "Change in system Settings".
- 62 shows "Alerts require the iPhone app", and switches are the browser's.

## Differences in the app

| ID | Difference | Reason |
|---|---|---|
| 70, 71 | The system's own confirmation is used; iOS shows an action sheet, not the drawn card. 71 is not a full screen. | `SCREENS.md` rows 70 and 71 ask for the native pattern. |
| 03, 55, 58 | "Visit 20 places"; frame 58 says "Explore 20 places". | The frames disagree; 03 and 55 are followed. |
| 58 | "How mastery works" stays under the note while recording. | Row 58: preserve all routes. |
| 10 | The pace or speed pill stays. | Row 10. |
| 50 | Goals that were not collected are still listed. | Row 50: preserve behaviour. |
| 35 | Unread events keep their gold dot. | Existing unread state. |
| 37 | The version number stays under the list. | NAV-08. |
| 47 | An upload that already failed also shows "Saved offline" while the device has no connection. A loop still says what it did or did not take. | CAPTURE-04. |
| 06 | An adventure with a loop can read "Capture pending". | CAPTURE-06. |
| 33, 36 | Shared summaries keep the places count. | FEED-06. |
| 59 | At large text the coin reward sits below the next item. | To be checked on a device. |
| All | Pixelify Sans draws "fi" as two letters; the frames show the ligature. | The ligature reads as "A". |

## Not drawn, and unchanged or placed by judgement

- Find players, Blocked players, Specialization, Map & display, About and renaming from Settings
  have no frame and keep their layout.
- The locked backdrop (72) returns to the grid with Back.
- The item sheet keeps "Customize" for items that are not level or mastery rewards.
- Hair and Face keep their tiles. "More equipment" keeps "Recently collected".
- The territory detail opened from Inbox shows the area, not a place name.
- The Weekly Frontier gap to the guild above is read out by screen readers only.
- Profile no longer shows the places count (PROGRESS-05, contract change `0041`).

## Not tested

Device behaviour: native tab bar and sheets, safe areas, Dynamic Type, VoiceOver, Reduce Motion
on iOS and Android, haptics, GPS and background recording.
