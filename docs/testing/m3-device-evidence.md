# M3 device evidence: Walk, Run, Cycle and specialization

The numbered rows have not been reported as run on a phone. A row stays "Not yet reported" until a person has run it on a
build that contains this milestone (JavaScript only: an over-the-air update of the D19 beta build is
enough). Record device, OS, build, rules versions (`h3-walk-segments-v1`, `h3-run-segments-v1`,
`h3-cycle-segments-v1`), date and a sanitized result. Pair with the
[background GPS test](background-gps-device-test.md), which covers screen lock for any mode.

| # | Scenario | Steps | Expected |
| --- | --- | --- | --- |
| 1 | MODE-03 | New account or Walker. Start adventure, choose Cycle, Begin. | HUD chip and banner say Cycle; Settings, Specialization still says Walker. |
| 2 | MODE-05 | Start a Run, Pause, open Activity and back, Resume. | Still Run everywhere. No mode choice is offered until Finish. |
| 3 | SPECIALIZATION-01 | Choose Runner in Settings on phone A. Sign in on phone B (or reinstall). | Runner is the saved choice; XP, level and history are unchanged. |
| 4 | SPECIALIZATION-02 | Record a Run, change the specialization to Cyclist while it is paused, Finish, Start. | The finished adventure stays Run; the chooser defaults to Cycle. |
| 5 | MODE-04 | Record a Run offline, force-quit, reopen, reconnect. | Syncs once as Run; the card stays "Run". |
| 6 | MODE-01 | Walk briskly, then run, in one open area; repeat as Run and Walk. | Walk rejects bursts above 14 km/h as jumps; Run counts them. Compare distance with a known route. |
| 7 | CYCLING-01 | Ride a known route at 15 to 35 km/h with stops. | Cycle counts the whole ride; stops are not counted as distance; a vehicle trip above 54 km/h is rejected, not credited. |
| 8 | CYCLING-02 / BACKGROUND-01 | Ride 20 minutes with the screen locked, pause, resume, finish. | Mode stays Cycle; track has no bridged gaps; battery drop recorded. |
| 9 | Stats | Compare the in-app pace and speed with a watch or another app. | Within normal GPS error. |
| 10 | Rejection | A Run recorded in a car or a Cycle recorded on a plane or train. | Rejected movement earns no distance or places; it is never reclassified to another mode. |
| 11 | D10 | Two-hour Walk, Run and Cycle with the screen locked, matched with an idle phone. | Battery at most 10 points above idle; no steady memory growth. |
| 12 | OTA update | Before updating: leave one walk unsynced (flight mode, Finish) on beta build 3. Then reconnect only after the update has applied (open the app twice). | Mode chooser appears without a new TestFlight build; the saved walk is still listed and syncs as Walk. |
| 13 | SPECIALIZATION-04 | Existing account: open the updated app. | Map opens directly; no onboarding screen. |
| 14 | SPECIALIZATION-04 | New account: choose Runner on "Find your stride.", finish onboarding, Start adventure. | Run is preselected. Note whether the "You are here" chip shows on the location step. |

| 15 | MAP-07 | Permission granted, no adventure: open the app, move around, check Activity. | The avatar is shown and centred and follows you; no route, no new revealed ground, no XP, no activity. |
| 16 | MAP-08 | Pan away; press recenter. Pan away again; switch tabs and return. | The camera returns to you both times. |
| 17 | MAP-07, battery and privacy | Leave the Map open, then lock the phone or switch apps without an adventure. | No location indicator stays on in the background. |
| 18 | MAP-10 | With location set to "Ask Next Time", press recenter. | An explanation, then the system prompt, then the avatar. Note the system prompt's text. |
| 19 | SPECIALIZATION-05 | Profile, Change, pick another, go back. | Profile shows it and the next adventure preselects its mode. |

## Confirmed delivery

| What | Evidence |
| --- | --- |
| Over-the-air delivery of M3 to a physical iPhone | Confirmed by Ismar on 10 December 2026 (update `01a25f87`, merge `d360863`, onto TestFlight build 3). Device model and iOS version not reported. This confirms that the update arrived, not any row above. |

## Evidence

| Build | Device | OS | Tester | Reviewer | Date |
| --- | --- | --- | --- | --- | --- |
| Not yet reported | Not yet reported | Not yet reported | Not yet reported | Not yet reported | Not yet reported |

| Row | Result |
| --- | --- |
| 1 to 19 | Not yet reported |
