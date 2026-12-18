# Frontier · The chase

[Edit in OpenPencil](Frontier.fig) · [Compare the designs](review.html) · [Frame IDs and export hashes](screens.json) · [Approved source](../README.md)

Design exploration for [SCOREBOARD](../../../docs/specifications/competition.md). S01–S29 correspond to the existing review set. S30–S36 explore additional states. This proposal has no approval or runtime effect. The original source and its approvals stand.

## Walk through a close race

Start at [the Map preview](review/S30.png). Tine has 66 points. You have 62. Nika is four behind. Open [Local](review/S01.png) to see the podium and the exact target. The highlighted row stays visible when the list scrolls. Its bar shows confirmed points divided by the score required to pass the next player. Before qualification it shows cells out of ten. Hide the bar without a confirmed target.

At [66 points](review/S35.png), Tine still holds third through earlier attainment. One more eligible cell puts you ahead if scores hold. [The confirmed walk](review/S22.png) shows the current result. Tapping the result opens [Maribor](review/S33.png), where you now need five points to pass Luka. [First place](review/S34.png) replaces the target with “You lead”. The examples show separate server snapshots. Never infer movement from cached scores.

[Player](review/S23.png) and [guild](review/S03.png) league rows name the provisional movement in words. [Contribution](review/S29.png) shows how the player’s 18 points fit into the team’s 80. The [Guild entry](review/S20.png) uses a rank only when the current guild score is available. [Players without a guild](review/S21.png) can open the same competition.

## Review boundaries

- This direction departs from the approved typography, colors, segmented controls, row density and illustration placement. Inter in heavy italic marks competitive headings. Lime identifies the player, selected controls and primary actions. Violet distinguishes review or unavailable placement. Gold marks the clock and first place.
- The Map level chip already opens the nearby standings sheet. S30 is specific to fourth place with both neighbors available. Adapt the headline to the actual gap and placement. Omit missing neighbors. [Loading](review/S31.png) and [failed refresh](review/S32.png) never reuse opponents. S08 follows the current app by omitting offline scores. S22 omits the earlier rank because the current outcome supplies only the confirmed standing.
- [Before agreement](review/S36.png), only the viewer sees their private position. [Consent](review/S13.png) and [Settings](review/S16.png) remain separate from browsing. S02 keeps the inaccessible row in place without a chevron or a block label. S06 hides rivals, rank, total and gap. Read the viewer’s place, score and target first. Movement needs no animation.
- Reference patterns include [Duolingo’s league movement](https://blog.duolingo.com/duolingo-leagues-leaderboards/) and [Strava’s personal results alongside leaderboards](https://support.strava.com/en-us/articles/15401900-how-do-i-view-my-segment-results-on-strava). Whether players return more often needs testing. No new reminders, scoring rules, rewards or deadlines are proposed.
- Existing Wayborn backdrops are proposed as shared scenery here, independent of cosmetic ownership. Portraits and outfits illustrate sample players. Production needs the same equipped look in each view. The Map under the sheet is a static context image from Simplicity 05. [Lucide](LUCIDE-LICENSE.txt) supplies the icon vectors.

OpenPencil 0.18.0, five pages, 36 fixed-size 390 × 844 frames. The review uses 2× exports rendered after reopening the file. Compare toggles the approved reference where one exists. Arrow keys move between examples. The gallery is a design viewer. It does not simulate data changes or app interactions. Device, large text, screen reader and retention testing remain open.
