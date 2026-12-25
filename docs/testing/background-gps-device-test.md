# Background GPS device test (D19, beta build)

Evidence for BACKGROUND-01..03 and the LIFE permission fixes. Run on the TestFlight "Wayborn Beta"
build that contains the D19 native configuration (an older beta build does not record in the
background). Record results in the evidence table at the end; a row stays "Not yet reported" until a
person has run it.

Before you start: update Wayborn Beta from TestFlight, open it once, sign in, keep Location set to
"While Using" (do not choose Always). Charge above 50 % and note the level.

| # | Steps | Expected |
| --- | --- | --- |
| 1 | Start adventure, accept the location prompt, walk 2 minutes. | Recording; distance and trail grow; iOS shows the blue location indicator after you leave the app. |
| 2 | Pause, wait 10 s, Resume. | No location prompt appears. Recording continues on a new segment after the first fix. |
| 3 | Resume recording, press the side button to lock for 10 minutes while walking. | After unlock the distance and trail include the locked time; no gap bridged; no duplicate segment. |
| 4 | Open another app (Maps, Messages) for 5 minutes while walking. | Wayborn still records; the blue indicator stays visible. |
| 5 | Go under cover or into a dense street for 1 minute, then back out. | Signal lost then recovery (D18); the gap earns no distance. |
| 6 | While recording, swipe Wayborn away (force quit), wait 30 s, reopen. | The indicator is gone while closed. The adventure is offered for recovery as interrupted; the closed interval is not connected. |
| 7 | While recording, open Settings, set Location for Wayborn to Never, return. | Recording ends visibly at the last accepted point with the location-off notice; no silent retry. |
| 8 | Set Location back to While Using, start a new adventure. | Starts normally. After Finish, no indicator remains and nothing is recorded while browsing. |
| 9 | Finish an adventure and let it sync. | Places are confirmed by the server; the adventure appears in the activity list. |
| 10 | Note battery level at start and end of a 30 minute walk. | Record the drop for the battery measurement. |
| 11 | Lock the phone, walk, go underground or into a large building for 2 minutes, come out and walk 5 more minutes. Only then unlock. | The 5 minutes after coming out are recorded. Before 25 December 2026 recording could stay off until the unlock. |

## Evidence

| Build | Device | iOS version | Tester | Reviewer | Date |
| --- | --- | --- | --- | --- | --- |
| Not yet reported | Not yet reported | Not yet reported | Not yet reported | Not yet reported | Not yet reported |

| Row | Result |
| --- | --- |
| 1 | Not yet reported |
| 2 | Not yet reported |
| 3 (BACKGROUND-01) | Not yet reported |
| 4 | Not yet reported |
| 5 | Not yet reported |
| 6 (BACKGROUND-03) | Not yet reported |
| 7 (BACKGROUND-02) | Not yet reported |
| 8 | Not yet reported |
| 9 | Not yet reported |
| 10 battery | Not yet reported |
| 11 (dropout while locked) | Not yet reported |
