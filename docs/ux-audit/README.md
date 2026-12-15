# Wayborn UX and content review

## Interactive fidelity review

[Run the local gallery](../../prototype/map/ux-gallery/README.md) to compare the original production screen, the proposal and the updated production screen. The two app views share sample data. The middle column uses the original interactive Summit study where available. Other proposals are reconstructions of the written review, with a separate option to inspect available canonical exports.

Each link below opens the full browser comparison. Screens are scrollable in the live gallery. The stills show the initial viewport, including the complete phone frame.

| Area | What to check | Comparisons |
| --- | --- | --- |
| Location | The marker sits on the illustration. Recording scope, privacy, settings and the choice to continue without permission remain visible. | [Location](gallery/location.png) · [Specialization](gallery/specialization.png) |
| Discovery and ownership | The first page explains permanent discovery. The second pairs the avatar with capture, changing ownership and safety. | [Fog](gallery/intro.png) · [World](gallery/world.png) |
| Recording | Pace, loop distance and estimated capture coexist above the map. Pause and resume use the existing controls. The GPS investigation retains ownership of recording behavior. | [HUD](gallery/map.png) |
| Results | Total XP leads into level progress and separate discovery and capture amounts. The zone and current audience remain visible. Tap the audience for details and actions. | [Confirmed](gallery/confirmed.png) · [Pending](gallery/pending.png) |
| Recovery | Clock guidance separates saved status, next retry and immediate retry. Rejection separates the reason, zero progress, retention and discard. | [Time](gallery/clock.png) · [Rejected](gallery/rejected.png) |
| Sharing | The selected default controls the explanation. Existing adventures keep their individual settings. | [Audience](gallery/sharing.png) |
| Goals | Progress, remaining effort, pending places and reward appear before the action. Both deadlines stay visible. Additional criteria expand. | [Daily goal](gallery/goal.png) |
| Guild | Compare guild total, own land and revealed zones. The map action frames the revealed territory. A failed preview has its own recovery action. | [Overview](gallery/guild.png) · [Territory](gallery/territory.png) |
| Weekly Frontier | Summit artwork frames round and deadline. Compare the race bars, gap, avatar, score and gear links. | [Overview](gallery/overview.png) · [Guilds](gallery/board.png) · [Individual](gallery/individual.png) · [Loading](gallery/loading.png) · [Empty](gallery/empty.png) · [Retry](gallery/error.png) |
| Contributions | Guild crest and rank, personal score and counted status precede the roster. Roster timing and the activity breakdown remain available. | [Members](gallery/members.png) |
| Rules | Point bands and an example precede guild and individual rules. Open ties, schedule and the reward table. Gear previews explain separate unlock conditions. | [Rules](gallery/rules.png) · [Gear](gallery/gear.png) |
| Review and release | Review deadline precedes the podium. Released grants show wallet totals, sources and linked seasonal artwork. The API returns the best board payout without its activity name. | [Review](gallery/review.png) · [Final](gallery/released.png) · [Coins](gallery/reward.png) · [Unlocks](gallery/unlocks.png) · [History](gallery/history.png) |
| Ranking visibility | Friends and guildmates are distinct from the optional global audience. The sheet retains block and location assurances. | [Visibility](gallery/visibility.png) |
| Profile | Identity, level, exact XP and remaining XP stay together. The character and personal stats precede collection tabs and history. | [Profile](gallery/profile.png) |
| Notifications | Quiet times appear when enabled. Alert grouping, privacy and reset details remain under How alerts work. | [Preferences](gallery/notifications.png) |

These are Chromium comparisons at 390 × 844 CSS pixels per app viewport. Native sheets, dynamic type, haptics, screen lock and GPS behavior require device checks. Illustrative rewards and times do not change production rules.

## First-pass reference archive

The comparisons below document the earlier revision and its canonical references. Use the gallery above for the current layouts.

This branch covers the 15 approved areas and supporting copy. The left column shows the canonical export, Summit study or earlier web capture. The right column shows the updated Expo web screen at 390 × 844 points, captured at 2×. Open a file for full size. Some reference states have no exact native equivalent.

## Review notes

- **Onboarding and activity.** Location describes background use and the boundary between private routes and shared summaries. The two intro pages teach permanent discovery and mutable ownership. The journal keeps the browser storage warning.
- **Map and results.** A synthetic GPS loop showed that a new open segment can coexist with a completed loop. One chip carries both distance and estimated area in that case. No recording logic, GPS thresholds, map geometry or persistence changed. The browser has no durable queue. The four isolated result examples below use the component showcase, so adjacent sheets can appear in the same viewport.
- **XP.** The server total includes capture XP. For a confirmed 80 XP with 20 capture XP the discovery row shows 60. Pending totals remain estimates. No reward writes changed.
- **Sharing and notifications.** Automatic sharing follows the account preference at confirmation, subject to a display name, blocks and individual overrides. Existing adventures retain their audience. Global ranking visibility is separate. Quiet-hour fields appear only when enabled.
- **Goals, profile and guild.** Criteria expand below the reward action. Deadlines stay visible. Profile prioritizes XP remaining. The guild total covers all held land while the preview shows only discovered zones. The roster badge and the territory header can wrap on narrow screens.
- **Summit.** The four live, member, review and reward examples use intercepted test RPC responses in the production web UI. The preseason, history, rules and visibility screens use local Supabase. Loading and failure use a delayed, aborted request. Scores use authorized ranks. The top 15 limit applies to the guild score. A member can still qualify for the guild payout with 10 guild claims. Participation uses 10 qualifying places across modes. Only the best individual award stacks. Official guild podiums require two scoring guilds.
- **Evidence limits.** Web controls, safe areas, font metrics and status chrome differ from native exports. Copy, sample data, assets already equipped and section ordering reflect the current contracts and audit. No device, screen-lock, native accessibility, haptics, live settlement or deployment evidence is claimed. Verify those on device with the GPS investigation owner. No migrations, rule changes or new artwork.


## Entry and recording

| Reference | Updated web capture |
| --- | --- |
| Specialization<br><img width="260" alt="Specialization reference" src="../../design/exports/auth-onboarding/Ac1v2.png"> | <img width="260" alt="Specialization implementation" src="specialization.png"> |
| Location<br><img width="260" alt="Location reference" src="../../design/exports/auth-onboarding/Y83ppM.png"> | <img width="260" alt="Location implementation" src="location.png"> |
| Discovery<br><img width="260" alt="Discovery reference" src="../../design/exports/auth-onboarding/yCQ3g.png"> | <img width="260" alt="Discovery implementation" src="fog.png"> |
| Territory<br><img width="260" alt="Territory reference" src="../../design/exports/auth-onboarding/fRaRs.png"> | <img width="260" alt="Territory implementation" src="world.png"> |
| Recording<br><img width="260" alt="Recording reference" src="../../design/exports/world-map-adventure/ruNT7.png"> | <img width="260" alt="Recording implementation" src="recording.png"> |
| Loop estimate<br><img width="260" alt="Loop estimate reference" src="../../design/exports/m2-discovery/hCP0s.png"> | <img width="260" alt="Loop estimate implementation" src="capture-pending.png"> |
| Waiting for sync<br><img width="260" alt="Waiting for sync reference" src="../../design/exports/m2-discovery/hCP0s.png"> | <img width="260" alt="Waiting for sync implementation" src="result0.png"> |
| Confirmed<br><img width="260" alt="Confirmed reference" src="../../design/exports/m2-discovery/lnrdU.png"> | <img width="260" alt="Confirmed implementation" src="result1.png"> |
| Rejected<br><img width="260" alt="Rejected reference" src="../../design/exports/m2-discovery/XnEFS.png"> | <img width="260" alt="Rejected implementation" src="result2.png"> |
| Clock error<br><img width="260" alt="Clock error reference" src="../../design/exports/m2-discovery/AMN0z.png"> | <img width="260" alt="Clock error implementation" src="result3.png"> |

## Activity, social and settings

| Reference | Updated web capture |
| --- | --- |
| Empty journal<br><img width="260" alt="Empty journal reference" src="../../design/exports/activity-history/Fy8DV.png"> | <img width="260" alt="Empty journal implementation" src="activity.png"> |
| Sharing<br><img width="260" alt="Sharing reference" src="../m6-screenshots/hotfix-activity-sharing.png"> | <img width="260" alt="Sharing implementation" src="sharing.png"> |
| Notifications<br><img width="260" alt="Notifications reference" src="../../design/exports/settings-account/nrsE0.png"> | <img width="260" alt="Notifications implementation" src="notifications.png"> |
| Friends feed<br><img width="260" alt="Friends feed reference" src="../../design/exports/activity-history/y8l2H.png"> | <img width="260" alt="Friends feed implementation" src="friends-feed.png"> |
| Find players<br><img width="260" alt="Find players reference" src="../../design/exports/social-notifications/T0jnb.png"> | <img width="260" alt="Find players implementation" src="find-players.png"> |
| Inbox<br><img width="260" alt="Inbox reference" src="../../design/exports/social-notifications/YKlyx.png"> | <img width="260" alt="Inbox implementation" src="inbox.png"> |
| Territory changed<br><img width="260" alt="Territory changed reference" src="../../design/exports/social-notifications/DxlrG.png"> | <img width="260" alt="Territory changed implementation" src="territory-changed.png"> |

## Progress and guilds

| Reference | Updated web capture |
| --- | --- |
| Goal Detail<br><img width="260" alt="Goal Detail reference" src="../../design/exports/goals-rewards/qRVG7.png"> | <img width="260" alt="Goal Detail implementation" src="goal-detail.png"> |
| Goal Expanded<br><img width="260" alt="Goal Expanded reference" src="../../design/exports/goals-rewards/qRVG7.png"> | <img width="260" alt="Goal Expanded implementation" src="goal-expanded.png"> |
| Profile<br><img width="260" alt="Profile reference" src="../../design/exports/profile-cosmetics/S97fui.png"> | <img width="260" alt="Profile implementation" src="profile.png"> |
| Create guild<br><img width="260" alt="Create guild reference" src="../../design/exports/guilds-competition/kc4B9.png"> | <img width="260" alt="Create guild implementation" src="create-guild.png"> |
| Guild overview<br><img width="260" alt="Guild overview reference" src="../../design/exports/guilds-competition/R7dPv.png"> | <img width="260" alt="Guild overview implementation" src="guild-overview.png"> |
| Members<br><img width="260" alt="Members reference" src="../../design/exports/guilds-competition/Yq6ev.png"> | <img width="260" alt="Members implementation" src="members.png"> |
| Guild territory<br><img width="260" alt="Guild territory reference" src="../m7-screenshots/10-guild-territory.png"> | <img width="260" alt="Guild territory implementation" src="guild-territory.png"> |
| Waiting period<br><img width="260" alt="Waiting period reference" src="../m7-screenshots/22-waiting-period.png"> | <img width="260" alt="Waiting period implementation" src="waiting-period.png"> |
| Offline<br><img width="260" alt="Offline reference" src="../m7-screenshots/12-offline.png"> | <img width="260" alt="Offline implementation" src="offline.png"> |

## Weekly Frontier

| Reference | Updated web capture |
| --- | --- |
| Overview<br><img width="260" alt="Overview reference" src="../../design/m8/summit/screens/blank.png"> | <img width="260" alt="Overview implementation" src="overview.png"> |
| Fixture Overview<br><img width="260" alt="Fixture Overview reference" src="../../design/m8/summit/screens/overview.png"> | <img width="260" alt="Fixture Overview implementation" src="fixture-overview.png"> |
| Fixture Members<br><img width="260" alt="Fixture Members reference" src="../../design/m8/summit/screens/members.png"> | <img width="260" alt="Fixture Members implementation" src="fixture-members.png"> |
| Rules<br><img width="260" alt="Rules reference" src="../../design/m8/summit/screens/rules.png"> | <img width="260" alt="Rules implementation" src="rules.png"> |
| Rewards<br><img width="260" alt="Rewards reference" src="../../design/m8/summit/screens/rules-rewards.png"> | <img width="260" alt="Rewards implementation" src="rewards.png"> |
| Fixture Results<br><img width="260" alt="Fixture Results reference" src="../../design/m8/summit/screens/review.png"> | <img width="260" alt="Fixture Results implementation" src="fixture-results.png"> |
| Fixture Reward<br><img width="260" alt="Fixture Reward reference" src="../../design/m8/summit/screens/reward.png"> | <img width="260" alt="Fixture Reward implementation" src="fixture-reward.png"> |
| Visibility<br><img width="260" alt="Visibility reference" src="../../design/m8/summit/screens/visibility.png"> | <img width="260" alt="Visibility implementation" src="visibility.png"> |
| History<br><img width="260" alt="History reference" src="../../design/m8/summit/screens/history.png"> | <img width="260" alt="History implementation" src="history.png"> |
| Loading<br><img width="260" alt="Loading reference" src="../../design/m8/summit/screens/loading.png"> | <img width="260" alt="Loading implementation" src="loading.png"> |
| Error<br><img width="260" alt="Error reference" src="../../design/m8/summit/screens/error.png"> | <img width="260" alt="Error implementation" src="error.png"> |
