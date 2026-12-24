# Journeys implementation record

Implementation of the approved Journeys screens ([handoff](../design/journeys/IMPLEMENTATION-HANDOFF.md)),
built screen by screen in OpenPencil page order. `Wayborn.fig` is the visual reference.
`screens.json` gives frame IDs, `review/` holds the 2× exports and `routes.json` maps frames to routes.
Specifications and decisions win over a frame. Every conflict is listed here, not resolved silently.

## Shared foundation

- **Type.** Inter (Medium, SemiBold, Bold, ExtraBold, Black, Black Italic) for functional text, Pixelify Sans SemiBold
  for names and figures. Nunito is removed. Pixelify draws "≈" as "=", so estimates stay in Inter.
- **Colour.** The Journeys palette (`journeys` in `src/ui/tokens.ts`) backs the semantic roles. `palette`, the
  `design/tokens.json` mirror, is unchanged.
- **Buttons.** 54 pt high, radius 17, Inter ExtraBold 16, flat.
- **Pushed header.** 25 pt chevron, title Inter ExtraBold 23 (−0.6 letter spacing), plain 22 pt trailing icon.
  Content starts 13 pt below.
- **Tabs.** Native tabs on iOS and Android (selected `#88edc0`). The web build draws the Journeys capsule.
- **Icons.** SF Symbols / Material Symbols as AGENTS.md requires. The frames' Lucide glyphs are stand-ins. On the
  web, Material glyphs appear, for example `arrow_back` where iOS shows `chevron.left`.

## Page 00 · Profiles and territory

| Frame | Route | State |
| --- | --- | --- |
| 01, 53 | `/profile` | Built: league pill, guild/specialty pair, level, totals, rows |
| M03, 36 | `/players/[name]` (`from=territory` for M03) | Built: friend profile with shared adventures |
| T01, J02 | `/players/[name]` (`from=territory` / `from=search`) | Built: stranger, Add friend |
| T02 | `/players/[name]?from=territory` | Built with a contract deviation (below) |
| T03 | `/players/[name]?from=territory`, profile not found | Built |
| T04 | `/territory` | Built |
| 56 | `/profile` | Built: equipped aura and backdrop |
| T05, T06 | Map | Covered by frame 05: another guild's ground (Jure) and an unaffiliated player's (Nika) both draw the rival red tag; only your guild's ground is blue |

Tapping revealed, occupied ground on the idle Map now opens the owner's profile (`from=territory`). Your own
ground opens T04. The in-map territory panel is removed. During a recording the tap does nothing, as before.

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| M03, T01, 36 | The league pill shows only when the player chose Friends (and you are friends) or Everyone, and it never opens their race; otherwise the no-pill geometry | LEAGUES-12/13 (decision 20 December 2026) | None |
| T01, T02, J02 | A stranger's guild row appears only when the server returns a guild, which happens only for fellow members. T02's "No guild" is never claimed | Decision 11 (identity amendment) limits a profile's guild to friends and fellow members. A missing guild is unknown, not absent | Owner: make guilds public on profiles (amend decision 11), or keep T01/T02 for friends and guildmates |
| T04 | Route is a pushed `/territory`, not the Profile tab file listed in `routes.json` | Back returns to the Map and the Profile tab keeps its own state | None |
| 36 | Shared rows use M03's 71 pt height (36 draws 67 pt) | One row component for both frames | Design, optional |
| 36, T04 | Areas read "3.0 ha", not "3 ha" | PROGRESS-03 requires one decimal ("1.0 ha") | None (specification wins) |
| Strangers | A pending request shows a disabled "Request sent" button; an incoming request shows "Accept request" | No frame for these relations; existing behaviour kept with the frame's button | Design: frames for both |
| T05, T06 | Your own ground keeps its YOU tag; the two frames draw it without one | Frame 05 draws it, and the tag is the only label of your ground | Design: confirm |
| T03 elsewhere | Only the territory origin uses T03. Other origins keep the "Player not found" notice | T03 copy is about the map area | Design, optional |
| All | "Profile" is drawn without the Pixelify "fi" ligature | M2 package rule | None |

## Page 01 · Out on the map

| Frame | State | Status |
| --- | --- | --- |
| 05 | Idle Map: level chip, season countdown, round map buttons, attribution bar, Play | Built |
| 09, M13, M14 | Mode sheet: 60 pt rows, Default and check, "Start walk / run / ride", Cancel | Built |
| 45 | Finding GPS sheet with Cancel GPS search | Built |
| 10, 11, M01, M02 | HUD card; recording sheet with the GPS line, the weak-signal message or loop guidance, Pause and Finish | Built |
| 46 | Paused sheet: title, paused time, note, Resume and Finish; HUD stays | Built |
| 12 | Restored draft: title, figures, Finish and save, Discard | Built |
| 70 | Finish confirmation: system alert on iOS and Android, the frame's card on the web | Built |

Copy now follows the frames: "Recording with good GPS", "Weak GPS while recording", "Signal lost while recording",
"Move to open sky. Missing distance won’t count.", "Distance is paused until GPS returns.", the pause note ends
"keep your loop connected", and the finish message reads "3.20 km walk in 42:00 / Saved here first, then synced
when online." The open-loop hint now carries the area that closing it would enclose, so the sheet can say
"About 8,700 m² to capture"; it is the same provisional estimate the hint already computed.

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| 10, M10, M15, M16 | One status line style: dot and Inter Bold 14 ("Recording with good GPS"). M10, M15 and M16 draw "RECORDING / GPS GOOD" in caps without a dot | The frames disagree; frame 10 is the page 01 reference | Design: pick one |
| 10 | Without a loop, the sheet shows new places ("12 new places so far", M10) in the guidance slot; with neither, only the status line and buttons | No frame for a recording with nothing to report | Design, optional |
| 46 | The HUD keeps the mode icon and name while paused (as drawn); the old gold "Paused" chip is gone | Frame | None |
| Interrupted (in session) | Uses the paused layout with "Recording interrupted" and the existing explanations | M19 (page 17) is the reference; its copy lands with page 17 | None |
| 70 | iOS shows the system alert instead of the action sheet | The frame is a centred alert | None |
| 05 to 12 | The map avatar stays the "World presence" sprite without the reveal ring | AGENTS.md marker rule; the frames use sample art | Design: reveal ring |
| Run, Cycle | The rate pill under the HUD remains for runs and rides until M15 and M16 move it into the sheet | Page 17 | None |

## Page 02 · Map decisions

Every Map notice is now a decision sheet (`DecisionSheet`): a title in Inter ExtraBold 18, the explanation in Inter
Medium 15 and the way forward at y 673, in place of the Play button or the recording controls. The same sheet
serves E01 to E04 on page 15. Weak or lost GPS while recording stays on the recording sheet (11, M01).

| Frame | State | Status |
| --- | --- | --- |
| M04 | Location is off. "Open Settings" once the system blocks the request; Play after a plain denial | Built |
| M05 | Map unavailable while recording: Pause and Finish | Built |
| M06 | Loop too large while recording: Pause and Finish | Built |
| M07 | Choose a name to capture: "Choose a name" and Play | Built |
| M08 | Couldn’t save your walk (run, ride): "Try again" | Built, no screenshot (a failed save cannot be forced in the test stack) |
| M09 | Discard adventure?: red confirm, "Keep walk" | Built |
| M10 | New places while recording: "12 new places so far / Estimated until your walk is confirmed." | Built |

The map document now reports its basemap state to the app (`wayborn-tiles`), and the app retries the basemap with
`wayborn-retry-tiles`. The document no longer shows its own "Map tiles unavailable" pill or Retry button, only
"Loading map…". MAP-02 still requires a failure and retry state and that the walk is kept; it now checks the sheet.

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| M04 | After a plain denial the sheet offers Play instead of "Open Settings" | The system can still ask; Settings is only needed once the request is blocked | Design, optional |
| M05 | Idle without tiles: "Map tiles need a connection. You can still start an adventure." with "Try again" and Play | No idle frame; the retry (MAP-02) needs a home | Design: idle copy |
| M05 | The missing ground keeps the renderer's "Map not loaded" tiles, not the frame's cloud-off placeholder | No renderer change in a UI pass | Design, optional |
| M10 | The detail is Inter SemiBold 14 (frame 10's weight), not Medium 14 | One guidance component | None |
| Offline | "You're offline" uses the same sheet; idle shows Play, recording shows Pause and Finish | No frame | Design, optional |
| M07 | Recenter, map style and the level chip stay on the Map above the name prompt | The prompt only invites; MAP-06, MAP-08 and the level chip must stay usable for a player without a name | Design, optional |

### Evidence

Web screenshots at 390 × 844, 2×, from a disposable local Supabase (`ui/journeys-screenshots.spec.ts`), compared with
the exports. The web build has no status bar, so comparisons shift it by 52 pt. Measured text bands match within
1 pt for the pair row, privacy block, button and footer link. No device evidence yet: a web screenshot is not device
evidence.

## Page 03 · Finish and sync

The adventure result is a full screen (`fullScreenModal` on iOS, a full-screen route on the web) with the frame's
header: the mode in Pixelify 29, the sync status in Inter Bold 15 (mint Confirmed, gold Waiting to sync, red Not
accepted) and a close button. Waiting and refused states share one layout under the beacon landscape
(`LandscapeHero`, also used by T03). The ruled `FlatRow` gained 16 pt titles, 44 pt art, metadata dividers and a
24 pt icon for the reward, standing, trial and share rows.

| Frame | State | Status |
| --- | --- | --- |
| 29 | Confirmed: silhouette, Distance / Active time / Captured, XP and coins, level track, reward rows, XP breakdown, share row, Done | Built |
| M11 | XP breakdown: Discovery and Capture rows replace the reward rows; tapping the title folds it | Built |
| 47 | Saved offline: Done | Built |
| 48 | Walk not accepted: "Keep on this device" and "Discard adventure…" (M09 confirm) | Built |
| M12 | Sync interrupted: "Try again now" and Done | Built |
| 30 | Level up: one item from one level, "Try it on" | Built |

The estimate (≈ XP) is no longer shown before confirmation; the frames say "XP and rewards update after
confirmation." The Captured figure is the area newly taken (`CaptureLine.areaM2`).

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| 29 | No captured ground: no silhouette and two figures | No frame | Design, optional |
| 29 | Active time is "—" for an adventure this device never recorded | The server result has no active time | None |
| M11 | The rate (runs, rides), active and elapsed time, and the "already discovered" note follow the split rows | ACTIVITY-01 and the revisit explanation | Design, optional |
| 47, M12 | With capture on, two centred lines ("… newly discovered", "No ground captured. Close a loop to capture.") follow the explanation; a captured loop also shows its zone | CAPTURE-04 and CAPTURE-13 require the pending result to say what the loop did | Design |
| 47 | Waiting while online, uploading and signing in again use the 47 layout with the title "Adventure complete" | No frames | Design |
| Clock | "Check your phone’s time" uses the M12 layout with the next retry time as its second line | No Journeys frame | Design, optional |
| 30 | The level-up shows only when one item came from one level; several grants keep the receipt list | No Journeys frame for several grants | Design |

### Evidence

Web screenshots of all six frames from the disposable stack: 47 by reporting no connection and failing uploads, 48
by answering the upload with `invalid_time`, M12 with a server error, 29 and M11 with a confirmed walk, 30 by
crossing level 20. No device evidence yet.

## Page 04 · Account entry

Welcome and the startup screen share `WelcomeHero`: the first-trail art under the Pixelify wordmark, both fades and
the explorer's standing figure ("Equipped · me", not the map marker), placed from the top of the screen. Every
other entry screen uses the frame's header row (`NavHeader`, Inter Extra Bold 23 at 51) over a landscape band
(`LandscapeHero`): sunward for Sign in and Create account, the beacon with a 72 pt mark for the code screens.
Fields have 22 pt labels and 54 pt rounded fields; codes are six 50 × 59 Pixelify boxes over one native text input
that keeps one-time-code autofill. Text actions under the primary button are 44 pt rows.

| Frame | State | Status |
| --- | --- | --- |
| A00 | Restoring session: wordmark, art, spinner, "Opening your world…" | Built |
| A01 | Welcome: Google, "Sign in with email", "Create account" | Built |
| A02 | Sign in: Google, "or", email, password, "Forgot password?", "Create account" | Built |
| A03 | Create account: password helper, "Already registered? Sign in" | Built |
| A04 | Verify email: six-digit code, "Resend in 0:30", "Use a different email" | Built |
| A05 | Forgot password?: "We’ll send a six-digit reset code to your email." | Built |
| A06 | New password: code, "New password (at least 8 characters)", resend, "Back to sign in" | Built |
| A07 | Opening Wayborn: "Signing you in…" while Google finishes | Built |

A07 shows while the native Google session is open (Back closes it on iOS, which counts as cancelled) and on the web
from Google's return to `/auth/callback` until the code exchange finishes. Before, the web showed Welcome or Sign
in for that moment.

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| A01 to A03 | The Google button keeps Google's light style: white fill, grey stroke, Roboto Medium label | Google sign-in branding rules; the frame uses Inter Extra Bold on off-white | Product |
| A03 | The helper reads "Use 8 or more characters" and turns mint once 8 characters are typed | The confirmed decision (DESIGN_GUIDELINES §9, row 2) names that text; the frame says "Use at least 8 characters." | Product (copy conflict) |
| A06 | No helper under the password unless a short password was submitted (then the error) | The label already states the minimum | None |
| A00, A07 | The spinner is the platform activity indicator, not the drawn gold arc | Native control | None |
| A07 | No Back on the web | The browser has already returned from Google; nothing to cancel | None |
| All | Material Symbols on Android and the web (arrow back, key), SF Symbols on iOS | AGENTS.md icon rule | None |

### Evidence

Web screenshots of all eight frames from the disposable stack at 390 × 844: A00 with a development-only hold on the
startup screen (`window.__waybornHoldStartup`, like the safe-area hook), A04 after a real registration, A06 after a
real reset request, A07 by answering Google's authorize page with a synthetic code whose exchange never returns.
Entry, accounts and delete-account specs pass, including the no-scroll layout on iPhone 14, 15 and 16 Pro. The
AUTH-09 legacy-password spec now reads the project of `SUPABASE_WORKDIR`, so it never touches another stack. No
device evidence yet.

## Page 05 · First adventure

Onboarding screens have no header row (`EntryScaffold bare`) and are placed from the frames under the status bar.
The setup steps share `SetupHeader` ("SET UP / N OF 4", four 5 pt segments) and `FooterAction`. The art is
full-width: the sunward scene (41), the harvest landscape with the explorer standing in it (42, `LandscapeHero`
children), the intro-fog card (43) and the fading intro-fog and intro-capture art (61, 44; intro-capture copied
unchanged from `design/assets/onboarding`). Actions sit at the bottom at their frame position on an iPhone 14; the
space above them shrinks first on a 59 pt status bar.

| Frame | State | Status |
| --- | --- | --- |
| 41 | Choose a name: "Player name" with its icon, the short rule, Save name, Choose later | Built |
| 42 | How do you travel?: filled rows, the chosen one raised with a check, Continue as …, Use Walker for now | Built |
| 43 | Find yourself on the map: the private-route line, the friends notice card, Allow location access, Not now | Built |
| 61 | Lift the fog: Skip, art, sentence, Next | Replaced by the [road](places-implementation.md#onboarding) |
| 44 | Make your mark: art, sentence, the safety line, Enter the world | Replaced by the [road](places-implementation.md#onboarding) |

Copy follows the frames: "Player name" (onboarding only; Settings and the Map prompt keep "Username"), "Choose
later", "Find yourself on the map", "Walk, run or cycle to reveal the world. The places you discover stay visible."
and "Everyone can see summaries and zone shapes by default. Change this in Settings." ([open profiles](decisions/next.md#23-december-2026--open-profiles))

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| 43 | A player who onboarded before M3 sees no step header (an empty space keeps the layout) | They skip step 2, so "3 OF 4" would be wrong | None |
| 43 | The notice text has 5 pt more width than drawn | The app's Inter sets slightly wider than the design file's; this keeps the frame's two lines | None |
| All | Material Symbols on Android and the web, SF Symbols on iOS | AGENTS.md icon rule | None |
| Step 4 | "Where do you play?" keeps its scoreboard design (S17) | Not on page 05 | None |

### Evidence

Web screenshots of all five frames from the disposable stack with the iPhone 14 safe area (47 and 34 pt), after a
real registration. Entry specs pass, including the no-scroll layout on iPhone 14, 15 and 16 Pro and
SPECIALIZATION-04. No device evidence yet.

## Page 06 · Activity and people

Tab titles ("Activity", "Goals") are Inter ExtraBold 29, and every segmented control is the journeys switch: a
44 pt `#1d304d` track (radius 16) with a raised `#3b5272` pill (radius 13) and Inter Bold 14 labels. Journal,
feed, friends, search, requests and inbox rows are one component (`FlatRow ruled small`): Bold 16 title,
SemiBold 13 figures split by thin rules, the rule starting at the text. Other players are drawn with
`PlayerPortrait`, the equipped character in a round well. Gold text actions are Inter Bold 15; the note beside a
block heading ("1 new", "Mark all read", "3") is Bold 14.

| Frame | State | Status |
| --- | --- | --- |
| 06 | Journal: Today with Sync now, a pending walk and the saved-on-device notice; Earlier with confirmed XP; "Private journal" | Built |
| 57 | Empty journal: the beacon landscape, "No adventures yet", Go to Map | Built |
| 33 | Friends feed: rows with mode, time and area or distance, the zone shape card, the privacy notice | Built |
| 34 | Friends: Requests with Accept and Decline, the friends with their more menu | Built |
| J01 | Find players: search, Players with Add or Requested, the beacon hint | Built |
| J03 | Report player: a full screen with the portrait, "Report Maja" and four reasons | Built |
| J04 | Block Maja?: the journeys dialog on the web, the system alert on iOS and Android | Built |
| 35 | Inbox: Today and Earlier, a flag for ground, a shield for guilds, portraits for people, a request's answers | Built |
| J05 | Territory changed: the kicker, the changed zone's shape, who claimed it, Show on map, View profile | Built |
| J06 | Update unavailable: the beacon landscape with an open envelope, Open inbox | Built |
| J07 | Friend requests (page 18): Received and Sent, Pending, Cancel request, the beacon hint | Built early |

Copy follows the frames: journal rows read "Tuesday run" and "6 Dec walk"; relative times read "12 min ago",
"1 hour ago", "Yesterday", "Tuesday", then the date; the inbox has two sections, Today and Earlier; a friend's
acceptance reads "Friend request accepted" with the name as detail; the report reasons end with "Other"; blocking
asks "Block Maja?" with "Block player".

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| 06 | Walks loaded from the server show distance but no duration | Only walks recorded on this device keep their duration | Backend field, if wanted |
| 06 | Short row statuses ("Pending", "Syncing", "Check time", "Sign in again") | A row has no room for the sync card's sentences | None |
| 33, 34, 35 | One portrait well colour (`#3c3b64`) for everyone | The frames give Luka green and others purple with no rule | Design |
| 33 | "12.0 km", "3.0 ha" instead of "12 km", "3 ha" | Existing one-decimal format contract | Product |
| 34 | The "1 new" / "N sent" note opens J07 (`/find?view=requests`) | No frame shows how J07 is reached; sent requests must stay cancellable | Design |
| J07 | "you'll find them in Friends" instead of "her" | The app does not know a player's gender | None |
| J07 | The Received tab reuses 34's Accept and Decline and adds a more menu (Block, Report) | Not drawn | Design |
| J04 | Blocking a player who is not a friend drops "will be removed from your friends" | Only the friend case is drawn | None |
| J04 | The screen behind the dialog is the one the player came from | The frame shows an empty screen | None |
| 35, J05 | The ground's area instead of a place name ("3.0 ha", "3.0 HA / 12 MIN AGO") | There are no place names | Product |
| 35 | No unread dot; unread stays in the accessibility label and the Inbox badge | Not drawn | None |
| J05 | No "still yours" legend, owner card or privacy note | Removed in the frame; the shape is still only the changed, revealed zone | None |
| J03 | Sits 4 pt higher on an iPhone 14 than drawn | The frames assume a 52 pt status bar; the same on every pushed screen | None |
| All | Material Symbols on Android and the web, SF Symbols on iOS | AGENTS.md icon rule | None |

### Evidence

Web screenshots of every frame from the disposable stack after real registration, with synthetic friends, shares,
requests, a real takeover of a capture and guild invitations. Unit tests pass. No device evidence yet.

## Page 07 · Goals and rewards

> The Goals, Mastery and Trials layouts here were replaced on 23 December 2026 by the [notice board](places-implementation.md#goals). Frame 31 and `FeatureCard` are gone.

Goals reuse page 06's tab title and switch. The pinned objective and every reward waiting to be claimed use one
`FeatureCard`: a 116 pt card over backdrop art (Hollow for the pin, Bloom for rewards) behind a dark gradient,
with a spaced kicker, an ExtraBold 19 title and SemiBold 14 figures split by thin rules. Goal rows show 39 pt art,
the task in ExtraBold 16 with its count on the right, "XP | coins" in Medium 13 and a 6 pt track. The goal, claim
and collected screens share the Figures summary ("+60" over "XP"). The claim and collected screens put their
art into the Bloom landscape.

| Frame | State | Status |
| --- | --- | --- |
| 54 | First goals: Daily and Weekly at zero, no card | Built |
| 02 | Daily goals with the Loopkeeper pin: "PINNED / LOOPKEEPER", "Close a valid loop", "19 of 20 days" | Built |
| 68 | Ready to claim: "CLAIM BY …", the goal, Claim; the goal leaves its list until claimed | Built |
| 13 | Daily goal: art, "Explore 20 places", "15 / 20", the credit line, the reward, both cutoffs, What counts?, Go to Map | Built |
| 31 | Claim reward: the goal's art in the landscape, "20 / 20 confirmed", the reward, Collect rewards, Not now | Built |
| 69 | Goal collected: coin and burst, "+60 XP \| +18 coins", the level track, "N XP to level N", Done | Built |
| 50 | Completed goals: this or last week's totals, then each goal with day, state and XP | Built |
| 71 | Replace pin?: the shared journeys dialog | Built |

Copy follows the frames: "Close a loop" for the one-capture goal, "3 / 5" for active days, "One new place or five
revisits earn one credit.", and the short names in Completed goals ("Explore places", "Close a loop", "Daily
distance"; `historyTitle`). Times left and claim cutoffs come from the server clock.

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| 02, 54, 68 | Real time left ("14h 18m left") | The frames' values are illustrative | None |
| 68, 13 | Claim and finish times use the device's clock format and add the weekday when not today ("Mon 01:00 AM") | Local time format; the claim window ends 24 h after the goal's day | None |
| 50 | Goals still in progress or not yet claimed stay listed ("900 / 3,000", "Complete · not claimed") | The frame shows only collected goals; the existing history states are kept | Product |
| 31, 69 | No close button | Removed in the frames; "Not now" and "Done" leave | None |
| 69 | A claim that crosses a level still lists the level's own reward under the track | Not drawn; R08 keeps level rewards apart | Design |
| 71 | The screen behind the dialog is the path the player came from | The frame shows an empty screen | None |
| All | Material Symbols on Android and the web (back arrow, gift) | AGENTS.md icon rule | None |

### Evidence

Web screenshots of each frame from the disposable stack: goal progress comes from synthetic adventures finalized
through `finalize_expedition`, mastery days are inserted for the pin, and rewards are claimed through the app.
31, 69, 50 and 71 use the frames' 52/34 pt insets. Unit tests and `ui/economy.spec.ts` pass. No device evidence yet.

## Page 08 · Mastery and trials

> The Goals, Mastery and Trials layouts here were replaced on 23 December 2026 by the [notice board](places-implementation.md#goals). Frames 15, 16, 49 and G05 keep their layout in the new colors.

Path cards on Mastery are 150 pt raised cards with the next prize's 70 pt art, the path name in ExtraBold 20, its
rule and the prize line, and a 7 pt track toned per path: gold for Loopkeeper, green for Pathfinder, blue for
Wayfarer. While an adventure records (58), the cards drop to 111 pt and lose the prize line. "Progress updates
after confirmation." replaces the "How mastery works" link. The Trials segment puts the Triple compass crest into
the Hollow landscape. The header's help button opens "How mastery works" on Mastery and shows what counts on
Trials.

The active-adventure banner on non-Map tabs is now the Journeys banner from 58 on every non-Map tab. It is a
64 pt panel 17 pt from the sides and 21 pt above the tab bar. It shows a state icon, "Recording | 1.2 km |
12:04" with thin rules, and a mint "Return". Its detail reads distance before time. With no adventure the slot
takes no space.

| Frame | State | Status |
| --- | --- | --- |
| 55 | Mastery with no days: each path's first prize at Day 1 | Built |
| 03 | Mastery with days on all three paths | Built |
| 58 | Mastery while recording, with the Journeys banner | Built |
| 14 | Loopkeeper: preview scene, next prize and days, Today, All rewards, Pin objective | Built |
| 65, 66 | Pathfinder and Wayfarer path screens | Built |
| 15 | All rewards: owned, next and locked prizes with Day N; honors open Collection, Honors | Built |
| 49 | How mastery works: the three rules, one day per path, late uploads | Built |
| 04 | Compass Trials not earned: three feats, Today's result, Pin objective | Built |
| 16 | Trial result: what moved, why the trial isn't met, today's adventures side by side | Built |
| 67 | Crest earned: the winning adventure's figures, "You can earn this crest once.", View collection | Built |

Copy follows the frames: "Explore 20 places" for Pathfinder, "Morning walk" style adventure names on the trial
result (`comparison`), "3 / 5" style counts and "PREVIEW" above the signature scene.

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| 58 and all non-Map tabs | The banner is the Journeys panel on every non-Map tab, replacing the M2 glass banner | 58 is the only approved banner frame | Design (confirm for M2 frames) |
| 15 | Every reward row has a chevron, honors included | Honors open Collection, Honors; gear opens the signature | None |
| 04 | The help button shows what counts inline; there is no "What counts?" link | The frame has the help icon and no link | None |
| 16 | Adventure rows have no chevron | Today's summary has no adventure ID to open | Backend (expose the ID) |
| 49 | No "local midnight" suffix on the days rule | Not in the frame | None |
| 14, 65, 66 | The compass entrance uses the entrance art | The frame reused the mantle art | None |
| All | Material Symbols on Android and the web | AGENTS.md icon rule | None |

### Evidence

Web screenshots of each frame from the disposable stack. Mastery days are inserted for 55, 03 and the path screens.
58 records with controlled GPS. The trial frames come from synthetic adventures finalized today through
`finalize_expedition`: two that split the feats for 04 and 16, then one that meets all three for 67, so the server
trigger grants the crest. 04, 16 and 67 use the 52 pt status bar inset. Unit tests, `ui/economy.spec.ts` and
`ui/navigation.spec.ts` pass. No device evidence yet.

## Page 09 · Player and progress

Reward, item and achievement lists share one `ArtRow`. It shows 44 pt pixel art, an Inter Bold 16 name over
metadata split by thin rules, and a Bold 14 note on the name's line ("Owned", "Next", "+5 coins"). The rule starts
at x 58. Level progress shows the saved scene, the confirmed total in Pixelify 33, a 7 pt track, the next level
reward and two ruled lists. The level screen's offline and loading states use the Beacon landscape with the round
state mark.

The scene showcase now draws the 26-pixel wearer as the frames do: 142.2 pt tall in a 350 pt scene and 158.4 pt
full width, the scale Profile already used. Before this it was about 15% too large on every screen that uses the
default (path screens, level screens).

| Frame | State | Status |
| --- | --- | --- |
| 17 | Level 19: scene, "18,360 XP", Confirmed, track, "640 XP to level 20", next reward with its coins, Reward roadmap, Past rewards | Built |
| 59 | Large text: no reward art, "Level 20 \| +5 coins" under the name | Built; no web evidence (Dynamic Type) |
| 64 | Level progress offline: Beacon landscape, "No saved progress", Try again | Built |
| 18 | Reward roadmap: levels 1–40 with level and XP, Owned and Next, Coin rewards | Built |
| 32 | Past rewards: level coins, mastery paths, the missing-loop notice | Built |
| P01 | Level 20 reward: the reward worn, "Level 20 \| 19,000 XP", Outfit unlocked, Try it on | Built |
| 19 | Statistics, Records: confirmed distance, three ruled lines, adventures by mode | Built |
| 20 | Statistics, Achievements: in progress with tracks, then unlocked | Built |

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| P01 | No "Replay celebration" button; the entrance plays once on open. The level's story is in the level line's accessibility label | The frame has neither | Product (D06 replay) |
| P01 | Patch levels show the patch and "View collection" instead of Try it on | Only the outfit state is drawn | None |
| 17 | The next reward's coins are that reward level's coins | The frame shows the same level for both | None |
| 18 | Coin rewards shows the payout rules inline | The frame has a chevron and no target screen | Design |
| 32 | Crest and patch rows open Collection, Honors | The frame shows chevrons on every row | None |
| 20 | Achievements without coins have no note | Not drawn | None |
| 18 | Coins icon is Material "toll" | AGENTS.md icon rule | None |

### Evidence

Web screenshots of each frame from the disposable stack. XP and mastery days are seeded before progression is
switched on, so the earlier levels arrive as past rewards. The level reward is reached by raising XP to level 20.
The offline state aborts `progression_view`. Statistics come from synthetic adventures in all three modes,
finalized through `finalize_expedition`. 17, 64, 18 and P01 use the 52 pt status bar inset. Unit tests,
`ui/economy.spec.ts` and `ui/profile.spec.ts` pass. 59 and all device behavior are untested.

## Page 10 · Your look

Customize keeps one switch for Appearance, Equipment and Backdrops above the saved scene. The scene shows the
whole equipped look, hat included. Body is a Masculine / Feminine switch with skin swatches. Hair and Face use
79 × 68 portrait tiles: the chosen one is raised, not outlined. Swatches are 34 pt discs every 57 pt, and the
chosen one sits in a white 42 pt disc. Equipment cards are 110 × 92, with the name under the card and a gold
check on the equipped piece. Backdrop scenes are 110 × 66, three to a row. The shown one has a gold frame and
locked ones carry a lock. A locked scene shows the path or level that unlocks it, then the way there. The
signature screen shows Colors and Entrance as switches, or the Reduce Motion note in place of Entrance.

| Frame | State | Status |
| --- | --- | --- |
| 21 | Appearance, Body: Masculine / Feminine, Skin tone, Save and Reset | Built |
| P02 | Appearance, Hair: hairstyle tiles, Hair color | Built |
| P03 | Appearance, Face: face detail tiles, Facial hair | Built, with Eyes added (below) |
| 25 | Equipment, Outfit: owned outfits, the equipped one checked, Shop | Built |
| 22 | Backdrops: Beacon Bay previewed, locked scenes | Built |
| 72 | Locked backdrop: Prism Hollow, "Preview only. Sunward Vale is still equipped.", Loopkeeper 19 / 20 days, View mastery | Built |
| 51 | Meridian mantle: Colors with Play motion, Entrance, Save appearance | Built |
| 60 | Reduce Motion: no Play motion or Entrance, the Reduce Motion note | Built |

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| P03 | An Eyes swatch row follows Facial hair, and Facial hair has four options (Moustache too), so Save scrolls below the fold on Face | COSMETIC-04 keeps every option selectable; the frame has no eye colour and three facial-hair options | Design |
| P02, P03 | Eight hairstyles and eight hair colours scroll sideways | The frames show four tiles and six swatches | None |
| 21, P02, P03, 25, 22 | Save and Reset are dimmed until something changes | The frames draw the enabled state | None |
| 21 | No "on map" sprite beside the title | Removed in the frames | None |
| 22 | The equipped scene has no check badge; its state reads "Equipped" when shown | Not drawn | None |
| 72 | No progress track under the requirement | Removed in the frame | None |
| 51 | "Preview only · Unlocks at …" lines stay for palettes and entrances not yet earned | The frame shows the earned state | None |
| 60 | Accessibility icon is Material "accessibility_new" | AGENTS.md icon rule | None |

### Evidence

Web screenshots of each frame from the disposable stack. Level 20 and 19 Loopkeeper days are seeded for
Customize, and the Ridgeline jacket is equipped through the app. The signature screen has 120 Loopkeeper days,
reconciled with `progression_reconcile`. 60 uses the browser's reduced-motion setting. All use the 52 pt status
bar inset. Unit tests, `ui/economy.spec.ts` (COSMETIC-03, -04, -08) and `ui/profile.spec.ts` pass. No device
evidence yet.

## Page 11 · Collection and shop

Since 24 December 2026, the Shop, its items and Coins look like [the market stall](places-implementation.md#shop). This section records the earlier look.

The Collection lists the last three level rewards reached and the next one as rows with art, then links to
Mastery gear, More equipment, All level rewards and the Shop. Honors shows the saved look in its scene, the
chosen title under it, and rows for Title, Frame and Crests and emblems. The title, frame and crest lists show
the chosen one large, then one entry per path (its highest honor) with the Triple compass first, then paths by
days held. Mastery gear shows each path's next piece of gear (the signature item at 20 days, its palette at 50).
More equipment shows the equipped look in Sunward Vale, then everything else: owned first, then shop items by
price. The Shop has three columns of 110 × 134 cards under a full-width awning. The item screen is now a full
screen (no tab bar, like the adventure result). It has Preview and Saved look, the scene at full width, "On map"
with the map sprite, and the coins left after buying or the purchase note. Save appearance or Buy sit above
Close. Coins shows the coin and the balance, then Today and Earlier as ruled rows and Show older.

| Frame | State | Status |
| --- | --- | --- |
| 23 | Collection, Equipment: three owned level rewards and the next one (Level 20), four links | Built |
| 24 | Collection, Honors: scene, Veteran Loopkeeper, Title, Frame, Crests and emblems, privacy line | Built |
| P04 | Titles: Veteran Loopkeeper selected, None, one title per path | Built |
| P05 | Frames: Loopkeeper II selected | Built |
| P06 | Crests and emblems: Triple compass first | Built |
| P10 | Mastery gear: next gear per path with days, View mastery | Built |
| P11 | More equipment: the equipped explorer, owned items, shop items with prices, Shop | Built |
| 27 | Shop: balance, awning, All / Head / Outfit / Pack, item cards | Built |
| 26 | Owned level item: Save appearance | Built |
| P07 | Shop item: "You’ll have 290 coins left…", Buy for 120 coins | Built |
| P08 | Bought: "Purchased. Your saved look hasn’t changed.", Save appearance | Built |
| P09 | Signature item: "Signature \| Loopkeeper", Colors and entrance | Built |
| 28 | Coins: balance, Today, Earlier, Show older | Built |

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| 23, P11 | The equipped item reads "Equipped" (mint) instead of "Owned" | COSMETIC-03 requires the saved look to show in the collection | Product |
| 23 | The Collection keeps four level rewards: with fewer than three reached, more upcoming rewards fill the list | The frame shows three reached and one next | None |
| P10 | Rows open the path's mastery screen; a path past 50 days shows its signature item as "Owned" with its days | The frame has no target for the rows and shows no finished path | Design |
| P11 | Every non-level, non-mastery item is listed (including achievement items, noted "Achievement") | The frame shows four illustrative items | None |
| P04, P05 | A lower title or frame stays listed when it is the chosen one | Otherwise a saved choice could disappear from the list | None |
| P04 to P06 | With nothing chosen (or no crest), there is no large art or name above the list | Not drawn | Design |
| 24 | With no title chosen, no title line appears under the scene | Not drawn | Design |
| 27 | The coin balance sits 53 pt from the right edge, as drawn | Matches the frame | None |
| 27 | An unaffordable item keeps a red "N more" line under its price | COSMETIC-03; not drawn | None |
| P07 | Short of coins, the notice reads "You need N more coins. You have N." and Buy is disabled | Not drawn | None |
| 26, P07 to P09 | Owned shop items also offer Save appearance (P08), replacing the earlier "Customize" button | P08 | None |
| 26, P07 to P09 | The header has both Back and Close; the bottom Close does the same | Drawn that way | None |
| Collection | Before progression is active, the Collection lists the whole catalog like More equipment, with an "N / M" count | No frame for that state; COSMETIC-03 | None |

### Evidence

Web screenshots of each frame from the disposable stack. One player has level 19 with 19 Loopkeeper, 36
Pathfinder and 7 Wayfarer days and 410 coins, and buys the Star beanie through the app. A second has level 20,
730 Loopkeeper days and 6 Wayfarer and 5 Pathfinder days, reconciled. The Triple compass is granted the way an
operator repair does. The title and frame are chosen through the app. Item screens use the 34 pt home-indicator
inset, the others the tab bar. Unit tests (including the updated sheet-layout guard: the item route is a full
screen) and `ui/economy.spec.ts`, `ui/profile.spec.ts` and `ui/navigation.spec.ts` pass. No device evidence yet.

## Page 12 · Guild life

The guild screen shows the guild's harvest hero with its emblem and "N members | X ha", then About, Members and
Territory for members. About has the description in display type, the Walker, Runner and Cyclist mix, and the
joining policy. Members lists join requests (Accept and Decline), then the roster with roles and a ⋯ menu per
member. Territory shows the guild's ground inside the viewer's revealed map and Show on map. Another guild seen
by a member of a different guild (from a profile or the map) has a larger hero with the name, Members and
Territory figures, About, the one-guild notice and Back to profile. Create and Edit share one form: the chosen
crest, six emblem tiles, the name ("Guild name | Fixed" when editing), the description and joining. Invite a
friend has its own hero and the friends list with Invite and Invited. The guild ⋯ and member ⋯ open a native-
style action sheet (`ActionSheet`, shared with the player menus), and leave, disband, transfer and remove ask
through the confirmation card with the frames' copy.

| Frame | State | Status |
| --- | --- | --- |
| U14 | Northgate, seen by a Heron member from a profile: figures, About, one-guild notice, Back to profile | Built |
| U01 | Heron before joining: description, mix, "By request…", Request to join | Built (see deviations) |
| U02 | Members: Nika's join request, Accept, Decline, the roster, Invite a friend | Built |
| U03 | Territory: the guild's revealed ground and Show on map | Built |
| U04 | Create guild | Built |
| U05 | Edit guild: "Guild name \| Fixed" | Built |
| U06 | Invite to Heron: Invite and Invited | Built |
| U07 | Guild options: Edit guild, Report guild, Leave guild, Disband guild | Built |
| U08 | Member options: Make Officer, Make Leader, Report, Block, Remove from guild | Built |
| U09 to U12 | Leave, Disband, Transfer leadership and Remove confirmations | Built |

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| U01 | No About / Members / Territory switch before joining; the About content moves up by the switch's height | D26 point 6: the roster and guild ground are members-only, so the other tabs would have nothing to show | Product / design |
| U01 | "Led by" is no longer shown (the frame has no leader line); a single cyclist reads "1 Cyclist" | Frame; grammar | None |
| U02 | A join request shows the player's name only, without the specialization line | The requests API returns no specialization; adding it is a backend contract change | Backend |
| U02 | The roster no longer shows contribution shares | Not drawn | Product |
| U14 | The header keeps the ⋯ menu (Report guild) | Reporting must stay reachable (TEAM moderation) | Design |
| U04 | A checked, available name shows the field's green check | Existing name-availability feedback (TEAM-03) | None |
| U06 | Friends are listed alphabetically (the frame shows Luka, Tine, Eva, Nika) | Order of the friends list | None |
| U06 | Withdrawing an invitation confirms with "Withdraw invitation?" / "{name} won’t be able to join {guild} with it." | No frame for the withdraw confirmation | Design |
| U07, U08 | Icons are SF Symbols / Material Symbols (for example person-minus for Remove from guild) | AGENTS.md: Lucide is a stand-in | None |
| U05 | Opened before the guild has loaded, the form waits ("Loading…") and then fills in | Previously the edit form could open empty after a cold start | None |
| U09 to U12 | The web card stands in for the native alert; on web Nunito wraps one word earlier in some messages | Platform and font metrics | None |

### Evidence

Web screenshots of each frame from the disposable stack. Heron (by request, "Waders of the river bend") is
seeded with six members and roles, a pending request from Nika, and members' ground from confirmed captures;
Northgate with its leader. The viewer is an officer for U02, U03 and U14, and is promoted to leader for the
menus and confirmations, which are opened through the app and cancelled. Guild screens use the 34 pt
home-indicator inset (no tab bar). Unit tests and `ui/guild-map.spec.ts`, `ui/social.spec.ts` and
`ui/navigation.spec.ts` pass. No device evidence yet; the native action sheet and alerts need an iPhone check.

## Page 13 · Preferences and privacy

Account lists Email (with "Private") and Username as ruled rows, the territory-name note, Sign-in methods as facts on
full-width rules, then Sign out and Delete account. Change username, Sign out and Delete account are now pushed
screens with a back chevron and no tab bar, as drawn, instead of sheets. Change username shows the equipped
portrait, "Player name", the name rule, a notice and Save name. Specialization shows the equipped explorer in
Harvest Fields over the three travel rows shared with onboarding (`ChoiceRows`). Map & display has the two map-art
cards (the design's `phone-z18` and `hero-z18`, cropped as drawn), the Guild territory switch and the Map data row.
Activity sharing uses a Friends / Private switch (radio semantics), the shared-shape illustration and a lock
notice. Notifications uses titled switches (`SwitchRow`, `Toggle`), the quiet-hours times as facts, and How alerts
work. Blocked players shows the Hollow scene with a shield, ruled rows with Unblock, and the standings note.
Location shows Access as a fact, the two explanations, the privacy notice and Change in system Settings. Map data
lists the sources as links with an outward arrow and the licences as facts. Sign out with unsynced work, an
adventure in progress (from Sign out or Delete account) and Delete account follow K06, K07 and 39.

| Frame | State | Status |
| --- | --- | --- |
| 38 | Account | Built |
| K01 | Change username | Built |
| K02 | Specialization, Walker chosen | Built |
| K03 | Map & display, Pixel, guild territory on | Built |
| 63 | Activity sharing, Friends | Built. Everyone is a third choice and the default since [open profiles](decisions/next.md#23-december-2026--open-profiles) |
| 62 | Notifications, quiet hours on | Built (web shows its notice, see deviations) |
| K04 | Blocked players, one player | Built |
| 40 | Location | Built (web state, see deviations) |
| K05 | Map data | Built |
| K06 | Sign out? with one adventure waiting to sync | Built |
| K07 | Adventure in progress | Built |
| 39 | Delete account? with one unsynced adventure | Built |

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| K06, 39 | "One adventure hasn’t synced", "One unsynced adventure…" instead of "walk" | Waiting entries don't record their mode on the device | None |
| K07 | The active-adventure banner shows above the bottom edge, so the actions sit higher | Non-Map screens show the banner while recording (AGENTS.md) | Design |
| K07 | The header title uses the standard 23 pt (the frame uses 21 pt for this long title) | One header size | None |
| K06 | Other sign-out states (nothing waiting, interrupted adventure, nothing stored) use the same layout with their own icon, title and actions | Not drawn | Design |
| 39 | "Delete account" stays the quiet navy capsule until the name is typed, then turns red | Frame shows only the disabled state | None |
| 39 | The losses list no longer names "routes" | Frame copy; routes are erased with the account (D29) | Product |
| 62 | On web the "Alerts require the iPhone app" notice sits above the switches | Push alerts exist only in the iPhone app | None |
| 40 | On web the access value reads the browser's state and the bottom shows "Your browser manages location access for this page." instead of the Settings button | No system Settings on web | None |
| 40 | "Asked when you first start or recenter." or the Precise Location warning appear under the first explanation when they apply | Existing states, not drawn | None |
| 63 | Private hides the shape illustration and explains that new adventures stay private | Not drawn | Design |
| 63 | "Change each one in Activity" is no longer said | Frame copy | None |
| K05 | Licences list Inter (the bundled font), not Nunito | The app ships Inter and Pixelify Sans | Design |
| K05 | The long attribution paragraph is gone; OpenStreetMap attribution stays on the map and in the first row | Frame | Product |
| K04 | With nobody blocked, "Nobody is blocked" shows under the scene | Not drawn | None |
| 38 | A long email wraps "Private" to a second line | Synthetic test emails are long | None |

### Evidence

Web screenshots of each frame from the disposable stack. A new player blocks Gal (seeded), records a walk to show
Adventure in progress, then finishes it while uploads fail, so one adventure waits for Sign out and Delete account.
Tabbed screens use the tab bar inset, the pushed screens the 34 pt home indicator. Unit tests (the sheet-layout
guard now requires pushed Change username, Sign out and Delete account routes) and `ui/profile.spec.ts`,
`ui/modes.spec.ts`, `ui/social.spec.ts`, `ui/delete-account.spec.ts`, `ui/guild-map.spec.ts`, `ui/session.spec.ts`,
`ui/navigation.spec.ts`, `ui/economy.spec.ts` and `ui/entry.spec.ts` pass. Spec updates follow the approved copy:
the Location lines, the Map data links (now links, with the licences checked), the K07 heading, the sharing notice,
and specialization rows checked as radios. No device evidence yet: the native switch colours, pushed routes and
the system time picker need an iPhone check.

## Page 14 · Seasons and legacy rounds

The beta guild race (52) and the round screens now follow the Journeys frames. The season scene is a 354 × 173 card
(`SeasonHero`). The art fills the width and is cropped top and bottom. The scene opens the season. The race
uses ruled places (`RankRow`): the rank, a crest or portrait, the name over "Your guild" or "You", and the points.
Its facts sit on one line with thin rules (`MetaLine`, for example "Beta preseason | Round 1 | 59m left"). Guild
standings, Individual standings and Round results replace the podium with these rows. They put the season and
round in the header with Live, Under review or Final, and end with ruled links. Contributions shows the crest,
"Heron | 80 pts", a notice about the viewer's share and 74 pt member rows (`ContributionRow`). Your rewards shows the
equipped explorer, "Round rewards" and one line for each payout. Ranking visibility is a pushed screen with a
switch row, not a sheet. Season, Season change, Seasonal gear and Season history follow F01 to F04. League rules,
Guild league rules and the new Standings rules (`?page=rules&section=local|national`) are ruled text blocks
(`TextBlocks`). The player league without a seat is F14. With no geographic standings, the header shows Rules and
rewards (info); with them, Refresh stays.

| Frame | State | Status |
| --- | --- | --- |
| F01 | Season, official, ownership resets in 2d 6h | Built |
| F02 | Season change | Built |
| F03 | Seasonal gear, cap previewed | Built |
| F04 | Season history | Built (beta round only in evidence) |
| 52 | Beta guild race, legacy (no geographic standings) | Built |
| F05 | Guild standings, live | Built |
| F06 | Individual standings, Walk | Built |
| F07 | Round results, final | Built |
| F08 | Contributions | Built |
| F09 | Your rewards | Built |
| F10 | Ranking visibility | Built |
| F11 | League rules | Built |
| F12 | Standings rules | Built (no entry point yet, see deviations) |
| F13 | Guild league rules | Built |
| F14 | Player league, not seated | Built under Frontier's section tabs |

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| 52, F05 to F09 | The season reads "Beta preseason" (server name), not "Preseason" | Server data | None |
| 52 | The race list adds the viewer's guild as a fourth row when it is outside the top three | Not drawn; the place was shown as text before | None |
| F05 to F07 | The podium, "Your guild · #2", the visibility value and the Live/Final capsule are gone | Frame | None |
| F05 to F07 | Under review shows a timer notice ("Rankings may change…") under the switches | Not drawn on this page | Design |
| F06 | Header title stays 23 pt (frame: 21 pt) | One header size | None |
| F06, F08 | Portrait wells: the viewer's is gold-brown, other players' are the standard purple (frame varies per player) | No per-player well in data | None |
| F08 | The roster-lock caption, per-mode activity list and "How scoring works" are no longer shown | Frame | Product |
| F08 | Outside the top 15, no claims and no guild use the same notice with their own text | Not drawn | None |
| F09 | The large coin total and "Added to your wallet" are gone; each payout shows its own amount | Frame | None |
| F03 | Requirements per item are no longer shown on screen (kept as the row's accessibility hint); the check marks the previewed item | Frame | Product |
| F03 | Kicker reads "SEASON 1 / PREVIEW" when the official season's name is not known | No season name for a past number | None |
| F04 | "Final" (gold, flag icon) marks a season's last round; earned coins replace it when present. Board ranks are no longer listed | Frame; meaning of "Final" inferred | Design |
| F04 | Official seasons get a "Name · Season N" head that opens the season; beta rounds are titled with the season's name | Frame | None |
| F01 | Beta season shows a one-line explanation instead of the countdown; season standings appear only when scored | Not drawn | None |
| F01 | "Discovery stays" text wraps "adventure" to the third line | Inter weight in the app is narrower than the frame's Medium | None |
| F10 | The kicker drops "BETA /" outside a beta season | Frame shows the beta state | None |
| F12 | Standings rules has no link yet; the S01/S02 info button (Page F1) will open it | Built ahead of its entry point | None |
| F14 | Shown under Frontier's Local / National / League / Guilds tabs with the Frontier title, so it sits lower than the frame; the enrolled state keeps "Player league" / "You’re enrolled for the next round." with a secondary "Leave after this round" | The league lives in Frontier's sections | Design |
| 52 | Refresh is not shown for the legacy race (the screen reloads on focus and at round boundaries) | Frame shows info only | None |

### Evidence

Web screenshots from the disposable stack. Heron (Maja, Luka, Trailkeeper, Nika), Northgate and Mossgate start a
one-hour beta round with logged rosters. Captures score 80, 100 and 60 points. The round is ticked through review to
release for F07, F09 and F04. 52 is taken with the scoreboard settings request failing (a backend without
SCOREBOARD). F01 uses a temporary official "Dawnwatch" season that is deleted afterwards. F14 seats the round's league
without the viewer. All pushed screens use the 34 pt home indicator inset. Typecheck, lint and unit tests pass. The
sheet-layout guard now requires Ranking visibility to be a pushed route. `ui/navigation.spec.ts` and
`ui/guild-map.spec.ts` pass. No device evidence yet: the native switch, pushed Ranking visibility and the season
scene's crop on other widths.

## Page 15 · Errors, empty states and confirmations

| Frame | State | Status |
| --- | --- | --- |
| E01 | Storage unavailable: the decision sheet with "Try again" | Built (shared Map decision sheet) |
| E02 | Still searching for GPS after a minute: "Cancel GPS search" | Built |
| E03 | No GPS fix yet after the search was interrupted: Play | Built |
| E04 | Discovery incomplete: "Try again" | Built |
| E05 | Appearance not saved: a pushed screen with the unsaved look, the cloud-off notice, "Try again" and "Discard preview" | Built (`CustomizeScreen`) |
| E06 | No friends yet: beacon landscape, users mark, "Find players" | Built (`LandscapeState`) |
| E07 | All quiet: the inbox filter, then the beacon landscape with a bell mark | Built (`LandscapeState`) |
| E08 | Verification failed: "Check your email", the code, the reason in a notice, "Resend code" | Built (`Verify` after an error) |
| E09 | Remove friend?: red confirm, Cancel | Built (`confirmRemoveFriend`) |
| E10 | Unblock Gal?: gold confirm, Cancel | Built (`confirmUnblock`) |
| E11 | A friend's menu: Remove friend, Block, Report, Cancel | Built (`ActionMenu`) |
| E12 | Share this walk: Friends, Private, Cancel | Built (`ShareRow` opens an `ActionSheet`) |

`LandscapeState` is the shared empty state: a 218 pt beacon landscape, a 72 pt mark, a Pixelify title, one centred
line and an optional tonal action. 57 (empty journal) and J06 (update unavailable) now use it as well, and their
positions are unchanged. A row with no action of its own (`FlatRow` without `onPress`) is now a plain view, so an
action in its trailing slot, such as Unblock, can be pressed and is reached separately by screen readers. Before this
change the disabled row disabled the button inside it.

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| E01 to E04 | The sheet sits 2 to 6 pt lower than in these frames | One decision sheet, placed as in M04 (page 02); the frames differ from each other | None |
| E01 to E04 | The map behind the sheet is the player's own fog, not the frame's sample territory | Real data | None |
| E03 | A developer GPS control (lightning button) shows in development builds | Development only | None |
| E05 | The unsaved look is whatever the player previewed (the frame wears a jacket) | Real data | None |
| E05 | Any other save failure shows the server's reason before "Your saved look hasn’t changed." | Not drawn | None |
| E06 | Shown only when there are no friends and no requests; with requests the Friends block keeps its short notice, and the header's "Find players" returns | Not drawn | None |
| E08 | Every sign-up verification error uses this layout, with its own text (for example "Can’t reach Wayborn") | One error state | None |
| E08 | "That code didn’t work. Check the latest email or request a new code." now also appears on the password reset code | One message per auth error code | None |
| E08 | "Resend code" appears only after the 30 s wait; before that it reads "Resend in 0:NN" (the screenshot waits it out) | Existing resend limit | None |
| E11 | "View profile" is no longer in the friend menu on the Friends list | Frame | None |
| E12 | The explanation under the share row ("Friends see…") is gone, and so are the Share and Stop sharing buttons | Frame | Product |
| E12 | The title follows the mode: "Share this walk", "run" or "ride" | One sheet for every mode | None |
| All | The Android back arrow shows instead of the iOS chevron in web shots | Platform icon | None |

### Evidence

These are web screenshots from the disposable stack:

- E01: the device database fails to open (an init script replaces it).
- E02 and E03: a silent GPS stub, more than a minute of searching, then a simulated trip to the background.
- E04: a finished walk whose saved rules version is old and whose upload is held for a later retry.
- E05: the appearance save request fails.
- E08: a wrong code is entered after a real registration.
- E09 to E12: a befriended Maja, a blocked Gal and a confirmed walk.

The checks below passed:

- Typecheck, lint and unit tests (363). The auth-error test now expects the E08 wording; that change was deliberate.
- `ui/social.spec.ts` now checks the share sheet: the row opens it, Cancel closes it, and Private retries the
  failure path.
- `ui/social.spec.ts`, `ui/economy.spec.ts`, `ui/entry.spec.ts`, `ui/navigation.spec.ts`, `ui/profile.spec.ts`,
  `ui/guild-map.spec.ts` and `ui/accounts.spec.ts`: 41 tests.

There is no device evidence yet for the native action sheets, the confirmation dialogs, a real storage failure or a
real GPS search beyond a minute.

## Page 16 · Rules and decision points

| Frame | State | Status |
| --- | --- | --- |
| F16 | Competition rules, Scoring: how to score, the two point rows, guild and individual score | Built (`Rules`) |
| F17 | Schedule: "Seven days per round", Starts / Scoring ends / Review, sync before closing, the beta notice | Built |
| F18 | Rewards: the place / guild / individual table, participation, the qualifying line | Built |
| G01 | Weekly goal in progress: 108 pt art, "3 / 5 days", reward, "Finish by", What counts?, Go to Map | Built (`GoalDetailScreen`) |
| G02 | Goal complete: mint count and track, "All 20 credits confirmed.", reward, "Claim by", Claim reward | Built |
| G03 | Expired goal: "Claim window closed", the goal and its confirmed count, a muted track, the late-sync notice | Built |
| G04 | Mastery unlocked: the signature worn in the backdrop it unlocks, "20 confirmed days", both rewards, Preview, View collection | Built (`ReceiptScreen`) |
| G05 | What counts? for Triple compass: the three feats and "You can earn this crest once." | Built (`TrialRulesScreen`, `/goals/what-counts`) |

The rules tabs read every number from `competition_rules`: 200 full-point places, 1 point per 4 after that, 15
counted contributions, 10 places to rank, 7 days, 24 hours of review and the coin table. The Trials help button now
opens G05 instead of expanding a paragraph. The goal detail picks its frame from the goal: 13 for a daily goal in
progress, G01 for a weekly one, G02 when it is complete and G03 once the claim window has closed. A claimed goal keeps
its in-progress layout.

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| F16 | Ties ("points, then ground held, then the earlier last claim"), the visibility line and the worked example are gone | Frame | Product: ties are no longer explained in the app |
| F17 | "Starts", "Scoring ends" and "Review" describe the rule ("Mon 00:00 UTC", "Next Monday"), not the current round's dates | Frame | None |
| F17 | Official seasons replace the beta notice with "Official seasons normally last N weeks. Rosters lock at the start with at least N members." | Not drawn; existing copy | Design |
| F18 | Official seasons add the podium, gear and champion coin line under the table | Not drawn; existing copy | Design |
| F16 to F18 | The header title is "Competition rules" for the rules opened from the race (was "Rules") | Frame | None |
| 13, G01 | Daily goals keep both cutoffs and the credit line (13); weekly goals show only "Finish by" and no line (G01) | The two frames differ | Design: confirm the weekly cutoff |
| G02 | Lines for other goals are written to match: "All N days confirmed.", "Your loop is confirmed.", "Your distance is confirmed." | Only the places line is drawn | Design |
| G02 | A complete goal has no "What counts?" row | Frame | None |
| G03 | Shown when the screen is open as the claim window closes; the server stops listing the window after that, so a fresh visit shows "this goal" unavailable | Server keeps one day of grace | Product |
| G01 to G03 | Cutoffs use 24-hour time ("Mon 01:00"), as drawn, whatever the device's 12-hour setting | Frame | Product: follow the device setting instead? |
| G04 | Earlier steps of the same path granted in the same sync (emblem, title) and any coins are listed under the two rows | Not drawn; nothing granted may be hidden | None |
| G04 | Back and × both close the receipt | Frame shows both | None |
| G05 | The earlier help text (held ground counts, no time limit, private pins) is gone from Trials | Frame | Product |

### Evidence

These are web screenshots from the disposable stack:

- F16 to F18: a new player with a one-hour beta round.
- G01 to G03 and G05: 15 places today and adventures on three days this week.
  - G03 answers the goals request with a server time two days later; that is test-only.
  - G02 is taken after five more places.
- G04: 18 inserted Loopkeeper days, a loop yesterday (its receipt closed), then today's loop. Synthetic data.

The checks below passed:

- Typecheck, lint and unit tests (363). Three Pixelify sizes were added to the display-type list.
- `ui/economy.spec.ts` GOALS-05 now checks the complete goal against G02: "All 20 credits confirmed." and Claim reward,
  with no "What counts?". The "What counts?" expansion is now checked on the weekly goal. The daily credit line is
  covered only by the 13 screenshot test. This change was deliberate.
- `ui/navigation.spec.ts` and the screenshot tests for pages 07, 08 and 16 pass.

There is no device evidence yet.

## Page 17 · First discoveries and modes

| Frame | State | Status |
| --- | --- | --- |
| M13 | Mode chooser with Run selected, "Start run" | Already matched (`ModeChooser`) |
| M14 | Mode chooser with Cycle selected | Already matched |
| M15 | Recording a run: "RECORDING / GPS GOOD", "Pace │ 6:00 / km", Pause and Finish | Built (`MapHome` recording sheet) |
| M16 | Recording a ride: "Speed │ 18 km/h" | Built |
| M17 | First map: "Move to lift the fog", "Places you discover stay visible.", Play on a navy band | Built (`MapHome`) |
| M18 | First discovery: the player in the sunward landscape, "12 new places", "These discoveries stay on your map.", figures, XP breakdown, Done | Built (`AdventureResult`) |
| M19 | Resumable interruption after a GPS loss | Not built: conflicts with D18 (see below) |
| M20 | Recovery unavailable: back, beacon state "Can’t open this walk", Try again | Built (`AdventureResult`, `LandscapeState`) |

The pace or speed now sits in the recording sheet, so the HUD's rate pill is removed. A run or ride with good GPS
shows the rate in the sheet. A loop to close, a closed capture and signal messages keep the walking layout (10, M02,
11). The first-map prompt appears on the idle Map only when the account has no confirmed discovery and no stored
adventure. The first-discovery result appears right after finishing the adventure that made the player's first
discoveries without capturing ground. Reopened later, for example from Activity, the same adventure shows the usual
result (29) with its share row. An adventure that cannot be loaded now opens M20 instead of the earlier "Adventure
unavailable" header with Try again and Done.

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| M15, M16 | Speed keeps one decimal ("18.0 km/h"). Below 50 m or 10 s the rate reads "—" | Existing rate rules; not drawn | None |
| M15, M16 | A run or ride with good GPS no longer shows "N new places so far" while recording | Frame | Product: confirm the places estimate is dropped for runs and rides |
| M17 | The fog stays closed around the player before the first discovery; the frame draws a revealed patch | Fog shows only discovered ground; standing still or centring grants nothing | Product or design |
| M17 | The level chip keeps its XP bar at level 1 | Shared chip | Design |
| M18 | No share row. Honors or items granted by the first adventure are listed above XP breakdown | Frame; nothing granted may be hidden | None |
| M19 | Not built. GPS loss never interrupts recording (D18), so "You can resume once your GPS signal returns" cannot happen. The only interruption is going to the background, already built as frame 12 | Decision D18 | Product: retire M19 or change D18 |
| M20 | The title names the adventure's mode when it is known and says "adventure" otherwise. Back replaces Done. Loading shows "Loading adventure…" with a spinner | The mode of an unknown id is not known; loading not drawn | None |
| All | Web screenshots show Expo's development tools button at the lower left | Development server only | None |

### Evidence

These are web screenshots from the disposable stack:

- M13 to M16: a new player recording with the streaming GPS stub.
  - The pace (1:00 / km) and the 0.23 km distance are stub values.
- M17: a new player's idle Map.
- M18: that player's first walk, recorded in the app and confirmed end to end by the local `expeditions` function.
- M20: `/adventure/<random id>`.

The checks below passed:

- Typecheck, lint and unit tests (363).
- `ui/map.spec.ts`, `modes.spec.ts`, `session.spec.ts`, `fog.spec.ts`, `capture.spec.ts` and `social.spec.ts`.
- `ui/entry.spec.ts`, `navigation.spec.ts` and `position.spec.ts`.
- Two specs were changed deliberately:
  - `ui/modes.spec.ts`: MODE-03, MODE-05 and SPECIALIZATION-02 now find the good-GPS status by its accessible label
    "Recording with good GPS". They also expect the rate row.
  - `ui/social.spec.ts`: an unknown adventure now expects "Recovery unavailable" and "Can’t open this adventure".

There is no device evidence yet. Recording changes need a phone run, with pace and speed checked on a real run and
ride.

## Page 18 · Selection and access

| Frame | State | Status |
| --- | --- | --- |
| P12 | Customize, Equipment, Head: the Star beanie saved | Already matched (`CustomizeScreen`) |
| P13 | Customize, Equipment, Pack: the Field satchel saved | Already matched, except the order (see below) |
| P14 | Star beanie, Saved look: "Your saved appearance" and "Choose Preview to try on the Star beanie." with no purchase | Built (`ItemSheet`) |
| P15 | Star beanie, Preview, short of coins: "Your balance" and "30 more coins needed" | Built (`ItemSheet`) |
| J07 | Friend requests, Sent: Eva waiting, Cancel request, the landscape and the line under it | Already matched (`FriendsScreens`) |
| J08 | Summary unavailable in Activity, Friends | Built: an inbox "shared an adventure" opens Activity › Friends on that story (FEED-12); `friend_story` decides |
| U13 | A guild with your request waiting: the crest in the harvest landscape, "Request sent", Cancel request | Built (`GuildDetail` `RequestSent`) |
| K08 | How alerts work: inbox, this device, quiet hours | Built (`AlertsHelpScreen`, `/profile/notifications-help`) |

The item screen's Saved look of an item it doesn't include no longer offers a purchase. It shows the saved
appearance and explains how to try the item on. An unaffordable shop item shows the balance instead of the coin
notice, with the button at full strength. A non-member whose join request is waiting now sees U13 instead of the
About page with a Cancel request button. "How alerts work" now opens K08 instead of expanding a paragraph.

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| P12, P13 | Save appearance and Reset are dimmed when the shown look is the saved one | Shared Customize behaviour (25) | None |
| P13 | Packs are listed Daypack, Bedroll, Field satchel (catalog order); the frame puts the Field satchel second | Catalog order | Design: confirm the order |
| P15 | "30 more coins needed" can't be pressed, though it is drawn at full strength | Frame; the label says why | None |
| J07 | "When Eva accepts, you’ll find them in Friends" instead of "her" | The app never infers pronouns from a name | None |
| J08 | Friend cards still open the author's profile; only the inbox link opens a single story. A story still shared joins the feed in its place by share time | No frame for a single-story screen | None |
| U13 | "You can still compete in Frontier." is shown as drawn | Frame | Product: confirm for players without a guild |
| U13 | Withdrawal keeps the earlier confirmation-free Cancel request | Existing behaviour | None |
| K08 | The earlier help also said that alerts hide names and places, that captures from one adventure arrive together and that season resets don't alert for each place. Those lines are gone | Frame | Product: keep the privacy line somewhere? |

### Evidence

These are web screenshots from the disposable stack:

- P14, P15: a new player with 90 coins (synthetic).
- P12, P13: the same player with the Star beanie, Ranger hat and Bedroll in inventory and level 5 (synthetic grants).
  Each look is saved before its shot.
- J07: a sent request to Eva.
- U13: a request to join Heron (two synthetic members).
- K08: opened from Notifications.

The checks below passed:

- Typecheck, lint and unit tests (363).
- `ui/economy.spec.ts`, `social.spec.ts`, `guild-map.spec.ts` and `profile.spec.ts`.

There is no device evidence yet.

## Frontier F1 · Standings

Since 24 December 2026, Frontier looks like [the summit](places-implementation.md#frontier). This section records the earlier look.

| Frame | State | Status |
| --- | --- | --- |
| S01 | Maribor, one place off the podium: the FRONTIER wordmark with refresh and info, underline section tabs, the area and round line, the podium in the sunward landscape, your mint card with its bar, the rows around you | Built (`StandingsPieces`, `StandingsPanel`, `FrontierScreen`) |
| S02 | Slovenia, around you: the same board in the frost landscape | Built |
| S33 | On the podium: your place reads "You" in mint, the card still shows the way to the next place | Built |
| S34 | Leading: "You lead", the card without a bar | Built |
| S35 | Tied on points: "1 pt to take 3rd" and "Tine reached 66 points first." | Built |
| S36 | Before the agreement: "Private place", Join the standings and Visibility settings above the rows | Built |
| S30 | Map, your nearest rivals: the round kicker with the time left, "5 PTS TO THE PODIUM", "Pass Tine with 67 points.", the rival above, your card, the rival below and a mint Open Frontier | Built (`StandingPeek`) |
| S22 | Confirmed adventure: the mint "3rd in Maribor · 67 pts · View Frontier" card above XP breakdown | Built (`AdventureStanding`) |

The Local and National boards are now one set of shared pieces: section tabs, the area header, the podium,
the pinned place, standing rows and the standings links. The map peek and the result card reuse them. The header's
info button opens the rules of the open section, as the F12 work expected. Refresh reloads the leagues and the
open board. The activity filter is the S01 pill; its menu floats over the podium on Android and the web, and iOS
keeps the native action sheet.

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| All | Back, refresh, info, crown, trophy and footprints are SF Symbols or Material Symbols | AGENTS.md (Lucide is a stand-in) | None |
| S01, S02, S33–S36 | Row portraits share one well colour (`rule`); the frames give each player a different well | No per-player well colour exists in the data | Design: confirm |
| S01, S02, S33–S35 | "Places are provisional until the round is reviewed." stays under the rows while a round is provisional | Existing behaviour | None |
| S01 | The filter shows the walk, run or cycle symbol for those boards; only "All activities" is drawn | Undrawn states | Design: confirm |
| S35 | The note appears only when the place directly above you has your points | D31 S4: the earlier score wins the tie | None |
| S36 | Visibility settings shows whenever you are hidden or haven't agreed; it replaces the earlier "You’re hidden from Local standings. Change in Settings" line | Frame | None |
| S30 | Only 4th place is drawn. The title elsewhere reads "N pts to take 3rd", "You lead", or the card's own line (for example "4 cells to qualify") | Undrawn states | Design: confirm the other titles |
| S30 | The sheet is the action-sheet navy; local web shots have no basemap behind the scrim | Frame; no tiles on the local stack | None |
| S22 | A private place adds "Private"; an unplaced player sees "N more to qualify" or "Qualified"; without an active round the card has no chevron and no "View Frontier" | Existing rules, undrawn states | None |
| S22 | The share row keeps the frame's 42 pt gap below XP breakdown only while the standing card is shown | Frame | None |
| Other states | No round, cancelled, updating, offline, released and under-five-players keep their earlier layouts under the new header | No F1 frames | Covered by F3 |

### Evidence

These are web screenshots from the disposable stack, in the synthetic Maribor round of the scoreboard spec. Six
synthetic rivals join the standings, and the viewer adds cells to reach each state: 17 points (S01, S02, S30, S36),
19 for the tie (S35), 20 on the podium (S33) and 25 in the lead (S34). S30 is compared bottom-aligned because the
spec's shot has no home-indicator inset.

The checks below passed:

- Typecheck, lint and unit tests (364, including the new round line split).
- `ui/scoreboard-screenshots.spec.ts`, with deliberate updates. The filter and the peek now read the cards' spoken
  summaries because the points are set apart from "PTS". The peek checks the "3 pts to the podium" title. The new
  S33–S35 steps were added.
- `ui/navigation.spec.ts`, and the journeys Page 14, Page 16 rules and Page 17 tests.

There is no device evidence yet.

## Frontier F2 · Leagues

| Frame | State | Status |
| --- | --- | --- |
| S23 | Silver player race: the badge heading with the round and gold time left, you in the frost landscape with "1st / On track for Gold", the mint card and the rows with their movement, Leave after this round | Built (`LeaguePanel`) |
| S03 | Gold guild race: the crest in the harvest landscape, the guild rows with crests, "Heron / Your guild" on the mint card, Your contribution | Built |
| F15 | Player leagues: the LEAGUES wordmark with info, the current league card, seven tiers with Move up, Current and Move down, How players move up | Built (`LeagueLadder`) |
| S24 | Guild leagues: the same ladder with guild badges | Built |
| S29 | Your contribution: its own screen with the crest and league badge, the points, your share of the guild total, new territories and renewals | Built (`GuildContribution`, `/frontier?page=contribution`) |
| S25 | Season final: the settled badge, "HERON FINISHED 1ST", the points and the promotion, next season's league | Built |
| S26 | No guild: three crests, "RACE AS A GUILD", Find a guild | Built |

The races reuse the F1 pieces: the pinned card, the standing rows (with crests for guilds) and the highlighted
link. Your contribution used to expand inside the Guilds section; it is now its own pushed screen with a wordmark
header. The ladder's info button opens the rules of the ladder shown.

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| S23, S03 | "Moving down" uses the `danger` coral (#ff9c98); the frames use #ff987f, which has no token | Tokens | None |
| S23 | "Join next round" keeps its line "Compete with players in your rank."; "Leave after this round" drops "Your current result will still count." as drawn | Frame; undrawn state | None |
| S03 | The pinned card has 6 pt above it and 3.5 pt below it. The frames use 6 pt and 3 pt in the guild race, and 4 pt in the player race | One shared rule | None |
| S25 | Other outcomes read "Moved down to X" and "Stayed in X". The player ladder reads "You finished 1st" and "Players start two tiers below their final league. Bronze is the lowest tier." A round result without a season end shows no next season | Undrawn states | Design: confirm the copy |
| S25 | Long guild names are cut short on the web (no automatic font scaling there) | Platform | None |
| S29 | When your points don't count, the line reads "Your points aren’t in Heron’s total this round." | Undrawn state | Design: confirm |
| S29 | Without a guild race the screen says "Your guild has no race this round." | Undrawn state | None |
| S26 | The web wraps the centred line one word differently | Text rendering | None |
| F15, S24 | The tier names sit within 2 pt of the frame | Rounding | None |

### Evidence

These are web screenshots from the scoreboard spec's synthetic round. The viewer and three rivals are seated in
Silver; four synthetic guilds, one per player, are seated in Gold. The season is then settled for S25.

The checks below passed:

- Typecheck, lint and unit tests (364).
- `ui/scoreboard-screenshots.spec.ts`, with deliberate updates: S26 checks "Race as a guild", and S29 opens the
  contribution screen and checks Renewals instead of the former "Guild total" row.
- Journeys Page 00 Profile and Page 14 (F14 still sits under the section tabs, as recorded there).

There is no device evidence yet.

## Frontier F3 · Standings states

| Frame | State | Status |
| --- | --- | --- |
| S04 | Activity selector: All activities, Walk, Run and Cycle over the dimmed board | Built (`ActivityFilter`; the drawn menu on iOS, Android and web) |
| S05 | Four cells to qualify: "–", the bar toward ten cells, the rows from 4th | Built |
| S07 | Private place: "Hidden from Local" and "Change in Settings" under your card | Built (`HiddenLine`) |
| S10 | In review: "In review" in the gold slot, the lavender card with "Final tomorrow at 01:00" from the server's release time | Built |
| S06 | Waiting for more players in the bloom landscape, the lavender "Qualified" card, View national standings | Built (`StandingsState`) |
| S08 | Can’t refresh standings, "Offline" in the gold slot, Try again | Built |
| S09 | Updating standings, Try again | Built |
| S12 | The round starts Monday, from the server's start time; Rules and rewards | Built |
| S28 | Round cancelled; Season history | Built |
| S11 | Round finished: you in the landscape, "3RD IN MARIBOR", the points, the rules and history | Built |
| S31 | Loading: the landscape with a spinner and three placeholder rows | Built (`StandingsLoading`) |
| S32 | The Map's standing peek can't refresh: YOUR STANDING, Try again, Open Frontier | Built (`StandingPeek`) |

The round line's gold slot now names the phase: In review, Finished, Cancelled, Scheduled, Offline and Updating.
Before, the phase was appended to the round text. A fresh read shows S31 instead of a bare spinner. "Qualified"
replaces "Qualified · places show at 5 players" on the waiting card, because the state above already says why.
View national standings switches the Frontier section.

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| S04 | iOS uses the drawn menu, not a native action sheet, so all platforms match the frame | Owner request, 21 December 2026; differs from the native-controls guidance in AGENTS.md | None |
| S04 | While the menu is open the pill takes the raised fill and its chevron points up. The menu fades in and grows from the pill (160 ms, closing in 120 ms; Reduce Motion fades only). Tapping above the dim, including the pill, also closes it | Undrawn states; owner approved the open state, 21 December 2026 | None |
| S08 | Without a recording the line is "Check your connection and try again." The recording banner stays where the shared banner sits, not above the area | Undrawn state; shared banner | None |
| S08 | When the settings read itself fails, the area and round are unknown, so the header falls back to your saved municipality without a round | No data | None |
| S12 | With no round at all: "No round yet" / "Rounds start on Mondays. Each season has eight rounds of 14 days." | Undrawn state | Design: confirm |
| S12, S10 | Day words and times come from the device clock zone in 24-hour time ("tomorrow", "Monday", "01:00") | Earlier decision on 24-hour times | None |
| S11 | Without a place the title reads "Not placed in Maribor" | Undrawn state | None |
| S06 | View national standings appears on Local only | Frame | None |
| S12 | Join the standings, when you haven't agreed, follows the rules link | Undrawn combination | None |
| All | The League tab is hidden for players whose league is disabled, as before; the frames always show four tabs | Existing behaviour (F14 notes) | None |

### Evidence

`Frontier F3` in `ui/journeys-screenshots.spec.ts` signs up a synthetic player on the disposable stack. It then answers
only the two standings reads (`scoreboard_settings`, `scoreboard_view`) with fixed synthetic data for each state:
a refused read for S08 and S32, and a held read for S31. These shots test presentation only; the server states
themselves are covered by the scoreboard specification cases.

The checks below passed:

- Typecheck, lint and unit tests (365, including the release and start time lines).
- `ui/scoreboard-screenshots.spec.ts`, `ui/navigation.spec.ts` and the new F3 test.

There is no device evidence yet.

## Frontier F4 · Guild and visibility

| Frame | State | Status |
| --- | --- | --- |
| S20 | Guild home for an officer: the FRONTIER card, the crest with name, motto and role, 1 join request, the figures, the revealed guild ground, Guild territory and Members | Built (`GuildHome` `Overview`) |
| S21 | Find a guild: Guilds with Create guild, the FRONTIER card, the search, Near you / Most active / New and the guild rows | Built (`GuildHome` `Discover`) |
| S13 | Share your standings? The disclosure, the privacy line, the two switches, the note, Save visibility, Not now | Built (`StandingsAgreement`) |
| S15 | Settings: even ruled rows, Standings on its highlight with its visibility | Built (`SettingsScreen`) |
| S16 | Standings: the two switches and note, your player league with Only me / Friends / Everyone, the default area | Built (LEAGUES-12/13) |
| L01, L02 | Your league visible to friends, or to everyone who can open your profile | Built (`league_profile_audience_set`, `profile_league`) |
| S14 | Municipality: Country, the search, From your location with the check, All municipalities, the note | Built (`StandingsArea`) |

Frontier now opens the Guild tab in both states, as a landscape card, instead of a row at the bottom. The member
view drops the guild name from the title, and the live "#2 · 80 pts" value of the old Frontier row; the card
always says View standings. The orders are pill tabs. The agreement is a mint action on the action-sheet navy.
Settings drops its group gaps. The municipality picker is titled Municipality when browsing too.

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| L01, L02, S16 | Without a tier this round the row reads "None this round" and the choice stays available | Undrawn state; the choice is kept across rounds (LEAGUES-13) | None |
| S15 | The Standings highlight is permanent, as drawn | Frame | Design: confirm it isn't only an illustration |
| S15 | "Version 1.0.0" stays under the list | Existing | None |
| S16 | The privacy line "Routes, exact places and times are never shown." is gone, as drawn | Frame | Product: keep it somewhere? |
| S20 | The role chip is gold for leaders, blue for officers and grey for members; only Officer is drawn | Undrawn states | Design: confirm |
| S20 | The ground well uses the success mint and the deep navy rather than #69d7a0 / #0a0c19 | Tokens | None |
| S20 | Without join requests the figures move up; the request row only appears when there are requests | Frame shows one | None |
| S21 | Invites, pending requests, the waiting period and offline notices keep their earlier rows between the card and the search | Undrawn states | None |
| S21 | "Request sent" joins the row's details | Undrawn state | None |
| S14 | The note follows the list instead of staying on screen; Slovenia has 212 municipalities | Scrolling list | None |
| S14 | Country has no chevron while only one country is supported | Nothing else to choose | None |
| S13 | Web shots need the phone's bottom inset; without it the sheet overflows at the bottom | Web harness | None |

### Evidence

`Frontier F4` in `ui/journeys-screenshots.spec.ts` seeds three synthetic guilds, shoots S21, then makes the player an
officer of Heron with Nika's request and revealed ground for S20. S13 opens from Join the standings with synthetic
standings answers. S14, S15 and S16 come from the scoreboard spec. Its timeout is now five minutes, because the
F1 steps made it longer.

The checks below passed:

- Typecheck, lint and unit tests (365).
- `ui/scoreboard-screenshots.spec.ts`, `guild-map`, `map`, `navigation` and `profile` specs, and the F4 test.

There is no device evidence yet.

## Frontier F5 · Where you play

| Frame | State | Status |
| --- | --- | --- |
| S17 | Where do you play? with a suggested area: the step, the explorer in Sunward, Country and Municipality, "Suggested from your location", Continue, Choose later | Built (`AreaRoute`) |
| S27 | Manual selection without location | Built |
| S18 | The location's country has no standings: its name in Country, the suggestion line and "Croatia has no standings yet…" | Built |
| S19 | Travel: "You’re in Croatia now" with the saved municipality, the country in the beacon landscape, Browse Slovenia | Built (`StandingsPanel`) |

Step 4 now uses the shared setup header ("SET UP / 4 OF 4" and four gold segments) like steps 1 to 3. It also uses
the explorer landscape, ruled rows and the gold Continue without a check. The map card is gone. The travel state
replaces the earlier centred empty state.

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| S17 | Continue saves the suggested municipality, as before; with nothing suggested it only finishes the step | Existing rule | None |
| S27 | Without a choice the municipality reads "Choose" | Undrawn state | None |
| S18 | Only Country shows; the municipality row returns once a supported country is chosen | Frame | None |
| S17, S27, S18 | The comparison shots come from the scoreboard spec without phone insets, so the bottom actions sit lower there | Web harness | None |
| S17, S27, S18 | Players who onboarded before the specialization step see no step header, as on step 3 | Existing rule | None |

### Evidence

The S17, S27, S18 and S19 shots come from the scoreboard spec (synthetic area and Croatian location). The spec's S18
check now expects "Croatia has no standings yet", deliberately.

The checks below passed:

- Typecheck, lint and unit tests (365).
- `ui/scoreboard-screenshots.spec.ts`.
- `ui/entry.spec.ts`. SPECIALIZATION-04 now checks the step-4 header ("Set up, step 4 of 4") instead of the old "4 / 4" count, deliberately.
- The `navigation`, `economy`, `social`, `guild-map`, `map`, `modes` and `profile` specs. FEED-11 failed once and passed on two reruns.
- `scripts/specifications.py`, `scripts/check_baseline.py` and `scripts/check_docs.py`.

There is no device evidence yet.

## League on profiles and single shared stories

Ismar approved the contracts on 20 December 2026 (decision register, change 0044). Migration
`202612250001_league_profile_and_story.sql` adds:

- `league_profile_audience`, defaulting to Only me with no row. Since [open profiles](decisions/next.md#23-december-2026--open-profiles) no row means Everyone.
- `league_confirmed_tier`.
- `league_profile_audience_get` and `league_profile_audience_set`.
- `profile_league`.
- `friend_story`.

S16 now offers Only me / Friends / Everyone (L01, L02). Another player's profile shows their league pill only when allowed (frame 36 with Gold). An inbox "shared an adventure" opens Activity › Friends on that story, and J08 when it is gone.

### Evidence

- `Frontier F4: league on profiles` on the disposable stack:
  - Seats the viewer in Silver and Maja in Gold.
  - Shoots S16, L01 and L02, and checks that the choice persists after a reload.
  - Checks through the real server reads, as each signed-in player, inside rolled-back transactions:
    - A friend sees only `{status: ok, tier: 3}`.
    - A stranger, a blocked player and Only me get `hidden`.
    - A player who never chose, or chose Everyone without a seat, gets `hidden` (never Bronze), and the choice is kept.
- `Page 18: Summary unavailable from an inbox link`:
  - Nika's adventure is shared automatically and the inbox link lands on her story.
  - After she makes it private, the same link shows J08, and Back to friends returns to the feed.
  - A stranger and, after a block, the viewer get `unavailable`.
- LEAGUES-12/13 and FEED-12 remain planned catalog cases (TODO) until the acceptance handlers are registered against the real backend in CI.

There is no device evidence yet.

## Frontier F6 · Season start

Ismar approved the frames and contracts on 20 December 2026 (decision register, change 0045). Migration
`202612260001_frontier_season_start.sql` adds:

- The `frontier` alert column (on by default) and `notification_frontier_set`.
- The `season_start` inbox kind, written once per player account when an official season becomes active.
- `frontier_season_seen`, `frontier_season_intro` and `frontier_season_seen(p_season)`.
- The `all_kinds` inbox filter. `everything`, `every` and the tab filters return what they did before.
- The Frontier push in `push_claim`: "The Frontier is open" / "New season has started. Climb the leaderboard!", opening `/inbox`.

| Frame | State | Status |
| --- | --- | --- |
| FS01 | First season: the kicker and time left, the player's equipped character in Sunward under the seven badges, the title, the hook, three steps, Enter the Frontier and Later | Built (`SeasonStartScreen`, `/season-start`) |
| FS02 | Returning player: "SEASON 2 IS OPEN", START over the start tier, BEST over the lifetime best, the other badges dimmed, "Climb back up" | Built |
| FS03 | The lock-screen push | Server (`push_claim`); the system draws it |
| FS04 | Notifications with the Frontier switch, "When a new season starts" | Built |

`SeasonStartGate` asks the server once per signed-in account and opens the screen from a tab's own screen,
never while an adventure records. The screen records the season as seen as soon as it shows, so dismissing
it in any way never shows it again. Enter the Frontier opens the standings and Later closes. A tapped season
start in the inbox opens the Frontier.

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| FS01 | Opened after the first day of round 1, the hook reads "A new season has started." instead of "A new season starts today." | "Today" would be false; the words are the approved push copy | None |
| FS02 | A returning player who starts at or above their best sees "You start this season in Gold. Beat your rivals and climb to Legend.", no BEST label and "Climb your league" | Undrawn state | Copy review |
| FS01, FS02 | The season is recorded as seen when the screen shows, not only on the two buttons | Android back and a killed app would otherwise show it again | None |
| FS01, FS02 | Season 1 seats every player in Bronze, so FS02 needs a settled tier from an earlier season | SCOREBOARD-32 | None |
| FS01 | The time left reads whole days ("14d left") while a day or more is left | Frame | None |
| FS04 | The web shot shows "Alerts require the iPhone app" above the switches and Guild news on | Web harness, test data | None |
| Inbox | A season start row has a gold trophy and opens the Frontier | No inbox frame | None |

### Evidence

`Frontier F6: Season start (FS01, FS02, FS04)` on the disposable stack:

- Replaces only `frontier_season_intro` and `frontier_season_seen`.
- Opens FS01 from the Map and checks it is recorded as seen once.
- Checks that Later returns to the Map without reopening it.
- Opens FS02 directly, then Enter the Frontier opens `/frontier`.
- Shoots FS04 with the Frontier switch on by default from the real server.

The FS01, FS02 and FS04 shots match their exports; the comparison is in the PR.

SCOREBOARD-31, SCOREBOARD-32 and NOTIFY-13 pass against the real migration in rolled-back transactions:

- One event per player.
- The switch and the reviewer exclusion.
- The generic push and the `/inbox` path.
- Older filters without the new kind.
- Show once per account and season.
- The start tier and the lifetime best.

Unit tests cover the wording (`src/seasonStart.test.ts`).

Deploy the hosted migration before the app update and before the season activates. Without it, the app skips the
missing call and shows no screen, no push is sent, and the inbox's All list falls back to the server's default
filter (no guild events) until the migration lands. There is no device evidence yet.

## Frontier review · Standings, Leagues, Guild and Map

Since 24 December 2026, Frontier looks like [the summit](places-implementation.md#frontier). This section records the earlier look.

Ismar approved the eight [review frames](../design/frontier-review/README.md) on 21 December 2026 (decision register). No contract,
migration or permission changes. Frame 07 is the earlier Map, kept for comparison.

| Frame | State | Status |
| --- | --- | --- |
| 01, 02 | Frontier › Standings with the Local / National switch at 161, the municipality or Slovenia, podium, your row and the field | Built (`Frontier`, `SectionTabs`, `Segmented`) |
| 03, 04 | Frontier › Leagues with the Individual / Guild switch, the league heading, race, contribution, rules and history | Built; Leave is gone (D31), so the rules follow the rows at 706 |
| 05 | Guild with Frontier, the crest, the Members / Territory switch at 331, join requests, Accept and Decline, "6 members" with Invite a friend, and the roster | Built (`GuildHome`, `Members home`) |
| 06 | Guild › Territory with three figures, the silhouette, "Only ground you’ve explored is shown." and Show on map | Built (`Territory home`) |
| 08 | Idle Map: Play at 650 and one credit line at 711, "© OpenStreetMap · © OpenMapTiles · OpenFreeMap", on the navy fade | Built (`compact` insets, `wb-compact` in the map document) |

Each tab keeps its last choice, so Standings › National and back to Leagues returns to Guild. The older deep
links (`section=local`, `national`, `league`, `guilds`) still open the same view. On the idle Map, the map
document draws the 131 pt fade itself, under Leaflet's controls, so the credit stays readable above it. The
links stay live, and "contributors" returns in every other state.

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| 05 | The join request shows no specialization line ("Walker") | The requests read returns no specialization (U02) | Contract |
| 05, overflow | Resolved by [Guild options](#guild-options--one-home-for-members-and-territory): the overflow opens one About sheet | — | None |
| 08 | Recording, paused, interrupted and sheet states keep the 24 pt bar above the sheet | Only the idle frame is designed | Design |
| 01 to 06 | Avatars, looks, names, points, areas and the territory silhouette come from fixtures | Illustrative data | None |
| All | Chromium text rendering, the web development button and no iOS status bar or home indicator | Web harness | None |

### Evidence

From `prototype/map` on the disposable stack, `ui/journeys-screenshots.spec.ts` with
`-g "Frontier review|review 05|Page 01: Map"`:

- **Frontier review (R01 to R04):** server reads replaced with the frame data. Checks that Standings and Leagues each keep their scope.
- **Frontier F4 (R05, R06):** a real guild with a join request. Checks "6 members", then switches to Territory.
- **Page 01: Map (R08):** checks that the compact credit holds OpenFreeMap.

`ui/scoreboard-screenshots.spec.ts` and `ui/m7-screenshots.spec.ts` now reach the guild league through Leagues ›
Guild and the roster inline. The [comparisons](evidence/frontier-review/README.md) put the export on the
left and Chromium on the right. They are web evidence only; there is no device evidence yet.

## Frontier qualifying bar

A player now sees how close they are to qualifying for Frontier wherever their own row appears before they qualify. The
row reuses the bar from frame 01 and fills toward ten cells. No contract, migration, permission or score changes. The
standings count comes from the server's `neededCells`. The league uses the ten national cells that `league_positions`
requires for a place (LEAGUES).

| Where | Before | Now |
| --- | --- | --- |
| Standings, fewer than five publishers (S06, removed 24 December 2026) | "4 cells to qualify", no bar | Same line with the bar. Still no place or gap (SCOREBOARD-08). Once qualified: "Qualified", no bar |
| Standings board (S05) | "4 cells to qualify" with the bar | Unchanged |
| Leagues › Individual, unplaced while the round runs | "Not placed", no bar | "4 cells to qualify" with the bar. Placed rows, review and the guild race are unchanged |

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| S06 | A player who has not yet qualified gets the qualifying bar on the lavender row | Requested, so a player sees when they qualify. The frame shows only a qualified player | Design confirmation |
| 03 | An unplaced player's row says "N cells to qualify" with the bar instead of "Not placed". The race pill still says "Not placed yet" | Same request. Frame 03 shows only a placed player | Design confirmation |
| 03 | The client words the league threshold with the constant 10 (`LEAGUE_QUALIFYING_CELLS`), not a server field | `league_view` sends no remaining count. Adding one needs a migration | Contract, if the threshold may change |

### Evidence

`src/scoreboardModel.test.ts` (`qualifyProgress`) and `src/leagueTier.test.ts` (`leagueQualifying`). From `prototype/map` on the
disposable stack, `ui/journeys-screenshots.spec.ts` with `-g "Frontier review: Standings|Frontier F3"`. It checks the bar on
S05, on S06 before qualifying and on an unplaced league row, and checks there is no bar on qualified S06 or a placed league row.
[Comparisons](evidence/frontier-qualifying/README.md). This is web evidence only; there is no device evidence yet.

## Guild options · One home for Members and Territory

Ismar approved the 16 [Guild options frames](../design/guild-options/README.md) on 21 December 2026 (decision register).
Members and Territory now appear only on the Guild tab. No contract, migration or permission changes; the server still
enforces every action.

| Frames | State | Status |
| --- | --- | --- |
| 01, 13 / 09, 05 | Officer and leader on Members and Territory | Built (`GuildHome`); 09 has its own spacing without requests |
| 02, 14 / 06, 15 | "…" opens About Heron: the guild's line, the mix, the joining policy, then the role's actions and Done | Built (`GuildAboutSheet` on the shared `ActionSheet`) |
| 03, 16 | Report this guild: four reasons without icons, Cancel | Built (`useGuildReport` now uses `ActionSheet`, also for other guilds) |
| 04 | Leave Heron?: "You’ll need to wait 24 hours before joining or creating another guild." | Built; the 24-hour wait is TEAM-09 on the server |
| 07 | Edit guild from the leader's sheet | Existing screen |
| 08, 11 | Disband and Transfer leadership confirmations | Existing copy |
| 10, 12 | Luka's row menu; Remove Luka?: "Luka will have to wait 24 hours before joining or creating another guild." | Built |

A leader with other members gets Edit, Report and Disband plus "To leave, open a member’s menu and choose Make
Leader." A leader alone, where the server allows leaving, gets Leave guild and no hint. Closing a sheet or
confirmation keeps the open segment. The old route `/guild/[id]` for the viewer's own guild returns to the Guild
tab: `?tab=members` or `?tab=territory` opens that segment and a plain link opens the About sheet. Other guilds
(U01, U13, U14) keep their public page.

### Deviations

| Frame | Deviation | Reason | Decision needed |
| --- | --- | --- | --- |
| 01 | The join request shows no specialization line ("Walker") | The requests read returns no specialization (U02) | Contract |
| 09, 10, 12 | The roster shows all six members; the frame draws four | Real data | None |
| Leader alone | Leave guild instead of the hand-over note | Undrawn state; the server lets a sole leader leave | None |
| 04, 08, 11, 12 | The web card stands in for the native alert | Web harness | None |
| All | Fixture looks, areas and silhouette; Chromium text rendering | Illustrative data, web harness | None |

### Evidence

`Page 12: Guild options as an officer and a leader (G01 to G16, U14, U06)` on the disposable stack walks every frame as an
officer and then a leader. It checks the 24-hour copy, that Done and Cancel keep the segment, and that the old links
open the Guild tab with no details screen. The [comparisons](evidence/guild-options/README.md) put the export on the left
and Chromium on the right. `ui/m7-screenshots.spec.ts` and `ui/guild-map.spec.ts` follow the new flow, and
`src/guildFocus.test.ts` covers the hand-off. Web evidence only; there is no device evidence yet.
