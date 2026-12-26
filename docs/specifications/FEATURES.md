# Feature specifications

Generated from `features.json`. Edit the source, then run `python3 scripts/specifications.py --write`.

Implemented means the listed acceptance scenarios execute; it does not imply adjacent planned features exist.

## MAP: Map presentation

Owner: Hanan. Milestone: M1. Status: **implemented**.

Goal: Show real geography in a readable pixel-art world.

Rules:

- Keep provider attribution visible in all styles.
- Camera changes never change gameplay position or rewards.
- Unavailable tiles must not lose recorded walks.
- Map opening does not start recording. Show labeled preview without a valid permitted fix.
- The Map never asks for location by being opened. Without permission it shows the Ljubljana preview in pixel mode and creates no walk.
- Give the initial basemap attempt 3 seconds to show a drawable raster or pixel tile, then offer retry. Keep the preview shell usable throughout.
- The map style chosen in Map & display or on the Map is kept per account on the device and applies to the Map (approved by Ismar in the iPhone review on 8 December 2026); style never changes position or rewards.
- With location permission granted, opening the Map (including returning to it or to the app) centres on the player and shows the pixel avatar, with or without an adventure (D21).
- Idle positioning is separate from adventure recording: it reads the position only while the Map tab is open with the app in the foreground and no adventure is under way, keeps it in memory for display, and never records a route, reveals fog or awards XP (D21).
- Recenter works without an adventure. While the permission is undecided or refused, pressing it explains location use before asking; a blocked permission points to the system settings.
- Play stands in the middle of the idle Map and never moves. Something else to do can arrive later beside it: choosing a name on its left, trying the map again on its right (change 0061).

End result: A usable map with explicit loading/error states and independently controlled camera.

Dependencies: none.

Acceptance scenarios:

- **MAP-01** (ui): Given A visible map and active walk; when pan, change style, and recenter; then position, discoveries and XP remain unchanged.
- **MAP-02** (integration): Given The tile provider is unavailable; when open the map and record a walk; then show failure/retry state and retain the walk.
- **MAP-03** (ui): Given A loaded map; when switch between pixel and normal styles; then both styles retain provider attribution.
- **MAP-04** (domain): Given An initial basemap attempt with no drawable tiles; when 3 seconds pass; then offer retry; retry begins a fresh loading attempt and the first visible tile clears the message.
- **MAP-05** (domain): Given The first drawable raster or pixel tile arrives before the deadline; when the initial deadline passes; then keep the map visible without an unavailable message.
- **MAP-06** (ui): Given A player chose the standard style in Map & display; when open the Map, then reload the app; then the Map shows the standard style with provider attribution both times, the Map's own style control agrees, and no adventure starts.
- **MAP-07** (ui): Given A signed-in player with location permission granted and no adventure; when open the Map; then the pixel avatar is shown at the current position in the centre of the map without any prompt; readings move it, and no adventure, route, revealed ground, XP or Activity entry results.
- **MAP-08** (ui): Given The idle Map with permission granted, panned away from the player; when press recenter, or pan away again and return from another tab; then the map centres on the player both times without starting an adventure.
- **MAP-09** (domain): Given Every combination of permission, Map visibility, app state and adventure state; when decide whether to read the idle position and which position the Map shows; then idle reading happens only with permission granted, the Map visible, the app in the foreground and no adventure searching, recording, paused, interrupted or awaiting recovery; an adventure under way shows its last accepted point and never the idle position.
- **MAP-10** (ui): Given A player whose location permission is undecided; when open the Map, then press recenter; then opening asks nothing; recenter first explains that location shows the player on the map and is recorded only during adventures, asks only after Continue, then shows and centres the avatar without starting an adventure.
- **MAP-11** (ui): Given a player without a name whose name is still being read, on a wide and a narrow phone; when the Map offers Choose a name beside Play and the player taps Play; then Play stays exactly where it was, in the middle, the two never overlap, and the tap opens the choice of Walk, Run or Cycle.

## AUTH: Accounts and session recovery

Owner: Ismar. Milestone: M1. Status: **planned**.

Goal: Let a player securely return to their own progress.

Rules:

- Derive identity from authentication.
- Support sign-in/out and the selected flow’s verification and recovery.
- Never discard queued work on session expiration.
- Google sign-in uses the browser-based OAuth authorization-code flow with PKCE through Supabase Auth; the app never holds the Google client secret. A Google identity with the same verified email as an existing account signs into that account instead of creating a second one. Cancelling or failing Google sign-in leaves the player signed out with a clear message and keeps saved walks.
- A returning player with a valid session skips account entry and opens the Map (D17).
- Passwords have at least 8 characters; the minimum applies whenever a password is set (sign-up, reset), and existing accounts with shorter passwords can still sign in. Sign-up verification and password reset use 6-digit email codes; recovery has two steps (email, then code plus new password). Codes can be resent after a visible 30-second cooldown (decided 8 December 2026) that matches the server's minimum interval between emails; a wait reported by the server takes precedence and its rate limits show a useful message. Resend limits per hour and whether a new code invalidates the previous one stay open (D17) and must not be invented.
- A new player completes onboarding after account entry and before the Map (D17). In M2 onboarding is the location explanation (with Allow or Not now) and the intro; display names and specialization join in their own milestones. Onboarding progress belongs to the account (decided 8 December 2026): an unfinished onboarding resumes at its first missing step on any device and a finished one is never shown again. Location permission stays a per-device setting: it is requested only when the player chooses Allow, never by browsing, no fix is taken, and the answer is never stored with the account.
- D28. Offer native Continue with Apple on supported iOS devices alongside Google and email. Only the authenticated Supabase session identifies the player. Never infer a match from a different relay address.

End result: A restored authenticated session or an actionable entry error.

Dependencies: none.

Acceptance scenarios:

- **AUTH-01** (integration): Given A new user; when register and verify using the chosen auth flow; then a single profile is created and map entry succeeds.
- **AUTH-02** (integration): Given Invalid credentials or expired session; when attempt sign-in or submission; then deny access, show a useful error, and preserve pending work.
- **AUTH-03** (integration): Given A player who lost access; when complete the supported recovery flow; then regain only their own account.
- **AUTH-04** (ui): Given A signed-out player; when open Map or a destination directly; then show account entry before any gameplay or location request.
- **AUTH-05** (device): Given A signed-out player whose Google account is allowed to sign in; when choose Continue with Google on a phone and finish Google's sign-in, then fully restart the app; then the map opens under exactly one profile and the same account is restored after the restart.
- **AUTH-06** (ui): Given The Google sign-in is cancelled, closed, or returns an error or no authorization code; when the app receives the result; then the player stays on sign-in with a useful message, no session exists, no location request is made, and walks saved on the device are kept.
- **AUTH-07** (device): Given A verified email/password account with a saved walk, and a Google account with the same verified email; when sign in with Google on a phone; then the same account opens with its saved walk and no second profile is created.
- **AUTH-08** (ui): Given A returning player with a valid saved session; when launch the app; then the Map opens without account entry, no walk starts and no location permission is requested before the player starts an adventure or presses recenter.
- **AUTH-09** (integration): Given A signed-out player registering or resetting a password; when submit a 7-character password, then an 8-character password; then the 7-character password is rejected with a message naming the 8-character minimum and changes no account, and the 8-character password proceeds to the code step.
- **AUTH-10** (ui): Given A verification or reset code was just sent; when ask to resend during the cooldown, after the cooldown, and beyond the server rate limit; then resend is unavailable with a visible countdown during the cooldown, a new code is sent after it, and the rate limit shows a useful message while saved walks are kept.
- **AUTH-11** (ui): Given A player who has just created and verified an account; when sign-in completes, the app is reopened before onboarding is finished, onboarding is finished, the app is reopened again, and the player signs in on a second device; then the location explanation and intro appear before any tab, reopening resumes at the first unfinished step, finished onboarding is not shown again for that account on any device, no location request is made unless the player chooses Allow location access, and the account stores no location permission.
- **AUTH-12** (device): Given A supported iPhone and an existing profile with the same verified email as the Apple identity; when cancel or fail Apple entry, then retry from Welcome, Sign in or Create account and restart after success; then cancellation and failure keep saved walks and allow retry, and successful sign-in restores the same single profile across restart.

## NAV: Navigation and app shell

Owner: Ismar. Milestone: M1. Status: **planned**.

Goal: Make the core player flow reachable and reversible.

Rules:

- Use Expo Router.
- Keep business logic outside routes.
- Unconfigured services fail clearly.
- Authentication is mandatory (D17): without a valid session the app opens to account entry and no route renders the Map or a tab; with a valid session it opens into the Map after bounded branded loading. Location permission stays contextual.
- Map, Activity, Frontier, Guild and Profile are the five primary tabs, with Frontier in the middle (Ismar, 24 December 2026). Goals opens from a button on the idle Map, under the level, with the number of rewards ready to collect, and leads back to where it was opened. Each destination becomes functional in its own milestone and an unavailable destination says so.
- Primary tabs stay visible and usable while an adventure is waiting for a fix, recording, paused or awaiting recovery; only an open finish confirmation blocks them (D17). Switching tabs never pauses, finishes or discards an adventure. The location subscription, active-time clock, durable sample writer and provisional discovery live in the session layer above the tabs, never in the Map route. Backgrounding the app is separate and still interrupts the foreground alpha (LIFE-02).
- On every tab except Map, a persistent active-adventure banner above the tab bar shows the adventure status, live active time and distance, and returns to the Map tab in the same state. The Map tab shows its own recording controls instead of the banner.
- Player-facing copy calls the activity an adventure and names its type (Walk; Run and Cycle from M3); contracts and storage keep expedition (D17). Existing scenario wording that says walk refers to the Walk type.
- Profile opens Settings inside the Profile tab, so the tabs and the active-adventure banner stay available. M2 Settings contains only working items: the account (email and sign-in methods), location permission status with a link to the system settings, map style, map data and licences, the version and sign-out. Settings for later milestones are not shown.

End result: Entry, map, permission, summary, territory and profile routes share one consistent state.

Dependencies: none.

Acceptance scenarios:

- **NAV-01** (ui): Given An active or paused expedition; when open finish confirmation and cancel; then restore the exact preceding lifecycle state and totals.
- **NAV-02** (ui): Given A persisted pending summary; when return to map then reopen the summary; then the same expedition remains queued and visible.
- **NAV-03** (ui): Given Map Home is open with a walk paused; when visit Activity and return to Map; then show the current session in Activity and retain the paused walk and totals on Map.
- **NAV-04** (ui): Given A signed-in player launches the development shell; when browse Map, Activity, Frontier, Guild and Profile, return to Map and open Goals from it; then all five tabs and Goals are reachable without location permission; unavailable services are explained and no walk starts.
- **NAV-05** (ui): Given A signed-in player on the full-height Map; when start, pause and finish a walk, open Activity, then record and finish a second walk; then Activity lists both completed walks from this session in order, and the Map keeps its Start walk control.
- **NAV-06** (ui): Given A recording adventure on Map; when switch to Activity, Frontier, Guild and Profile and then back to Map; then recording never paused, accepted samples kept counting, each non-Map tab showed the active-adventure banner with live active time and distance, and Map shows the same adventure with unchanged lifecycle state.
- **NAV-07** (ui): Given A paused adventure; when switch between tabs, use the banner to return to Map, and wait; then the adventure stays paused with unchanged totals until Resume, and nothing finishes or is discarded without the explicit confirmation.
- **NAV-08** (ui): Given A signed-in player with no adventure under way; when open Profile, then Settings, Account, Location, Map & display and Map data and licences, going back each time; then Account shows the account email and its sign-in method, Location shows the permission status and how to change it, Map data and licences names the map providers and their licences, Settings shows the version and, from M3, a Specialization row with the saved Walker, Runner or Cyclist choice; from M6 an Activity sharing row (showing Everyone, Friends or Private), a Notifications row and a Blocked players row, and no coins, cosmetics, guild or territory settings, and going back returns to Profile.

## GEO: Versioned geographic rules

Owner: Hanan. Milestone: M0. Status: **planned**.

Goal: Make client preview and server decisions reproducible.

Rules:

- H3 IDs are strings; never reinterpret demo cell keys.
- Record resolution, units, supported region and rules version.
- D02 accepted: H3 resolution 11 is the only game-geography resolution for discovery, fog, XP and territory. Segmented GPS samples remain the source of truth for routes and distance; cells are derived by a versioned rule and need not be drawn as hexagon borders.
- Field-test thresholds; define path coverage, boundaries and captured-interior discovery before persistence.
- The M0 sample-only trial uses h3-samples-v1 at resolution 11. Use H3 point containment for globally valid coordinates, deduplicate in first-seen order, and reject invalid coordinates or unknown versions. This trial derives no traversed or captured interior.
- h3-walk-segments-v1 reveals cells touched by reliable segments, using resolution 11 and straight lines in locally unwrapped WGS84 coordinates between accepted fixes. Segment changes, gaps over 15 seconds between reliable fixes and speeds over 4 m/s break continuity. Latitude beyond 85 degrees is explicitly unsupported for this trial.
- h3-walk-segments-v1 with the D05 walking thresholds is approved for the M2 walking alpha as provisional (6 December 2026). Real-world evidence decides whether the 50 m accuracy limit discovers too much; a change ships as a new rules version and never recomputes stored results. Running and cycling use their own versions.
- Chunk boundaries never affect a result: evaluating a track in one pass or split into chunks at any sample boundary gives identical cells and distance, and state (last accepted fix and segment) carries across chunks (D06).

End result: Documented rule decisions and shared deterministic geographic fixtures.

Dependencies: none.

Acceptance scenarios:

- **GEO-01** (integration): Given The same trace and rules version; when evaluate on client and server; then candidate cells and reasons agree exactly.
- **GEO-02** (integration): Given A boundary/antimeridian or unsupported-region trace; when evaluate coverage; then apply the documented boundary policy or explicit rejection without giant accidental capture.
- **GEO-03** (domain): Given Synthetic street, park, antimeridian and high-latitude samples; when index them with H3 at trial resolutions 10 and 11; then return valid string IDs at the requested resolution and match the documented H3 reference coordinate.
- **GEO-04** (domain): Given The versioned H3 sample-only rules; when evaluate duplicates, an antimeridian trace, invalid coordinates and an unknown version; then return first-seen unique string cells for valid samples, one local cell for the fixture crossing, and explicit reasons for incompatible input.
- **GEO-05** (integration): Given A reliable walking segment crosses three cells and its endpoints occupy two; when evaluate normally and with a pause, poor fix, long gap, jump or unsupported latitude; then include the middle cell only for the reliable segment, reject unsupported latitude, and match the local server result.
- **GEO-06** (device): Given Real walks in an open area, a dense urban street, standing still, and through a signal interruption; when record the discovered cells and compare them with the same samples under stricter accuracy limits; then stationary jitter adds no cells beyond the standing position, a signal interruption leaves the cells between its fixes undiscovered, and cells per 100 m for each case and the cells that exist only because of fixes between the stricter limit and 50 m are recorded and reviewed.
- **GEO-07** (domain): Given A recorded walking track with a continuous segment, a segment break and a gap over 15 seconds; when evaluate it in one pass and split into chunks at every possible sample boundary; then every split gives identical cells and distance to the one-pass result, the crossing between the last sample of one chunk and the first of the next is evaluated, and no cell appears across the segment break or the gap.

## GPS: Accepted walking samples

Owner: Hanan. Milestone: M0. Status: **implemented**.

Goal: Prevent invalid movement from creating demo progress.

Rules:

- Only finite, in-range coordinates with finite nonnegative timestamps and known accuracy from 0 through 50 m are accepted.
- Samples must have strictly increasing timestamps.
- Movement below 3 m is jitter and grants no distance. It still proves reception: a stationary phone records such a reading about every third of the mode's gap (5 s walking), so standing still for any length of time is not a gap.
- Movement faster than 4 m/s is rejected, using actual elapsed seconds even below one second.
- A weak or invalid fix counts for nothing and by itself breaks nothing. Continuity ends when no reliable fix arrives within the mode's gap; the next reliable fix is then a new baseline. After more than 5 s of weak reception, a fix that does not fit the track is a new baseline at once.
- A speed jump earns no cells or distance. A single one is set aside; it becomes a new baseline when the next reliable fix agrees with it. Speed is checked against both the last movement and the latest reliable fix, so a long stop never permits a teleport.
- Paused or finished walks ignore samples; finish requires explicit reset to start another demo walk.
- Elapsed-time updates must be finite and positive, and only count while running.
- An interval greater than 15 seconds since the latest reliable fix starts a new segment and contributes no connecting distance (D05 trial). A manual pause always starts a new segment.
- A location-service interruption explicitly clears continuity.
- Displayed accepted position does not move to a rejected fix; preserve the last accepted position with uncertainty handled by the UI.

End result: Only accepted movement contributes distance and sample-cell discovery; no bridge spans a rejected gap.

Dependencies: none.

Acceptance scenarios:

- **GPS-01** (domain): Given A new demo walk; when walk 0.0001 degrees north on the equator over ten seconds; then record approximately 11.12 meters.
- **GPS-02** (domain): Given An accepted starting point; when jump one latitude degree in one second; then award no distance or additional discovery.
- **GPS-03** (domain): Given An accepted start followed by weak GPS; when recover far away after the gap; then start a new segment without bridging the gap.
- **GPS-04** (domain): Given An accepted start; when send unknown accuracy; then do not grant any additional discovery.
- **GPS-05** (domain): Given An accepted start; when send out-of-range coordinates; then do not grant distance or discovery.
- **GPS-06** (domain): Given A paused walk; when send location and timer updates; then do not count movement or active time.
- **GPS-07** (domain): Given A paused walk; when resume at a distant location; then start from a new baseline.
- **GPS-08** (domain): Given A finished walk; when attempt resume and send samples; then remain finished without progress.
- **GPS-09** (domain): Given A valid baseline; when send an older sample; then ignore it entirely.
- **GPS-10** (domain): Given A weak-fix gap; when send a stale sample then recover; then do not reconnect through the stale sample.
- **GPS-11** (domain): Given A running walk; when send negative or zero elapsed updates then two valid seconds; then count exactly two seconds.
- **GPS-12** (domain): Given A valid starting point; when move about 3.34 meters in half a second; then reject movement faster than 4 m/s without discovery.
- **GPS-13** (domain): Given A valid starting point; when drift less than three meters; then do not add distance.
- **GPS-14** (domain): Given An accepted start followed by silence; when receive a plausible movement after 16 seconds; then start a new segment without connecting the unobserved interval.
- **GPS-15** (domain): Given An accepted start; when receive a location-service interruption then recover; then retain progress but establish a new baseline.
- **GPS-16** (domain): Given An accepted displayed position; when receive a speed jump; then keep the accepted displayed position instead of teleporting the marker.
- **GPS-17** (domain): Given An accepted displayed position; when receive weak accuracy; then keep the accepted displayed position.
- **GPS-18** (integration): Given A walked block with a stop of 90 s, 5 min or 30 min, in each mode; when record it and evaluate the recorded samples; then stay one segment and capture it, with the same cells and distance as without the stop and no extra route points.
- **GPS-19** (integration): Given A walked block with single jumps or a few weak readings, a jump after a long stop, and a vehicle; when record and evaluate; then keep one segment through isolated noise, add no distance or discovery for bad readings, and never turn a jump or a vehicle into route.
- **GPS-20** (integration): Given Signal lost in place for 60 s or 200 s, weak for 180 s, lost while walking a side, and submitted streams that claim continuity; when record and evaluate; then start a new segment; recover capture only for the short loss in place; count nothing unseen; judge submitted streams from their timestamps and positions alone.

## LIFE: Foreground expedition lifecycle

Owner: Hanan. Milestone: M1. Status: **implemented**.

Goal: Record only deliberately started foreground walking.

Rules:

- Start idle and request permission only through the start flow or an explicit recenter on the Map; opening a screen never asks.
- Permission alone is not a valid fix.
- Pause, signal loss and actual tracking interruptions break segments. On native builds recording continues while the screen is locked or another app is open (D19) without inventing gap samples; only the browser still interrupts when its page is hidden.
- Separate active time from wall-clock duration.
- Weak or temporarily unavailable GPS never stops the foreground location watcher or ends the adventure (D18). A sample the GPS rules reject is not counted; the segment breaks only under the GPS continuity rules.
- After 15 s without any fix the adventure shows signal lost and breaks the segment; after 60 s of unreliable reception the player is notified and the search continues.
- The first valid fix after weak or lost reception resumes tracking automatically on a new segment; no distance, discovery or XP spans the gap.
- Active time counts only within 15 s of the last valid fix: during sustained unreliable reception (weak samples or no fix) it stops, and it resumes with the next valid fix.
- Manual pause keeps its behaviour: tracking stops until the player resumes, and resuming waits for a valid fix. In the browser, hiding the page interrupts the same way.
- Location is collected for an adventure only between an explicit start or resume and the next pause, finish or interruption (D19). A reading that arrives at any other time, such as a late batch after a pause or a task left by an earlier process, is discarded and never recorded. Background collection happens only during an adventure; idle Map positioning (D21) is foreground-only and never enters an adventure.
- Resuming after a pause or interruption never asks for location again while access is still granted; access revoked meanwhile ends tracking visibly at the last accepted point instead of retrying silently. Only while-using access is requested, never always or background-location access.
- After the operating system or the player force-quits the app, no tracking task keeps running into the next launch; the persisted draft is offered for recovery and the missing interval is never connected.

End result: Explicit idle/waiting/active/paused/interrupted/finished states with accurate statistics; weak or lost GPS recovers automatically without bridging gaps or counting unreliable time. Record only deliberately started walking, including with the screen locked on native builds.

Dependencies: GPS, NAV.

Acceptance scenarios:

- **LIFE-01** (device): Given A fresh install with denied permission; when try to start; then show denial and permit browsing without recorded progress.
- **LIFE-02** (device): Given An active walk; when pause, background, return and resume; then in the foreground alpha, no background gap earns progress and resume starts a new segment; full background support is separately gated by BACKGROUND.
- **LIFE-03** (ui): Given An idle screen; when wait before explicitly starting; then no expedition time, discovery or XP accrues.
- **LIFE-04** (domain): Given The walk is idle; when submit a sample, then explicitly start and receive poor followed by usable GPS; then stay idle until start and start recording only on the usable sample.
- **LIFE-05** (domain): Given An active walk with about 11 metres recorded; when interrupt, wait, resume and receive a fix far away; then preserve distance, exclude interrupted time and begin a new display segment.
- **LIFE-06** (domain): Given An active walk with about 11 metres recorded; when receive inaccurate samples for 10 s, then a valid fix far away, then a valid fix about 11 metres further; then stay active with the watcher running, count nothing across the gap, keep counting the 10 s of active time, start a new segment on the first valid fix and resume counting distance from it.
- **LIFE-07** (domain): Given An active walk with about 11 metres recorded; when receive no fix for 15 s, then for 60 s in total, then a valid fix; then show signal lost at 15 s with the segment broken, notify at 60 s while still active, exclude the lost time from active time and resume tracking on a new segment.
- **LIFE-08** (domain): Given An active walk with about 11 metres recorded; when receive an inaccurate sample every 2 s for 70 s; then stay active with weak status, count no distance or discovery, stop active time 15 s after the last valid fix and notify after 60 s.
- **LIFE-09** (domain): Given An active walk with weak reception; when pause, wait, resume and receive a valid fix; then search with no fix for 60 s; then pause stops tracking and time as before; resuming waits for a valid fix and starts a new segment; a search without a fix keeps searching and notifies at 60 s.
- **LIFE-10** (ui): Given An adventure recording in the browser; when the GPS turns inaccurate, the player visits another tab, and valid readings return; then the Map shows weak GPS and the banner says Recording · weak GPS, recording never stops, and tracking and distance resume with the valid readings.
- **LIFE-11** (domain): Given An adventure that was started, paused and resumed; when location readings arrive before the start, while recording, after the pause and again after the resume; then only the readings that arrive while recording are delivered to the walk; readings before the start and during the pause are dropped.
- **LIFE-12** (domain): Given Location access that is granted, undetermined, askable-denied or blocked; when an adventure starts or resumes; then granted never asks again; undetermined or askable-denied asks once; a refusal is reported as denied when it can be asked again and blocked when it cannot.
- **LIFE-13** (domain): Given A tracking task left running by a previous process and a quick pause followed by a resume; when the app launches and the walk then pauses and resumes rapidly; then the stale task is stopped before anything is recorded and rapid pause and resume never leaves tracking running while paused.

## STORE: Durable drafts and migrations

Owner: Ismar. Milestone: M1. Status: **implemented**.

Goal: Protect an unfinished walk from app termination.

Rules:

- Persist samples incrementally.
- Finish and outbox insertion are atomic.
- Migrations preserve existing drafts; define mobile and browser support separately.
- An interrupted adventure can be continued, saved or discarded, whether the app was closed or recording stopped while it stayed open. Continue is offered until 3 hours after the last recorded reading; afterwards only saving and discarding remain.
- Continuing keeps the same adventure with its identity, mode, capture choice, distance and active time. It waits for a valid fix and records on a new segment: the time away counts for nothing and no gap is bridged, except where the CAPTURE rules join a short signal interruption.
- An interrupted adventure is saved up to its last recorded reading, so it belongs to the day it was recorded. Discarding always asks first and leaves nothing on the phone.
- Continue is not offered for an adventure this build cannot replay: recorded under other rules, without readings, or last recorded later than the phone's clock.

End result: Recoverable account-owned drafts and a durable completed expedition.

Dependencies: AUTH.

Acceptance scenarios:

- **STORE-01** (integration): Given A recorded active draft; when terminate the process and reopen; then offer recovery or explicit discard; recovery starts a fresh segment.
- **STORE-02** (integration): Given A draft during finish; when interrupt the local transaction; then recover either the draft or the complete queued expedition, never a half-finished record.
- **STORE-03** (integration): Given An existing database with pending work; when upgrade the schema; then preserve samples, account ownership and queue contents.
- **STORE-04** (integration): Given An account has a draft with a stored sample; when reopen SQLite, try a different account, then fail and retry finalization; then the owner retains the draft after the failed write and one pending result after retry, and the other account sees neither.
- **STORE-05** (integration): Given A recorded run with territory capture whose app was closed; when reopen within 3 hours, continue it, receive a fix far away and walk on, then finish; then one adventure is queued with the earlier and the new samples in order, the new ones on a fresh segment; its mode and capture rules are unchanged and neither distance, active time nor discovery spans the time away.
- **STORE-06** (domain): Given Adventures last recorded just now, 3 hours ago, a second longer ago, and later than the phone's clock; when open each interrupted adventure; then the first two can be continued; the others can only be saved or discarded, and saving one from yesterday finishes it yesterday.
- **STORE-07** (ui): Given An adventure interrupted because the app was closed; when continue it and cancel the GPS search; continue again and record; then close the app again and discard; then the figures stay and grow on the same adventure, cancelling brings the three choices back, discarding asks first and leaves no adventure.

## ISOLATION: Local account isolation

Owner: Ismar. Milestone: M1. Status: **planned**.

Goal: Keep each player’s private data and queue separate.

Rules:

- Partition local data by account.
- Never submit under the wrong session.
- Signing out never deletes or submits local work. Before signing out, the player sees, listed apart, how many finished adventures of this account are waiting to sync (waiting, uploading or retrying) and how many interrupted adventures need recovery (finish and save or discard on the Map), and can sync first or sign out anyway; both stay on the device for this account only. Sync now signs out only when nothing is left to sync (approved by Ismar in the iPhone review on 8 December 2026).
- Sign-out is not offered while an adventure is waiting for a fix, recording or paused; the player finishes it first (approved by Ismar in the iPhone review on 8 December 2026; sign-out with pending work has no design).

End result: Switching accounts does not leak or lose another account’s data.

Dependencies: STORE, AUTH.

Acceptance scenarios:

- **ISOLATION-01** (integration): Given Account A has a pending walk; when sign out and enter account B; then B cannot read or submit A’s walk.
- **ISOLATION-02** (integration): Given A has preserved pending work; when sign back into A; then A can resume synchronization of the same expedition ID.
- **ISOLATION-03** (integration): Given Account A has two finished adventures not synced yet and one interrupted adventure on this device; when A opens Sign out, chooses Sign out anyway, B signs in, then A signs in again; then the sheet listed '2 finished adventures waiting to sync' apart from '1 interrupted adventure needs recovery' and offered Sync now, then sign out; B sees none of A's adventures; A again has the same three adventures with the same IDs, the finished ones ready to sync and the interrupted one ready to recover; with only the interrupted adventure left, the sheet asks for recovery and offers no sync.
- **ISOLATION-04** (ui): Given An adventure is recording or paused; when open Profile, Settings and Sign out; then sign-out is not offered until the adventure is finished, and the adventure keeps its lifecycle state and totals.

## FOG: Persistent personal discovery

Owner: Hanan. Milestone: M2. Status: **planned**.

Goal: Let players retain the world they have explored.

Rules:

- Use approved H3 traversal of valid segments.
- Separate pending discovery from confirmed discovery.
- Ownership changes never erase personal discovery.
- Record the captured-interior discovery policy before M4; first-discovery rewards remain separate from seasonal capture rewards.
- Rendering (D17): revealed cells remove the fog and show the basemap terrain unchanged, with no gold, coloured or tinted fill. Pending ground shows the same terrain with only a thin dashed outline (2 px, 4 on 4 off); confirmed ground has no outline. Rejecting an expedition returns its pending-only ground to fog and never touches confirmed discovery. Capture-revealed cells (M4) use the same treatment. Territory, and ground captured by the adventure being recorded, is drawn over it in its owner's color (TERRITORY, CAPTURE).

End result: Persistent, account-specific revealed cells across restarts and devices.

Dependencies: GEO, STORE, GPS.

Acceptance scenarios:

- **FOG-01** (integration): Given A confirmed discovered cell; when restart or change its owner; then the cell remains personally discovered.
- **FOG-02** (integration): Given A weak fix or interrupted segment; when process the trace; then no intervening cells become discovered.
- **FOG-03** (integration): Given An already visited cell; when visit again; then do not count another first discovery.
- **FOG-04** (ui): Given Confirmed cells, pending cells and undiscovered cells in view; when the map renders them in pixel and standard styles; then confirmed and pending cells both show the unchanged basemap terrain without fill, only pending ground has the dashed outline, undiscovered cells stay fogged, and attribution stays visible.
- **FOG-05** (ui): Given A pending expedition whose cells partly overlap confirmed discovery; when the server rejects the expedition; then its pending-only cells return to fog, the overlapping confirmed cells stay revealed without an outline, and the expedition's samples remain stored.

## API: Validated expedition submission

Owner: Ismar. Milestone: M2. Status: **planned**.

Goal: Accept immutable authenticated traces within explicit limits.

Rules:

- Derive owner from auth; do not trust submitted XP/owners.
- Validate coordinates, order, time, segments, mode, rules version and payload limits.
- Define clock skew, rate limits and retryable versus terminal errors.
- Discovery-only submission and result lookup must work before territory capture is available.
- Expeditions upload as ordered, immutable, hashed chunks plus a commit (D06). The expedition identity hash covers all samples in order, not the chunk list; chunk indices and sizes never appear in results. Only the commit grants anything; a commit with a missing chunk is retryable. Limits are trial values frozen after CPU and finalization measurements.
- Time policy (D16, trial): any expedition age is accepted and the server stores its receipt time separately from claimed times. finishedAt more than 10 minutes ahead of server time at commit is retryable clock_ahead. finishedAt before startedAt or startedAt before 2026-01-01 UTC is terminal invalid_time; samples outside the activity or not strictly increasing are terminal sample_outside_activity or out_of_order. Terminal rejections change nothing on the server.

End result: An authorized accepted payload or actionable rejection without reward.

Dependencies: AUTH, GEO.

Acceptance scenarios:

- **API-01** (integration): Given A payload claiming another user or fabricated rewards; when submit it; then deny impersonation and ignore/reject client reward authority.
- **API-02** (integration): Given Invalid, oversized, reordered or unsupported-version input; when submit it; then reject with a stable reason and no database effects.
- **API-03** (integration): Given An ID already submitted; when resubmit altered content; then reject the conflict without altering the original result.
- **API-04** (integration): Given The same recorded track uploaded twice as chunks of different sizes; when commit both; then both have the same content hash and one result with identical cells, distance and XP, the second upload is recognized as the same expedition, and chunk boundaries appear nowhere in the result.
- **API-05** (integration): Given A chunked upload in progress; when resend a chunk with the same hash, send different content for an existing chunk index, commit with a missing chunk, and commit with a content hash that does not match the staged samples; then the repeated chunk succeeds without duplication, the different content is rejected as a conflict, the missing chunk is a retryable error, the hash mismatch is a terminal rejection, and none of them grants discovery, XP or a result.
- **API-06** (integration): Given Expeditions from a phone whose clock is three days behind, from one whose finish time is three hours ahead of server time, and malformed ones with the start in 2025 or the finish before the start; when commit each; then the old expedition is accepted with its own receipt time recorded separately, the future one gets a retryable clock_ahead with no effects and is accepted once server time passes its finish time plus the allowed skew, and the malformed ones are terminally rejected with a stable reason and no server effects.

## CAPTURE: Territory capture and preview

Owner: Hanan. Milestone: M4. Status: **planned**.

Goal: Convert eligible walking geometry into bounded territory.

Rules:

- capture-rules-v4 (trial, D22; v1 until 14 December 2026, v2 until 25 December 2026, v3 until 26 December 2026) is identical for Walk, Run and Cycle, except how far a player may have moved during a signal interruption. An adventure captures every area its track encloses, anywhere along it, without returning to where it started: any number of loops, loops sharing a side, crossings and overshoots.
- Two passes of the track within 25 m join, only when the fixes on both passes are accurate to 25 m or better; less accurate passes join only where they actually cross or nearly touch. There is no minimum route length. An enclosed area must be at least 2,500 m² with a mean width of at least 20 m, and at most 4 km² (provisional beta limit). One adventure captures at most 10,000 cells.
- A valid closed loop captures and permanently reveals its enclosed area to the capturer (D15 rules 2 and 8): the cells whose centres lie inside the loop as walked, so small loops are not inflated by hexagon edges; every counted loop owns at least one cell. Only the overlapping part of another player's territory changes owner. Open routes capture nothing and earn discovery XP only; there is no path band. What a loop captured stays captured for the rest of the adventure, wherever the track goes next: walking through, along or around it takes nothing away (v4). The phone and the server read the track the same way, so ground shown as captured is what the server grants, unless someone else captured it later.
- Areas are read from the continuous accepted track: pause, weak or lost GPS, a jump or a long gap is not bridged, except that for capture only the track is joined across a signal interruption when it resumes near where it stopped: at most 60 m on when walking and 100 m when running or cycling, at most 120 s after the last confirmed reception, and the movement over the preceding 10 s no faster than the mode allows. Beyond 25 m the player must also have been able to cover the distance during the silence itself, and the unseen stretch only connects its two ends: it never closes a loop by passing near the track. A reading less accurate than 25 m never decides a join alone, because it cannot say where the player is: the first reading accurate to 25 m or better, within 10 s and 8 readings, must confirm it (continuing from the poor ones, at most the same distance from where the track stopped plus half the mode's top speed for the time spent settling); poor readings that are not confirmed are not drawn across the break, and reception that never settles joins nothing. Standing still and isolated bad readings are not interruptions (GPS rules). A manual pause is joined for capture only when the player resumes at most 15 m from where they paused, judged on an accurate reading as above, after any length of time. Distance and discovery never join a break, and nothing done during a pause counts.
- An area over the limit is announced while recording (cutting across it captures the parts) and named on the result; it is never dropped silently. Discovery and its XP are unaffected.
- Client previews remain provisional and are marked pending; zero capture is valid and is not a failure.
- Capture awards 10 XP per eligible cell newly transferred to the player (capture-xp-v1, trial), at most once per player and cell in any rolling 24 hours of server time. The cooldown never restricts ownership. Overlapping loops, repeated laps, retries and cells already owned add no reward. Capture never awards discovery XP (D15, D17).
- Capture is fixed when an adventure starts and needs a username (3–20 letters, digits or underscores, starting with a letter; unique ignoring case; reserved and blocked words refused; changeable once every 7 days; shown on Profile). Adventures recorded before M4, by older apps or without a username keep discovery only.
- At an account's first closed loop, before server confirmation, show the one-time ownership explanation (design MAP-24), remembered on the account so another device does not repeat it (D15 rule 10, D22).
- A committed adventure that asked for capture and was evaluated before a correction may be re-evaluated by an operator: the same ownership ordering (later activity wins), one reward per cell per 24 hours dated at the original confirmation, no retroactive eligibility without a username at the start, applied at most once, and delivered through the ordinary progress changes.
- D27 amends D22 item 6: capture XP is 10 per cell the first time a player is paid for it, 5 when the player was already paid for that cell in an earlier season, and for repeats in the same season 5, then 2, then nothing, on top of the 24 hour rule. There is no total cap, so genuine new captures pay in full all season.
- The moment a loop closes, the player knows it without opening anything: the captured cells fill in the color of their flag, a small flag is planted where the loop closed, the character says how many cells it brought, and the phone buzzes and rings. The adventure's panel counts the captured cells from the start, beginning at 0. Later loops say what they added. The celebration comes before other messages, waits while another screen is open, and is still with Reduce Motion. Pending captures look like owned ground, so "pending" is said in words: they count when the adventure is finished (change 0071).
- Finishing names what was captured. When a loop is still open and close, it says how many metres are missing and about how many cells they would bring. Neither the count nor a promise includes ground the player already holds or a guildmate's ground, which capture leaves with its owner.

End result: Deterministic eligible cell sets and clear reasons, confirmed only by the server.

Dependencies: GEO, GPS.

Acceptance scenarios:

- **CAPTURE-01** (integration): Given A fixture within approved small-loop thresholds; when evaluate capture; then include the cells centred inside the walked loop, never more than 30% beyond its area, and at least one cell.
- **CAPTURE-02** (integration): Given An open route, and a loop enclosing more than 4 km²; when evaluate capture; then capture nothing, including no path band; report the oversized area; discovery XP still counts.
- **CAPTURE-03** (integration): Given A self-crossing or interrupted loop; when evaluate capture; then do not capture the interior across crossings or gaps.
- **CAPTURE-04** (ui): Given An expedition with no eligible cells; when finish and preview; then show zero capture without inventing a failure or reward.
- **CAPTURE-05** (integration): Given A player's own territory and a loop around it, then a loop around it plus adjacent unowned ground; when finalize both expeditions; then the first changes no ownership and adds no capture ledger row; the second pays capture XP only for the newly captured ground.
- **CAPTURE-06** (ui): Given A player with a username recording an adventure; when their track closes a loop; then show the pending preview and the one-time ownership explanation with their username, then a pending capture on the result and the Activity card.
- **CAPTURE-07** (ui): Given A player without a username; when open the Map, then record a loop; then a username is offered on the Map; the adventure records without any capture preview or explanation.
- **CAPTURE-08** (integration): Given The same loop submitted without capture rules by an older app, and by a player without a username; when finalize; then discovery is unchanged and no territory or capture XP is created.
- **CAPTURE-09** (integration): Given Two players choosing usernames; when submit invalid, reserved, duplicate-in-another-case and rapid repeat changes, and a direct table write; then each is refused with its own reason; a change of capitals is allowed.
- **CAPTURE-10** (integration): Given One adventure that starts away from its loops and walks two blocks sharing a side and a third loop elsewhere; when finalize; then all three areas are captured, ground only passed by is not, and each cell is rewarded once.
- **CAPTURE-11** (integration): Given A captured adventure whose commit is sent twice at once and again after a lost response; when finalize; then every answer is the same result and capture XP is granted once.
- **CAPTURE-12** (integration): Given A walked loop just under 4 km²; when upload and commit through the real endpoint; then all of it is captured within the server's limits.
- **CAPTURE-13** (ui): Given A player with a username whose route encloses more than 4 km²; when record and finish; then warn during recording that it is over 4 km² and should be finished as smaller loops on safe paths, never by shortcuts, and say on the result that it was too large; discovery still counts.
- **CAPTURE-14** (integration): Given A walked loop with a 16 s interruption in recording at the same place, as older app versions record a short wait, and another resuming 70 m away; when finalize; then the first is captured; the second captures nothing and reports the interrupted track.
- **CAPTURE-15** (integration): Given A confirmed adventure whose split loop was missed, partly overlapped by a rival's newer capture, and one recorded without a username; when recover as a dry run, then apply twice; then the dry run writes nothing; applying grants the unclaimed ground, reveal and XP once and sends them to the phone; the rival keeps the overlap; the nameless adventure gains nothing; players cannot call it.
- **CAPTURE-16** (integration): Given A walked block paused and resumed on the spot after 5 s, 60 s or 10 min, and one resumed 20 m or 60 m further on; when record and evaluate; then capture the same ground as without the pause when resumed on the spot, nothing when resumed further on, and count no distance across the pause.
- **CAPTURE-17** (integration): Given A player repeatedly retaking the same cells with the 24 hour rule aged, returning ground, and 400 new cells; when finalize each capture; then repeats pay 5, 2 and then nothing, returning ground pays 5, and 400 new cells pay 4,000 XP.
- **CAPTURE-18** (integration): Given A walked block with an 18 s interruption, or a pause, resumed on the spot after readings of 25 to 32 m while the receiver settles; the pause resumed 50 m and the interruption 70 m further on while a poor reading claims the old place; and one whose readings never settle; when record and evaluate; then the first two on the spot capture the block and count no distance across the gap; the ones resumed further on capture nothing and report the interrupted track; poor readings never join by themselves.
- **CAPTURE-19** (integration): Given Walks started with an earlier capture rules id (capture-rules-v1, v2 or v3) and queued offline, each retried after a lost response, and a commit naming an id nobody defined; when commit; then each captures exactly as a current one and the server records the rules it evaluated with (v4); the retry returns the identical stored answer; the unknown id is refused as unsupported_rules_version and nothing is written; confirmed captures already stored keep their label.
- **CAPTURE-20** (integration): Given A 300 m block where reception is lost while the player goes on, as under an overpass: 35 or 55 m walking (also with poor first readings), 66 m running and 84 m cycling; and one further, longer than 120 s, or faster than the mode allows; when record and evaluate; then the first ones capture the block and count no distance or discovery for the unseen stretch; the others capture nothing and report the interrupted track; an unseen stretch passing near the track closes nothing.
- **CAPTURE-21** (ui): Given A player with a username and a purple flag who walks around a block, on past it and around a second one, also with Reduce Motion; when each loop closes, they ask to finish with a loop open, cancel, and finish later; then the ground fills in purple at once and the panel, the character and later the result name the same number of cells; the second loop says how many more; the question names the missing metres while a loop is open and the captured cells after; with Reduce Motion the ground is there without movement.
- **CAPTURE-22** (integration): Given A walked 60 m loop, then a walk through its middle, which leaves two halves too small to capture alone; when record it on the phone and finalize; then the phone never shows fewer cells than before, and the server grants exactly the cells the phone showed.

## CLAIM: Partial and concurrent takeover

Owner: Ismar. Milestone: M4. Status: **planned**.

Goal: Transfer only legitimately captured cells.

Rules:

- Finalize discovery, ownership, reward and result atomically.
- Capture commits are applied one at a time. A cell goes to the claim with the later activity time: the time of the adventure's last recorded fix, read by the server from the uploaded samples and never later than its finish or its arrival. A late upload of an old adventure does not take ground claimed since, though it still reveals it. Equal times are settled by adventure ID, so ownership never depends on commit order.
- D27: ground held by a fellow guild member is protected. A loop leaves it with its holder and takes the rest; nothing is paid or scored for protected ground, and the loop still reveals through it. Ending the membership ends the protection.

End result: Consistent cell-level ownership with no partial transactions.

Dependencies: CAPTURE, API.

Acceptance scenarios:

- **CLAIM-01** (integration): Given A foreign territory with ten cells and a capture of two; when finalize capture; then only those two change owner.
- **CLAIM-02** (integration): Given Two players capture overlapping cells concurrently; when commit both requests; then results obey documented ordering without deadlock-induced partial writes.
- **CLAIM-03** (integration): Given A failure during finalization; when roll back; then no discovery, ownership, XP or final result is partially committed.
- **CLAIM-04** (integration): Given Ground captured today and an older adventure around it uploaded afterwards; when finalize the late adventure; then the owner keeps the ground; the late uploader still sees it revealed and earns no capture XP for it.
- **CLAIM-05** (integration): Given Two players' adventures with the same activity time; when commit them in either order; then the same adventure owns the ground both times.
- **CLAIM-06** (integration): Given Two players taking the same ground back and forth; when finalize within 24 hours and again after 24 hours; then ownership moves every time; each player is rewarded for a cell at most once in 24 hours.
- **CLAIM-07** (integration): Given A guild member's ground, a rival's ground and unowned ground inside one loop; when finalize the loop; then only the rival's and unowned cells change hands, the result reports the protected count, and XP is paid for taken cells only.

## XP: Authoritative unique rewards

Owner: Ismar. Milestone: M2. Status: **planned**.

Goal: Reward confirmed first discoveries exactly once.

Rules:

- First-discovery identity is user + cell + reason, independent of expedition.
- Only authoritative expedition finalization updates confirmed totals. Discovery-only XP ships in M2 without capture; M4 extends that transaction with ownership.
- Profile level derives from the approved reward/level schedule.
- First-discovery base XP and uniqueness remain consistent per user/cell across all modes; mode-based activity/goal rewards are separate reward reasons.
- xp-rules-v1 (trial, D07): 10 XP per newly physically discovered cell; cumulative XP to reach level n is 50 x n x (n - 1). One player level derives from the total of all XP reasons; discovery, capture, quests and achievements are separate ledger reasons. A ledger row stores its amount and rules version and is never rewritten; earned XP is permanent. No daily or per-expedition discovery cap.

End result: A durable ledger whose totals cannot be inflated by replay or concurrency.

Dependencies: API, FOG.

Acceptance scenarios:

- **XP-01** (integration): Given Two different expeditions for one user reveal the same new cell; when finalize concurrently; then award one first-discovery reward total.
- **XP-02** (integration): Given A finalized expedition; when submit its identical payload repeatedly; then return the same result without additional XP.
- **XP-03** (ui): Given A pending expedition; when view profile; then pending XP is separate from confirmed XP.
- **XP-04** (integration): Given A cell already rewarded during a walk; when revisit it during running and cycling; then grant no additional first-discovery reward in either mode.
- **XP-05** (domain): Given Players with total XP of 0, 99, 100, 299, 300, 999, 1000, 4499, 4500, 18999 and 19000; when read their level; then the levels are 1, 1, 2, 2, 3, 4, 5, 9, 10, 19 and 20.
- **XP-06** (integration): Given A player who discovers 300 new cells in one expedition and 200 more in another expedition the same day; when both expeditions finalize; then the player has 5000 discovery XP with no daily or per-expedition cap, the ledger rows keep their amounts and rules version, and later losing or never owning any territory removes nothing.

## SYNC: Durable outbox and retry

Owner: Ismar. Milestone: M2. Status: **planned**.

Goal: Eventually deliver completed expeditions without duplicate effects.

Rules:

- Retry with bounded backoff under the original account and ID.
- Continue after summary closes.
- Preserve immutable payload; handle response loss, offline state and expired auth.
- The sample cap limits submission, never recording: no recorded sample is dropped. Near the cap the app finishes the expedition and continues in a new expedition with its own segment and no bridged gap (D06).
- A rejection, terminal or retryable, never deletes recorded samples: the walk stays stored on the device with its reason until the player discards it. A held clock_ahead walk is retried automatically after the clock agrees (D16).

End result: Each queued walk reaches a visible confirmed or rejected state.

Dependencies: STORE, API, XP.

Acceptance scenarios:

- **SYNC-01** (integration): Given A walk finished offline; when restart, close summary, then reconnect; then submit persisted work and show its authoritative result.
- **SYNC-02** (integration): Given Server commits but its response is lost; when restart and retry; then recover one result and one reward.
- **SYNC-03** (integration): Given A terminal rejection; when run the worker again; then show reason without retrying forever or blocking unrelated valid entries.
- **SYNC-04** (integration): Given A recording that reaches the per-expedition sample limit while the player keeps moving; when the app warns, finishes the expedition and continues; then every recorded sample is stored and eventually confirmed, the continuation starts a new segment with no cells discovered across the split, and the player is told what happened.
- **SYNC-05** (integration): Given A walk held by clock_ahead and another rejected as invalid_time; when sync, restart the app and later correct the phone clock; then all samples of both walks stay stored, the player sees each reason, the held walk is confirmed automatically once the clock agrees, and the rejected walk is deleted only when the player discards it.

## RECONCILE: Multi-device reconciliation

Owner: Hanan. Milestone: M2. Status: **planned**.

Goal: Display current server state without losing personal progress.

Rules:

- Use versioned snapshots or cursors with pagination and deletion handling.
- Stale caches cannot overwrite newer ownership.
- Rollback rejected provisional overlays.

End result: Two devices converge to the same confirmed discoveries, ownership and totals.

Dependencies: SYNC, FOG.

Acceptance scenarios:

- **RECONCILE-01** (integration): Given A second device with no local walks; when sign in and synchronize; then download existing confirmed discovery and XP.
- **RECONCILE-02** (integration): Given A stale ownership cache; when apply newer results then an older response; then retain newer ownership and permanent personal discovery.
- **RECONCILE-03** (ui): Given A rejected provisional claim; when reconcile the server result; then remove the claim preview without erasing confirmed discovery.

## PROFILE: Profile, history and summaries

Owner: Ismar. Milestone: M5. Status: **planned**.

Goal: Explain progress and every expedition outcome.

Rules:

- Validate profile edits.
- Show pending, accepted and rejected outcomes distinctly.
- History must paginate without duplicate or missing expeditions.
- Full profile adds server-confirmed coin balance, inventory/shop links, achievements and statistics; never merge pending rewards into spendable balance.
- Show the saved Walker, Runner or Cyclist specialization; allow free changes without resetting XP, wallet, inventory or history.
- Usernames are unique, changeable, moderated in-game display names and are the name shown on territory (D17). Creation and changes are validated server-side, with distinct uniqueness and moderation messages. Allowed characters, length, normalisation, reserved words, moderation policy and change frequency are open and must not be invented.

End result: Editable identity, confirmed level/XP and recoverable expedition history.

Dependencies: PROGRESS, WALLET.

Acceptance scenarios:

- **PROFILE-01** (ui): Given Confirmed and pending expeditions; when open profile and history; then show confirmed totals and separately labeled pending estimates.
- **PROFILE-02** (ui): Given A rejected result and an invalid display name; when open summary and save the edit; then show rejection reason and reject invalid profile input.

## PRIVACY: Server access control

Owner: Ismar. Milestone: M2. Status: **planned**.

Goal: Keep tracks, discovery and hidden ownership private.

Rules:

- RLS restricts private rows to their owner.
- The territory projection is bounded and returns territory only inside the requesting player's revealed map, labelled with the owner's display name and current appearance (D15 as amended by D24); the one exception is the guild's map (TEAM), a picture for its members without any place; private routes, exact live location, identity links and activity media remain audience-controlled.
- Block direct reward/ownership writes; never ship server secrets.

End result: Two-user isolation verified against a real test backend.

Dependencies: AUTH, API.

Acceptance scenarios:

- **PRIVACY-01** (integration): Given Two users with different discoveries and private activity histories; when query tracks, discoveries, identity links and public territory as the other user; then deny private rows and unauthorized identity/media; return territory only inside the querying user's revealed map, labelled with display names and no account identifiers.
- **PRIVACY-02** (integration): Given An authenticated client; when directly write XP or ownership; then database authorization rejects it.
- **PRIVACY-03** (integration): Given Two players where one has equipped a customized appearance; when the other reads the territory without having revealed the first one's ground, then after revealing it; then no appearance is returned before the ground is revealed, and afterwards only the worn items and character are returned, never an account id, wallet, inventory, entitlement or timestamp.

## DELETE: Retention and account deletion

Owner: Ismar. Milestone: M9. Status: **planned**.

Goal: Let players remove private data with defined retention.

Rules:

- Define retention before production collection.
- Deletion clears local data and handles server references deliberately.
- Redact coordinates and credentials in routine logs.
- Raw GPS samples are deleted 90 days after the server received the adventure (D28), by a daily batched job. One explicit anti-abuse hold may keep a flagged adventure's samples for at most 30 more days. Confirmed history, rewards, discoveries and totals do not depend on raw samples, and no gameplay feature may extend this retention.
- Terminal push outbox rows and push tickets are removed after 30 days; resolved moderation reports 12 months after resolution without the reporter's identity after erasure.

End result: Documented, exercised removal of user data and expiration of retained tracks.

Dependencies: STORE, PRIVACY.

Acceptance scenarios:

- **DELETE-01** (integration): Given A player with tracks and queued work; when delete the account; then remove private data and local queue under the documented ownership/reference policy.
- **DELETE-02** (integration): Given Tracks older than the approved retention period; when run retention cleanup; then delete eligible tracks without corrupting retained reward totals.

## ACCESS: Safe and accessible interaction

Owner: Ismar. Milestone: M1. Status: **implemented**.

Goal: Support understandable walking without unsafe attention demands.

Rules:

- Explain location use (showing the player while the app is open, recording only during adventures) and safe/private access boundaries.
- Use readable text, accessible labels and adequate targets.
- Do not promise safe/public routing.
- Onboarding's location step explains that location shows the player on the open Map and records only during an adventure, and asks players to stay aware of their surroundings without promising safe routes; the idle Map shows no permanent explanation. A location request that onboarding did not settle is preceded by the same explanation in context (decided by Ismar, 8 December 2026, updated for D21).
- The in-context explanation is shown at most once per phone. A permission the system later returns to undecided (for example iOS "Allow Once" after the app closes) goes straight to the system prompt (requested by Ismar, 10 December 2026).

End result: Core flows usable with a screen reader and without continuous map attention.

Dependencies: NAV.

Acceptance scenarios:

- **ACCESS-01** (device): Given A new player; when complete onboarding with a screen reader; then understand location use and safety; reach start/pause/finish controls.
- **ACCESS-02** (device): Given Large text or a narrow screen; when open all core screens; then essential text and actions remain readable and reachable.
- **ACCESS-03** (ui): Given A signed-in player on the map who postponed location in onboarding and has not started a walk; when read the map screen, then start, pause and finish a walk using only labeled controls; then the idle map shows no permanent location explanation; before the location request an explanation says location shows the player on the map while Wayborn is open without being recorded, that the route is recorded only during an adventure the player starts, even when the screen is locked or another app is open, and asks the player to stay aware of their surroundings without promising safe routes; start, pause and finish are labeled buttons at least 44 px high.
- **ACCESS-04** (ui): Given A player who already saw the explanation on this phone and whose permission is undecided again; when reopen the app and ask for their location; then no Wayborn confirmation is repeated; only the system permission prompt applies.

## RELEASE: Operational release readiness

Owner: Ismar. Milestone: M9. Status: **planned**.

Goal: Ship a recoverable and measured mobile release.

Rules:

- Separate development/staging/production.
- Prove backup/restore and rollback.
- Measure long-walk memory, battery and responsiveness against recorded budgets.
- Disable reward-producing development controls.

End result: A reproducible release with recorded device evidence and recovery procedures.

Dependencies: STARTUP, SYNC, BACKGROUND, TERRITORY, ACTIVITY, PROFILE, WALLET, GOALS, COSMETIC, CHALLENGE, FEED, TEAM, COMPETITION, EVENT, NOTIFY, DELETE, ACCESS, CYCLING, SPECIALIZATION, MODE_REWARDS.

Acceptance scenarios:

- **RELEASE-01** (integration): Given A production build; when inspect configuration and developer controls; then no server secrets or reward-producing simulation controls are exposed.
- **RELEASE-02** (integration): Given A staging backup and failed deployment; when restore and roll back; then recover consistent data and executable service.
- **RELEASE-03** (device): Given The maximum supported expedition; when walk on supported physical devices; then meet documented budgets and retain the full durable track.

## CHALLENGE: Challenges and achievements

Owner: Hanan. Milestone: M5. Status: **planned**.

Goal: Recognize confirmed exploration milestones.

Rules:

- Derive completion from confirmed events.
- Version challenge definitions; prevent repeated unlocks.
- Achievements are permanent; daily/weekly objective windows and claims are specified by GOALS.

End result: Durable challenge progress and achievements.

Dependencies: XP.

Acceptance scenarios:

- **CHALLENGE-01** (integration): Given A completed challenge event; when replay it after restart; then award and unlock once.
- **CHALLENGE-02** (integration): Given A pending or rejected expedition; when evaluate challenge progress; then do not count it as confirmed completion.

## COSMETIC: Inventory and cosmetics

Owner: Ismar. Milestone: M5. Status: **planned**.

Goal: Let players personalize their character.

Rules:

- Persist earned unlocks across devices.
- Cosmetics do not silently modify movement/capture rules.
- No payments assumed.
- Price and availability come from server catalog; purchase debits and unlocks atomically with a stable idempotency key.
- Personal appearance (base character, skin tone, hairstyle, hair colour, eye colour, facial hair and face detail) is free, never sold, saved with the worn items in one transaction, validated by the server, and open to every combination on both base characters (D24).
- Customize has three groups that share one preview: You (body, hair and face), Clothes (head, shirt, pants, shoes and pack) and Camp (backdrop, pet and flag). Hair and Face preview the character with a bare head so they can be judged; Body and Clothes show the whole character as they are dressed, from the front or from behind, and Body a picture of them in each body.
- Everything of a kind stands in rows of four that scroll down: the player's own things first, then what isn't theirs yet: what the Shop sells by price, what is earned with the nearest first, and secrets last. Trying something on never saves it, and what isn't the player's can't be saved.
- What the Shop sells can be bought in Customize at the server's price, with the coins that would be left and the pieces that come with it said before. It stays on the player as a preview until they save or undo, and is theirs either way. Without enough coins only what is missing is said, and there is no button.
- What is earned says what to do and how far the player is, and opens the achievement, the level rewards or the mastery path it comes from.
- A piece of the newest season that the player doesn't have is only its shadow with a question mark and one short hint. Customize never shows, writes or reads aloud its name or where it is from. Pieces of older seasons are not shown to players who don't have them.
- Up to six of the player's own shirts and pants hang in the tent, the newest first, without the ones on the player.
- Collection holds what the player earned: the cabinet of achievements, where each place opens what to do, how far they are and what it gives, and their honors. Clothes are in Customize. A server without progression keeps the released Collection.
- The Founder's Crown is a permanent, immutable server-side entitlement granted by migration to two named accounts (D24). It is never sold, unlocked or shown to anyone else, is in a founder's inventory by default, can be worn and removed freely, is visible to other players when worn, and gives no gameplay advantage. No role, sign-up date or administrator status grants it.
- The small avatar chips (Friends, Find players, Inbox, Activity feed, Profile and Settings identity, territory owner labels) show the player's face, with both eyes, glasses, beard and the lower hat or hair visible and the headwear never filling the chip, for both bases, every hairstyle and every headwear. The World Map character is drawn from the same layer data as the saved appearance: skin tone, hair style and colour, eye colour, glasses, freckles, blush, stubble, moustache, beard and worn items are recognisable at the existing sprite size, in whole pixels, with the shipped size and map anchor unchanged, and on the masculine body the shipped outline. A detail never vanishes against the chosen skin or hair.
- "No hat", the headscarf, the Trail skirt and all 21 hairstyles are free for everyone. The other new clothes are sold at the prices Ismar approved on 24 December 2026, or are given only by an achievement: Spark runner for the first loop, Wind cape for 50 adventures, Map poncho for 5,000 places and Firefly lantern for 30 collected daily goals. Players who already have the achievement receive the clothes with the update.
- Animated clothes move wherever the character stands large, and on the player's own map character while nothing is being recorded. They stand still during an adventure and with Reduce Motion. They never change XP, distance or territory.
- An app from before the clothes is never told about them: a worn one reads as that slot's starter and new hair as the closest it knows. Saving that stand-in back keeps the real choice.
- Wherever a character is drawn larger than the Map's marker they are 21 by 30 cells and smile, until their player picks another face. A beard stands out from every skin in every hair colour (contrast at least 1.75), glasses, freckles and rosy cheeks can each be told apart, glasses are black with pale lenses on every skin, there and on the Map, and no clothes read as skin where they touch it. All saved looks, free options and prices stay as they are, and the Map's marker keeps its size and, on the masculine body, its face.
- Shirts, pants, shoes and packs are separate pieces and mix freely. A player who owns an outfit owns all of its pieces, however and whenever the outfit came to them; its pieces are never sold alone. The Shop tries an outfit on whole; in Customize a shirt is chosen by itself and the pants and shoes stay. Everyone owns the Khaki pants, the Trail skirt and the Trail boots. Four new pieces are sold in the Shop at the prices Ismar approved on 25 December 2026: Sneakers 80, Jeans 90, Rain boots 100 and Snow boots 120 coins.
- The Meadow dress, the Starlight gown and the Overalls are worn without pants; the pants of the saved look are kept, and picking pants puts a shirt back on. Clothes that reach the ground cover pants or shoes, and Customize says so.
- The update changes no saved look: every player wears the pants and shoes their outfit always had until they pick others. The Map's marker shows the chosen pants and shoes in its own size; under the Map poncho the pants don't show at that size.
- Twelve faces are free for everyone, are saved with the look and are seen by everyone who sees the character large: Smile, Laugh, Happy, Wink, Cheeky, Smirk, Calm, Shy, Surprised, Sleepy, Sad and Angry. Smile is the face of everyone who never picked one. The eyes keep their white, and nothing on the cheeks touches the mouth.
- An app from before the separate pieces is never told about them. A new outfit saved there brings its own pants and shoes; any other save there keeps the pants, shoes and face.
- The two bodies differ wherever a character is drawn, with the same clothes and hair. The feminine body has red lips, level and lighter brows, a lash beside each open eye that nothing covers, and a narrower chin unless a beard covers it. Its shoulders and arms are one pixel narrower on each side, and jackets and coats go in at the waist, from the front and from behind. Packs that would hide the narrower arms from behind are one pixel narrower on each side too. On the Map's marker its eyes are taller, its lips are red and its arms are one pixel narrower. The masculine body keeps every pixel. All clothes, hair, faces and details fit both, and nobody has to get anything again.
- Picking Feminine also gives long hair while the saved look is masculine with the Explorer crop, which everyone starts with, and the player has not picked hair in this visit to Customize. Picking Masculine again before saving gives the crop back. Any other hair stays.

End result: Authorized inventory and persistent selected appearance.

Dependencies: PROFILE, WALLET.

Acceptance scenarios:

- **COSMETIC-01** (integration): Given An unlocked cosmetic; when equip then sign in on another device; then show the same selection.
- **COSMETIC-02** (integration): Given A locked item; when attempt to equip by API; then reject without changing gameplay or selection.
- **COSMETIC-03** (ui): Given A signed-in player on the default look with enough coins for a shop item; when preview and buy it, equip it in Customize and reload; then buying charges the server price once without equipping, a preview changes nothing until saved, and the saved look persists on Profile and in the collection.
- **COSMETIC-04** (ui): Given A signed-in player on the shipped character; when open Customize, change the base, skin tone, hair, hair colour, eyes, facial hair and detail in You, look at Clothes, save, reload and undo another change; then the groups share one preview, Save stores everything once, the saved appearance persists, Undo returns to it, and every option is available on both bases.
- **COSMETIC-05** (integration): Given A player with the shipped character; when save appearances through the API, including unknown values, unknown fields, wrong types and repeated saves; then valid options are saved for free in one transaction with the worn items, partial changes keep the other fields, invalid input changes nothing, an unchanged save keeps its timestamp, and no direct table write is allowed.
- **COSMETIC-06** (integration): Given An account that is not entitled to the Founder's Crown; when look for it in the catalog and try to buy it, wear it, insert it into the inventory or earn it by achievements; then it is absent from the catalog, purchases and equips are refused, even a full-rights insert is rejected, no achievement grants it, and the account cannot create an entitlement.
- **COSMETIC-07** (integration): Given The two founder accounts named by the migration and an entitled test account; when open the state, wear and remove the crown, buy it, and try to change or delete the entitlement; then the crown is in their inventory by default and in the catalog as a founder reward, it can be worn and removed freely with no effect on coins, XP or goals, it cannot be bought, and the entitlement cannot be changed or deleted while the account exists.
- **COSMETIC-08** (ui): Given A signed-in player without the crown, then the same account after being entitled; when open Clothes, wear the crown, save and take it off again; then the crown is absent before and present after, wearing and removing it is free, and it stays among their clothes afterwards.
- **COSMETIC-09** (domain): Given Every combination of base, hairstyle and headwear, and a set of faces with glasses, beards, freckles and blush; when draw the circular face chip; then both eyes and a large part of the face are in the chip, the eyes are near its middle, the headwear fills less than half of it, and the face details of the saved appearance are inside it.
- **COSMETIC-10** (domain): Given Representative saved appearances across both bases, all skin tones, hair colours, hairstyles, glasses, facial hair, freckles, blush and every headwear; when draw the World Map character; then each face detail, hairstyle and colour is visible and different from the others for every skin tone, glasses and beards stand out from the skin, the sprite size and anchor are exactly those of the shipped sprite and so is the outline of the masculine body, the default character is unchanged, and the reviewed images still match.
- **COSMETIC-11** (domain): Given Every hairstyle with every hat and outfit on both base characters; when draw the character large and on the map; then each picture is exactly the one the approved design draws.
- **COSMETIC-12** (domain): Given The eight pieces that move; when draw every frame of the map character; then each frame is exactly the one the approved design draws.
- **COSMETIC-13** (ui): Given A player wearing a hat in Customize; when choose No hat, then open Hair; then the player's own hair appears and is the first tile, all 21 hairstyles stand in rows, and the mirror of Hair shows the head bare while the saved hat stays in Clothes.
- **COSMETIC-14** (ui): Given A player with coins in the Shop; when try on new clothes in every group; then the clothes are sold among the earlier ones at their price, the trader describes them in three short lines, and a piece that moves also moves in the mirror.
- **COSMETIC-15** (ui): Given A player wearing animated clothes; when open the Map, start an adventure, and open the Map again with Reduce Motion; then the clothes move while nothing is recorded, hold still during the adventure, and never move with Reduce Motion.
- **COSMETIC-16** (integration): Given A player wearing new clothes and new hair, and an app from before the clothes; when read the state in the older app and save what it shows, then really change one thing there; then the older app sees only things it can draw, its save keeps the real clothes and hair, and only the real change is stored.
- **COSMETIC-17** (integration): Given A new player, a player with coins, and a player who closed a loop before the update; when read the wardrobe, save free and unowned clothes, buy a piece twice, and run the update again; then the free things are owned and the rest has its approved price, an unowned piece changes nothing, a piece is paid once, others see what is worn, and earned clothes arrive once with their reward page.
- **COSMETIC-18** (domain): Given Every hairstyle, hat, shirt, pair of pants, pair of shoes and pack, with every face, beard, detail, eye colour and skin; when the app draws the character from the front and from behind; then every pixel is that of the approved drawing, 21 by 30 cells with the feet on the ground, and moving clothes fit the same body.
- **COSMETIC-19** (domain): Given Any skin and any hair colour; when the player has no beard, or picks a beard or a detail; then the face smiles, a beard stands out from the skin, and every choice looks different from the others in the round portrait.
- **COSMETIC-20** (domain): Given Any outfit on any skin; when the app draws the character; then no cloth reads as bare skin where it touches skin, and the Duster coat is deep teal on the character and on the Map.
- **COSMETIC-21** (domain): Given A player in any outfit from before the separate pieces; when draw them large and on the Map; then they wear the pants and shoes of that outfit, the Map's marker is pixel for pixel the earlier one, and every other pair of pants or shoes looks different while the marker keeps its size, except pants under the Map poncho, which the marker is too small to show.
- **COSMETIC-22** (domain): Given The dress, the gown and the overalls; when add any pants; then the character looks the same, and clothes that reach the ground cover the shoes too.
- **COSMETIC-23** (domain): Given Any skin, body, beard and detail; when pick each of the twelve faces; then all twelve look different in the round portrait, nothing on the cheeks touches the mouth, and the clothes stay as they are.
- **COSMETIC-24** (integration): Given Players who owned outfits before the update, a new player, and a player with coins; when read the pieces, buy an outfit and buy one new piece; then each outfit brings all of its pieces once, everyone has the three free ones, the four new ones cost 80, 90, 100 and 120 coins, a piece of an outfit is not for sale, and an unowned piece changes nothing.
- **COSMETIC-25** (integration): Given A saved look with its own pants, shoes and face, and apps from before them; when read and save the look in each older app, first unchanged and then with another outfit; then the older apps see only what they can draw, an unchanged save keeps everything, and another outfit brings its own pants and shoes.
- **COSMETIC-26** (integration): Given A player; when save a face, then an unknown one; then the face is saved for free and others see it with the pants and shoes, and an unknown one changes nothing.
- **COSMETIC-27** (ui): Given A player with several shirts, pants and shoes in Customize; when pick a piece of each, turn the character around, put on a dress, pick pants again, save and reload; then each choice is only a preview until it is saved, the pack is shown from behind, the dress says it is worn without pants, the pants put the shirt back on, and the saved pieces stay.
- **COSMETIC-28** (ui): Given A player in Customize; when open Face, pick a face and glasses, tap the glasses again and save; then twelve faces and every beard are shown on their own face in the mirror, the second tap takes the glasses off, and the saved face stays.
- **COSMETIC-29** (ui): Given A player with coins in the Shop; when try on an outfit, then the jeans, and buy the jeans; then an outfit is tried on with its own pants and shoes, the jeans go with everything else they wear, and wearing them after buying changes only the pants.
- **COSMETIC-30** (domain): Given Every hairstyle, shirt, skin and face; when draw the same look on the masculine and the feminine body, large from the front and from behind and on the Map; then the feminine one is narrower at the shoulders and arms but never wider or shorter, has level brows over the eyes, a lash beside an open eye and a narrower chin, every part of it is outlined, moving clothes keep to it, and the masculine one is unchanged.
- **COSMETIC-31** (ui): Given A masculine player with the Explorer crop in Customize; when open Body, pick Feminine, then Masculine, pick a hairstyle, pick Feminine again and save; then both bodies are shown as pictures of the player, the whole character stands in the tent and can turn around, Feminine first brings long hair and Masculine gives the crop back, a hairstyle the player picked stays, and the saved body and hair persist.
- **COSMETIC-32** (ui): Given A player in Customize with 210 coins and a few shirts and pants; when look at the rows, try on a shirt for 200 coins, take it off, try a dress for 240, open the Shop from the shirt, come back, buy the shirt and save; then their own things come first in rows of four and hang in the tent, a try-on saves nothing, the note says 10 coins would be left and what comes with it, the dress only says 30 more coins are needed, the Shop opens with the shirt on, one purchase is charged at the shown price, the shirt stays on as a preview, and saving wears it.
- **COSMETIC-33** (ui): Given A player without the Wind cape, a piece of the running season, one of an older season and the Founder's Crown; when tap the cape, follow it, and tap the question mark; then the cape is tried on, says 32 of 50 and opens its achievement in Collection, only the running season's piece is there as a shadow, last among the head pieces and with one hint, and nothing on the screen or for a screen reader names it, a season or the crown.
- **COSMETIC-34** (ui): Given A player with one of five achievements unlocked; when open Collection, tap a shadow in the cabinet, a trophy and the lantern, then Honors; then Collection has Achievements and Honors and no clothes, the list has the nearest first, each place says how far it is and what it gives, and the unlocked piece is shown on the player in Customize without being saved.

## CHEST: Exploration chests

Owner: Hanan. Milestone: M10. Status: **planned**.

Goal: Provide optional exploration rewards after MVP.

Rules:

- Define placement, eligibility and reward balance before implementation.
- Server verifies claim and grants each eligible reward once.
- Use explicit chest visibility policy separate from public territory; private chest eligibility never leaks through public board queries.

End result: Server-confirmed eligible chest rewards without replay farming.

Dependencies: XP, PRIVACY.

Acceptance scenarios:

- **CHEST-01** (integration): Given An eligible discovered chest; when claim concurrently twice; then grant one reward.
- **CHEST-02** (integration): Given A hidden or ineligible chest; when query or claim it; then do not disclose hidden placement or award a reward.

## TEAM: Teams and social privacy

Owner: Ismar. Milestone: M7. Status: **planned**.

Goal: Enable opt-in group play without exposing raw movement.

Rules:

- Authorize membership, invitations and roles.
- Define capture aggregation semantics before team ownership changes.
- Provide privacy settings, blocking/reporting and moderation.
- Display each member’s saved Walker, Runner or Cyclist specialization separately from Leader, Officer or Member permissions.
- Specialization changes update the guild badge and future defaults only; they never grant permissions or rewrite historical contributions.
- A player belongs to at most one guild (D26). Joining is by approved request or an open guild, or by a friend's invitation; a guild holds at most 30 members; a player who leaves or is removed waits 24 hours before joining or creating another guild; a disbanded guild's members do not wait.
- Leader, Officer and Member permissions are enforced by the server: the Leader edits the guild, changes roles, transfers leadership and disbands; Officers approve requests, invite friends and remove Members; a Member can only leave. A Leader cannot leave until leadership is transferred.
- The page for inviting friends lists only friends who can be invited. A friend who is in a guild, this one or another, is not on it (change 0057). Only the Leader and Officers learn this from the page, for their own friends, without which guild it is.
- A guild's area is the union of its current members' currently owned cells and a member's contribution is the area of the cells that member currently owns. Individual ownership stays the source of truth: no cell is counted twice, and leaving a guild moves no ground to anyone.
- Roster, contributions, requests and guild ground are visible to current members only. As places on the Map, guild ground is returned only inside the viewer's own revealed map; the picture in the hall is the exception below. Others see the name, emblem, description, leader, member count and area. Raw tracks, cells and live positions are never returned.
- Membership changes are logged and roster snapshots are immutable, so archived results are never rewritten by later joins, leaves or removals.
- A block never changes who is in a guild: members who block each other stay, see each other's names and contributions, but not each other's appearance or profile, and have no direct interaction; Leader and Officer management (roles, removal, transfer) is unaffected. A block still hides a guild from, and refuses requests by, someone outside it.
- A player's guild (name and emblem) appears on their profile for their friends and fellow members only. The map can draw the viewer's guild ground with an edge in one guild colour as an optional layer; owners keep their own color, names and portraits, nothing is drawn outside the revealed map, and individual ownership stays the source of truth.
- On the guild's own member list a plus sends a friend request to a member who is not a friend yet, in every role (change 0059). A member who already asked the player can be accepted there, and a sent request reads Requested. There is no plus for the player, a friend or across a block. Limits, silent declines and consent are those of FRIENDS: the other player still has to accept.
- On the guild's own member list a tap on another member opens their profile, with what profiles show today. There is none for the player's own row or across a block (change 0061).
- In their own guild the player always stands in the look they saved last, in the hall and in the member list, as soon as the save is confirmed (change 0061).
- Opening the own guild, one of its pages or the app again asks for the members once more, so everyone stands there in what they wear now. The last answer stays on screen meanwhile and when the server can't be reached (change 0061).
- The map on the hall's wall and the Guild territory page show the ground of every current member in that member's color, also where the viewer has never been (change 0071, amends D15 and D26). The server draws it: the phone receives small squares, who holds them, names, areas and colors, never a cell, a coordinate or an account, and ground far apart is drawn closer together. A member without a chosen color, or across a block, has the guild's color. Leaving the guild ends it at once.

End result: Consistent team views limited to authorized members and chosen visibility.

Dependencies: PRIVACY, CLAIM, FRIENDS, SPECIALIZATION.

Acceptance scenarios:

- **TEAM-01** (integration): Given A removed member; when request team-only data; then deny access and reconcile cached membership.
- **TEAM-02** (integration): Given A player who has not opted into social visibility; when view team maps or public APIs; then do not expose precise live location or raw traces.
- **TEAM-03** (integration): Given An abusive interaction; when block and report the sender; then enforce blocking and create a reviewable moderation report.
- **TEAM-04** (integration): Given A guild Member with Walker specialization; when switch specialization to Cyclist; then update the guild activity badge while permissions and recorded contributions remain unchanged.
- **TEAM-05** (integration): Given A signed-in player with a display name who is in no guild; when create a guild with a valid, unique name, a description and an emblem, then try to create a second guild with another name or reuse the first name in other letter case; then they become its Leader and sole member; the second creation, a duplicate name and an invalid name are refused and nothing else changes.
- **TEAM-06** (integration): Given A guild by request, an open guild and a guild that already has 30 members; when a player requests to join each; then the request guild holds a pending request only a Leader or Officer can accept or decline, the open guild admits at once, the full guild refuses, and a player already in a guild cannot request.
- **TEAM-07** (integration): Given An Officer and a Member of a guild and a friend and a non-friend of the Officer; when each tries to invite the friend and the non-friend, and the invited players answer; then only a Leader or Officer can invite, only a friend can be invited, only the invitee can accept or decline, and accepting joins the guild exactly once.
- **TEAM-08** (integration): Given A guild with a Leader, an Officer and two Members; when each role attempts promotion, demotion, removal, leadership transfer, edit, disband and leaving; then only the Leader changes roles, transfers, edits and disbands; an Officer removes only Members; a Member can only leave; the Leader cannot leave before transferring; unauthorized attempts change nothing.
- **TEAM-09** (integration): Given A member who leaves, a member who is removed and the members of a disbanded guild; when each tries to join another guild at once and again after 24 hours; then leaving and removal impose the 24-hour wait, disbanding does not, and a removed member immediately loses the roster, requests, invitations and guild ground.
- **TEAM-10** (integration): Given Two members who own cells, one cell recaptured by the other member, and a member who then leaves; when read the guild area and each contribution; then the area counts every cell once, contributions sum to the area, a recaptured cell moves to the recapturer and a departing member's cells leave the guild without transferring to anyone.
- **TEAM-11** (integration): Given A non-member, a member and a player with a block; when request guild details, roster, requests and guild ground; then a non-member gets only the public summary and never cells, a member gets cells only inside their own revealed map, and a blocked player is not shown the guild's leader or admitted around the block.
- **TEAM-12** (integration): Given A roster snapshot taken for a guild and members who then leave or switch guilds; when read the snapshot and the membership log; then the snapshot and log entries are unchanged and cannot be edited by players, and the switching member's contribution appears in the new guild only from the switch.
- **TEAM-13** (integration): Given Guild invitations, join requests, acceptances and removals; when the events are created and the push worker claims them; then each creates one inbox event for the right audience, push uses a generic guild message and honours the guild preference, quiet hours and blocks, and older apps' inbox lists are unchanged.
- **TEAM-14** (integration): Given A guild with an abusive name or member; when a member reports the guild or a player, and an operator disbands the guild; then a reviewable report is stored, the operator action ends membership without a wait, and nothing is deleted from players' own discovery or ownership.
- **TEAM-15** (integration): Given Two members of a guild, one of whom blocks the other, and a Leader; when each views the guild and the Leader manages the blocked member; then both stay members with the roster and contributions intact, appearance and profile are withheld across the block, and role changes, removal and transfer still work.
- **TEAM-16** (integration): Given A guild member, their friend, a fellow member who is not a friend and a stranger; when each views the member's profile, and the member leaves or the guild is disbanded; then friends and fellow members see the guild's name and emblem, a stranger does not, and nothing remains after leaving or a disband.
- **TEAM-17** (ui): Given Territory owned by the viewer, a guild mate and a rival inside the revealed map; when the guild layer is on and off; then guild ground is marked for the viewer and the mate only, owners, names, shapes and portraits are identical in both modes, and a player outside a guild has nothing marked.
- **TEAM-18** (integration): Given a Leader with friends in their guild, in another guild, without a guild and blocked, and strangers in guilds; when the Leader and a Member ask who can be invited, and one friend's guild disbands; then name to the Leader exactly the friends who are in a guild, refuse the Member, refuse an invitation to someone in a guild, and allow it again once they are in none.
- **TEAM-19** (ui): Given a guild member whose fellow members are a friend, a stranger, someone who already asked them and someone behind a block; when they open the member list, add the stranger while requests are refused, while offline and then normally, and accept the one who asked; then only strangers have a plus, a refusal or lost connection is explained and keeps the plus, a sent request reads Requested, and accepting makes them friends.
- **TEAM-20** (ui): Given a guild member whose fellow members are a stranger and someone behind a block; when they tap the stranger, go back, and look for a way to open their own row and the blocked one; then the stranger's profile opens and Back returns to the member list, and neither the own row nor the blocked one opens a profile.
- **TEAM-21** (ui): Given a guild member who has seen their guild since the app opened; when they save other clothes and return to the guild without opening the app again; then they stand in the hall and in the member list in the new clothes.
- **TEAM-22** (ui): Given a guild member who has seen their guild since the app opened, and another member who then saved other clothes; when they open the guild again without opening the app again; then the other member wears the new clothes.
- **TEAM-23** (integration): Given A guild whose members hold ground the viewer has not explored, one of them far away and one across a block, and a rival; when the viewer opens the hall, Guild territory and the Map, asks the server directly, and a member leaves; then the hall and the page show every member's ground in their color and nothing of the rival; the answer holds no cell, coordinate or account; the Map shows only explored ground; a non-member gets nothing, and whoever leaves takes their ground along.

## MODE: Walk, Run and Cycle activity selection

Owner: Hanan. Milestone: M3. Status: **planned**.

Goal: Choose a validated movement mode independently for each expedition.

Rules:

- Version walking, running and cycling validation independently; all three modes are required for full v1.
- Validate on physical devices; reject unknown modes.
- Before every start show Walk, Run and Cycle, defaulting to the saved specialization. A different choice changes this expedition only.
- Lock activity mode and rules version on start; v1 mode changes require finishing the expedition and starting another. No mid-session relabeling or implicit mixed-mode segments.
- Persist the chosen mode through pause, interruption, offline submission and retry. Reject conflicting mode changes under the same expedition ID.
- Selecting a mode is not proof of effort and never grants a reward multiplier on its own.
- Walking, running and cycling are evaluated by three separate rule sets (D05 for walking, D20 trial values for running and cycling), each with its own rules version: h3-walk-segments-v1 (4 m/s, 15 s gap), h3-run-segments-v1 (8 m/s, 15 s gap) and h3-cycle-segments-v1 (15 m/s, 10 s gap), all with the 50 m accuracy limit and 3 m jitter filter. The phone preview and the server share the same limits, a mode is only valid with its own rules version, and walking's limits never loosen to admit running or cycling.
- The mode is sent with every uploaded chunk and the commit; a chunk without a mode (an M2 client) is walking. A request that names another mode or rules version under an existing expedition ID is refused as a conflict and changes neither the stored mode nor its rewards.
- Updating an M2 install keeps every stored adventure and queued or half-uploaded submission; they stay walking under h3-walk-segments-v1 and complete against the updated server, which keeps accepting the M2 request shape.

End result: Correct mode-specific progress without weakening walking checks.

Dependencies: GEO, API, SPECIALIZATION.

Acceptance scenarios:

- **MODE-01** (integration): Given A trace acceptable only for running under the approved running rules; when submit it first as walking then as running; then walking rejects disallowed movement and running uses its own approved rules.
- **MODE-02** (integration): Given An unsupported mode; when submit; then reject without rewards.
- **MODE-03** (ui): Given A player whose preferred specialization is Walker; when choose Cycle before starting; then record a cycling expedition while the saved specialization remains Walker.
- **MODE-04** (integration): Given A started Run expedition saved offline; when change mode in a retry payload under the same ID; then reject the conflicting payload without changing original mode or rewards.
- **MODE-05** (ui): Given A paused Run expedition; when resume or try changing mode; then resume as Run; require finish and a new expedition to switch.
- **MODE-06** (integration): Given Run paired with the walking rules version, Walk paired with the cycling rules version, and a chunk from an M2 client that names no mode; when commit them; then the mismatched pairs are refused as unsupported_rules_version without rewards, and the chunk without a mode is evaluated and stored as walking.
- **MODE-07** (domain): Given The same fixes recorded as Walk, Run and Cycle at 3.6, 5.56, 10 and 20 metres per second, and a 12 second gap between fixes; when the phone previews each mode; then each mode counts only speeds up to its own limit (4, 8 and 15 m/s) and a gap longer than its own maximum (15, 15 and 10 s) starts a new segment that adds no distance.
- **MODE-08** (integration): Given A Cycle expedition recorded on the device, the app restarted, and the first commit response lost after the server accepted it; when synchronize and retry; then the stored mode and rules version survive the restart, belong only to the recording account, and every chunk and commit of every attempt carries Cycle unchanged.
- **MODE-09** (domain): Given A 5 km run in 25:00 active, a 1 km walk in 12:30, an 18 km ride in 60:00, and a trace with too little movement; when format the mode statistics; then they read 'Avg pace 5:00 /km', 'Avg pace 12:30 /km' and 'Avg speed 18.0 km/h', and too little movement shows no rate.
- **MODE-10** (integration): Given An M2 install holding a half-uploaded walk, a never-sent walk and an unfinished walk; when the app is updated to M3 and synchronizes; then all three are confirmed as walking with their rules version and rewards, no sample is lost, and the chunk M2 had already uploaded without a mode is accepted.

## EVENT: Ownership-reset events

Owner: Ismar. Milestone: M8. Status: **planned**.

Goal: Refresh territory competition while preserving exploration.

Rules:

- Reset ownership, never personal discovery.
- Define event boundaries for pending work and retries.
- Preserve lifetime XP, wallet, cosmetics and historical activity snapshots.
- Seasonal recapture rewards use a separate capped identity including season; never re-award first-discovery XP after ownership reset.
- D27: the reset archives and clears current ownership in one idempotent transaction when a season ends (the start of the next official season for the beta preseason). Discovery, capture reveals, XP, wallet, cosmetics and activity cards are never touched, and a reset creates one notice per player, not per-cell alerts.
- An adventure recorded before the current season began takes no ground of it but still reveals and discovers. The territory projection names its season, so an app discards a cached territory of an older season.
- D27: until Season 1 is explicitly scheduled, play happens in an open-ended beta preseason with configurable test rounds and seasons, flagged as beta. Test controls (simulated clocks, accelerated rounds, partial resets) need a database-level opt-in, only act on beta seasons and can never start, finish or reset an official season.

End result: Deterministic reset outcomes and stable expedition results.

Dependencies: CLAIM, SYNC, COMPETITION.

Acceptance scenarios:

- **EVENT-01** (integration): Given A player with owned and discovered cells; when run the reset event twice; then clear affected ownership once and preserve discovery.
- **EVENT-02** (integration): Given A pending expedition spanning an event boundary; when submit and replay after the event; then apply documented event policy and return the same result on replay.
- **EVENT-03** (integration): Given Two players owning ground and permanent progress; when reset the season twice; then ownership is archived and cleared once, one notice each, and discovery, reveals, XP and wallet are unchanged.
- **EVENT-04** (integration): Given An adventure recorded before the new season began, uploaded after the reset; when finalize; then it takes no ground and pays no capture XP, still reveals its interior, and later adventures take ground normally.
- **EVENT-05** (integration): Given A beta preseason with an accelerated round, then official Season 1 scheduled for a Monday; when run the scheduler through the round, the launch and the first official round, and try every test control on the official season and on a database without the opt-in; then the round freezes and releases once, nothing resets before the first official round, ground resets once then, eight official rounds exist, and every test control refuses.
- **EVENT-06** (domain): Given A cached territory from season 1 on a phone that has not synced since the reset; when read the cached territory; then it is treated as stale and hidden until the new season's projection arrives; discovery stays visible.
- **EVENT-07** (integration): Given Official Season 1 is not scheduled; when schedule it with and without confirmation, with too little notice, on a Tuesday, and twice; then only a confirmed, announced Monday launch succeeds, once, and the beta preseason ends at its first round.

## STARTUP: Branded loading and map-first entry

Owner: Ismar. Milestone: M1. Status: **planned**.

Goal: Open into a useful map quickly without pretending that browsing starts an expedition.

Rules:

- Use the landing-page cream/navy/gold pixel-art style; respect reduced motion.
- No forced animation delay, permission loop or infinite network-dependent splash.
- Restore local active work before following deep links. Account entry precedes the Map (D17); only location requests are contextual.

End result: A restored map/home with clear preview, loading, offline and recovery states.

Dependencies: NAV.

Acceptance scenarios:

- **STARTUP-01** (ui): Given A returning player with cached state and slow network; when open the app; then show a usable map or labeled offline preview within D10 budget; no automatic recording.
- **STARTUP-02** (ui): Given Reduced motion and an interrupted activity; when launch from a notification; then show static loading, recover activity and safely open the linked detail.

## BACKGROUND: Screen-lock activity recording

Owner: Hanan. Milestone: M3. Status: **planned**.

Goal: Allow a real run with the phone in a pocket.

Rules:

- Only an explicitly active session records in background.
- Use supported native builds and platform permissions; foreground fallback is labeled.
- OS termination cannot be promised uninterrupted tracking; recover persisted work with explicit gaps.
- Screen-lock evidence must cover walking, running and cycling before full release.

End result: Measured walking/running recording through lock/unlock on the supported device matrix.

Dependencies: LIFE, STORE, MODE.

Acceptance scenarios:

- **BACKGROUND-01** (device): Given An active permitted native run; when lock for ten minutes, unlock and finish; then retain accepted samples and correct stats without duplicate segments or rewards.
- **BACKGROUND-02** (device): Given Location access is revoked during an adventure, or was never granted; when start or continue recording; then explain that nothing is recorded, end tracking at the last accepted point without silent retries, and retain prior samples.
- **BACKGROUND-03** (device): Given OS terminates the app; when reopen; then recover persisted draft without connecting the missing interval.

## TERRITORY: Public territory map and detail

Owner: Hanan. Milestone: M4. Status: **planned**.

Goal: Show competition on the map without publishing private movement.

Rules:

- Separate personal fog from public game-board cells.
- Territory and its owner are visible only inside the viewer's revealed map (discovered plus capture-revealed cells) and show the owner's in-game display name and current appearance (D24), never a Google or real name or email (D15).
- The server returns only revealed cells, paged and rate limited, with no account identifiers and no capture time except for the viewer's own cells. Own and others' territory are distinguished; guild filtering arrives with M7.
- A rival's detail shows only the area visible to the viewer, never the zone's full size, outline or hidden share.
- A player chooses the color of their ground in Customize: green, turquoise, gold, pink, purple or white, all free, saved with their look (change 0071). Everyone who may see the ground sees it in that color. Without a choice the own ground is green and everyone else's red, as before. The name tag always says whose ground it is; color alone never does. A color never changes ownership, XP or scores.

End result: Current simplified captured areas with correct authorized detail.

Dependencies: CLAIM, PRIVACY, MAP.

Acceptance scenarios:

- **TERRITORY-01** (integration): Given A viewport containing foreign territory that is partly inside the viewer's revealed map; when open the map; then show only the revealed part with its owner's display name, show no territory, owner or outline under fog, never reveal the zone's full size or shape, and show no raw path, exact live marker or private identity.
- **TERRITORY-02** (ui): Given A newer takeover followed by a stale response; when refresh detail; then keep current version and correct own/foreign style.
- **TERRITORY-03** (integration): Given A rival who wears the Founder's Crown and another who does not, holding ground the viewer has revealed, and a stranger who has revealed nothing; when load the territory; then the viewer gets each owner's current worn look and character by display name for revealed ground only, the stranger gets none, no account identifier is sent, a later change shows on the next load, and an unknown look is drawn with the shipped character.
- **TERRITORY-04** (integration): Given An owner without a chosen color, a viewer who revealed their ground and a stranger who did not; when the owner saves each of the six colors, an unknown one, and a new look from an older app, and the viewer writes to the owner's row; then the viewer sees each saved color and the stranger none; the unknown color and the foreign write change nothing; the older app's save keeps the color; coins and items are unchanged.
- **TERRITORY-05** (ui): Given A player in Customize, and a map with their own and a rival's ground; when they pick purple, save, and open the Map; then the tent and the map strip preview it, it reads Your flag after saving, and the Map draws each owner's ground in the color that owner chose.

## ACTIVITY: Personal capture cards and zone images

Owner: Ismar. Milestone: M4. Status: **planned**.

Goal: Make every completed activity understandable and reviewable.

Rules:

- Cards use confirmed capture geometry, number of cells, start, end, active time, mode and reward result.
- Area is derived from the union of confirmed cells, not a bounding box.
- Preserve historical snapshots after later takeovers/reset; mark pending results clearly.
- Private by default; zone images are drawn on the owner's device from their own confirmed cells, with no route, endpoint or image URL. Sharing and audiences arrive with M6.

End result: A personal activity feed and detail with accurate zone image, area and time.

Dependencies: SYNC, CLAIM, PROGRESS.

Acceptance scenarios:

- **ACTIVITY-01** (integration): Given A confirmed irregular capture; when open its activity card; then image depicts the confirmed cell union with its number of cells, and the start, the end, the active time and the paused time clearly labeled.
- **ACTIVITY-02** (ui): Given That territory is later lost or reset; when open the old card; then preserve historical capture and label current ownership separately.
- **ACTIVITY-03** (integration): Given Another signed-in player; when request the capture data behind a player's zone image; then deny access; no image file or URL exists.

## WALLET: Earned coins and wallet ledger

Owner: Ismar. Milestone: M5. Status: **planned**.

Goal: Provide a durable currency balance that cannot be duplicated or overspent.

Rules:

- Server-authoritative append-only transaction ledger with stable reward/purchase keys.
- Amounts are bounded nonnegative integers; balance never goes negative.
- No paid currency, trading or client-priced purchases in v1.

End result: Confirmed coin balance with auditable rewards/spending and safe concurrent transactions.

Dependencies: XP.

Acceptance scenarios:

- **WALLET-01** (integration): Given A reward event delivered twice; when apply it concurrently; then credit exactly once.
- **WALLET-02** (integration): Given Two purchases exceed the available balance together; when submit concurrently; then only affordable transactions succeed; balance remains nonnegative.
- **WALLET-03** (integration): Given A client proposes a cheaper price or negative amount; when purchase; then use server price or reject without changing balance/inventory.

## GOALS: Daily and weekly objectives

Owner: Hanan. Milestone: M5. Status: **planned**.

Goal: Offer repeatable goals with understandable XP/coin rewards.

Rules:

- Define server-time windows, timezone presentation, late-offline policy and eligibility.
- Use confirmed activity events only; reward once per user/objective/window.
- Show progress, completion, claimed state and time remaining; do not double-credit replays.
- Mode-specific distance/time targets use the confirmed expedition mode, not the player’s current specialization. Shared and mode-specific goals have explicit eligibility and caps.
- The daily distance goal is one shared goal for every mode: 3 km walking, 4 km running or 10 km cycling count the same, mixed activities add up in proportion, and it pays one reward however it is reached (D23).
- The daily discovery goal can also be completed by revisiting known ground, five revisited places counting as one new place, for the same single reward (D23).
- A completed goal can be claimed, and a late-synced adventure still counts, until 24 hours after its window ends (D23).
- Every collected daily goal is one firefly for the achievement Firefly keeper, also the ones collected before it existed. 30 give 50 coins and the Firefly lantern once. Weekly goals catch none.
- Every day has one goal to move, one to explore and one to close loops, and every week has one goal. From the first Monday after the change, three goals of each daily kind and four weekly goals take turns by date: the same for every player, never the same goal two days in a row, and all 27 combinations of a day before one returns. Windows before that keep the first four goals.
- Move (40 XP, 10 coins): 3 km in total, 1.5 km in each of two adventures, or 2.4 km in one adventure, in walking distance with D23's proportions. Explore (60 XP, 18 coins): 20 places, or 12 in one adventure, five revisits counting as one new place, or 60 places new or old. Loop (80 XP, 10 coins): one adventure with a loop, two loops, or 15 places inside your loops. Week (180 XP, 40 coins): 5 days, 15 km, 100 places or 5 loops. The most a player can earn does not change.
- Only a goal of that day or week can be claimed for it. A goal of another day is unknown.
- The board shows today's goals and this week's goal apart, each under its own name with its time left. The week is a trail with a camp for every fifth of its goal. A collected goal stays in its place as a torn note until its window ends. Nothing tears before the server confirmed the reward.

End result: Daily/weekly goals that roll over predictably and grant each eligible reward once.

Dependencies: XP, WALLET, CHALLENGE.

Acceptance scenarios:

- **GOALS-01** (integration): Given One confirmed expedition meets two distinct objectives; when process and replay its event; then advance each eligible goal once and grant each reward once.
- **GOALS-02** (integration): Given A client changes timezone/clock across rollover; when claim rewards; then server windows prevent duplicate daily/weekly rewards.
- **GOALS-03** (integration): Given An offline expedition arrives after a goal cutoff; when submit; then apply the published late-arrival rule and explain eligibility.
- **GOALS-04** (integration): Given A running goal and a completed walking expedition; when change specialization to Runner and replay the event; then do not make the walking expedition eligible or grant another reward.
- **GOALS-05** (ui): Given A player whose confirmed walk completed daily goals; when claim one goal, then open its history, achievements and records; then the XP and coins are shown once, the claimed goal cannot be claimed again, and the history, unlocked achievement and confirmed distance are listed.
- **GOALS-06** (integration): Given Players who walk 3 km, run 4 km, cycle 10 km, or a mix of modes adding up to the same share; when check the daily distance goal one metre short and at the target; then it completes exactly at the target in every case and pays one 40 XP and 10 coin reward, however far or in how many modes they went.
- **GOALS-07** (integration): Given An established player whose nearby places are already discovered; when revisit known ground, alone or with a few new places, on the same day; then five revisited places count as one new place towards the discovery goal, completing it pays its single reward once, and further new places pay nothing more.
- **GOALS-08** (integration): Given A goal completed yesterday and one completed two days ago, neither claimed; when claim each after the 24-hour late window is open and again after it closes; then yesterday's goal is claimable until 24 hours after its window ended, the older one is refused as closed, and nothing is paid twice.
- **GOALS-09** (ui): Given A player with 18 fireflies and a finished daily goal; when open Statistics, collect the goal, and later open the reward for the thirtieth; then Statistics shows the lantern and 18 of 30, a firefly flies from the coin into the lantern and the count becomes 19 of 30 only after the server confirms, and the reward page turns to night with every firefly out.
- **GOALS-10** (integration): Given A player with 29 collected daily goals and some weekly ones; when collect one more daily goal and read the achievements twice; then progress is 29 of 30 before, the lantern and 50 coins arrive exactly once after, and the weekly goals do not count.
- **GOALS-11** (integration): Given 27 days and 4 weeks from the Monday the turns start, and the days and weeks before it; when list the goals of every window; then each day has one goal of each kind with that kind's reward, none is the goal of the day before, no combination of three repeats, the four weekly goals follow each other, and earlier windows keep the first four goals.
- **GOALS-12** (integration): Given Adventures one metre, one place or one loop short of each new goal, and then exactly at it, walked, run and cycled; when count its progress; then it completes exactly at the target, an adventure under 1.5 km walking, 2 km running or 5 km cycling is no outing, and short adventures never add up to a goal in one go.
- **GOALS-13** (integration): Given A finished goal of yesterday that is not one of today's; when claim it for yesterday twice and for today; then yesterday pays once within 24 hours, today is refused as unknown, and its history names it with its own icon.
- **GOALS-14** (ui): Given Three daily goals and a weekly goal with three of five camps; when collect a finished daily goal without an answer from the server, then with one, and open the board again after another camp; then the week stays apart from today, nothing tears without an answer, the confirmed note is torn in its own place and no other note moves, and the week shows four camps.

## FRIENDS: Friendship and social access

Owner: Ismar. Milestone: M6. Status: **planned**.

Goal: Let players intentionally connect and control access.

Rules:

- Explicit request/accept/remove/block lifecycle with server authorization.
- Blocked users lose social access and notifications; anonymous public territory remains public.
- Provide reporting and reviewable moderation; no chat required.
- Players can be found without a search: at most ten others with a username, members of the player's own guild first, then the newest players. Yourself, friends, open or declined requests, blocks in either direction and accounts that are not players are never listed. The list shows only username, character, level and whether they are in the player's own guild, never a place, a distance, an account id or who is online.
- Players to add stand on the Friends page, and on the Friends tab only while the player has no friends. The same page has the search, the requests and the friends.

End result: A controlled friend graph usable by feed and notifications.

Dependencies: AUTH, PRIVACY.

Acceptance scenarios:

- **FRIENDS-01** (integration): Given A pending friend request; when try to fetch friend-only activity; then deny access until accepted.
- **FRIENDS-02** (integration): Given An accepted friend is removed or blocked; when query cached feed and image endpoints; then revoke social access and future relevant notifications.
- **FRIENDS-03** (integration): Given A player has blocked another player; when the blocked player searches, requests friendship, fetches cards or the blocker's profile; then the blocker is not found, no request or card is available, and nothing tells the blocked player why.
- **FRIENDS-04** (integration): Given Two players have each sent the other a request, or one declined, cancelled or exceeded a limit; when the lifecycle runs; then crossed requests become one friendship, decline and cancel leave no friendship, and limits refuse without side effects.
- **FRIENDS-05** (integration): Given A player reports another player; when the report is stored; then it records reporter, subject and reason for review, is rate limited, and is readable only by the operator.
- **FRIENDS-06** (integration): Given Players with and without a username, in the same guild, befriended, asked, declined, blocked and classified as not a player; when a player opens the list of players to add; then at most ten others who can be added are listed, the player's own guild first and then the newest, each with only username, character, level and whether they share the guild.
- **FRIENDS-07** (ui): Given A player without friends, and one whose friends shared nothing or something; when they open the Friends tab and the Friends page, add a player, search or tap a character; then players to add stand on the tab only without friends, the page has search, requests, friends and at most six players to add, Add becomes Requested in place, and a tap on a character opens the profile.

## FEED: Friends activity feed and sharing

Owner: Ismar. Milestone: M6. Status: **planned**.

Goal: See other players' adventures without anyone sharing raw movement.

Rules:

- Audience is Everyone, Friends or Private (change 0052). Everyone means any signed-in player who can open the author's profile. Until the audience is verified, show none as confirmed. Expire cached cards after at most five minutes even if a refresh fails. There is no feed of strangers: the feed holds friends only, and everyone else finds open adventures on the author's profile.
- Enforce audience on cards, media and pagination, not only UI.
- Show historical zone snapshots; no live tracking or raw route endpoints.
- Activity sharing has a default audience (Everyone, Friends or Private) in Settings. It is Everyone for every player who never chose, also for players who joined before automatic sharing. A default the player chose stays. A confirmed adventure follows the default automatically; an explicit choice for one adventure always wins and is never overwritten; changing the default, and change 0052 itself, never change an existing adventure. Automatic sharing needs a display name, respects blocks, and never blocks or fails an expedition.
- A single shared story (20 December 2026 follow-up): an inbox "shared an adventure" opens Activity › Friends on that story. The server returns the card only when the feed would (still shared with Friends or Everyone, still friends, not blocked); otherwise it says the summary is unavailable without saying why.
- On a profile a friend sees adventures for Everyone and for Friends, and anyone else those for Everyone. Someone who is not a friend gets the day an adventure was shared, never the hour, because hours would show when a player is usually out. Friends are told once per adventure, not again when it opens from Friends to Everyone.

End result: A paginated own/friends feed with safe sharing and revocation.

Dependencies: ACTIVITY, FRIENDS.

Acceptance scenarios:

- **FEED-01** (integration): Given A private confirmed activity; when choose friends sharing; then authorized friends see its sanitized card and strangers cannot fetch it.
- **FEED-02** (integration): Given A post is unshared while its image is cached; when refresh or fetch again; then server revokes access according to the defined cache-expiry policy.
- **FEED-03** (integration): Given New events arrive during pagination; when load more; then avoid duplicate or missing stable card IDs.
- **FEED-04** (integration): Given A friend feed card is returned; when its content is inspected; then it holds a display name, public look, mode, area, duration, an hour-rounded time and a shape-only silhouette, and no cell, coordinate, route or exact time.
- **FEED-05** (integration): Given A player tries to share an adventure that is not theirs or is not confirmed, or sends a shape that is not a 32 x 12 one-bit silhouette; when set the audience; then the server refuses (or keeps a summary only for a bad shape) and nothing becomes visible to anyone else.
- **FEED-06** (integration): Given A player finished a confirmed adventure that captured nothing, or captured ground too small to draw; when share it with friends, then stop sharing; then friends see a summary (mode, time, distance rounded to 100 m, places found) with no zone shape, no cells and no route; stopping removes it at once.
- **FEED-07** (integration): Given A new player who never chose a sharing default, with a friend; when an adventure is confirmed by the server, then the author's device attaches the zone shape; then the default is Everyone, a friend sees the card at once as a summary and then with the shape and is notified once in the inbox, a stranger finds it on the profile and is told nothing, a shape cannot be attached to an adventure that is private, and an adventure that captured nothing is shared as a summary too.
- **FEED-08** (integration): Given A player whose default is Private, then Friends, then Private again; when adventures are confirmed and the default is changed; then only adventures confirmed while the default is Friends are shared, changing the default never changes an adventure that exists, an adventure confirmed earlier is not exposed, and anything but Everyone, Friends or Private is refused.
- **FEED-09** (integration): Given An adventure shared automatically, and an older private one; when the player makes the first private, changes the default and shares the older one by hand; then the choice for each adventure wins over the default, the friend's card and inbox notice disappear for the first and nothing re-shares it, and the older one appears in the friend's feed.
- **FEED-10** (integration): Given A player without a display name, a blocked friend and a stranger; when adventures are confirmed with the default Everyone; then nothing is shared without a display name, not even after one is chosen later, the blocked friend sees and is told nothing, the stranger finds the card on the profile only, with its day, and a shared card carries only its sanctioned fields with an hour-rounded time.
- **FEED-11** (ui): Given A signed-in new player; when open Settings, then Activity sharing, choose Private, leave and return; then the row shows Everyone at first, the screen says what Everyone shares and that earlier adventures are unchanged, and the Private choice is kept on return.
- **FEED-12** (integration): Given A friend's shared adventure opened from the inbox; when the author makes it private, the friendship ends or either player blocks the other; then the single-story read returns unavailable without the reason, and the app shows Summary unavailable with Back to friends instead of any part of the card.
- **FEED-13** (integration): Given An author with one adventure for everyone, one for friends and one private, a friend and a stranger; when both open the author's profile, then the author opens the second to everyone, makes it private and blocks the stranger; then the friend sees two and the stranger one, each with its matching count; the opened one reaches the stranger without a second notice to the friend; the closed one is gone at the next read; and the block hides the whole profile in both directions.

## NOTIFY: Territory-loss alerts and event inbox

Owner: Ismar. Milestone: M6. Status: **planned**.

Goal: Inform players of important changes without duplicate or invasive alerts.

Rules:

- Persist inbox event with stable ID from committed server event outbox.
- Push is optional transport; retry delivery cannot repeat game effects.
- Preferences, quiet hours, token/account isolation, grouping and safe deep links are required.
- Reset events do not emit a per-cell territory-loss storm.
- Push delivery sends one generic message per player and category with an in-app path only; dead devices are dropped and a service outage keeps the notification for a retry.
- Show on map frames only ground inside the player's own revealed map.
- Delivery receipts are checked 15 minutes after sending: devices reported unregistered are dropped, unanswered tickets are retried and forgotten after 24 hours.
- Season start (20 December 2026, design/journeys FS03, FS04): when an official season becomes active, every player account gets one season_start inbox event. Its push has its own Frontier switch, on by default, and follows Allow notifications and quiet hours. It reads "The Frontier is open" and "New season has started. Climb the leaderboard!", names no place and opens /inbox. Inbox filters an installed app already uses never return the new kind.
- After onboarding, automatically request iPhone alert permission once if undecided and account alerts are enabled. Wait for a foreground tab with no adventure or recovery. Never override denial or change delivery preferences. Keep Settings and inbox controls.
- Pet trips (22 December 2026, design/pets T06, T13): a finished trip gives its player one pet_back inbox event. Its push reads "Your unicorn is back" and how many places it captured, names no place and opens /pet-trip, the result on the Map. It is not sent once the player has seen the result. It follows Allow notifications and quiet hours and has no switch of its own. Inbox filters an installed app already uses never return the new kind.

End result: An inbox and optional grouped push that opens current relevant detail.

Dependencies: CLAIM, FRIENDS.

Acceptance scenarios:

- **NOTIFY-01** (integration): Given Another player takes several adjacent owned cells in one expedition; when commit and retry event delivery; then create one grouped territory-loss event with no live attacker position.
- **NOTIFY-02** (integration): Given Push delivery fails and the user changes account; when retry sending; then retain inbox truth and do not send the old account’s alert to the new session.
- **NOTIFY-03** (ui): Given A player opens a loss alert during recording; when follow the deep link; then retain the active recording and show current territory.
- **NOTIFY-04** (integration): Given Quiet hours or a category switch is set; when a territory event is claimed for push; then push waits or is skipped, while the inbox still holds the event.
- **NOTIFY-05** (integration): Given A player signs out; when the device token is revoked; then no later push is claimed for that token under any account.
- **NOTIFY-06** (integration): Given A season or administrative reset moves many cells; when the reset runs; then it creates no per-cell territory-loss events; at most one reset notice per player.
- **NOTIFY-07** (integration): Given The player has blocked the player who took territory; when the event is read; then the loss is still shown but the taker is not named.
- **NOTIFY-08** (integration): Given A takeover event is queued and the player has a live and a dead device; when the delivery worker runs twice; then one generic message with only an inbox path and the unread badge is sent to the live device, the dead device is dropped, the outbox row is sent once and the inbox still holds one event.
- **NOTIFY-09** (integration): Given The push service is unavailable; when the delivery worker runs; then the notification stays pending with its attempt counted and the inbox event is unchanged.
- **NOTIFY-10** (ui): Given A territory-loss event covers ground that is revealed to the player and ground that never was; when the player opens the event and taps Show on map; then only revealed ground is returned and framed; an event with no revealed ground offers no Show on map.
- **NOTIFY-11** (domain): Given A notification carries any data; when it is tapped; then only an inbox path (/inbox or /inbox/<event id>) or /pet-trip, the result on the Map, is opened; any other path is ignored.
- **NOTIFY-12** (integration): Given The push service accepted a notification but later reports a device unregistered in its delivery receipt; when the delivery worker checks receipts; then that device stops receiving pushes, answered tickets are forgotten, unanswered ones are kept (leased) and expire after 24 hours.
- **NOTIFY-13** (integration): Given An official season becomes active while a player, a player with the Frontier switch off and a reviewer account exist, and the activation is repeated; when the season start is recorded and the delivery worker runs; then each player account has exactly one season_start event; the first player gets one push reading "The Frontier is open" and "New season has started. Climb the leaderboard!" with the path /inbox; the player with the switch off gets no push but keeps the event; the reviewer gets nothing; the existing inbox filters do not return the event.
- **NOTIFY-14** (domain): Given a signed-in player on a supported phone after onboarding; when a foreground tab becomes idle and permission is checked again on resume; then request once only for undecided permission with alerts enabled, defer during an adventure or recovery and skip unsupported, denied, granted, offline or stale account checks.
- **NOTIFY-15** (integration): Given a trip that ends while the app is closed, and one whose result the player has already seen; when the delivery worker runs and the alert is tapped; then one push without a place, trip or name opens the result on the Map, the seen trip sends none, and the inbox keeps both.

## COMPETITION: Guild competitions and standings

Owner: Ismar. Milestone: M8. Status: **planned**.

Goal: Run scheduled fair competitions with understandable progress and rewards.

Rules:

- Server UTC schedule and published scoring, ties, eligibility, cutoff and offline rules.
- Snapshot roster/eligibility so switching guilds cannot transfer earned competition score.
- Use confirmed events; standings finalize once and rewards are idempotent.
- Publish mode-specific objectives or scoring normalization so walking remains a useful contribution alongside running/cycling.
- Record contribution mode when earned and snapshot competition eligibility under published rules. Free specialization changes never relabel scores, move categories retroactively or duplicate rewards.
- D27 `competition-rules-v1`. Weekly rounds start Monday 00:00 UTC and last seven days; an official season is eight rounds by default and starts only when explicitly scheduled for public launch. Rosters lock when a round starts: guilds of at least two members, one guild per player.
- Claimed-ground scoring: a cell scores once per guild and round, the first time one of its members takes it from unowned or rival ground (server time, half-open window). A player's points are 1 per cell for the first 200 and 1 per four more; a guild's points are its 15 best member scores.
- Individual boards exist per recorded mode (Walk, Run, Cycle), need ten cells, and show only the player, friends, guild mates and players who chose global visibility. Guild standings show guild name, emblem and points. Blocks hide both ways.
- Ties: points, then ground held at the end, then the earlier last claim; identical on all three share the rank. Standings are in review for 24 hours after the freeze; a disqualification in that time re-ranks and pays nobody for it, afterwards it only flags and nothing is clawed back.
- Rewards (coins only plus seasonal cosmetics): guild places 100/60/40, 15 for taking part, board places 60/40/25, 300 for the season's champion guild. One guild-or-participation reward and the best board reward per player and round; season cosmetics (cap, pennant, laurel) for players with ten cells in two rounds. All keyed, so a rerun pays once.
- Deduplication: a cell scores once per player and once per guild in a round whatever the mode; its mode is the mode of the first claim, which decides the individual board it belongs to. Guild points use the 15 best members, but every rostered member with ten cells earns the guild's place reward, and a season's cap, pennant and laurel need ten cells for the guild in two rounds.
- Season champion: the guild with the most round points in the season's released rounds, with at least two scoring guilds; equal totals share the title. Its qualifying members receive the laurel and 300 coins once, the top three guilds' qualifying members the pennant. Beta seasons pay round coins flagged as beta and never grant season items or champion coins.

End result: Upcoming/active/completed competitions, guild standings and archived results.

Dependencies: TEAM, NOTIFY, WALLET.

Acceptance scenarios:

- **COMPETITION-01** (integration): Given Two guilds capture overlapping territory during a scheduled event; when score and replay events; then use documented score/overlap rules without double counting.
- **COMPETITION-02** (integration): Given A member switches guild before finalization; when compute results; then apply the eligibility snapshot and prevent score transfer.
- **COMPETITION-03** (integration): Given The event closes with a tie and late offline submission; when finalize twice; then apply published tie/cutoff rules and pay rewards once.
- **COMPETITION-04** (integration): Given A scored walking contribution and a later specialization change; when change to Cyclist before finalization and replay the contribution; then retain the original mode/category and award once.
- **COMPETITION-05** (integration): Given Two guilds and a roster locked at the start of a round, then a member leaves and a new member joins; when claim ground after the lock; then the roster is fixed: the leaver's cells still count for the locked guild, the late joiner scores only individually and sees no guild block.
- **COMPETITION-06** (integration): Given Members of two guilds and a solo player take unowned and rival ground, then retake it; when score the round; then each cell scores once per guild, retaking scores nothing more, and a claim stamped at the end of the window does not count while one second earlier does.
- **COMPETITION-07** (integration): Given A player claiming 250 cells, a guild of sixteen members and a player claiming 400 cells; when score the round; then 250 cells give 212 points and 400 give 250; the guild counts its fifteen best members and not the weakest.
- **COMPETITION-08** (integration): Given Players of several modes with friends, a guild mate, a stranger, an opted-in player and a blocked player; when read the Walk and Cycle boards; then only the player, friends, guild mates and opted-in players appear, ranked by points; a board needs ten cells.
- **COMPETITION-09** (integration): Given A frozen round and two scheduler workers; when freeze and release twice, concurrently; then the round freezes and pays once, nothing is paid inside the 24 hour review, rewards stack as one guild reward plus the best board reward, and the archive does not change when a member later leaves.
- **COMPETITION-10** (integration): Given Two guilds identical on points, ground and last claim; when finalize; then they share the rank and are paid the same place.
- **COMPETITION-11** (integration): Given A disqualification before and after release, and a cancelled round; when finalize and release; then before release the subject is removed and others move up; after release it only flags and nothing is clawed back; a cancelled round pays nothing.
- **COMPETITION-12** (integration): Given The last round of a season is released; when pay season rewards twice; then the champion guild's qualifying members get 300 coins and the season items, the podium gets the pennant, participants the cap, and the second run grants nothing.
- **COMPETITION-13** (integration): Given A player claims the same cells walking, a rival takes them cycling, the player retakes them running; a guild of seventeen competes; when read the boards and release the round; then the cells count once on the walk board and once for the guild, the run board stays empty, the guild counts its 15 best members and all seventeen with ten cells receive the guild's place reward.
- **COMPETITION-14** (integration): Given Official and beta seasons whose rounds are released; when the season's rewards are paid; then only members with ten cells in two rounds receive the champion's laurel, a season with a single scoring guild has no champion or podium, and a beta season pays flagged round coins and no items.

## CYCLING: Validated cycling gameplay

Owner: Hanan. Milestone: M3. Status: **planned**.

Goal: Deliver cycling as a balanced, physically validated full-release mode.

Rules:

- Do not advertise cycling as delivered until field tests and balance are accepted.
- Use independent mode limits and capture policy.
- Cycling is required for full v1, not an optional post-launch expansion. Larger travel reach must not automatically dominate capture or rewards.

End result: A validated cycling mode that does not weaken walking/running rules.

Dependencies: MODE, BACKGROUND, GEO.

Acceptance scenarios:

- **CYCLING-01** (integration): Given A cycling-speed trace; when submit under walking and cycling rules; then walking rejects it and cycling follows its approved policy.
- **CYCLING-02** (device): Given A permitted active cycling session on each supported reference device; when lock the screen, pause/resume, then finish a representative ride; then meet approved cycling recording/battery budgets and preserve chosen mode and accepted track.

## PROGRESS: Confirmed discovery progress and private history

Owner: Ismar. Milestone: M2. Status: **planned**.

Goal: Prove the complete walk-to-confirmed-XP loop before capture or economy.

Rules:

- Show confirmed XP and level using the approved versioned schedule.
- Pending rewards remain separate; account data is private and recoverable on a second device.
- Basic private history can exist without capture cards, coins or cosmetics.
- Discovery is shown as places (1 place = 1 H3 resolution-11 cell) for counts and XP. Ground that is held, captured or explored in total is shown as a number of cells everywhere, never as square metres or hectares (Ismar, 24 December 2026, amending D17 item 7): '1 cell', '14 cells', '1,204 cells'. The server's areas are 2,150 square metres for each cell, so the count is exact. Zero new places reads 'No new ground this time'. Capture limits keep their area ('4 km²').
- The level bar fills by (confirmed total - level start) / (next level start - level start); pending XP is shown only as a separate estimate and is never added to the confirmed fill.
- M2 Profile (coin-free, requested by Ismar on 8 December 2026 for plan step 8; no coin-free design exists, A-40): the level, the XP bar and its labels, lifetime explored cells and places, completed adventures and confirmed distance come only from the server-confirmed progress cached for the signed-in account. Adventures waiting to sync appear as a separately labelled estimate ('≈', Nunito) and never change a confirmed value. Without durable storage, before the first progress download of a fresh device, or when stored progress cannot be read, Profile says so instead of showing zero totals as confirmed. No coins, cosmetics, display name, territory or achievements before their milestones; from M3 Profile also shows the specialization (SPECIALIZATION-05).

End result: A durable confirmed profile total and private expedition result history.

Dependencies: AUTH, SYNC.

Acceptance scenarios:

- **PROGRESS-01** (integration): Given A walk finished offline and restored after restart; when reconnect and retry submission; then show one confirmed reward and one private expedition entry.
- **PROGRESS-02** (integration): Given Confirmed progress on one device; when sign in on a second device; then show the same confirmed XP and history without needing a new local walk.
- **PROGRESS-03** (domain): Given Ground of 0, 2,150, 8,600, 12,900 and 2,588,600 square metres from the server, and adventures with six and with zero new places; when format them for display; then it reads '0 cells', '1 cell', '4 cells', '6 cells' and '1,204 cells', and the adventures read '6 new places' and 'No new ground this time'.
- **PROGRESS-04** (ui): Given A player with 7,480 confirmed XP and a pending adventure estimated at 60 XP; when view their level progress; then they are level 12 with the bar filled from confirmed XP only (880 of 1,200 XP toward level 13), and the 60 XP estimate is shown separately.
- **PROGRESS-05** (ui): Given Confirmed progress of 7,480 XP and 10 discovered places from three confirmed adventures of 1,000, 1,500 and 1,710 metres, plus one finished adventure waiting to sync that reveals 6 places not yet confirmed; when open Profile; then Profile shows Level 12, '320 XP to level 13', 3 adventures and '10 cells' explored, and separately that 1 adventure is waiting to sync with '≈ +60 XP'; the confirmed total '7,480 XP' is on the level screen and the confirmed distance on Statistics; no confirmed value includes the estimate.
- **PROGRESS-06** (ui): Given A build without durable storage, a fresh device whose first progress download has not finished, and stored progress that cannot be read; when open Profile in each case; then the browser build says progress is not available here, the fresh device says it is loading (or waits for a connection when offline), the read failure offers Retry, and none of them shows level 1 or zero totals as confirmed progress.

## SPECIALIZATION: Changeable player and guild activity specialization

Owner: Ismar. Milestone: M3. Status: **planned**.

Goal: Express a preferred activity without restricting what the player can do.

Rules:

- Choose Walker, Runner or Cyclist at setup or in profile settings; Walker is the initial default if setup is skipped.
- Changing specialization is free and does not reset progress, currency, inventory or history. Persist it across devices.
- Use the preference to preselect the next activity mode, but allow any supported mode before starting.
- Guilds display this specialization separately from permission roles. An ongoing activity retains its original mode after preference changes.
- Specialization is descriptive, not an administrative permission, reward entitlement or retroactive competition category.
- New players choose on the travel step of onboarding, before the location step. Walker is already chosen, so continuing is enough and there is no separate skip. A player who finished the location step or the intro before M3 is never sent back to it and changes specialization in Settings.
- Profile shows the current specialization with a Change action that opens the same selection as Settings.

End result: A durable, freely changeable specialization displayed on profile and guild roster, with independent activity choice.

Dependencies: AUTH.

Acceptance scenarios:

- **SPECIALIZATION-01** (integration): Given A player with XP, coins, inventory and history; when change Walker to Runner then sign in on another device; then retain all progress and show Runner as the saved preference.
- **SPECIALIZATION-02** (integration): Given A running expedition is active; when change the saved specialization to Cyclist; then keep the current expedition Run and default the next expedition to Cycle.
- **SPECIALIZATION-03** (ui): Given A player without a chosen specialization; when open activity setup; then show Walk as the editable default without forcing onboarding.
- **SPECIALIZATION-04** (ui): Given A new player, and a player who finished onboarding before M3; when each signs in; then the new player sees 'How do you travel?' before the location step, with Walker preselected, and choosing Runner is saved and preselects Run; the existing player opens the Map without it and finds Specialization in Settings.
- **SPECIALIZATION-05** (ui): Given A signed-in Walker; when open Profile, choose Change and select Cyclist; then Profile shows Cyclist after going back and the next adventure preselects Cycle.

## MODE_REWARDS: Effort-balanced mode rewards and capture limits

Owner: Hanan. Milestone: M5. Status: **planned**.

Goal: Keep walking, running and cycling rewarding without rewarding speed or role switching by itself.

Rules:

- Separate first-discovery XP from activity/goal/season rewards; first-discovery XP cannot be repeated by changing modes.
- Publish versioned mode-specific distance/time targets, eligibility, capture limits and reward caps after representative field tests. Do not invent production multipliers before evidence.
- Server recomputes eligibility from validated activity and immutable recorded mode/rules version; the saved specialization never determines historical rewards.
- Compare equal-duration representative walks, runs and rides against an approved fairness tolerance (D14). More distance must not automatically mean proportionally greater coins or guild score.
- Cycling capture limits are reviewed in M4; combined XP/coin/goal pacing is reviewed in M5 before economy release.
- Reject implausible traces under their selected mode; do not silently reclassify a rejected activity into a more lucrative one. GPS validation alone is not proof against all spoofing.

End result: Reviewed mode-specific progression and capture rules with reproducible fairness fixtures and no duplicate reward path.

Dependencies: MODE, CYCLING, XP, WALLET, CLAIM.

Acceptance scenarios:

- **MODE_REWARDS-01** (integration): Given Approved equal-duration walking, running and cycling fixtures and fairness tolerance; when calculate server-authoritative rewards; then stay within the approved normalized reward bounds and published caps.
- **MODE_REWARDS-02** (integration): Given A fixed recorded Walk activity and rules version; when change preference to Runner or Cyclist before submitting and retrying; then return the same Walk rewards exactly once.
- **MODE_REWARDS-03** (integration): Given A trace outside selected walking limits; when submit as Walk with a claimed bonus; then reject ineligible movement/bonus without auto-upgrading its mode.
- **MODE_REWARDS-04** (integration): Given A cycling capture exceeding its approved area or reward cap; when finalize and replay it; then enforce mode-specific capture/reward limits and return an unchanged final result.
- **MODE_REWARDS-05** (integration): Given The same places travelled again by walking, running and cycling; when finalize each adventure in turn; then first-discovery XP is paid once for the places found and never repeated by changing mode.

## PROGRESSION: Level rewards and retroactive reconciliation (progression-v1)

Owner: Ismar. Milestone: M10. Status: **implemented**.

Goal: Make every confirmed level give something, including to players who reached it before M10.

Rules:

- D30, `progression-v1`: the XP curve is unchanged. Levels 2 to 24 except 5 and 10 pay 5 Coins, 25 to 49 pay 8 and every level from 50 pays 10. Levels 5 and 10 pay only the existing 15 and 50 Coin achievements.
- Level equipment: 5 Field satchel, 10 the existing Ranger coat, 15 Ridgeline hat, 20 Ridgeline jacket, 25 Ridgeline pack, 30 Surveyor visor, 40 Surveyor vest, 50 Surveyor frame pack, 60 Nightfall hood, 75 Nightfall cloak, 90 Nightfall pack, 100 Atlas mantle; a numbered Expedition patch at 125 and every 25 after.
- Only confirmed server XP grants anything. The server settles grants in the same transaction as the XP, with one immutable grant and at most one ledger entry per account and key, so retries, concurrency and repair runs add nothing.
- Progression stays inactive until the operator activates it. Activation reconciles every existing account from provable records in the same environment; a dry run reports the same counts and writes nothing. Spent Coins and collected achievements are never taken back or paid twice, and nothing is equipped for the player.
- Clients cannot read or write progression tables or run operator functions. Acknowledging a receipt only hides it. Account deletion removes every progression record.

End result: Server-owned level rewards that are correct for new, returning and veteran accounts.

Dependencies: XP, WALLET, COSMETIC, GOALS.

Acceptance scenarios:

- **PROGRESSION-01** (integration): Given an existing level 100 account on a database where progression is not activated; when it reads the progression view; then receive inactive, with no grants, items or Coin changes.
- **PROGRESSION-02** (integration): Given a level 100 account whose two level achievements are already collected; when the operator runs the dry run and then activation; then report and then add exactly 815 Coins, 11 items and two backdrops, marked as past rewards, with the worn look unchanged.
- **PROGRESSION-03** (integration): Given an activated account with rewards; when activation and repair run again, or many settlements run at once; then add no second grant, item or Coin and keep the balance equal to the ledger.
- **PROGRESSION-04** (integration): Given a level 4 account; when one confirmed sync takes it to level 11; then pay 90 Coins in total with one Field satchel and one Ranger coat.
- **PROGRESSION-05** (integration): Given a level 100 account; when confirmed XP reaches level 150; then pay 10 Coins a level and add patches at 125 and 150 only, without new equipment.
- **PROGRESSION-06** (integration): Given a claimable daily goal just below level 20; when the goal is claimed twice; then pay the goal and the level separately once, with both rewards attributed to the claim.
- **PROGRESSION-07** (integration): Given an account reaching level 10; when the XP settlement races achievement reads; then pay each achievement and level exactly once.
- **PROGRESSION-08** (integration): Given unacknowledged receipts; when the client acknowledges, repeats an older value and sends a value past the end; then hide only reached receipts, never remove a reward and never hide later ones.
- **PROGRESSION-09** (integration): Given players and anonymous clients; when they read tables, call operator functions or delete their account; then refuse direct access and remove every progression record with the account.
- **PROGRESSION-10** (integration): Given a level earned by a walk confirmed on a later date; when the player reads progression and that adventure; then report each equipment unlock with its source, and the adventure mode and finish time only where an adventure paid it.

## MASTERY: Mastery paths, Compass Trials and the pinned objective

Owner: Ismar. Milestone: M10. Status: **implemented**.

Goal: Make familiar routes worth repeating through three permanent paths and one single-adventure trial.

Rules:

- Pathfinder: new cells plus one fifth of that UTC finish date's revisits (summed, then floored) is at least 20 places. Wayfarer: walk metres plus 0.75 run plus 0.30 cycle metres on that date, floored, is at least 3,000. Loopkeeper: at least one confirmed captured loop, including zero transfers.
- At most one day per path per UTC date; all three advance in parallel from the same confirmed adventures; days are never lost and there is no streak.
- Honors at 1 emblem, 5 title, 20 signature item and backdrop, 50 palette, 100 optional entrance, 200 veteran title, and a numbered frame at every 365.
- Triple compass grants one crest for distance (walk 3 km, run 4 km, cycle 10 km by recorded mode), 20 places and a valid loop in one confirmed adventure. Twin circuit and historical overlap are not offered.
- Past adventures count when the needed facts are recorded; unknown facts are never guessed.
- One replaceable private pinned objective. A reached objective stays pinned until removed or replaced.

End result: Server-computed paths and trial that reward confirmed effort exactly once.

Dependencies: PROGRESSION, CAPTURE, MODE.

Acceptance scenarios:

- **MASTERY-01** (integration): Given 19 days on every path and already held ground; when one 3.2 km walk closes a loop over 100 familiar places, then replays and repeats; then advance each path to day 20 once, grant the three signature items, three backdrops and the crest once, and award no discovery XP.
- **MASTERY-02** (integration): Given two adventures on one date that together meet the three trial requirements; when both are confirmed; then advance the day on every path without granting the crest.
- **MASTERY-03** (integration): Given revisits and mixed-mode distance split across adventures on one date; when each boundary is crossed; then count the day only from the summed revisits divided by five and the weighted metres floored at 3,000.
- **MASTERY-04** (integration): Given single adventures one metre short of and exactly at their mode distance; when each is confirmed with 20 places and a loop; then grant the crest only at the recorded mode's own distance.
- **MASTERY-05** (integration): Given a late confirmation of an open route and one with no capture evidence; when they are confirmed; then count their own past date for distance only and nothing for Loopkeeper.
- **MASTERY-06** (integration): Given day counts at every threshold boundary; when the paths are reconciled; then grant exactly the reached ladder steps, with one numbered frame per 365 days.
- **MASTERY-07** (integration): Given a signed-in player; when they pin, replace, send unknown objectives, complete the pinned one and remove it; then keep exactly one valid private pin that stays after completion.
- **MASTERY-08** (integration): Given two split walks, and a crest earned before a longer repeat; when the player reads progression; then report the day paths and both walks without a crest, and the figures of the adventure that earned the crest.
- **MASTERY-09** (domain): Given today adventures that advanced a path; when the trial result is shown; then compare them only when there are at least two, none met the trial and the crest is not yet earned.

## SHOWCASE: Equipment, palettes, backdrops and reward presentation

Owner: Ismar. Milestone: M10. Status: **planned**.

Goal: Show earned equipment, motion and backdrops faithfully without giving anyone private inventory.

Rules:

- Six backdrops: Sunward Meadow free; Beacon Coast at level 10; Frost Pass at level 50; Bloom Grove at 20 Pathfinder days; Harvest Ridge at 20 Wayfarer days; Hollow Ruins at 20 Loopkeeper days. Unlocks are permanent, automatic and retroactive; one backdrop applies to every character showcase.
- Nothing is equipped without an explicit save. A save with any unowned or unknown choice changes nothing. Simultaneous unlocks form one skippable receipt that counts equipment and backdrops separately.
- Older apps keep working: they see starter items in place of newer worn items, and saving that starter keeps the newer item.
- An authorized full character profile shows the worn look, its palettes, the equipped backdrop, the honor shelf and the title the player chose (change 0052). The title has no place on screen until its new position is designed. The frame they chose stands only around their small round portrait, in every list that shows it, never at the camp or on the map. Inventory, unlock history, days, entrance settings, titles and frames that were earned but not chosen, and achievements, patches and past league badges that are not on the shelf stay private.
- The shelf has four spots, and the player picks what stands in each (change 0056): the Loopkeeper, Pathfinder and Wayfarer emblems, the Triple compass crest, Expedition patches, achievements and the league badges of finished seasons. Only earned things, each at most once, and a spot may stay empty. One save replaces the whole shelf or changes nothing. Until a player saves one, the shelf shows their emblems and crest in the order they were earned. Everyone who can open the profile sees it, without dates, day counts or how each was earned. A player with nothing on it has no shelf for others and an empty one in their own camp.
- A season gives a player one league badge: the highest league they reached in it by a reviewed result, once the season has ended and every result is out. Only someone who took a place in at least one of its rounds has one. A running season, a guild's league and a seat without a place give none.
- Motion follows design/m10-1/motion.json: 8-frame effect strips and 12-frame backdrop ambience without interpolation; the most recently equipped entrance leads except during a preview; ambience stops while hidden, during an entrance or an active recording, and Reduce Motion shows stills at once.
- Level replay, trial and late-confirmation screens state only what confirmed grants and adventures record. A replay pays nothing and gives no haptic.
- Low-power pausing needs a native module that is not in the current build and is not delivered until it is decided.

End result: The approved animated presentation on every character showcase, with verified behavior on a physical iPhone.

Dependencies: PROGRESSION, MASTERY, COSMETIC.

Acceptance scenarios:

- **SHOWCASE-01** (integration): Given an account wearing a newer level item; when an older app reads its state and saves it back; then show a starter without offering new items and keep the newer item.
- **SHOWCASE-02** (integration): Given an account without some choices; when it saves a look including one unowned, unknown or unrelated field; then refuse the whole save and keep the previous look.
- **SHOWCASE-03** (integration): Given owned palette, entrance, title and frame; when they are saved, resaved and cleared; then persist each choice and keep the time an entrance or item was equipped until it is equipped again.
- **SHOWCASE-04** (integration): Given another player and a blocked player; when they open an owner's profile; then show only look, palettes, backdrop, shelf, level, the chosen title and the chosen frame for the small portrait, nothing of them before they are chosen, and nothing once blocked.
- **SHOWCASE-05** (integration): Given confirmed XP around levels 10 and 50; when it is settled; then unlock Beacon Coast at exactly level 10 and Frost Pass at exactly level 50.
- **SHOWCASE-06** (domain): Given effect strips and ambient loops with their frame times; when time passes, the surface pauses or Reduce Motion is on; then show floor(elapsed / frame time) frames, stop one-shots and show stills when motion is off.
- **SHOWCASE-07** (domain): Given several equipped signature entrances and a preview; when a showcase chooses the entrance; then play the previewed item's entrance, else the most recently equipped, never two.
- **SHOWCASE-08** (domain): Given the approved item art; when the app composes each new item and palette; then match the design package's rendered pixels.
- **SHOWCASE-09** (domain): Given a batch of level, path, trial and backdrop grants; when the receipt is built; then report one receipt with exact Coins and separate equipment and backdrop counts, with no receipt for replays.
- **SHOWCASE-10** (domain): Given a server without progression or one that is not activated; when the app loads the economy state; then keep the released shop, collection and appearance behavior.
- **SHOWCASE-11** (device): Given a physical iPhone with unlocked signature items; when the showcases are opened, backgrounded, recorded and used with Reduce Motion; then match the approved animation and pause rules without affecting recording.
- **SHOWCASE-12** (domain): Given rewards from one earlier UTC date confirmed later; when the receipt is worded; then call it late by that date only, name the weekday within six days, and say goals closed only after their grace.
- **SHOWCASE-13** (domain): Given a reached level; when its replay is worded; then name a walk, goal or earlier play only when the grant records it, and pay nothing.
- **SHOWCASE-14** (integration): Given a player with two path emblems, the trial crest, crests of levels, titles and frames who never picked a shelf, and a player with none; when a stranger opens both profiles and each player opens their own camp; then list the three honors in the order they were earned to both of them, without dates or days, no title that was earned but not chosen, and an empty shelf for the other player.
- **SHOWCASE-15** (integration): Given a player with emblems, a patch and an achievement who never picked a shelf; when a stranger opens the profile, the player saves a shelf with an empty spot, an achievement, an emblem and a patch, earns the crest later and then empties the shelf; then the stranger sees the emblems first, then exactly the saved spots, unchanged by what is earned later, then an empty shelf, and never an achievement or patch that is not on it.
- **SHOWCASE-16** (integration): Given a player with a saved shelf; when they save one with something not earned, unknown or there twice, or with more or fewer than four spots, another player saves the same shelf, and one of the things is no longer earned; then refuse every such save as a whole and keep the shelf, leave the spot of the lost thing empty, and delete the choice with the account.
- **SHOWCASE-17** (integration): Given a player who reached Silver, Gold and Silver again in a finished season, a season with one result still out, a running season, and a player with a seat but no place; when the badges are listed and one is put on the shelf; then give one Gold badge for the finished season, refuse a lower one, add the second season's badge only when its last result is out, and give nothing for the running season or to the player without a place.

## SCOREBOARD: Municipal and national standings

Owner: Ismar. Milestone: M11. Status: **planned**.

Goal: Find the local podium and the next achievable place after a legitimate capture in Slovenia.

Rules:

- Contract scoreboard-rules-v1 under [D31](../decisions/next.md) working revisions 4–7 (owner answers 17–18 December 2026). Apply the [delivery contract](delivery.md) and [scoring and board contract](competition.md) with D02/D13/D15/D25–27. Independent review, the licensed boundary release, independent H3 fixtures, equal-duration mode evidence and approved OpenPencil frames remain separate gates. Targets — supabase/migrations/<timestamp>_scoreboard.sql, prototype/map/acceptance/scoreboard.suite.ts, prototype/map/src/scoreboard/ and competition/{api,types,model}.ts and Frontier.tsx.
- Rename Weekly Frontier to Frontier, open without membership. It is its own tab since 24 December 2026 (NAV); before that it opened from Guild. Keep five tabs and Map simplicity. Add Local and National standings beside the preserved guild and mode boards. No home tracking, league dependency, bounty, geographic payout or change to existing board reach. League, Guilds sections, pets, billing and Gems stay outside this ID.
- One point per unique eligible resolution-11 cell per player per competition, where captured, without diminishing returns. Count the first eligible ownership transfer or renewal per player and cell across modes, ordered by server instant then recorded sequence. A renewal is a validated capture of a cell the player already holds. It scores once per competition and changes no owner, XP, discovery or ownership reward. A retake, loss, mode switch or retry adds nothing further that round.
- Pin one sealed licensed boundary release per round. Attribute each cell by centre, the lower official code on shared edges, and foreign cells to no Slovenian scope. Count each municipality separately and the national union once, including subthreshold municipalities. Ten eligible cells place per scope. Missing coverage makes the round unavailable, never partial.
- Fourteen-day competitions from Monday 00:00 UTC by server receipt, 24-hour review and existing cancellation. Only future published rounds register for these rules. Beta rounds finish under competition-rules-v1 without rescoring. Equal points rank by first attainment of that score, then first recorded transaction. A zero-point repeat never worsens it. The gap is the next higher place's points minus mine plus one.
- Local and national standings are visible by default without a prompt. Preserve separate Settings choices across rounds and seasons. Switching off hides the row immediately and keeps points and results. Ten eligible cells in a scope are the only condition for a place. Every player sees every published qualifier from the first one on, qualified or not (24 December 2026, replacing the five-qualifier minimum). Blocked players stay in published standings in both directions at unchanged place, without profile access or social actions. No routes, precise locations, activity times or rival municipality lists.
- Onboarding chooses country then municipality. A reliable fix suggests both and a confirmed country mismatch switches the country, decided on the device without uploading coordinates. Remember the municipality per country and browse any municipality or supported country without GPS. Selection and browsing never assign captures or grant progress.
- Only server-classified genuine player accounts contribute. Reviewer, simulated, staff and test accounts are filtered before first claims, qualification and ranks, and unclassified accounts never score.
- Approved design/scoreboard/Scoreboard.fig at 91a8978, screens.json frame and page IDs and 2× review S01–22, S27–28. Reuse native controls, podium, picker, notice and result row. Show the registered ordinal of eight, filter the first eligible claims by immutable activity after deduplication, and show only server-confirmed expedition outcomes. GPS suggestions use local polygons and never grant points.
- Season start screen (20 December 2026, design/journeys FS01, FS02): once per account for each active official season, on any device, from a tab's own screen and never while an adventure records. It shows the player's own equipped character, the season, the round and the time left, and three steps: capture ground, take the podium, climb your league. A player seated in this season who has a settled tier from an earlier season also sees the start tier and the lifetime best. Enter the Frontier and Later both record it as seen. The copy names no municipality and announces no Gem or cosmetic reward.
- Players read Scoreboard for the Local and National boards, never Standings (change 0057). Leagues keep their name. Paths, identifiers and server names keep standings.
- Settings › Location shows the default country and municipality. The municipality can be changed there; the country can't yet. It is the same choice as in Settings › Scoreboard and decides which Local board opens first. Browsing another board never changes it, and it never moves points (change 0061).
- Frontier has four places, chosen with four stones above the tab bar or by swiping: the player's municipality, the country, League and Guilds (change 0063). A stone giant holds the first three of a board on gold, silver and bronze. The title says which place is shown, and tapping the municipality changes it. An (i) opens the running season, three short rules and the rewards the server pays; it replaces the pages with the rules and the season's history. The season shows the player's own place in every finished round and never anyone else's.

End result: One confirmed adventure updates the appropriate local and national boards exactly once without publishing hidden geography.

Dependencies: COMPETITION, EVENT, CLAIM, MODE, PRIVACY, FRIENDS.

Acceptance scenarios:

- **SCOREBOARD-01** (integration): Given 150 distinct Maribor Walk cells and 100 disjoint Hoče-Slivnica Cycle cells for one player; when the player takes one Maribor cell back running and retries after a lost response; then Maribor has 150 points, Hoče-Slivnica 100 and Slovenia 250 from 250 cells, with no new board reward.
- **SCOREBOARD-02** (integration): Given two simultaneous commits for the same player and cell separated by another holder; when both are evaluated; then only the first eligible transfer occupies the player slot and mode.
- **SCOREBOARD-03** (domain): Given a centre on the shared boundary of codes 02 and 01, a foreign centre and an interior centre reassigned in revision B; when round A is replayed after B; then 01 wins the edge, the foreign centre scores nowhere here and the interior keeps its A assignment.
- **SCOREBOARD-04** (integration): Given a transfer at end minus 1 ms and another at end in contiguous rounds; when the scheduler runs twice late; then only the first enters the old freeze and only the second enters the new round.
- **SCOREBOARD-05** (integration): Given six consenting entrants including a leader under fog, plus a published blocked rival and an opted-out friend; when query and then revoke the leader’s consent during paging; then the blocked rival keeps its place without a profile link, no private identity, geometry or activity time is returned and no stale continuation exposes the leader.
- **SCOREBOARD-06** (integration): Given a reviewer attempts a shared capture before a genuine player, including through an old client; when freeze and release twice; then no reviewer world change, first slot, held count, roster weight, individual or guild points or payout and the real claim still counts.
- **SCOREBOARD-07** (domain): Given five consenting visible scores 30,30,20,19,10 where both leaders reached 30 at the same server instant in different transactions; when the player with 19 opens standings; then the earlier recorded transaction ranks 1, the others 2,3,4,5 and two points guarantee passing 20.
- **SCOREBOARD-08** (integration): Given one visible entrant with ten cells, another with nine and a viewer with none; when each opens standings, the second reaches ten and is then excluded during review; then every viewer sees one place, then two, then one again, unqualified viewers have no place of their own and release does not rewrite results.
- **SCOREBOARD-09** (ui): Given an offline return and a failed refresh during a walk; when reconnect, switch scope and open a permitted profile; then show no stale rival, preserve recording and selection and restore the correct list position on back.
- **SCOREBOARD-10** (device): Given a signed-in walker on a supported phone using large text and screen reader; when finish offline then sync and inspect both scopes with Reduce Motion; then only confirmation changes rank, podium order and own gap are spoken and no motion is required.
- **SCOREBOARD-11** (integration): Given a missing mapping partition and a later verified import; when read while incomplete then replay from transfers; then return unavailable then one complete revision without changing ownership or Frontier.
- **SCOREBOARD-12** (integration): Given an opt-in player removed before release and another flagged after release; when repeat release; then exclude the former from final ranks and retain the latter’s frozen result once.
- **SCOREBOARD-13** (integration): Given five visible consenting entrants in round A and a local-only choice for A; when round B opens and the player submits a visibility request from an older revision; then the local-only choice carries into B without a prompt, national stays unpublished and the stale request cannot change it.
- **SCOREBOARD-14** (integration): Given nine distinct cells in each of two municipalities and a foreign capture; when the server projects the same round twice; then neither local entry places, Slovenia has 18 points and the foreign claim keeps normal non-geographic treatment.
- **SCOREBOARD-15** (integration): Given a player holding 12 Maribor cells since before round B; when the player recaptures them twice in B and retries both after lost responses; then Maribor and Slovenia gain 12 points once and owner, XP, discovery and transfer history are unchanged by the renewal.
- **SCOREBOARD-16** (integration): Given a Maribor cell the player renewed on foot in B; when a rival takes it and the player retakes it cycling in B; then the player keeps one point for that cell recorded as Walk and the rival gains one.
- **SCOREBOARD-17** (integration): Given A reaches 12 points before B reaches 12; when A recaptures an already scored cell after B reaches 12; then both keep 12 and A ranks above B.
- **SCOREBOARD-18** (integration): Given a qualified player with no saved visibility choice; when they open Frontier, switch local off in Settings and enter another round; then both boards initially publish without a prompt and only national stays visible after the change.
- **SCOREBOARD-19** (integration): Given a published qualifier in both scopes; when they switch national off in Settings and the standings are read again; then the national row disappears at once while points, the private own position and released results remain.
- **SCOREBOARD-20** (ui): Given a first launch with a reliable fix in Slovenia; when the player accepts the suggested country and municipality or chooses another; then those boards open, the choice is remembered per country and no point or discovery is granted.
- **SCOREBOARD-21** (ui): Given a player whose selection is Slovenia; when a reliable fix shows another country, an unreliable border fix arrives and the phone goes offline; then only the confirmed mismatch switches the country, Slovenia's municipality stays remembered and no capture moves.
- **SCOREBOARD-22** (integration): Given a player in an unsupported country; when they finish onboarding, capture there and browse Slovenia; then no selection is fabricated, the captures score in no Slovenian scope and browsing works without GPS.
- **SCOREBOARD-23** (integration): Given an active beta round under competition-rules-v1 and a registered scoreboard round starting on the next published Monday; when the beta round freezes and releases and the next round starts; then the beta round keeps its curve and rewards with no geographic score and only the registered round scores linearly.
- **SCOREBOARD-24** (integration): Given a registration for a round that started, is not 14 days from Monday 00:00 UTC or uses a fixture boundary; when the service registers it without test controls; then it is refused and existing rounds and ownership are unchanged.
- **SCOREBOARD-25** (integration): Given an adventure recorded offline during round A; when it syncs after A ends while B is active and the response is lost; then its captures score once in B where accepted and never in A.
- **SCOREBOARD-26** (integration): Given two accounts with different selections, visibility choices and positions; when each reads and changes its own settings, including with another user's identifier; then each sees and changes only its own selection, visibility and position.
- **SCOREBOARD-27** (integration): Given a published pair where one blocked the other; when either opens the standings and follows the other's row; then both rows stay at their places, no profile opens and no social action is offered.
- **SCOREBOARD-28** (integration): Given ten walking cells renewed by running and ten new cycling cells; when filter local and national standings; then All 20, Walk 10, Run 0, Cycle 10 with ten cells per activity to place through release.
- **SCOREBOARD-29** (ui): Given a registered third round of eight; when open Frontier; then show Round 3 of 8 without exposing the fixture sequence.
- **SCOREBOARD-30** (integration): Given a confirmed expedition contributed to Maribor; when read the result as its owner and as another account; then only the owner can see their current standing for that round.
- **SCOREBOARD-31** (integration): Given An active official season that a player has not seen, and no active official season for comparison; when the player asks for the season start, records it as seen, and asks again from another session; then the first answer shows that season with its number, round and round end; after it is recorded the answer is none in every session; with no active official season the answer is none; recording another season is refused.
- **SCOREBOARD-32** (integration): Given A player seated in Silver in the active season's first league round with Platinum settled in an earlier season, and a player with no earlier settled tier; when each asks for the season start; then the first sees start tier 2 and best tier 4; the second sees no start or best tier and the first-season screen.
- **SCOREBOARD-33** (ui): Given a player whose default municipality from onboarding is Maribor; when they choose Ljubljana in Settings › Location, first refused and then saved, open Frontier, browse a third board and lose the connection; then a refusal is explained and changes nothing, the saved choice shows on Location and Scoreboard, Frontier opens Ljubljana, browsing leaves the default alone, and a lost connection offers another try.
- **SCOREBOARD-34** (integration): Given a finished and settled round, a running round and a rival, with a guild that was on the finished round's roster; when the player reads their season for their own municipality and for another one, and the rival and a signed-out client ask too; then only finished rounds have places, each person gets their own local, national, league and guild place and coins, nobody else is named, a signed-out client is refused, and hiding from the boards later changes nothing.

## LEAGUES: National player and guild leagues

Owner: Ismar. Milestone: M12. Status: **planned**.

Goal: Give consenting players a fair national peer group even in small towns.

Rules:

- Frontier is its own tab (NAV); the guild hall shows the guild's place in its league and opens that league. Approved OpenPencil design/scoreboard/Scoreboard.fig at 91a8978, screens.json page and frame IDs and 2× review exports S03 and S23–26, S29. Since change 0063 the league's own giant holds the player and the one just ahead of them, or just behind them when they lead; guild leagues use emblems. The rows, the projected movement and the league's name stay. Moving up a league breaks the old shell once; moving down is only shown. Reuse S08–10 for unavailable, pending and review.
- Independent national player and guild ladders Bronze, Silver, Gold, Platinum, Diamond, Master, Legend. Eight 14-day rounds per season. After final settlement start two tiers lower with a Bronze floor. Preserve lifetime best. See [settlement](competition.md#league-settlement). No paid entry, admission rule or currency grant.
- Every player automatically enters each active league round, including the round in progress and mid-round sign-ups. No join or leave choice. Keep existing seats and guild rosters fixed. Group after previous review, count from the start, seed by tier with target 30 and add later players without moving peers. Ten national cells qualify. Hide private or blocked peer identity and score. Only members see group data.
- Order by points, first attainment and sequence. For two or more qualifiers move max(1, floor((n+2)/5)) each way, at most one tier, no refill. Inactive members hold. Single-player target trial needs balancing before activation. Guild scoring uses the first eligible roster claim per cell and the best 15 contributions. No solo guild policy inferred.
- Profile league audience (change 0052 replaces the default of 20 December 2026): Everyone until the player chooses Friends or Only me in Settings › Standings. A choice made earlier stays. A profile shows only the player's current confirmed player-league tier (the seat while a round runs, the reviewed result after release), never the guild league, group, peers, points, place, municipality or projected movement. Friends means an accepted friendship; Everyone means any signed-in player allowed to open the profile. Blocks hide it in both directions. Missing or unseated shows no badge, never Bronze. The choice never changes standings or enrollment.

End result: One reviewed transition per player and round with private history and visible cut lines.

Dependencies: SCOREBOARD.

Acceptance scenarios:

- **LEAGUES-01** (integration): Given 30 active Silver members with unique scores; when release twice; then places 1–6 become Gold, 7–24 stay Silver and 25–30 become Bronze with one history row each.
- **LEAGUES-02** (domain): Given ties spanning positions 6–7 and 24–25 of 30; when calculate cutoffs; then first attainment then sequence decide the ties, six promote and six demote.
- **LEAGUES-03** (integration): Given nine active and three inactive members; when release; then two promote, two demote, five active and three inactive members hold.
- **LEAGUES-04** (integration): Given a Bronze last place, Legend first place and late entrant; when a full round closes; then the late player has a seat in that round, existing seats stay fixed and no tier goes outside the ladder.
- **LEAGUES-05** (integration): Given 30 actives with a disqualification before release; when two workers settle then a late flag arrives; then 29 count, six promote and six demote, no further transition.
- **LEAGUES-06** (integration): Given a new 14-day round starts while the prior round is in review; when a player earns ten national cells before promotion is final; then group remains pending then locks once in the promoted tier with ten points.
- **LEAGUES-07** (ui): Given a blocked group peer and a reviewed result; when reopen history after reconnect; then show no peer identity or profile link and one final result.
- **LEAGUES-08** (integration): Given 31 eligible Bronze players and no enrollment choices; when grouping runs twice and another player signs up during the active round; then the original groups of 16 and 15 become 16 and 16 without moving any player and the new player has a Bronze seat immediately.
- **LEAGUES-09** (integration): Given Gold Heron leads four qualifiers in round eight; when review settles once; then Heron promotes to Platinum then starts Silver, independently of player rank.
- **LEAGUES-10** (integration): Given two roster members claim the same cell and sixteen contribute; when the guild board is read; then count the cell once and sum only the top fifteen contributions.
- **LEAGUES-11** (integration): Given zero qualifying members; when a round closes; then no one moves.
- **LEAGUES-12** (integration): Given A seated Silver player who chooses Friends for their league; when a friend, a stranger and a blocked friend open the profile, then the player chooses Only me; then only the friend sees Silver and nothing else about the league; the stranger and the blocked friend see no league; after Only me the friend sees none at the next read.
- **LEAGUES-13** (integration): Given A seated Silver player who never chose and a player who chose Everyone without a seat this round; when any signed-in player opens either profile; then the first shows Silver; the second shows no league badge, nothing defaults to Bronze, and the choice is kept for later rounds.
- **LEAGUES-14** (integration): Given a locked active round with missing seats, an existing seat, an earlier withdrawal, a private player and a reviewer; when automatic entry repairs the round twice and an old client tries to leave; then each player has one seat, the old seat stays fixed, the reviewer is excluded, private scores stay hidden and no choice changes participation.

## INSPECTION: Revealed owner and equipped item inspection

Owner: Ismar. Milestone: M12. Status: **planned**.

Goal: Recognize earned appearance from a permitted surface.

Rules:

- Planning only. Approval rows R1 (07) in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for INSPECTION. Targets under prototype/map/src unless qualified — territory/, social/, showcase/, progression/, player_profile and territory_view.
- D15/D24–26/D30 and [vote 07](../m10-marks-of-mastery.md). From a revealed owner tap or existing authorized profile open the same character detail. Resolve opaque viewer/surface/owner/revision/expiry server-side on each inspect(ref). Rotate revision on every transfer. Recheck reveal, current holder, audience and both block directions. No visits log or map lookup from a board.
- Return only worn public metadata, common source, availability and viewer progress. Warn before exposing feat implications. Crown has no detail or substitute. Try-on is local and discarded on close. Save a reachable goal through the single confirmed pin flow. No new public stats.
- Bind item actions to current appearance revision too. On stale references dismiss the preview, preserve any existing pin and reauthorize the selected source.

End result: See the current worn look and a reachable personal objective without revealing a collection.

Dependencies: TERRITORY, FRIENDS, SHOWCASE, MASTERY.

Acceptance scenarios:

- **INSPECTION-01** (integration): Given a revealed A owner reference; when A loses and regains the cell or blocks the viewer; then old reference returns unavailable without a profile.
- **INSPECTION-02** (ui): Given an earned coat and Founder crown; when open gear, preview and exit; then coat shows own progress, crown has no link and worn state is unchanged.
- **INSPECTION-03** (integration): Given a copied reference on a second account with fog; when inspect; then return unavailable without owner or cell.
- **INSPECTION-04** (integration): Given an authorized owner changes coat while an inspector has a preview open; when the inspector reopens detail and tries the stale objective; then refresh to the current worn coat and do not replace the viewer’s pin without new confirmation.

## HIGHLIGHTS: Optional profile recognition

Owner: Ismar. Milestone: M12. Status: **planned**.

Goal: Choose what recognition others can see.

Rules:

- Planning only. Approval rows R2 (08) in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for HIGHLIGHTS. Targets under prototype/map/src unless qualified — social/, showcase/, player_profile.
- Changes 0051, 0052 and 0056: the shelf with what its player picked, the level, the chosen title and the current league are shown to everyone who can open the profile, the chosen frame on small portraits. They need no choice here. This feature covers only the best tier, which stays private until R2 is approved, and up to three highlights.
- Requires an explicit SHOWCASE privacy amendment. Private selection(user,slot 1..3,grant,audience) unique per user/slot and user/grant with same-owner FK. Save full versioned set plus a separate best tier toggle through showcase_set. Default all new publication off. Limit audience to friends or explicit public. No municipality, streak dates, inventory or implied activity sharing. Revalidate grants and relation on reads. Preserve existing friend fields.
- Scope recognition consent to the surface and field. Never copy a profile toggle to geographic or league visibility.

End result: Only selected verified honors reach their permitted audience.

Dependencies: INSPECTION, LEAGUES.

Acceptance scenarios:

- **HIGHLIGHTS-01** (integration): Given three owned honors; when save four or one belonging to a friend; then reject the entire replacement.
- **HIGHLIGHTS-02** (integration): Given one friends-only highlight; when remove friendship or revoke; then next read omits it even with a prior profile reference.
- **HIGHLIGHTS-03** (integration): Given a private best tier and one public highlight; when a stranger opens profile and standings; then only the selected highlight appears on the profile, with no best tier, local rank or inferred publication on the board.

## STREAK: Daily movement and 30-day calendar

Owner: Ismar. Milestone: M13. Status: **planned**.

Goal: Recognize regular validated activity without changing mastery.

Rules:

- Planning only. Approval rows A1–A2 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for STREAK. Targets under prototype/map/src unless qualified — progression/, economy/, expedition evaluation and goal settlement.
- Use validated moving interval union per account split at UTC midnight, excluding pauses, gaps, stationary time and duplicate overlaps. Accept complete server submissions before day end +48 h. Hold close for timely processing. No phone clock reset, login, freezes, paid repairs or changes to D30 finish-date credit.
- Store private day(user,date,seconds,state,version) and deduplicated interval contributions by expedition/date until close. Recompute affected consecutive runs on late confirmations. Current counts through today if qualified else yesterday, zero when yesterday missed. Best never decreases. Show rolling 30 UTC dates via activity_days() on Goals, with localized dates labeled UTC. Pending work may repair a gap. Misses reset only the run.
- Candidate 300 seconds per date. No rewards until A2. If enabled pay once at approved run milestones after contiguous days close in order, keyed by user, program, run start, ordinal. No repeat after day 30 until a miss. Start prospectively.
- Distinguish a timely complete upload awaiting validation from a missing day. Persist per-date pending state before settlement. Never infer moving time from active_ms or rounded activity minutes.

End result: A private calendar distinguishes pending, credited and missed dates with a durable best.

Dependencies: MODE, SYNC, GOALS, MASTERY.

Acceptance scenarios:

- **STREAK-01** (integration): Given 180 seconds walking and 150 running overlapping by 30 seconds; when both confirm and retry; then one 300-second credit.
- **STREAK-02** (domain): Given 299 valid seconds plus an app open and a paused minute; when day closes; then zero credit.
- **STREAK-03** (integration): Given 150 seconds either side of midnight while traveling; when sync; then two 150-second totals and no credit.
- **STREAK-04** (integration): Given qualified Monday and Wednesday with Tuesday arriving 1 ms before cutoff; when process twice; then current on Wednesday and best reach three with one eligible day-three key.
- **STREAK-05** (integration): Given the same missing Tuesday received at cutoff; when reopen Wednesday; then current is one, previous best preserved and no repair.
- **STREAK-06** (ui): Given 31 consecutive days; when open calendar offline; then show last 30 known dates marked stale, best 31 and no pending grant as spendable.
- **STREAK-07** (integration): Given 300 validated seconds credited on Monday and Wednesday, with Tuesday submitted in time but still processing; when the worker crosses the Tuesday grace deadline then confirms Tuesday; then the run resolves to three days with no premature missed-day decision or duplicate milestone.

## PARTIES: Duo invitations and independent verification

Owner: Hanan. Milestone: M14. Status: **planned**.

Goal: Coordinate a voluntary outing with a friend.

Rules:

- Planning only. Approval rows P1–P2 (18–19) in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for PARTIES. Targets under prototype/map/src unless qualified — social/, WalkSession.tsx, SyncProvider.tsx, submissionTransport.ts and supabase/functions/expeditions.
- Apply [duo contract](duo.md) and D19/D29. Bind two independent starts, never share a trail. No land-enabled release before PARTY_LAND. Restrict pilot to an isolated test environment until both gates pass.

End result: Two separately confirmed adventures can produce one private outcome.

Dependencies: INSPECTION, FRIENDS, MODE, SYNC, PRIVACY.

Acceptance scenarios:

- **PARTIES-01** (integration): Given one pending invitation for a pair; when another invite races acceptance or an acceptance arrives at expiry; then at most one agreement and no expired acceptance.
- **PARTIES-02** (device): Given two phones and one accepted plan; when one starts and the other denies location, then starts later, locks, pauses and loses GPS; then only explicit starts record and no gap, partner track or remote control appears.
- **PARTIES-03** (integration): Given 299 seconds together then a gap; when one more independently validated second together arrives in time; then no shared day before 300 and exactly one after replay.
- **PARTIES-04** (integration): Given a block during an outing; when read status and retry the saved individual upload; then no partner state and no loss of individual evidence.
- **PARTIES-05** (integration): Given a bound device loses the reply and reconnects after a block; when it repeats the original request then submits its saved adventure; then no second binding, no revived partner data and the original land restriction still applies.

## PARTY_LAND: Cooperative territory settlement

Owner: Hanan. Milestone: M14. Status: **planned**.

Goal: Divide independently earned common land without multiplying competitive credit.

Rules:

- Planning only. Approval rows P2–P4 (20) in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for PARTY_LAND. Targets under prototype/map/src unless qualified — rules/, AdventureResult.tsx, territory/, finalize_expedition and competition_claims.
- Apply [duo contract](duo.md). One owner per cell. Preserve independent evidence, guild protection and personal reveals. Separate confirmation and delayed settlement require reviewed amendments before any enrollment. Require one qualifying pair of overlapping loop intervals per shared cell. Never add duplicate proof across loops.

End result: One durable personal receipt and one immutable allocation receipt per eligible participant.

Dependencies: PARTIES, CLAIM, XP, COMPETITION, SCOREBOARD, LEAGUES.

Acceptance scenarios:

- **PARTY_LAND-01** (integration): Given 100 mutual qualified cells plus 20 A-only and 10 B-only within the window; when reverse upload order and race two workers; then A receives 70 and B 60 with one XP evaluation per transfer.
- **PARTY_LAND-02** (integration): Given 101 mutual cells and A first in locked order; when lose settlement response and replay; then 51 A and 50 B with identical cell IDs.
- **PARTY_LAND-03** (integration): Given 100 qualifying common cells including ten protected from A alone; when settle while together; then 45 A and 55 B.
- **PARTY_LAND-04** (integration): Given a window ending Monday 11 UTC; when B submits Wednesday at 11 UTC; then only timely A can take land, B retains personal discovery.
- **PARTY_LAND-05** (integration): Given a timely input awaiting evaluation and season rollover; when retry after rollover; then no transfer or capture XP in the new season.
- **PARTY_LAND-06** (integration): Given 400 mutual cells awarded as 200 each; when freeze every board and attempt same-owner refresh; then zero party points, qualifications, held credit or consumed competitive slots.
- **PARTY_LAND-07** (integration): Given a timely complete B upload awaiting evaluation; when the deadline passes and processing finishes one hour later in the same season; then no early sole assignment to A and both eligible claims settle once.
- **PARTY_LAND-08** (integration): Given two half loops or common cells without proximity proof; when settle; then no shared allocation or combined loop.
- **PARTY_LAND-09** (device): Given two devices with one offline at finish; when restart and reconnect within grace; then own pending state becomes one own receipt without teammate geometry.
- **PARTY_LAND-10** (integration): Given both players enclose one cell twice with the same 180 seconds of proximity evidence repeated across loops; when both adventures settle; then no common transfer, since the overlapping proof counts only once.

## PETS: Collect and equip a pet

Owner: Ismar. Milestone: M15. Status: **planned**.

Goal: Own and equip the unicorn, and see it beside the character.

Rules:

- Approved by Ismar in [D31, 22 December 2026](../decisions/next.md). Not implemented. Apply the [delivery contract](delivery.md) and its design, test and rollout paths for PETS. Targets under prototype/map/src unless qualified — avatar/, profile/, showcase/, economy/CustomizeScreen.tsx, map/MapHome.tsx and progression_view.
- Private pet_definition(id,revision,art,unlock,active), pet_right(user,pet,source,grant) unique user/pet and pet_loadout(user PK,pet nullable,revision) with owned pair FK. The first pet is the unicorn, unlocked at confirmed level 5 via reward_grants beside the existing Field satchel, with one reconciliation for existing eligible users. Later achievement, event and shop sources require separate catalog approval. No expiry, duplicate or automatic equip. Owning or equipping a pet changes no stat, movement, reward or rank. Its only ability is PET_CAPTURE.
- Beta gift (change 0057): while the beta gift is on, every player owns the unicorn once at any level. Everyone with a profile receives it when an operator switches the gift on, and a new player the first time their app asks for their pets. It is announced as a gift, not as the level 5 reward, and is never equipped for the player. Level 5 then brings only the Field satchel. Switching the gift off with the end of the beta takes nothing back: new players earn the unicorn at level 5 again. Only an operator can switch it.
- Reward or Customize → Camp → Pet → preview → pet_save(id|null,revision,key) → confirmed map and permitted profile. pet_view returns own rights, public projections only the equipped sprite ID. Unequip freely. Preserve prior rights on retirement, fall back to still or hide unsupported assets on old clients. See [motion and use](economy.md).
- The unicorn stands beside the player's own character, except while it is on a trip (PET_CAPTURE), when it stands on the trail around the ground it was sent to. Only its own player sees that. At rest it blinks, flicks an ear, looks down and swishes its tail, and in its meadow it hops: whole poses drawn from the approved stills, about 14 seconds a round. It is a still during an active recording, on a hidden screen and always with Reduce Motion.
- Omitted pet fields are unchanged. Only a confirmed explicit unequip clears the loadout.
- A player names each pet they own with pet_rename(pet, name), as often as they like: 1 to 16 letters, numbers and single spaces, with accented Latin letters, trimmed and not unique. The words refused in usernames are refused in every word of the name, also with accents or spaces between the letters. A pet without a name is called by its kind. Everyone who can open the profile sees the name of the equipped pet. Lock-screen alerts never carry it. An operator can clear a name.
- Approved design/pets/Pets.fig, screens.json and trips.json frame IDs and 2× review exports 01–03, 05, 06 and T11, which replaces 04. The still art and the trail of a trip are approved. Ismar asked for the animation at rest on 23 December 2026. Any other animation needs its own art approval.

End result: One saved pet appears consistently on authorized surfaces.

Dependencies: COSMETIC, SHOWCASE, PROGRESSION.

Acceptance scenarios:

- **PETS-01** (integration): Given an existing level-five player; when reconcile twice then equip an unowned pet; then one right, no automatic equip and no unauthorized save.
- **PETS-02** (integration): Given two stale saves for different pets; when race and reload; then one active owned pet, one conflict and no leaked rights.
- **PETS-03** (device): Given a walking player with an equipped pet; when pause, background, enable Reduce Motion, reopen and unequip; then a still unicorn while recording and with Reduce Motion, unchanged recording and no pet on the next authorized profile.
- **PETS-04** (integration): Given a player equips an earned pet and an older app changes the base character; when the latest app reloads the authorized profile; then the original companion stays equipped and the older client never gains another unlock.
- **PETS-05** (integration): Given a level-four player and a player who confirms level 5; when each opens the unicorn; then the first sees it locked with the XP still needed, the second receives the unicorn and the Field satchel once each and neither has it equipped.
- **PETS-06** (integration): Given a player who owns the unicorn, a player who does not and a visitor; when the first names it, renames it and saves another look, and the second tries to name theirs; then show the latest name to its player and the visitor while the unicorn is equipped, keep the equipped pet and its revision, and refuse the player without one.
- **PETS-07** (integration): Given names that are empty, too long, hold other characters or a refused word, also with accents or spaced letters; when they are saved; then refuse each one with its reason and keep the earlier name.
- **PETS-08** (domain): Given the unicorn at rest in the camp, in its meadow and beside the player on the map; when a round of its motion passes, then an adventure records or Reduce Motion is on; then it shows whole poses in the approved colours, is mostly at rest, hops only in the meadow, and is the approved still in the other two cases.
- **PETS-09** (integration): Given a player without XP, a player who earned the unicorn at level 5 and the beta gift switched off; when an operator switches it on twice, a new player's phones ask at the same time, the first player reaches level 5, and the operator switches it off; then give each player one unicorn, unequipped and marked as a gift unless it was earned, add only the satchel at level 5, keep every unicorn after the end, start the next player at level 5 again and refuse players the switch.

## PET_CAPTURE: Unicorn trips that capture ground

Owner: Ismar. Milestone: M15. Status: **planned**.

Goal: Send the unicorn to capture the ground where the player stands while they walk on, three times a day, and score for it.

Rules:

- Approved by Ismar in [D31, 22 December 2026](../decisions/next.md). Not implemented. Apply the [delivery contract](delivery.md) and its design, test and rollout paths for PET_CAPTURE. Targets under prototype/map/src unless qualified — map/MapHome.tsx, map/mapDocument.ts, a new pets/ folder, an additive migration and a server function. This ID ships without Gems. Extra captures belong to PET_USES.
- Contract pet-trip-v1. Reach is 20 m around the player's latest accepted position when the unicorn is sent, or what it has grown to (PET_GROWTH), never more than 30 m. The trip is for every resolution-11 cell that the circle touches, whole, on the rules sphere. The server works out the reach and the cells. The client preview is provisional. The camera, a manual selection or a developer coordinate never sets the position.
- Sending requires the equipped unicorn, a username, a connection, an explicit confirmation and a fresh accepted fix. It works on the idle Map and during an adventure in any mode, and never changes that adventure's samples, distance, loops, state or result. Trial fix limits are 10 m accuracy and 10 s age. The speed limit and both trial values need field evidence.
- A trip takes 30 minutes by the server's clock. One pet is out at a time, and the player can walk on, record, close the app or lose the connection meanwhile. The server ends the trip on its own. The unicorn can be left at home only once it is back.
- Three trips per player and UTC day, shared across pets, modes and devices, counted when the unicorn is sent. No carry-over. Use the server date. A new day always starts with three. A trip that ends without a place is given back to the day it was sent on.
- Ownership changes when the trip ends, and the places count in the round that is running then. A place goes to whoever claims it by an adventure after the unicorn left, also when that adventure arrives after the trip has ended, and it stays with the player who walked around it. Of two pets sent to the same ground the one that is home first gets it. Otherwise rival and unowned cells change owner. The player's own cells and ground held by a guild member stay as they are. Captured cells are revealed permanently under D15 and never count as discovery. Existing territory-loss alerts apply to the previous owner.
- The player's own loop around the ground during the trip is an ordinary capture with its XP, also when it arrives after the unicorn is back.
- A trip earns ownership, reveal and rank. Each captured cell scores once per round under the existing first-claim rules in Frontier's local and national totals and qualification, the player and guild leagues and guild rounds, and counts as held ground in tie-breaks. It earns no XP, Coins, goal, mastery, achievement or season reward. The Walk, Run and Cycle boards leave it out, and there a later validated loop is still that cell's claim. Store origin pet on the transfer and attribute the cells to municipalities before the trip is committed. A failed attribution never blocks the trip and is logged without the cells.
- If no cell would change owner, refuse without using a trip. Offline, weak or stale position, a missing username, a pet already out, a reached limit and any failure also use nothing. Commit the trip and the counter together, and later ownership, reveal and receipt together. A retry with the same key finds the same trip.
- Keep only the cells, times, reach and receipt. Discard the submitted position after evaluation and never log it. The preview names a rival only on ground the player has revealed. No other player ever sees that a pet is out or where, because it would show where its player stood.
- When the trip ends the player gets one inbox event and one push, unless they have already seen the result in the app. Neither names a place, and both open the result on the Map. The result shows how many places were captured and who was faster, by name only on ground the player has revealed. On an idle Map it opens by itself once.
- The rainbow trail around the ground covers the share of the 30 minutes that has passed, worked out from the start time, so it is right whenever the app opens. The ring on the unicorn button and the bar in the sheet show the same share, with the minutes in words. When the loop closes on ground that was captured, the rainbow flashes and scatters once. With Reduce Motion, or during a recording, the unicorn is a still and the trail only grows. Nothing waits for an animation.
- Approved design/pets/Pets.fig, screens.json and trips.json frame IDs and 2× review exports T01–T10, T13 and 16–19. The unicorn button shows only while the unicorn is equipped.

End result: One confirmed tap sends the unicorn for exactly the previewed kind of ground. 30 minutes later the places it still finds become the player’s, count towards rank, and the player is told once.

Dependencies: PETS, CLAIM, API, PRIVACY, COMPETITION, SCOREBOARD.

Acceptance scenarios:

- **PET_CAPTURE-01** (domain): Given independent H3 fixtures where the 20 m circle touches one, two, three and four cells; when evaluate each position; then exactly the touched cells are captured, including those whose centre lies outside the circle.
- **PET_CAPTURE-02** (integration): Given a player with three trips and enough capturable ground; when send the unicorn four times on one UTC day, each time after it is back; then three succeed, the fourth is refused without a change and the first trip after 00:00 UTC succeeds.
- **PET_CAPTURE-03** (integration): Given one unowned, one rival, one own and one guild-mate cell inside reach; when send the unicorn once and let the trip end; then the unowned and rival cells change owner, the other two keep theirs and one trip is used.
- **PET_CAPTURE-04** (integration): Given a circle that touches only own and guild-mate cells; when ask to send the unicorn; then a clear refusal, no changed cell and no trip used.
- **PET_CAPTURE-05** (integration): Given two identical players in an active official round, one of whom adds three trips; when compare XP, Coins, goals, mastery, achievements, Frontier, league, guild and season totals; then Frontier, league and guild totals rise by exactly the captured cells, the Walk, Run and Cycle totals and every XP, Coin, goal, mastery, achievement and season reward total stay equal.
- **PET_CAPTURE-06** (integration): Given a cell taken by a trip in an active round; when the same player later encloses it with a valid loop; then the combined totals count the cell once, the loop is its claim on that activity's board and it pays no capture XP for a cell already owned.
- **PET_CAPTURE-07** (integration): Given one remaining trip shown on two devices; when confirm on both, lose the winning response and retry it; then one trip used, one pet out, one ownership change and a refreshed zero on the other device.
- **PET_CAPTURE-08** (integration): Given a fix with 11 m accuracy, a fix 11 s old, a panned camera and a submission without the equipped unicorn; when ask to send the unicorn in each case; then no change and no trip used in any case.
- **PET_CAPTURE-09** (ui): Given an idle Map with an equipped unicorn; when open the sheet, cancel, open it again and send the unicorn; then the sheet shows the places, any revealed rival, the 30 minutes and the trips left, cancelling uses nothing, sending uses one trip and changes no owner yet, and focus returns to the unicorn button.
- **PET_CAPTURE-10** (device): Given a recording walk on a physical phone; when send the unicorn once, lose signal, background and finish; then the walk keeps every sample and the same distance and loops as a control without the trip.
- **PET_CAPTURE-11** (integration): Given a finished trip; when inspect stored rows and logs, then delete the account; then no submitted position exists, and the trips and ownership are erased with the account.
- **PET_CAPTURE-12** (integration): Given a trip through the server function in a municipality with an active round; when it ends, and again while attribution fails; then the first scores in that municipality and nationally, the second still captures and its cells appear in no log.
- **PET_CAPTURE-13** (integration): Given a unicorn sent shortly before a round ends; when read ownership and standings during the 30 minutes and after them; then nothing changes until the trip ends, then the places count once in the round that is running then.
- **PET_CAPTURE-14** (integration): Given a unicorn on a trip to three places; when a rival loops one after it left and uploads the walk later, the player loops another, and a second unicorn is sent to the third; then the rival and the player keep what they walked around, the player is paid XP for their loop, and of two unicorns the first one home gets the place.
- **PET_CAPTURE-15** (integration): Given a trip whose every place was taken by others meanwhile; when it ends on the same UTC day, and again on the next one; then no place changes owner and the trip is given back to the day it was sent on, never as a fourth trip of the next day.
- **PET_CAPTURE-16** (integration): Given a player with a registered phone; when one trip ends unseen and another is seen in the app before the alert leaves; then the first gives one inbox event and one alert that name no place, the second gives no alert, and the inbox filters of older apps return neither.
- **PET_CAPTURE-17** (ui): Given a unicorn that is 18 minutes into its trip; when open the app again, then let the trip end while the app is closed and open it twice; then the button says 12 min, three fifths of the trail are rainbow, and the result opens by itself on the first opening only.

## PET_GROWTH: A unicorn that reaches further

Owner: Ismar. Milestone: M15. Status: **planned**.

Goal: Widen the unicorn’s reach slowly through adventures made together.

Rules:

- Approved by Ismar in [D31, 22 December 2026](../decisions/next.md). Not implemented. Apply the [delivery contract](delivery.md) and its design, test and rollout paths for PET_GROWTH. Targets under prototype/map/src unless qualified — pets/, progression/ReceiptHost.tsx and the pet trip migration.
- Reach grows from 20 m to 30 m, one metre per step, after another 5, 10, 20, 30, 40, 50, 65, 80, 95 and 105 km together: 500 km in total. It never shrinks and never exceeds 30 m.
- Only the confirmed distance of adventures finished while the pet was equipped, and after growth was switched on, counts. Walking and running count fully, cycling a third. Each adventure counts once and follows a corrected result. Trips, purchases, Coins and Gems never add distance.
- The server works out the distance and the reach. A trip uses the reach at the moment the pet is sent.
- Growth belongs to one player and one pet and is private. Deleting the account erases it.
- The pet’s page shows the reach and the kilometres to the next metre. A new reach has one screen, after any reward, and never during an adventure. It is shown once on all devices together.
- Approved design/pets/Pets.fig, trips.json frame IDs and 2× review exports T11 and T12.

End result: A player who keeps walking with the unicorn reaches a little more ground, at the same pace for everyone.

Dependencies: PETS, PET_CAPTURE, CYCLING.

Acceptance scenarios:

- **PET_GROWTH-01** (integration): Given a player who walks with and without the unicorn equipped; when confirm a walk, a run and a ride, confirm one of them twice, correct one and finish a trip; then only distance with the unicorn counts, once, cycling for a third, as corrected, and the trip adds nothing.
- **PET_GROWTH-02** (domain): Given a unicorn just below and exactly at 5, 15, 35, 65, 105, 155, 220, 300, 395 and 500 km; when read its reach; then one more metre at each distance and not before, and 30 m from 500 km on.
- **PET_GROWTH-03** (integration): Given a unicorn grown to 23 m and a request that names another reach or cells; when send it from a position that touches more places at 23 m than at 20 m; then the server uses 23 m and its own cells, and the request is refused when it names others.
- **PET_GROWTH-04** (integration): Given a unicorn whose reach grew by two metres on another device; when open the app on both devices; then one screen shows the new reach once, and closing it never marks a reach that was not shown.

## AUDIO: Music for each place and sounds for the moments that matter

Owner: Ismar. Milestone: M15. Status: **planned**.

Goal: Give every place its own music and mark confirmed moments with small sounds, without disturbing a walk, a recording or the player's own audio.

Rules:

- Written from the picks of 24 and 25 December 2026 in [D31](../decisions/next.md) and approved there by Ismar on 25 December 2026, with the Settings frames. He asked for the build the same day. Apply the [delivery contract](delivery.md) and [audio-v1](audio.md), which owns the tables of tracks, moments and levels. Targets under prototype/map/src unless qualified — a new audio/ folder, ui/haptics.ts and its callers, WalkSession.tsx, scoreboard/GiantScene.tsx, entry/Road.tsx, the sign-in screens, the Shop and Customize in economy/, and settings/. No server change, migration or new player data.
- Six places have one approved track each: Map, campfire, market stall, Frontier's stone giant, guild hall and tent. No music plays in any place from the moment an adventure starts to look for GPS until it is finished or discarded, also while it is paused or interrupted.
- A track plays twice, rests for 15 seconds and slowly comes back. Trial values: it comes back over 4 seconds. A new place starts after one second there. Back within five minutes a track continues where it stopped.
- In Frontier the music comes after the sound: Up and Right is silent while the giant or a league result sounds and slowly comes in afterwards, also when Frontier opens and he wakes up first. Trial value: 4 seconds.
- Onboarding goes from night to morning. Welcome and sign-in have only quiet crickets and an owl, birds take over stop by stop, and the Map track fades in on the last screen and carries on into the Map.
- The giant sounds only with his animation (SCOREBOARD, change 0063): waking up once for each board after the app opens, gaining a place, passing somebody, and breaking his shell, which ends in the promotion sound. A promotion sounds once, with the shell or without it. With Reduce Motion he and the onboarding road are silent, and a promotion plays only its league sound.
- In the tent, opening Customize, clothes, body, hair, colors, backdrops and the unicorn each have their own sound. They answer the tap on a preview, trying something on that isn’t yours sounds like wearing it, a new choice cuts off the one before it, and what is already chosen, No pet and Undo are silent. Buying there sounds as it does in the Shop. Only the stall's shutter and the tent open with a sound.
- Reward sounds wait for the server's confirmation and play the first time that result is shown on this phone. Estimates, retries, repeated answers, reopened results and restarts are silent. Closing a loop is the one local moment on a walk with its own sound, together with today's vibration, and it promises no reward.
- One sound at a time, by the order in audio.md. The trader speaks only when he greets the player and after a purchase, at -30 dB. The player's character has no voice. Discovered places, tabs, switches and lists have no sound.
- Two switches in Settings, Music and Sounds, both on at first, kept on the phone for each account. They sit on a Sound page, as in the approved frames A1 to A5 in design/sound-and-motion. Vibrations do not depend on them.
- The player's own audio is never stopped or made quieter, and Wayborn's music waits for it. The silent switch, and silent and vibrate on Android, silence everything. Nothing plays while the phone is locked or the app is off screen, and nothing missed is played later.
- No microphone or background audio permission. Audio never delays a sample, a save or an action, and its failure is silent. No sound carries information that is not also written on the screen, and voices stay off with a screen reader.
- Audio ships inside the app, 10 MB at most. A manifest names source, author, licence, changes and checksum for each file. Only the team's own audio, CC0 or CC BY. The first release needs a new native build.

End result: Each place is recognizable by its music, walks stay quiet, and every confirmed moment sounds exactly once.

Dependencies: BACKGROUND, WALLET, GOALS, PROGRESSION, LEAGUES, PET_CAPTURE, SCOREBOARD.

Acceptance scenarios:

- **AUDIO-01** (ui): Given the Map track playing on the idle Map; when an adventure starts, records, pauses, continues and finishes while the player visits all five tabs; then the music fades out at the start, no place plays music until the finish and the place on screen then plays its own track.
- **AUDIO-02** (domain): Given one place open for ten minutes with a track of 64 seconds; when it plays through; then two plays and 15 seconds of rest alternate, each rest ends in a 4-second fade-in, and a return to the place after four minutes continues the track while a return after six starts it again.
- **AUDIO-03** (ui): Given both switches on and a second account on the phone; when the first account turns Music off and the app restarts; then its music stays off, its sounds and vibrations stay on and the second account keeps both.
- **AUDIO-04** (device): Given a podcast playing in another app; when the player opens Wayborn, visits every place and buys an item; then the podcast never stops or gets quieter, no Wayborn music plays and the purchase sounds.
- **AUDIO-05** (device): Given an iPhone on silent and an Android phone on vibrate; when music and sounds would play; then both phones stay silent and the vibrations still work.
- **AUDIO-06** (device): Given an adventure recording in a pocket with the phone locked; when the player closes a loop and unlocks the phone a minute later; then no sound plays at the loop or after unlocking and the loop is on the Map.
- **AUDIO-07** (integration): Given a collected goal whose answer is lost; when the retry is confirmed, then the result is reopened and the app restarts; then one stamp and one coin sound play at the confirmation and none before or after it.
- **AUDIO-08** (domain): Given four released league results, moved from Gold to Silver, from Silver to Gold, stayed and not placed; when each is opened twice; then the first opening plays the soft step down, then the promotion, and the other two and every second opening are silent.
- **AUDIO-09** (domain): Given a recording with one closed loop; when a second loop closes, then the adventure is paused, interrupted and restored; then exactly one loop sound plays, for the second loop.
- **AUDIO-10** (ui): Given the stall with three items and enough coins for one; when the player enters, tries on three items, buys one, wears it and fails to buy another; then the shutter, three try-on sounds, the purchase, the wearing and the failure sound once each and the trader speaks exactly twice.
- **AUDIO-11** (domain): Given a confirmed adventure that lifts fog, completes a goal with coins and reaches a new level; when all three are shown at the same time; then only the level-up plays and the music dips under it.
- **AUDIO-12** (device): Given two identical phones on the same walk, one with music and sounds on and one without audio in the build; when both record for an hour with screen use, pauses and a lost signal; then no accepted sample is lost or late because of audio, the battery budget of D10 holds and neither phone asks for the microphone or background audio.
- **AUDIO-13** (domain): Given an audio file without an author, licence or matching checksum, or files above 10 MB together; when the checks run; then they fail and name the file or the total.
- **AUDIO-14** (ui): Given a missing audio file and an audio system that refuses to start; when the player starts, finishes and submits an adventure and buys an item; then every action completes in silence without a delay or a message.
- **AUDIO-15** (device): Given music playing on headphones; when a call arrives and ends, then the headphones are unplugged; then the music pauses for the call and does not play from the speaker after unplugging.
- **AUDIO-16** (device): Given VoiceOver on in the stall and on the unicorn's sheet; when the trader greets the player and the unicorn returns; then no voice sounds play and the same words are read from the screen.
- **AUDIO-17** (ui): Given Frontier opened for the first time since the app started, with three players on the board; when the giant wakes up, the player visits the Shop and comes back; then his stone sounds once and together with the animation, Up and Right starts only after it and fades in over 4 seconds, and the return plays the music without his sound.
- **AUDIO-18** (domain): Given a league in which the player passes somebody and later moves from Silver to Gold; when Frontier shows both, then the same result is opened again from the inbox; then passing sounds once, the breaking shell ends in one promotion sound, the music is silent during each and fades in after it, and the second opening is silent.
- **AUDIO-19** (ui): Given Reduce Motion on, a new player and a promotion; when the player goes through onboarding and later opens the promotion in Frontier; then no footsteps and no stone sound, the promotion plays its league sound once and night still turns into morning.
- **AUDIO-20** (ui): Given a new player on Welcome; when they sign in with email, walk all stops and enter the world; then only the night loop plays until the first stop, each of the five walks has footsteps, the birds get louder at every stop, and the Map track starts on the morning screen and continues on the Map without starting again.
- **AUDIO-21** (ui): Given Customize with two hats, two outfits and an owned unicorn; when the player opens it, tries another hat, taps it again, tries an outfit, another body, a hairstyle, a hair color, a backdrop, No pet and the unicorn, then saves; then the tent, the hat, the outfit, the body, the snips, the dab, the backdrop, the unicorn and the saved look sound once each in that order, and the second tap and No pet are silent.
- **AUDIO-22** (domain): Given a tent sound still playing and then a confirmed level-up; when the player taps another choice, and taps one more while the level-up plays; then the first choice stops and the second plays, and the third is silent under the level-up.

## GEMS: Gem balances and ledger

Owner: Ismar. Milestone: M16. Status: **planned**.

Goal: Account for earned and purchased units independently.

Rules:

- Planning only. Approval rows G1 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for GEMS. Targets under prototype/map/src unless qualified — economy/, profile/, account erasure and retention jobs.
- Use [wallet](economy.md). Start existing accounts at zero with no conversion, gift, expiry, negative spendable amount or client grant. Billing disabled. No beta supply outside disposable fixtures.

End result: An owner can reconcile each balance and receipt across devices.

Dependencies: WALLET, DELETE.

Acceptance scenarios:

- **GEMS-01** (integration): Given 40 earned and 30 purchased in an isolated fixture; when two distinct 50-unit spends race; then one debit of 40 earned and 10 purchased, 20 purchased remain.
- **GEMS-02** (integration): Given one committed 50-unit debit; when retry its key then change its amount; then same receipt then conflict and no second debit.
- **GEMS-03** (integration): Given a same-key request on a different account; when read the original wallet, credit or receipt; then no other account data or cross-account debit.
- **GEMS-04** (integration): Given a deleted player and replayed credit; when restore a backup and apply erasures; then no wallet revival or surviving per-player supply.
- **GEMS-05** (integration): Given one ledger delta is missing from a restored balance projection; when reconciliation finds a mismatch and a player attempts to spend; then refuse spending until repaired from the ledger, then show the exact restored amount without a mint.

## SEASON_GEMS: Official end-of-season Gems

Owner: Ismar. Milestone: M16. Status: **planned**.

Goal: Give active players a predictable earned path to premium items.

Rules:

- Planning only. Approval rows G2 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for SEASON_GEMS. Targets under prototype/map/src unless qualified — competition/, economy/, season settlement.
- Apply [season distribution](economy.md). D27 needs an explicit additive reward decision. No beta, placement multiplier, per-board duplication, historic mint or dependency on paid services.

End result: One eligible official result credits one reviewed amount.

Dependencies: GEMS, EVENT, COMPETITION.

Acceptance scenarios:

- **SEASON_GEMS-01** (integration): Given two qualifying official rounds at ten cells each and a cancelled last round; when settle twice under the 100-unit fixture; then one 100 earned credit even without a guild.
- **SEASON_GEMS-02** (integration): Given a beta season or only one qualifying released round; when run distribution; then zero Gems.
- **SEASON_GEMS-03** (integration): Given two qualifying rounds with one exclusion before release; when settle; then no grant, while a later flag alone would leave an existing grant intact.
- **SEASON_GEMS-04** (integration): Given two eligible players and a worker interrupted after the first credit; when resume the season distribution from its checkpoint twice; then the 100-unit fixture yields two source keys and 200 earned units total with no early complete status.

## PREMIUM: Premium cosmetics and expanded shop

Owner: Ismar. Milestone: M17. Status: **planned**.

Goal: Offer cosmetics through the existing customization path.

Rules:

- Planning only. Approval rows G3 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for PREMIUM. Targets under prototype/map/src unless qualified — economy/, profile/, showcase/ and inventory.
- Apply [shop](economy.md). Preserve earned Coins, provenance, Founder and reward exclusivity. No random goods, resale, equipment stats or billing prompt.

End result: An earned balance buys permanent appearance once.

Dependencies: GEMS, SEASON_GEMS, COSMETIC.

Acceptance scenarios:

- **PREMIUM-01** (integration): Given 350 earned and a 300 Gem item; when buy concurrently with different keys; then one inventory right and 50 earned left.
- **PREMIUM-02** (integration): Given a stale quote or a Founder item; when confirm; then no debit or right.
- **PREMIUM-03** (ui): Given an owned premium cosmetic; when return from preview offline; then show ownership, preserve existing outfit and require explicit online save.
- **PREMIUM-04** (integration): Given an item is already granted while a purchase confirmation is open; when the player confirms the stale offer; then return owned with no second right or debit and preserve the original grant source.

## PET_USES: Extra trips with Gems

Owner: Ismar. Milestone: M17. Status: **planned**.

Goal: Offer up to three extra trips a day for a clearly confirmed, rising Gem price.

Rules:

- Approved by Ismar in [D31, 22 December 2026](../decisions/next.md). Not implemented and inactive until GEMS and SEASON_GEMS are active. Apply the [delivery contract](delivery.md) and its design, test and rollout paths for PET_USES. Targets under prototype/map/src unless qualified — pets/, economy/ and map/.
- After the three free trips of PET_CAPTURE, extra trips that UTC day cost 5, 10 and 20 Gems. Six trips in total is the hard limit, with at most 35 Gems a day. One pet is out at a time, and Gems never shorten a trip. Apply [use protocol](economy.md).
- An extra trip has the time, reach, checks and ownership effect of a free one, but not its rank. Ownership may change. Store its own origin so no ranking counts it. Discovery, evidence, XP, rewards, competition, rank and growth never do. No automatic or unconfirmed trip and no wider reach. A paid trip that ends without a place is given back with its Gems. On proven non-delivery reverse the failed charge and reprice later successful uses in original daily order without a second debit.
- Every charge needs its own second confirmation with the price, the balance after it and the next price. The Gem action is never the highlighted default on the first sheet. Never offer a real-money purchase here.
- Approved design/pets/Pets.fig, screens.json frame IDs and 2× review exports 11–15 and 19 for the price, balance and confirmation. They were drawn for instant captures and must be redrawn for trips before this starts. Prices and balances in the frames are the approved trial values.

End result: One confirmed attempt consumes exactly the quoted allowance or cost.

Dependencies: PETS, PET_CAPTURE, GEMS, SEASON_GEMS.

Acceptance scenarios:

- **PET_USES-01** (integration): Given three free and three extra uses with prices 5,10,20 and 40 earned; when confirm six successes and request a seventh; then prices are 0,0,0,5,10,20, five Gems remain and the seventh is refused.
- **PET_USES-02** (integration): Given two devices showing the last free slot; when confirm concurrently then replay the winner; then one free receipt, no implicit charge, stale quote for the other.
- **PET_USES-03** (integration): Given a paid quote crossing UTC midnight or a failed effect; when confirm and retry; then no debit or slot used and a new day starts free.
- **PET_USES-04** (integration): Given a committed paid effect and lost response; when retry then replay an authorized reversal twice; then one effect, one refund to original buckets and no duplicated use.
- **PET_USES-05** (integration): Given a free and an extra trip from the same position on identical isolated worlds; when compare both with a control without a pet; then both change exactly the same cells and reveal, only the free one scores, and discovery, XP, Coins and cooldowns match the control.
- **PET_USES-06** (integration): Given an equipped unicorn near 100 unowned cells; when attempt a trip without confirmation or with a wider reach in any mode; then zero changed cells, XP, fog or standings.
- **PET_USES-07** (device): Given a connected player confirming with Reduce Motion; when close the app during the response and reopen; then one accessible receipt and no repeated effect or spend.
- **PET_USES-08** (integration): Given 5 and 10 Gems charged in sequence after free uses, with the first effect proven undelivered; when the compensating job runs twice after the second success; then refund 10 in total, leave one 5-Gem extra use and quote 10 for the next extra that day.
- **PET_USES-09** (ui): Given three free trips used and a balance of 3 Gems; when open the unicorn’s sheet; then the price and balance are shown, nothing can be charged and no purchase is offered.

## TERRITORY_STYLE: Revealed territory customization

Owner: Hanan. Milestone: M18. Status: **planned**.

Goal: Recognize an owner while preserving readable boundaries.

Rules:

- Planning only. Approval rows T1 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for TERRITORY_STYLE. Targets under prototype/map/src unless qualified — territory/, mapDocument.ts, mapUpdates.ts and territory_view.
- Private style_loadout(user PK,ownedItem,revision) references inventory pair. Preview on synthetic sample → style_save(item|null,revision,key). Initial approved earned palette or pattern only. No required Gem purchase. On read supply allowlisted current style key only inside revealed intersection, omit across blocks, invalidate on transfer, reset or equip. No extra polygons or owner lookup.
- Preserve the owner's flag color (TERRITORY, change 0071; own ground is no longer always green) and the guild blue edge, attribution, fog and names. Apply texture beneath semantic edges. Optional border loops and glows need separate art and battery signoff. Still while recording, reduced or obscured. Fallback to current rendering on failure.
- Invalidate cached style references on visibility changes as well as territory revision. Ignore delayed responses from prior visibility revisions.

End result: An authorized style follows only visible current ground.

Dependencies: TERRITORY, COSMETIC.

Acceptance scenarios:

- **TERRITORY_STYLE-01** (integration): Given one of two styled cells revealed; when request both then transfer the visible cell; then only one style initially, then no former style.
- **TERRITORY_STYLE-02** (device): Given dense guild ground and a styled rival; when toggle guild layer and Reduce Motion during recording; then self and guild remain distinguishable without color, no animated border or lost fixes.
- **TERRITORY_STYLE-03** (integration): Given an authorized overlay is open when the viewer blocks a styled rival; when the previous page response arrives late; then discard the old style and identity while retaining only the permitted revealed geometry.

## MAP_EVENTS: Temporary bonus XP zones

Owner: Hanan. Milestone: M19. Status: **planned**.

Goal: Offer safe optional exploration without lifting fog.

Rules:

- Planning only. Approval rows E1 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for MAP_EVENTS. Targets under prototype/map/src unless qualified — territory/, competition/, finalize_expedition and XP ledger.
- Service publishes reviewed event(id,version,start,end,season,boundary,cap,status) and unique event_cell(event,cell) from approved accessible areas. One active event per cell, no season crossing. Map opens compact schedule on already revealed ground only. Hide hints and routes to hidden ground. No last-owner prize, paid boost, treasure or separate standings.
- Use [transfer filter](competition.md), server receipt in [start,end), claimant evidence inside event window, solo only. Candidate +1 XP per distinct player/event/cell up to 20. Lock user counter and append unique grant plus ordinary XP and D30 level consequences atomically. event_view returns authorized overlay and own confirmed total. Emergency stop closes eligibility immediately. Keep earlier grants.
- Eligibility ends at the earlier of scheduled end and server stop instant, exclusively. Use the same half-open interval for the server-derived claim time and transfer receipt.

End result: A qualifying confirmed transfer earns a bounded bonus once.

Dependencies: SCOREBOARD, XP, CLAIM, PROGRESSION.

Acceptance scenarios:

- **MAP_EVENTS-01** (integration): Given 25 eligible cells followed by recaptures; when confirm twice under the trial cap; then 20 bonus XP total with unchanged board formula.
- **MAP_EVENTS-02** (integration): Given two eligible users competing for the last ordinary cell in an event; when the same player retakes it after displacement; then each earns at most one bonus for the cell, with unchanged ownership ordering.
- **MAP_EVENTS-03** (integration): Given a queued transfer at end or a pre-event claim uploaded during the event; when sync; then no bonus and ordinary capture rules still apply.
- **MAP_EVENTS-04** (device): Given an unrevealed zone with a safety cancellation; when open Map after reconnect; then no hidden outline, target or active invitation.
- **MAP_EVENTS-05** (integration): Given one transfer at event start and one at an emergency stop, each with matching claim time; when an old event screen retries after the stop; then only the first earns one trial bonus and neither transfer changes ordinary score eligibility.

## BILLING: Store Gem purchases

Owner: Ismar. Milestone: M20. Status: **planned**.

Goal: Optionally fund the same cosmetic economy through verified store purchases.

Rules:

- Planning only. Approval rows B1–B3 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for BILLING. Targets under prototype/map/src unless qualified — economy/, account erasure, native build config and future server verification endpoints.
- Apply [store protocol](economy.md). Independently approve each platform, activation and region. No live products, sandbox provisioning or payments in this plan. No paid exclusives or competitive rights. Apply only newly verified cumulative refund units per purchased lot. Preserve earned balances and cap total reversal at the original order quantity.

End result: One settled store transaction funds one bound account and can be reconciled or reversed.

Dependencies: GEMS, PREMIUM, DELETE.

Acceptance scenarios:

- **BILLING-01** (integration): Given a pending Play order; when receive purchase completion twice and crash before consumption; then zero while pending, one purchased credit and one eventual consumption.
- **BILLING-02** (integration): Given an interrupted StoreKit transaction; when resume on the wrong account then reconcile on the original; then no cross-credit and one original grant before finish.
- **BILLING-03** (integration): Given a verified 100-unit order with 70 already spent; when receive duplicate void notifications; then remove 30 available purchased units, record one 70-unit dispute and leave earned funds untouched.
- **BILLING-04** (integration): Given a verified refund arriving before the original purchase callback; when receive an older paid notification after reversal; then zero available credit and no second reversal.
- **BILLING-05** (integration): Given an invalid product, sandbox proof on production or cancelled approval; when verify; then zero credit.
- **BILLING-06** (device): Given a restricted storefront then a supported localized sandbox; when open purchase and interrupt the store sheet; then no restricted checkout, exact store price elsewhere and resumable status without repurchase.
- **BILLING-07** (integration): Given a 100-unit purchased lot with 30 units spent and a separate 50 earned balance; when two distinct verified partial refunds of 40 units each arrive out of order with duplicates; then remove 70 purchased units, dispute 10 once, retain all 50 earned units and reconcile against 80 refunded units.

## BETA_ACCESS: External tester access and isolation

Owner: Ismar. Milestone: M11. Status: **planned**.

Goal: Diagnose reviewer sign-in and keep simulations separate.

Rules:

- Planning only. Approval rows S5, V1 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for BETA_ACCESS. Targets under prototype/map/src unless qualified — entry/, auth.ts, competition/, docs/beta-distribution.md and provisioning runbook.
- Use [reviewer policy](competition.md). Reproduce on a clean install, record redacted build/channel, auth provider, confirmation, project match, redirect, error class and recovery. No bypass or embedded account. Verify external TestFlight invitation, signed APK download and emulator instructions using synthetic users. Never treat emulator movement as field evidence.
- Namespace local sessions, caches and pending work by environment and account. Require the matching authenticated project before flushing. Never migrate a queue between worlds.

End result: A clean external tester can authenticate without affecting the real competition.

Dependencies: AUTH, COMPETITION.

Acceptance scenarios:

- **BETA_ACCESS-01** (device): Given a clean external installation; when follow invitation, sign in, sign out, recover and retry; then ordinary verified session for the intended environment without bypass or another user’s drafts.
- **BETA_ACCESS-02** (integration): Given an unclassified reviewer build account; when try to join a live guild or submit gameplay; then fail closed outside the isolated rehearsal.
- **BETA_ACCESS-03** (integration): Given a genuine player has queued work while a rehearsal session is opened on the same device; when reconnect, switch back and retry the original upload; then the rehearsal world receives no personal work and the original environment commits the player’s adventure once.

## EXPANDED_BETA: Expanded Slovenian beta

Owner: Ismar. Milestone: M21. Status: **planned**.

Goal: Validate the integrated enabled feature set with a wider cohort.

Rules:

- Planning only. Approval rows V2 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for EXPANDED_BETA. Targets under prototype/map/src unless qualified — docs/testing/, docs/beta-distribution.md and scripts/competition_watch.py.
- Keep D28 staging and beta restrictions. Run the [release matrix](delivery.md) per enabled ID. No official season, real Gem supply, live billing, automatic promotion to production or implied Android launch.
- Compare the signed enabled-ID manifest to server capabilities and legacy endpoints. UI hiding alone cannot enforce rollout.

End result: A reviewed build-specific go or hold record lists every enabled feature.

Dependencies: BETA_ACCESS, SCOREBOARD, LEAGUES.

Acceptance scenarios:

- **EXPANDED_BETA-01** (device): Given two clean installs, upgraded devices and saved offline adventures; when repeat invited beta journeys through sync, lock and recovery; then each original player keeps one result and testers never affect real ranks.
- **EXPANDED_BETA-02** (integration): Given a failed release job or duplicate grant alarm; when exercise the stop and recovery drill; then pause expansion until reconciled and replay produces zero duplicates.
- **EXPANDED_BETA-03** (integration): Given a cohort build includes disabled future features; when an older client calls an inactive grant endpoint directly; then the server rejects the grant with no balance change and keeps ordinary sync available.

## PUBLIC_READY: Public expansion readiness

Owner: Ismar. Milestone: M22. Status: **planned**.

Goal: Decide whether each supported platform and enabled surface is safe to release.

Rules:

- Planning only. Approval rows V3 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for PUBLIC_READY. Targets under prototype/map/src unless qualified — docs/07-validation.md, docs/privacy-data-inventory.md and release workflows.
- Apply D28–29 and the [release matrix](delivery.md). Preserve M9 independent v1 criteria. Separate platform, production, season and billing authorizations. No automatic release.
- Require environment identity and OTA channel checks before write-enabled smoke tests. Record results for each build and platform separately.

End result: A reviewed release dossier identifies the exact supported scope and unresolved holds.

Dependencies: EXPANDED_BETA, RELEASE, DELETE.

Acceptance scenarios:

- **PUBLIC_READY-01** (integration): Given a fresh production rehearsal; when restore and replay erasures, isolate staging and check controls; then no beta accounts, test overrides, erased users or duplicated payouts.
- **PUBLIC_READY-02** (device): Given a missing screen-lock or account-deletion result on an advertised platform; when review launch; then hold that platform until the exact build passes.
- **PUBLIC_READY-03** (integration): Given a proposed release build resolves to the staging project; when the release rehearsal checks signing, channel and service environment; then hold release before any production writes and require a clean repeat on the corrected build.

## THEN_NOW: Private territory comparison

Owner: Ismar. Milestone: M10. Status: **planned**.

Goal: Explain changes to the player’s own capture.

Rules:

- Planning only. Approval rows F1 and M10 09 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for THEN_NOW. Targets under prototype/map/src unless qualified — ActivityList.tsx and territory/.
- Deferred. Use [Marks of Mastery](../m10-marks-of-mastery.md) vote 09 only after separate authorization. Card → comparison(capture) intersects authorized captures.taken with own current holdings in one snapshot. No opponent history or copied shape. Omit unknown history. Optional dismissal unique by owner/capture.

End result: A card distinguishes reset from loss.

Dependencies: ACTIVITY, TERRITORY.

Acceptance scenarios:

- **THEN_NOW-01** (integration): Given 24 originally taken and eight retained; when open twice; then 8 of 24 and unchanged reveal.
- **THEN_NOW-02** (integration): Given a season boundary; when compare; then show reset without rival attribution.
- **THEN_NOW-03** (integration): Given the original card has no provable taken cells; when the owner opens comparison after migration; then omit comparison and return suggestion without reconstructing the shape from current territory.

## SERIES: Friendly series

Owner: Ismar. Milestone: M10. Status: **planned**.

Goal: Compare three common official results.

Rules:

- Planning only. Approval rows F1 and M10 10 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for SERIES. Targets under prototype/map/src unless qualified — social/ and competition/.
- Deferred. Use [Marks of Mastery](../m10-marks-of-mastery.md) vote 10 only after separate authorization. Friends → series_accept(pair,mode) → own results. One open unordered pair, mutual consent and immutable mode. Store unique series/round rows from future released official mode scores with ten cells each. Skip absences, draws use one round with no win, continue across seasons. Withdrawal or block closes both views. No payout.
- Play all three common qualifying rounds even after two wins. Draws consume a round and neither player receives a win.

End result: A private score closes after three qualifying rounds.

Dependencies: COMPETITION, FRIENDS.

Acceptance scenarios:

- **SERIES-01** (integration): Given 1–1 and a skipped week; when release 204 versus 202 twice; then 2–1 once.
- **SERIES-02** (integration): Given withdrawal before release; when read; then neither sees a shared score.
- **SERIES-03** (integration): Given two official wins in a three-round series; when a tied third qualifying round releases twice; then close at two wins to zero with one draw and no fourth round.

## LEGACY: Guild legacy

Owner: Ismar. Milestone: M10. Status: **planned**.

Goal: Recognize sustained collective participation.

Rules:

- Planning only. Approval rows F1 and M10 11–12 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for LEGACY. Targets under prototype/map/src unless qualified — guild/ and competition_release.
- Deferred. Use [Marks of Mastery](../m10-marks-of-mastery.md) vote 11–12 only after separate authorization. Insert unique guild/official released round mark for at least two locked eligible members with ≥10 guild cells each, including outside top 15. Backfill proved results only. guild_legacy() returns collective chronicle and trims at 1/4/8/16/32/52 then multiples of 52. No personal rights, extra points or private mastery substitution.

End result: Members see collective milestones only.

Dependencies: TEAM, COMPETITION.

Acceptance scenarios:

- **LEGACY-01** (integration): Given seven marks and two qualifiers; when release twice; then eight marks and silver once.
- **LEGACY-02** (integration): Given one eligible member plus late joiner; when release; then no mark.
- **LEGACY-03** (integration): Given one locked member with ten cells and a second qualifying member outside the guild’s counted fifteen; when the released official round is backfilled and read again; then the guild gains one collective mark and exposes no member-level evidence.

## EDITIONS: Official editions

Owner: Ismar. Milestone: M10. Status: **planned**.

Goal: Maintain distinct D27 season gear.

Rules:

- Planning only. Approval rows F1 and M10 13 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for EDITIONS. Targets under prototype/map/src unless qualified — economy/ and season settlement.
- Deferred. Use [Marks of Mastery](../m10-marks-of-mastery.md) vote 13 only after separate authorization. Bind immutable season number/kind to unique item and art revision. Review two sets ahead. Preview through catalog. Preserve existing payout keys and automatic scheduling. Missing art uses fallback and repair, never resale or rewritten eligibility.

End result: Earned history keeps its original art.

Dependencies: EVENT, COSMETIC.

Acceptance scenarios:

- **EDITIONS-01** (integration): Given a solo qualifier with no scoring guild; when release; then cap only.
- **EDITIONS-02** (integration): Given missing art at release; when retry after repair; then one retained entitlement.
- **EDITIONS-03** (integration): Given an earlier numbered edition is equipped when the next edition opens; when the catalog refreshes on an upgraded device; then keep the original item and art revision without resale or reinterpretation as the new edition.

## EARNED_SHOP: Earned collection expansion

Owner: Ismar. Milestone: M10. Status: **planned**.

Goal: Keep an earned path to signature equipment.

Rules:

- Planning only. Approval rows F1 and M10 14 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for EARNED_SHOP. Targets under prototype/map/src unless qualified — economy/ and profile/.
- Deferred. Use [Marks of Mastery](../m10-marks-of-mastery.md) vote 14 only after separate authorization. Preview Stormglass at 240/480/1080 Coins. wishlist_set(item,selected) unique by user/item. Reuse atomic Coin purchase and existing eight prices. No Gem conversion. Require comparable earned Signature art for each premium Signature if approved.
- Use idempotent desired-state writes and revision checks. Replaying a receipt must never overwrite a later choice.

End result: Private wishlist and permanent purchases share existing shop.

Dependencies: COSMETIC, WALLET.

Acceptance scenarios:

- **EARNED_SHOP-01** (integration): Given 480 Coins; when buy 480 piece twice; then one piece and zero Coins.
- **EARNED_SHOP-02** (integration): Given private wishlist; when query another account; then no entries.
- **EARNED_SHOP-03** (integration): Given two devices add the same available item to a wishlist; when one removes it while the other retries the original add key; then the list stays empty with no purchase or Coin debit.

## SHOP_GIFT: Qualifying-day Coin gift

Owner: Ismar. Milestone: M10. Status: **planned**.

Goal: Reward sustained activity prospectively.

Rules:

- Planning only. Approval rows F1 and M10 15 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for SHOP_GIFT. Targets under prototype/map/src unless qualified — economy/ and progression/.
- Deferred. Use [Marks of Mastery](../m10-marks-of-mastery.md) vote 15 only after separate authorization. Count distinct qualifying mastery UTC dates after activation. Post 40 Coins per ten via shop_gift ledger key program/block ordinal. Show in own receipt, no visit or welcome grant.
- Keep the same program identity across revisions. Late dates count once by qualifying date and never reopen unrelated timed rewards.

End result: One automatic grant per complete block.

Dependencies: MASTERY, WALLET.

Acceptance scenarios:

- **SHOP_GIFT-01** (integration): Given nine dates and three paths on the tenth; when reconcile twice; then 40 Coins total.
- **SHOP_GIFT-02** (integration): Given ten preactivation dates; when activate; then zero.
- **SHOP_GIFT-03** (integration): Given 19 qualifying dates since activation and a policy revision; when a twentieth distinct date confirms late and the worker retries; then the trial pays only its second 40-Coin block for 80 cumulative Coins.

## SWITCHBACK: Switchback trial

Owner: Ismar. Milestone: M14. Status: **planned**.

Goal: Give each partner an independent task.

Rules:

- Planning only. Approval rows F1 and M10 21 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for SWITCHBACK. Targets under prototype/map/src unless qualified — social/ and progression/.
- Deferred. Use [Marks of Mastery](../m10-marks-of-mastery.md) vote 21 only after separate authorization. Use [party goals](../m10-group-adventures.md). Select before binding. Both finish within window and meet shared credit. One valid loop and five places on the other activity (new plus floor(distinct revisits/5)). Grant once per user/crest in reward_grants, no near-miss penalty.

End result: One private crest per player.

Dependencies: PARTIES, PARTY_LAND, PROGRESSION.

Acceptance scenarios:

- **SWITCHBACK-01** (integration): Given A loops and B revisits 25 places; when settle twice; then one crest each.
- **SWITCHBACK-02** (integration): Given only A does both; when settle; then no crest.
- **SWITCHBACK-03** (integration): Given both qualify for shared credit but the complementary loop finishes outside the agreed window; when the two receipts are reconciled; then keep the private base success and withhold the Switchback crest.

## DUO_HONORS: Duo honors

Owner: Ismar. Milestone: M14. Status: **planned**.

Goal: Recognize repeated cooperation.

Rules:

- Planning only. Approval rows F1 and M10 22 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for DUO_HONORS. Targets under prototype/map/src unless qualified — progression/ and social/.
- Deferred. Use [Marks of Mastery](../m10-marks-of-mastery.md) vote 22 only after separate authorization. Private successful day unique by player/UTC plan start date. Own receipt grants emblem, title, pack, palette and entrance at 1/5/20/50/100 distinct dates. Same friend allowed. No currency.

End result: Own honors persist without partner linkage.

Dependencies: PARTIES, PARTY_LAND, PROGRESSION.

Acceptance scenarios:

- **DUO_HONORS-01** (integration): Given two successes on fifth date; when retry; then one title.
- **DUO_HONORS-02** (integration): Given a declined invitation; when close; then no day.
- **DUO_HONORS-03** (integration): Given two players already earned a shared-day honor; when one blocks the other and a stale result is replayed; then each keeps the existing personal entitlement and neither can recover the partner link.

## PORTRAIT: Shared portrait

Owner: Ismar. Milestone: M14. Status: **planned**.

Goal: Remember a joint feat privately.

Rules:

- Planning only. Approval rows F1 and M10 23 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for PORTRAIT. Targets under prototype/map/src unless qualified — social/ and showcase/.
- Deferred. Use [Marks of Mastery](../m10-marks-of-mastery.md) vote 23 only after separate authorization. After success store consent by party/user, expire 30 days after result. portrait(party) checks both grants and current relationship on every open. Compose current characters without saved media. No sharing.

End result: A revocable pair-only view expires automatically.

Dependencies: PARTIES, SHOWCASE, PARTY_LAND.

Acceptance scenarios:

- **PORTRAIT-01** (integration): Given one consent; when open; then unavailable.
- **PORTRAIT-02** (integration): Given two consents; when one revokes; then both lose access.
- **PORTRAIT-03** (integration): Given two consents and a cached portrait reference; when the server reaches exactly 30 days after the result; then deny the reference, purge the temporary link and preserve each personal reward.

## PARTY_SCHEDULE: Scheduled plans

Owner: Ismar. Milestone: M14. Status: **planned**.

Goal: Coordinate a future outing.

Rules:

- Planning only. Approval rows F1 and M10 24 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for PARTY_SCHEDULE. Targets under prototype/map/src unless qualified — social/.
- Deferred. Use [Marks of Mastery](../m10-marks-of-mastery.md) vote 24 only after separate authorization. Invite using one absolute UTC instant within seven days, show local zone and offset. Enforce no overlapping accepted windows. Changes invalidate both consents. No meeting pins or reminders.
- Require an explicit offset for ambiguous times and reject nonexistent local times. A display-zone change never reschedules an accepted plan.

End result: Both see one agreed time.

Dependencies: PARTIES, PARTY_LAND.

Acceptance scenarios:

- **PARTY_SCHEDULE-01** (integration): Given a plan eight days ahead; when send; then reject.
- **PARTY_SCHEDULE-02** (integration): Given an accepted start changes; when bind; then require both consents again.
- **PARTY_SCHEDULE-03** (domain): Given a local clock displays the same hour twice at the end of daylight saving time; when the organizer selects the second occurrence; then both see the same UTC instant with the chosen offset and reminders remain off.

## GUILD_PARTY: Small guild outings

Owner: Ismar. Milestone: M14. Status: **planned**.

Goal: Test opt-in guild cooperation after duo validation.

Rules:

- Planning only. Approval rows F1 and M10 25 in [D31](../decisions/next.md). Apply the [delivery contract](delivery.md) and its design, test and rollout paths for GUILD_PARTY. Targets under prototype/map/src unless qualified — guild/ and social/.
- Deferred. Use [Marks of Mastery](../m10-marks-of-mastery.md) vote 25 only after separate authorization. Staff proposes a private roster. Require current pairwise eligibility and all consents before lock. Apply frozen order quotient/remainder per eligible set under vote 20 only after multi-person proximity review. No attendance lists, points or legacy.

End result: Two to four eligible members share a private outcome.

Dependencies: PARTY_LAND, TEAM.

Acceptance scenarios:

- **GUILD_PARTY-01** (integration): Given three equally eligible claimants and 100 cells; when settle; then 34/33/33 in frozen order.
- **GUILD_PARTY-02** (integration): Given one blocked pair; when bind; then no group.
- **GUILD_PARTY-03** (integration): Given a guild officer proposes a private four-person plan; when one accepted member leaves the guild before lock; then deny binding for the stale roster, withhold attendance and require a new agreement from all remaining members.
