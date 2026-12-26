# D31 · Ismar and Hanan’s approval register

Updated 18 December 2026 · Single review queue. **SCOREBOARD owner answers recorded below. Contract review remains open.** Use with the [roadmap](../08-development-roadmap.md) and [catalog](../specifications/FEATURES.md). Row IDs are stable. Both owners review competition and fairness. Ismar records product answers and approves production design. Hanan signs geographic and tracking evidence. For each answer append decision date, approver, reviewer, selected rule/version, affected scenario IDs, evidence, migration and rollback here or in a linked D record. Update affected frozen cases in the same review. No silence, suggested vote or green build counts as approval.

## Confirmed boundaries

- Owner reports M10.1 and simplification released. D30 accepts M10 01–06. Preserve the existing mastery system, direct customization/shop path, earned rights, appearance privacy and five tabs. D02, D13–29 remain in force including D27 beta, D28 staging and D29 erasure. No authority for production changes here.
- Meeting priority is municipal and national competition first, then ranked movement. Player inspection remains important. Equal division of mutually qualified land is accepted in principle only. The new priority revises the old planning order, without approving a vote or changing an existing rule.
- Owner requires limited daily free pet uses and increasingly expensive additional Gem uses, season-end earnable Gems, premium cosmetics and eventual real-money Gem purchases. This establishes future scope outside M10. The [22 December decision](#22-december-2026--the-unicorn) now sets the ability, amounts and prices. Activation, real-money service and any competitive exception stay unauthorized.

## P0 · SCOREBOARD product decisions

**17 December 2026 · Ismar’s product decisions · D31 working revision 4.** Source is the owner review of S1–S5 and follow-up answers D1–D15 in this discussion (local question numbers only). Continue product resolution now. Independent review and geographic and fairness evidence remain pending. These answers supersede earlier recommendations for planning. [Candidate detail](../specifications/competition.md), [frozen cases](../specifications/FEATURES.md#scoreboard-municipal-and-national-standings) and D27 still describe the earlier contract. No production change, migration or activation is authorized.

### Owner answers

- **S1 · Geography.** Start in English with Slovenia. Pin a licensed boundary release per round. Assign a resolution-11 H3 cell by centre, using the lower official code on shared edges. Foreign cells do not score in Slovenia. During initial setup choose country, then municipality. GPS checks the country and automatically switches it on a confirmed mismatch. Allow changes in Settings. The selection opens the preferred boards. Captures score where they occur.
- **S2 · Scoring.** Count the first eligible transfer or renewal per player and cell across modes each round, where captured. Ten cells to place per scope. Count the national union once, including cells from municipalities below ten. See the 18 December scoring amendment below. Trial combined modes subject to fairness evidence. Preserve separate mode boards.
- **S3 · Visibility.** Local and national scoreboard visibility starts on with one informed agreement. Keep choices across rounds and seasons until changed in Settings. No weekly prompt. Explain that local publication can reveal places visited. Keep the five-publisher minimum per scope (removed on [24 December](#24-december-2026--no-minimum-number-of-players)). A block leaves published standings visible in both directions and does not change place. Disable profile access and social actions across a block. Keep other block protections. No routes, precise locations, activity times or list of rival municipalities on profiles.
- **S4 · Competition.** Two-week rounds, Monday 00:00 UTC boundaries, server receipt, 24-hour review and existing cancellation rules. For equal points on individual and guild boards, whoever first reached that score wins. A repeat capture adding zero points cannot worsen the player's time. No additional geographic round payout. Season rewards are separate. For the same server instant, the first recorded transaction wins.
- **S5 · Integrity.** Isolate simulated play and reviewers from real competition, enforce classification on the server, inventory existing accounts and explicitly review contaminated open rounds. Preserve genuine beta play and released results.

### Confirmed details from the follow-up review

- **Location (S1).** Remember the preferred municipality per country. Allow browsing other municipalities. Ignore unreliable border fixes and preserve choices while offline or without permission. Browsing requires no GPS fix. Never grant progress from selection or GPS verification. Keep returning-player Map launch and interrupted activity recovery.
- **Publication (S3).** Separate local and national switches. New and existing players agree once before publication. Local includes every qualifying municipality, including travel. Switching off removes the public row immediately while preserving private progress, competitive results and rewards. Below five published qualifiers hide rival rows and comparison ranks (removed on 24 December). Blocks leave published rows visible on all competitive scoreboards, including mode and league boards. Existing audience checks still apply outside standings.
- **Order (S4).** A reaches 200 at 10:00, B at 10:01, A retakes an already scored cell at 10:02. Both still have 200 and A wins. Current SQL uses latest claim time and also compares retained ground for guilds. Replace both rules prospectively. Verify a stable server ordering for simultaneous transactions, including replay. For guilds reconstruct the first attainment of the final best-15 total.
- **Schedule (S4).** One 14-day clock for geographic, mode, guild and league competitions. Preserve current Coin amounts per round initially. Review the reduced payout frequency. Preserve active and released rounds.
- **Cosmetic cap (S4).** Solo players qualify with ten eligible cells in each of two released official rounds, summed across modes. Keep D27 §10 and the season reward SQL. Correct the conflicting COMPETITION wording during contract review. Pennant and laurel still require guild service and placement.

### Seasons, ranks and guilds

- **Calendar (superseded by revision 8 below).** Each recurring official season has **12 competitions of 14 days**, exactly **168 days (24 weeks)**. This replaces the 13-round proposal and requires a prospective change from D27's eight weekly rounds. No official launch or beta reset is authorized here.
- **League entry and movement (L1–L3).** Everyone starts in Bronze at launch. Size groups according to the participating population in each tier. Thirty is an example, never a fixed requirement. Use top 20% for promotion and bottom 20% for demotion, with the rest staying in place. Keep private league outcomes independent of public visibility.
- **Season settlement.** Reward the highest settled tier achieved during the season. Start the next season two tiers below the final settled tier, with Bronze as the floor. Keep lifetime best. Reset territory ownership at season end. Preserve discovery, level, XP, balances, cosmetics and earned rights. Settle from the frozen season results even if review finishes after the next season starts.
- **Guild map (D26).** Give guilds ranks independent of player ranks. Show which guild holds territory in a dedicated view of the same revealed map. Derive territory from individual owners' current guild membership. Preserve fog and the separate competition roster snapshot.

### L2 · League movement for every group size

17 December 2026 · Ismar confirmed no minimum group size and delegated the percentage and rounding choice. The following planning rule replaces the ten-active hold and rounding down in the earlier candidate. Independent review is pending.

1. Form balanced groups within each national tier from the enrollment snapshot. Use the existing seeded shuffle and distribute entrants evenly. For this trial use one group per 30 entrants rounded up, so 6 play together and 31 split into 16 and 15. Thirty is a configurable sizing target. Never wait for seats to fill.
2. At settlement count qualifying players in each group after review exclusions. The existing individual qualification of ten eligible national cells per competition still applies. Inactive players keep their tier and take no movement slot. Hidden players count normally. Preserve groups through settlement.
3. For zero qualifiers do nothing. For one qualifier use automatic promotion as the comparison case for the 18 December personal challenge trial. For two or more, round 20% of the qualifying count to the nearest whole player, with at least one place at each end. Equivalently, use `max(1, floor((n + 2) / 5))`. Promote that many from the top and demote the same number from the bottom. Everyone between stays. Use S4 order including first attainment and server transaction order.
4. Move one tier at most. Bronze cannot drop and Legend cannot rise. Never reassign a place blocked by these boundaries. Apply the separate season reset after final round settlement.

| Qualifiers | Promotion places | Stay | Demotion places |
|---:|---:|---:|---:|
| 1 | 1 | 0 | 0 |
| 2 | 1 | 0 | 1 |
| 3 | 1 | 1 | 1 |
| 4–7 | 1 | 2–5 | 1 |
| 8 | 2 | 4 | 2 |
| 9 | 2 | 5 | 2 |
| 13 | 3 | 7 | 3 |
| 29 | 6 | 17 | 6 |
| 30 | 6 | 18 | 6 |

Nearest rounding gives six places at 29 and 30. A group of two necessarily moves a larger percentage. Under automatic promotion a lone qualifier can reach Legend from Bronze in nine consecutive qualifying competitions without an opponent. Track uncontested promotions and season rewards in sparse tiers. Do not silently add a population gate.

Arithmetic review covered 0 through 10,000 qualifiers and 12 competitions starting with 1, 6, 30, 31, 100 and 300 Bronze entrants, assuming all qualify throughout. Counts stayed nonnegative and total players were conserved. With 30 at launch, six reach Silver after round one and one reaches Gold after round two. These checks cover arithmetic only.

### 18 December 2026 · Ismar’s gameplay review · D31 working revision 5

The owner accepted the gameplay recommendations with one exception. Keep a **daily** streak and randomly award streak freezes. These amendments supersede earlier planning recommendations. Independent review, updated fixtures and rollout approval remain pending.

- **S2 · Individual scoring and renewal.** One point per unique eligible cell per player per competition, with no diminishing returns. A validated capture of territory the player still owns from a previous competition can score once again. A transfer, renewal, loss, retake, mode switch or retry cannot produce a second point for that player and cell in the same round. Renewal alone does not change ownership or grant duplicate XP, discovery or ownership rewards. Preserve actual transfer history. Test repeated routes and equal-duration mode fairness. Guild scoring follows revision 6 below.
- **S1–S4 · First adventure and rivals.** Suggest country and municipality when a reliable fix is available, retain manual selection and one-time disclosure, then let the player start. Introduce deeper features progressively. Show one meaningful result after server confirmation, such as a change in rank or distance to the next place. Compare nearby places under the publication rules. Keep blocked players out of personalized rivalry prompts and avoid alerts that reveal activity times or locations.
- **L2 · Uncontested promotion.** Test an achievable personal target based on prior results against automatic advancement. Preserve progression without a group minimum. Define the first-round fallback and fairness checks before changing settlement. The earlier arithmetic simulation covers automatic promotion only.
- **Seasons, guilds and companions.** Give each 12-round season an identity, three four-round chapters and permanent history. No chapter reset. Explore municipal guild control, collective goals, guild rewards and history while preserving fog and solo rewards. Companion reactions, activity bonds and earned appearances must preserve competitive fairness. Example names, assets, targets and reward amounts remain open.
### 18 December 2026 · Ismar’s follow-up approval · D31 working revision 6

Ismar approved the following product rules and trials. Independent review and the contract changes below remain pending.

- **S2 · Guild scoring.** Award one point per distinct eligible cell per guild per competition. Count the first eligible claim or renewal once across all rostered members and modes. Sum the 15 highest individual guild contributions after deduplication. No diminishing returns. For example, if one member renews a cell and another later retakes it from a rival, the guild earns one point in total. Individual scoring remains separate.
- **S1 · Country selection.** Use automatic country detection with manual browsing. Browsing another country's board never reassigns captures.
- **S4 · Transition.** Rename Weekly Frontier to **Frontier**. Finish existing beta competitions under their original rules. Start the new rules on a published Monday at 00:00 UTC. No retroactive rescoring or automatic official season launch.
- **L2 · One qualifier.** Approve testing a personal performance target against automatic promotion. The target formula and first-round fallback remain open.
- **A1–A2 · Daily streak trial.** Five minutes of validated movement qualify a day. Give one server draw per qualifying day with a 10% chance of earning one freeze. Store at most two. Automatically spend one per missed day after timely uploads settle, using only freezes earned before that miss. Preserve the streak without advancing it or earning another draw. Persist each result once across retries. Freezes cannot be purchased. Confirm the day boundary and late-upload window separately. The frozen STREAK rule currently forbids freezes. Review STREAK-01..07 and add draw replay, inventory limit, consecutive misses, late confirmation and account isolation cases.
- **Review order.** Guild progression and ranks first, then league promotion details, season rewards by rank, streak milestones and scoreboard and league designs. Specific reward amounts and artwork still need review.

### 18 December 2026 · Frontier goes live · D31 working revision 10

Ismar asked for a working scoreboard delivered to beta testers by the `dev` OTA, and chose (in this discussion):

- **Calendar.** Official Season 1 starts **Monday 21 December 2026 00:00 UTC** with **8 rounds of 14 days** (112 days), launched with `season_launch_frontier`. Beta round 2 (21–28 December) is cancelled. As D27 defines, the beta preseason ends and **territory ownership resets** when the first official round starts. Discoveries, XP, coins and cosmetics are kept.
- **Accounts.** Every existing account and every new sign-up is a `player`. Operators may still reclassify reviewers or test accounts.
- **Attribution.** The OSM release `osm-si-20261217` (ODbL, data/si) is loaded on the server as a sealed, real release with PostGIS polygons. The expeditions function maps each captured cell centre before it commits. Independent border review remains open and does not block this beta.
- **Leagues.** A service pass (`frontier_tick`, every 5 minutes) registers rounds, seeds leagues before the start, locks them once active and settles them after release. Trial rule pending review: a lone qualifying guild keeps its tier.
- **Map.** Restore the idle level chip (portrait, level and XP) at the top left of the Map. Tapping it opens a small standing sheet: the player above with the points needed to pass, your place, and the player below with your lead. The main Map action reads **Play** instead of Start adventure. This reverses those two simplification choices (design/simplicity HANDOFF and COPY rows 05 and 09). No OpenPencil frame exists for the sheet yet; it uses the shared standings components.

### 18 December 2026 · Frontier frames approved · D31 working revision 9

Ismar approved all 29 [Frontier frames](../../design/scoreboard/README.md) and asked to start implementation. Ismar waived Hanan's independent review for this design pass. Cases SCOREBOARD-06 and 18 stay deferred for a later fix.

- **Scope.** SCOREBOARD frames S01–S22, S27 and S28 are the reference for the inactive SCOREBOARD UI slice, stacked on the unmerged scoring slice. League and guild-league frames S23–S26 and S29 approve presentation only. LEAGUES reconciliation for seven ranks and eight-round seasons comes before their code.
- **Boundary.** No season activation, live beta change, hosted data change, deployment or release. Per-mode geographic boards, location-based area suggestion, the country-changed notice and the post-adventure standing need their own contract or data work and are reported as deviations.

### 18 December 2026 · Frontier design review · D31 working revision 8

Ismar shortened the planned official season to **8 competitions of 14 days**, or **112 days (16 weeks)**, replacing the 12-round calendar. Keep Monday 00:00 UTC boundaries, overlapping review and the existing prospective transition rule. Apply the same season to independent player and guild ladders. Existing beta rounds keep their original rules.

- **Ranks.** Reduce ten tiers to six or seven. The [OpenPencil review](../../design/scoreboard/README.md) proposes seven for both ladders. Exact names and count remain proposals. The revision 7 table below is historical input for balancing. Do not silently redistribute its targets, cosmetics or rewards.
- **Presentation.** Keep country and municipality in onboarding. Add guild leagues to Frontier. Leave published blocked rows unlabelled and noninteractive in both directions. Settings summarizes which geographic boards show the player.
- **Review boundary.** Design evidence only. Check SCOREBOARD-04, 12 and the planned season transition, COMPETITION-05..14, LEAGUES-01..08 and SEASON_GEMS-01..04 against the compressed calendar before implementation. Reconcile frozen expectations separately with full-season evidence, including promotion at round eight followed by the two-tier reset. No migration, backfill, activation or release. Reverting the proposal leaves live play unchanged.

### 18 December 2026 · Ismar’s five approvals · D31 working revision 7

Ismar approved all five proposals and requested rank-based admission for request-only guilds. These decisions supersede older proposals below. Numerical trials still need balancing evidence. Independent review, frozen contract reconciliation, approved frames and release authorization remain separate.

1. **Guilds (TEAM, COMPETITION).** Independent Bronze through Legend tiers starting at Bronze. Use the same 14-day rounds, 20% promotion and demotion bands and two-tier season drop with a Bronze floor. Keep the 15-contributor scoring rule above. Show distinctive guild colors and emblems on revealed territory. Measure municipal control as a share of eligible municipal territory. At close the largest holder earns the municipal title and badge for the following competition, without gameplay benefits. Define eligible ground, equal holdings, zero control and privacy under fog before publishing.
2. **Solo promotion (LEAGUES).** Trial the point targets below when exactly one player qualifies. This replaces the earlier personal-history target for the trial. Two or more qualifiers use percentage placement. Keep automatic advancement as the comparison and validate reachability against real capture data. No minimum group population.
3. **Season rewards (SEASON_GEMS, LEAGUES).** Require two qualifying competitions. Grant Gems once at the highest settled tier, with cumulative permanent season-exclusive cosmetics through that tier. Preserve existing solo cap and guild awards. The Legend crown must be a distinct design preserving D24 Founder's Crown exclusivity. Review economy, art, lowest-tier qualification and settlement retries before activation.
4. **Daily milestones (STREAK).** Use UTC days and a 48-hour submission allowance. Keep revision 6 freezes. Award 5, 10, 15, 25, 30, 40, 50 and 100 Coins at active days 1, 3, 5, 7, 10, 14, 21 and 30 respectively (275 Coins). Repeat after each completed 30-active-day cycle. A break must never reopen paid early milestones. Define the cycle cursor across breaks explicitly. One-time cosmetics are a day-30 badge, day-60 frame, day-100 cosmetic, day-180 companion appearance and day-365 legendary anniversary cosmetic. Preserve streaks across seasons.
5. **Frontier (SCOREBOARD, LEAGUES).** Accessible under Guild without membership. Native Local, National, League and Guilds sections, with activity-specific boards in standings controls. Include municipal selection, pixel-avatar podium, list, accessible own position, gap, countdown, authorized profiles, promotion and demotion labels, history and rewards. Distinct pixel tier emblems and restrained, accessible celebrations. Show one meaningful confirmed competitive outcome after an adventure. Preserve five tabs and Map simplicity. This approves the direction. OpenPencil frames are pending.

| Tier | Solo points to promote out of tier | Gems at highest tier | Cosmetic added |
|---|---:|---:|---|
| Bronze | 25 | 50 | Bronze badge |
| Silver | 50 | 75 | Silver badge |
| Gold | 100 | 100 | Gold badge |
| Platinum | 200 | 125 | Platinum frame |
| Emerald | 350 | 150 | Emerald frame |
| Sapphire | 500 | 175 | Sapphire cape |
| Ruby | 750 | 200 | Ruby cape |
| Diamond | 1,000 | 250 | Diamond outfit |
| Master | 1,500 | 300 | Master outfit |
| Legend | Highest tier | 400 | Legendary outfit and crown |

**Request-only guild admission (TEAM-05..08, LEAGUES).** The owner wants guilds to choose which player ranks may request membership. Proposed interpretation for review under D26 — the Leader sets a minimum current settled player tier, default any rank. A Gold minimum admits Gold and above to the request queue. Leaders and Officers still approve requests. Apply the server check at submission and acceptance. A later demotion never expels a member. Leave open joining and direct invitations unchanged. Confirm minimum versus individually selectable tiers, pending requests after a change, and handling of unranked players before freezing. Use only a tier eligibility result, without disclosing private scores. The existing [guild service](../../supabase/migrations/202612160001_guilds.sql) has no rank check. This extension depends on settled LEAGUES results and must not block base TEAM or SCOREBOARD.

**Review cases.** Given a sole Silver qualifier, 49 points holds and 50 promotes in the trial. Given a player who qualified twice, reached Gold and finished Silver, repeated settlement grants 100 Gems once and three badges. Given day 29 and a freeze, a covered miss leaves the run at 29 and the next qualifying day pays day 30 once. Given a Gold admission minimum, a Silver applicant cannot queue and a Gold applicant still requires staff approval. Cover concurrent policy changes and older clients. Reconcile LEAGUES-01..08, SEASON_GEMS-01..04, STREAK-01..07 and the affected TEAM and SCOREBOARD cases before implementation.

### 18 December 2026 · SCOREBOARD contract reconciliation · pending review

Prepared for review on the SCOREBOARD branch. Product authority is D31 revisions 4–7 (approver Ismar). Contract `scoreboard-rules-v1`, [change 0042](../specifications/changes/0042-scoreboard-d31-reconciliation.json), [contract detail](../specifications/competition.md). Reviewer: Hanan, pending. Nothing is activated.

- **Changed expectations.** SCOREBOARD-01 Slovenia 212 → 250 (the D27 212 example stays in [examples](../specifications/examples.md) for `competition-rules-v1`). 05 blocked rival stays published without a profile link. 07 shared ranks 1,1,3 → first recorded transaction ranks 1,2,3. 13 the choice now carries into round B and a stale request is rejected. All 14 original IDs retained, rules rewritten, 15–27 added for renewal, order, agreement, Settings, onboarding, GPS mismatch, unsupported country, transition, registration, offline receipt, account isolation and blocks.
- **Interfaces.** Renewal evidence in `capture_renewals` (trigger on same-owner territory refresh). Eligibility by service-set `account_classes`. Pinned sealed `boundary_releases` with insert-only cell materialization. Service registration of future 14-day Monday rounds only. Frozen projection from the existing lifecycle. Authenticated `scoreboard_view`, `scoreboard_settings`, `scoreboard_agree`, `scoreboard_visibility_set`, `scoreboard_select` and `scoreboard_regions`.
- **Evidence.** Local isolated stack only, see [testing record](../testing/scoreboard.md). No hosted or device evidence.
- **Migration and rollback.** Additive migration `202612240001_scoreboard.sql`, inert until a sealed release, an account inventory and a round registration are separately approved. Rollback: register no further rounds (existing registrations finish or are cancelled with the existing operator call); drop only the new trigger if renewal evidence must stop. Never delete receipts, choices or results.
- **Still open for owners.** The 14-day calendar for official seasons, mode and guild boards (COMPETITION still uses seven-day rounds and the D27 curve and tie rule), FRIENDS-03 and COMPETITION-08 block visibility on mode boards, LEAGUES, STREAK, SEASON_GEMS and TEAM reconciliation, the exact transition Monday and beta round inventory, the disclosure text, and the S5 inventory of existing accounts.

### 18 December 2026 · Frontier implementation follow-up

Ismar confirmed seven ranks and eight 14-day competitions for the two ladders, location suggestions at onboarding, the travel notice, confirmed adventure standing and All activities, Walk, Run and Cycle filters. The sequence is Bronze, Silver, Gold, Platinum, Diamond, Master and Legend. This supersedes 12-round and ten-tier planning for these boards. See [change 0043](../specifications/changes/0043-frontier-leagues.json) and [evidence](../testing/scoreboard.md). D31 revision 9 design approval is recorded on the design branch at 91a8978. No live season or reinterpretation of D27 rewards follows from these changes.

### 20 December 2026 · League on profiles and single shared stories

Ismar approved building the Journeys frames S16, L01, L02 and J08 together with the contracts they need. See [change 0044](../specifications/changes/0044-league-profile-and-single-story.json).

- **League on profiles (LEAGUES-12, LEAGUES-13).** (The default is Everyone since [open profiles](#23-december-2026--open-profiles).) Each player chooses who sees their current player league on their profile: Only me (the default for every player, new and existing), Friends or Everyone, in Settings › Standings. A profile shows only the current confirmed player tier: the seat while a round runs, the reviewed result after release. It never shows the guild league, group, peers, points, place, municipality or projected movement. Friends means an accepted friendship, and Everyone means any signed-in player allowed to open the profile. Blocks hide it in both directions. Missing or unseated shows nothing, never Bronze. The choice never changes standings or enrollment. This is a separate opt-in field, not a HIGHLIGHTS or SHOWCASE item, and it publishes nothing until the player chooses.
- **Single shared story (FEED-12).** An inbox "shared an adventure" item opens Activity › Friends on that story. The server returns the card only under the feed's own rules (still shared with Friends, still friends, not blocked). Otherwise the app shows "Summary unavailable" without saying which condition failed.
- **Migration and rollback.** Additive migration `202612250001_league_profile_and_story.sql`: one audience column defaulting to Only me, a setter, a profile league read and a single-story read. Rollback: drop the three functions and the column. No other data changes.

### 20 December 2026 · Season start screen and push

Ismar asked for a screen every player sees when the competition starts, explaining what they compete for and how to play, with a phone notification. Ismar chose: design first in OpenPencil, then build; promise only approved outcomes; once per season start; a new notification category, on by default. Ismar approved the frames [FS01–FS04](../../design/journeys/README.md#season-start) after two copy revisions. See [change 0045](../specifications/changes/0045-frontier-season-start.json).

- **Screen (SCOREBOARD-31, SCOREBOARD-32).** Shown once per account for each active official season, on any device, from a tab's own screen and never while an adventure records. It shows the player's own equipped character in the sunward landscape with the seven player badges. Copy: "THE FRONTIER IS OPEN" and "A new season starts today. Beat your rivals and climb from Bronze to Legend.", then Capture ground ("Every new cell is a point."), Take the podium ("Finish top three where you play.") and Climb your league ("Beat your rivals to move up."). A player seated in this season with a settled tier from an earlier season sees "SEASON n IS OPEN", the start tier (START) and the lifetime best (BEST). No municipality is named. No Gem or cosmetic reward is announced until season rewards are approved. Enter the Frontier opens Frontier; Later closes. Both record the screen as seen.
- **Notification (NOTIFY-13).** When an official season becomes active, each player account (account class `player`) gets one inbox event. Its push has a new **Frontier** switch, on by default, and follows Allow notifications and quiet hours: "The Frontier is open" / "New season has started. Climb the leaderboard!". It names no place and opens the inbox, as NOTIFY-11 requires; opening the app shows the screen if it has not been seen. Apps that ask for the older inbox filters never receive the new kind.
- **Migration and rollback.** Additive migration `202612260001_frontier_season_start.sql`: one notification switch column (default on), a seen table, a trigger on season activation, the new inbox kind and filter, and new versions of the notification read, inbox and push claim functions. Rollback: drop the trigger, the seen table and the two season functions, and restore the earlier function versions. The column and stored events can stay.
- **Timing.** Season 1 starts on 21 December 2026 00:00 UTC. The push is sent only when the migration is on the hosted database before that activation; otherwise the screen still appears on the next app open for the active season, without a push.

### Remaining contract work

- **Scoring and evidence.** D27 currently uses only ownership transfers and a curve after 200 cells. Define authoritative renewal evidence for same-owner captures. Test guild deduplication across members and the best-15 cutoff in COMPETITION-06, 07 and 13. SCOREBOARD-01 (212 → 250), renewal without a transfer, loss and retake and concurrent retries are prepared in change 0042 for review; season reset remains open (SCOREBOARD-18). Review CLAIM, EVENT, COMPETITION and LEAGUES consumers before switching versions.
- **League fixtures.** Update LEAGUES-02 for S4 order, LEAGUES-03 for nine qualifiers moving 2 up and 2 down while three inactive players stay, and LEAGUES-05 for six places each way at 29. Retain the original inputs and review exact changes with the frozen baseline. Add zero, solo, two-player, rounding boundary and full-season cases. Use revision 7 for guild progression and season rewards.
- **Transition.** Specify handling of unsupported countries and stale consent writes. Inventory scheduled beta rounds before publishing the exact transition date. Verify roster locks, review overlap, Frontier copy, notifications, season jobs and reward migration.

### Contract review and evidence

- S1–S2 affect SCOREBOARD-01..04, 11 and 14. Add onboarding, GPS mismatch, travel, manual override and unsupported-country cases alongside STARTUP-01..02. Dataset, independent H3 fixtures, mode comparisons and approved OpenPencil states are outstanding.
- S3 affects SCOREBOARD-05, 08..10 and 13, FRIENDS-03 and COMPETITION-08. Replace conflicting expectations for hidden blocked rows and expiring choices in a reviewed baseline change. Retain revocation, stale request, account switch and sparse-board tests.
- S4 affects SCOREBOARD-04, 07 and 12, COMPETITION-05..14 and LEAGUES-01..08. Review repeated and simultaneous claims, solo cap, full season settlement and calendar transitions. S5 requires SCOREBOARD-06 and isolated rehearsal evidence. Guild map review includes TEAM-10, 15, 17 and PRIVACY-03.
- Evidence so far is repository inspection of [D27](README.md#d27-record-m8-competitions-and-seasons-accepted-14-december-2026-competition-rules-v1), [claim times and season grants](../../supabase/migrations/202612170001_competitions.sql) and [rank ordering](../../supabase/migrations/202612200001_competition_integrity.sql). No live verification. Before implementation reconcile all 14 cases and linked rules, record independent review, migration and rollback under the [delivery gate](../specifications/delivery.md#scoreboard-readiness). Proposed rollout uses a future version boundary, no inferred agreement or historical rescore, and a switch to disable new publication without losing receipts or privacy choices.

## Later owner decisions

The decisions above govern the rows below where settled. Other proposals remain open. Each row is scoped to its IDs. Approval of a parent never activates a child.

| ID | Recommended direction and reason | Alternative or hold |
|---|---|---|
| L1 | LEAGUES uses seven national tiers and automatic entry including late sign-ups (21 December amendment). Lock after previous review using start snapshot and count from start to avoid stale tiers. | Lock at start with one-round delayed tier changes for immediate groups. Compare confusion. |
| L2 | Use national points and the movement rule above. No mid-round replacement. | Monitor strategic inactivity and uncontested promotions. |
| L3 | Own best and textual badge for round recognition. Season rewards are separate. Limit podium recognition to promotion quota. | Extra cosmetics need separate art and entitlement approval. Coins amplify existing wins. |
| R1 | M10 07 INSPECTION after leagues, worn provenance with warning and viewer-only preview and pin. Recheck owner revision to prevent stale exposure. | Keep current permitted profiles only. Existing board links need no new inspection. |
| R2 | M10 08 HIGHLIGHTS default private, up to three explicit verified highlights, separate tier permission, no local rank. Requires SHOWCASE amendment. Level, current league, title and frame are open since 23 December 2026. | Existing D30 fields avoid achievement inference. |
| A1 | STREAK uses UTC interval split, movement union and bounded delayed repair. Keep D30 finish dates separate. | Device local days fit routines but complicate travel and replay. |
| A2 | Use revision 7 milestones and revision 6 freezes. | Verify reward amounts, repeats and art. Random freezes are separate from milestone payouts. No chest, pet or paid repair implied. |
| P1 | 18 allows immediate consented friend request and separate online bindings. Neither phone controls another. | Remote start undermines consent. Keep solo only if either declines. |
| P2 | 19 replaces remote overlap with private retrospective proximity. Require qualifying overlap for shared land too, leave unproven common land alone. | Earlier remote model needs less processing but cannot establish proximity. Live status or leader trail conflicts with M10 privacy. Require separate consent, design and retention decision. |
| P3 | 20 preserves sole claims, rival checks, participant and guild protection, deterministic split and bounded late settlement under D29. Approve window-limited loops and hard unresolved stop explicitly. | Empty-only reduces displacement. Holding disputed inputs indefinitely conflicts with retention. Test withholding before choosing. |
| P4 | 20 excludes even sole party claims from all competition. Review indirect effects on tiebreaks. | If displacement is still exploitable, hold cooperative land. Review any future ranked shares against the linear scoring rules. |
| C1 | **Accepted 22 December 2026.** The unicorn at level 5, optional equip, approved stills. | The capture lap is approved. Other animation art needs its own approval. |
| C2 | **Decided 22 December 2026, replacing the display-only recommendation.** The ability is a 20 m capture with ownership, reveal and, since [change 0049](../specifications/changes/0049-pet-ranking.json), rank. Since [change 0050](../specifications/changes/0050-pet-trips.json) it is a trip of 30 minutes, and the reach grows to 30 m by walking. | Contract review and field evidence remain. More than 30 m, and any reach for Gems, stay rejected. |
| C3 | **Accepted 22 December 2026.** One shared daily counter, three free, then 5, 10 and 20 Gems, six in total, with explicit confirmations and compensating refunds. | Waits for G1 and G2. |
| G1 | GEMS uses nonexpiring earned-first split ledger, no conversion and D29 erasure. | A single undifferentiated pool loses refund attribution. Purchased-first reduces refund exposure but spends paid value sooner. |
| G2 | SEASON_GEMS uses revision 7 highest-tier amounts, prospective only. Amend Coins-only competition scope. | Placement bonuses compound competitive gaps. M10 16 daily 10 Gems would add a second supply, keep deferred. |
| G3 | PREMIUM permanent cosmetic-only offers with earned alternatives and fixed catalog prices. | Limited windows increase pressure. Vote 14 remains independent. Balance time to first affordable item. |
| T1 | TERRITORY_STYLE starts with patterns under semantic edges on revealed ground. | Animated effects need separate motion, battery and readability approval, especially during recording. |
| E1 | MAP_EVENTS approved safe accessible zones only, limited XP and no fog hints or ownership prize. | Last-owner incentives encourage delayed upload. Hold unsafe areas and all later event formats. |
| B1 | Replace M10 17 exploration with separate iOS then Android approval, verified consumables only after a stable earned economy. | Keep earned-only until storefront, age, parental controls, region, cap and support reviews pass. No illustrative euro rate. |
| B2 | Reverse attributable unspent units and review spent disputes without negative balances. Decide dispute window and erasure exceptions before checkout. | Automatic item clawback needs provenance and appeal rules and can punish legitimate refunds. |
| B3 | Independently authorize sandbox setup, live SKUs, localized packs, operator budget and activation per platform. | Hold disabled where any reconciliation or purchase restriction is unresolved. |
| V1 | Reproduce reported login failure with dedicated credentials on clean builds alongside S5. Verify invited TestFlight and signed APK. | Internal install alone misses reviewer setup. Do not weaken Auth. |
| V2 | Widen Slovenian beta by reviewed cohort after full integrated rehearsal. | Stay invitation-only if support or fairness evidence is insufficient. Defer outreach. |
| V3 | D28 iOS first, fresh production, Android separate. Require M9 evidence, supported versions and explicit owner release. | Continue TestFlight until blockers close. Never infer season or billing activation from release. |
| F1 | Keep each deferred vote below off until its own contract and evidence pass. | No bundled M10 reopening. |

## Deferred vote disposition

Keep the numbered [original detail and alternatives](../m10-marks-of-mastery.md#owner-decisions). “Approve” in that table is a historical recommendation. Current recommendation is to defer each of the following independently.

- 09 THEN_NOW until reset attribution is reliable. 10 SERIES until three official common rounds can be tested. 11 LEGACY until roster history is reliable. 12 quiet-area substitution remains off to prevent private mastery inference.
- 13 EDITIONS until two art sets are reviewed. 14 EARNED_SHOP until Coin pricing and content capacity pass review. 15 SHOP_GIFT until additional supply is justified. Preserve existing rewards if omitted.
- 21 SWITCHBACK and 22 DUO_HONORS follow verified duo fairness. 23 PORTRAIT needs revocation evidence. 24 PARTY_SCHEDULE needs DST fixtures. 25 GUILD_PARTY needs group privacy and allocation review. Use immediate duo only meanwhile.
- Existing CHEST remains optional, unpriced and inactive. Withhold top-three bounties (exchange farming), extra event formats (timing and safety), roster expansion and live sharing. No implementation ID for a speculative variant until its parent decision is reopened.

## Configurable experiments

Freeze signed-off versions per round, day, season or quote. Compare one variable at a time in disposable fixtures first. Never tune in flight. Record sample size, segment, outcome and stop reason. Use [arithmetic examples](../specifications/examples.md) and corresponding catalog cases.

| Rows | Trial versus alternative | Review measure |
|---|---|---|
| S2–S3 | 10 cells vs 5, anonymity floor 5 vs 10, combined vs per-mode | participation, small-area inference and equal-duration spread |
| L1–L3 | 14-day rounds, population-based group sizes, 20% each way in sparse tiers | late grouping, ties, retention and demotions in sparse cohorts. Use the reviewed S4 calendar. |
| A1–A2 | 300 seconds, 10% freeze chance, two stored, 48 vs 24 h grace | legitimate completion, stationary false positives and delayed repair rate |
| P1–P3 | 50 vs 30 m, 15 m accuracy, 10 s links, 300 s together vs longer | parallel street false matches, urban exclusions and two-phone battery |
| C1–C3 | Level 5, three free and three extra at 5/10/20 (set 22 December) vs 5/8/12 | repeat use, places lost by rivals, consent errors, max daily spend and zero scoring delta |
| G2–G3 | revision 7 tier grants, 300/600/900 vs 100/200/300 | weeks to first purchase, concentration, outstanding supply and earned affordability |
| E1 | 1 XP per eligible cell up to 20 vs cap 10 | crowd safety and unintended acceleration of D30 levels |

### 21 December 2026 · Automatic player leagues and phone alerts

Ismar confirmed [change 0046](../specifications/changes/0046-automatic-leagues-and-alerts.json). Every player enters automatically, including the active round and new sign-ups during play. This replaces voluntary entry and the closed player list in L1. Only real player accounts enter. Existing group assignments, guild roster rules, the ten-cell threshold for a place, reviewed results, disclosure choices and profile audiences stand. Remove join and leave actions from Journeys S23 and F14. Never guess a missing tier.

D25 item 10 now allows the automatic iPhone system prompt after onboarding. Only request undecided permission while foregrounded and idle, respecting the account switch and notification preferences. No change to inbox, delivery, quiet hours or Android support.

### 21 December 2026 · Frontier, Guild and Map layouts

Ismar approved all eight frames of the [OpenPencil review](../../design/frontier-review/README.md). Frontier has two tabs. Standings switches between Local and National. Leagues switches between Individual and Guild. Each tab keeps its last choice. The Guild tab keeps Frontier above the crest and switches Members and Territory in place. Join requests and invitations come first under Members. Guild details and management stay behind the overflow button. On the idle Map, the provider credit is one short line under Play, on the navy fade, with no strip across the terrain. Recording, paused and sheet states keep the existing bar until they are designed. These layouts change no audience, score, permission or contract. Existing deep links (`section=local`, `national`, `league` and `guilds`) still open the same view.

### 21 December 2026 · Guild options

Ismar approved the 16 [Guild options frames](../../design/guild-options/README.md). The Guild tab's "…" opens one About sheet over Members or Territory with the guild's line, activity mix, joining policy and the viewer's actions: Report and Leave for members and officers; Edit, Report and Disband for a leader, who hands leadership over before leaving. Member actions stay in each row's menu. The separate guild screen for the viewer's own guild is gone; links to it open the Guild tab. Leave and Remove confirmations state the existing 24-hour wait (TEAM-09). No audience, permission or contract changes.

### 21 December 2026 · Sound, motion and shopkeeper exploration

Ismar decided the direction for an exploration in OpenPencil. See the [exploration brief](../../design/sound-and-motion/README.md). Nothing here is a feature ID, a frozen rule or authority to implement.

- **Music.** Background music plays by default and stops when an adventure starts. Players can turn Music and Sounds off separately. Still open: whether music comes back while an adventure is paused, whether it waits when the player's own audio is already playing, and the silent-switch behavior.
- **No spins.** The shop gets no spins, wheels or random items. Prices stay fixed (G3).
- **Audio sources.** The team makes its own audio or uses open-licensed audio. Each file records its source, author, license and any attribution required. Audio with an unclear license is never used.
- **Exploration.** Animations and a shopkeeper are explored in OpenPencil to compare ideas. The frames need separate approval. Code, a dependency or a contract needs a new feature ID and its own review.

### 22 December 2026 · The unicorn

Ismar approved the 19 [unicorn frames](../../design/pets/README.md), the still art and these rules. Contract: [change 0048](../specifications/changes/0048-unicorn-capture.json).

- **Pet.** The unicorn unlocks at level 5 beside the Field satchel. Players choose whether to bring it.
- **Capture.** It captures every place that a 20 m circle around the player touches, usually three. Rivals can lose places. Guild mates cannot.
- **Limit.** Three free captures per UTC day. Extra ones cost 5, 10 and 20 Gems, for six in total.
- **Rewards.** Ownership and reveal. No XP, Coins, goals or mastery, free or paid. The first version also excluded Frontier and league points; the next entry changes that. A later loop around ground the player already holds pays no capture XP, as today.
- **Order.** PETS and PET_CAPTURE move ahead of INSPECTION, STREAK and PARTIES. PET_USES follows GEMS and SEASON_GEMS.

This replaces the recommendation to keep pets display-only. Gems will be able to buy territory, though never rank.

Open before activation: field evidence for the 10 m accuracy and 10 s age trial, a speed limit, Hanan's review of position spoofing and fairness, and animation art.

### 22 December 2026 · Pet captures count towards rank

After his first captures Ismar decided that they should count towards rank. Contract: [change 0049](../specifications/changes/0049-pet-ranking.json).

- **Rank.** Each place a free capture takes scores once per round in Frontier's local and national totals, towards the ten places that qualify, in the player and guild leagues and in guild rounds. Captures already made in the running round count too.
- **Activity boards.** Walk, Run and Cycle leave pet captures out, because nobody moved for them. A later loop still scores the place there.
- **Rewards.** Still no XP, Coins, goals, mastery or achievements.
- **Animation.** After a capture the unicorn trots once around the ground with a rainbow trail.

Known effect: three captures usually take nine places, so a player can qualify in two days without a loop. A modified app that sends false positions can now win rank as well as ground, which makes Hanan's review more urgent.

Open: whether captures bought with Gems should ever rank. Until Ismar decides, they don't.

### 22 December 2026 · Pet trips, growth and guard pets

Ismar approved the [trip frames](../../design/pets/README.md#trips) and their rules, and asked to start building. Contract: [change 0050](../specifications/changes/0050-pet-trips.json). It replaces the instant capture and the 20 m ceiling in C2.

- **Trips.** Every pet capture takes 30 minutes, one pet at a time, three free trips per UTC day, counted when the pet is sent. The player can walk, capture and earn as usual meanwhile. One notification without a location tells them the pet is back. The rainbow trail shows the share of the time that has passed.
- **Who gets the ground.** Whoever walks around a place after the pet left keeps it. A trip that ends without a place is given back. Nobody else sees a pet at work.
- **Growth.** Reach grows from 20 m to 30 m, one metre at a time, after 500 km together in all. Cycling counts for a third. Trips add nothing.
- **Rank.** Pet captures alone are enough to qualify and rank. No loop is required. They count in the round that is running when the pet comes home.
- **Different pets.** Pets get different jobs. Ismar especially wants ones that defend ground against other pets. Their rules and art are not designed yet.

Open: a speed limit, phone evidence and the review of position spoofing. Trips have no notification switch of their own. They follow Allow notifications and quiet hours.

### 23 December 2026 · Places, starting with Goals

Ismar chose [Places](../../design/places/README.md) as the new visual direction: every tab is a place in the Wayborn world, and the Map stays as it is. He approved the 24 [Goals frames](../../design/places/goals/README.md), where goals hang on a village notice board.

- **Collect.** A finished goal is collected in one tap, on the board or on its note. The separate Claim reward screen goes. The server still confirms every reward before it is shown, and never pays one twice.
- **Wording.** "Collect" replaces "Claim" in this tab.

Goal rules, rewards, deadlines and contracts do not change. Goals is [built](../places-implementation.md#goals) and went to the iOS beta on 23 December 2026. Each other place needs its own approval.

He then approved the [Profile frames](../../design/places/profile/README.md), where Profile is the player's camp.

- **Shelf.** It shows the four newest honors, and every player who can open the profile sees it. There is no setting. Titles and frames stayed private here, until the open profiles below.
- **Unicorn on a trip.** It leaves the owner's camp until it is back. Visitors still see it, because PET_CAPTURE keeps trips hidden from everyone else.
- **Unicorn name.** Each player names their own: up to 16 letters, numbers and spaces, not unique, with the words blocked in usernames blocked here too. Visitors see it.

Profile is [built](../places-implementation.md#profile) with [change 0051](../specifications/changes/0051-camp-shelf-and-pet-name.json). Ismar asked for no double screens, so Your territory, the level reward page and Mastery gear in Collection went. The new server functions are not on hosted yet.

He also approved the 26 [Activity frames](../../design/places/activity/README.md), where Activity is a campfire at night. The Journal shows one adventure at a time, with the full list one tap away. A player's own route is drawn in the stars, only for them and only on the phone that recorded it.

Activity is [built](../places-implementation.md#activity). Ismar asked for no useless or double screens, so requests moved into Friends (frame 17), the interrupted notice gave way to the banner (frame 08), and the extra "Back to map" and "Back to search" links went.

He then approved the 28 [Guild frames](../../design/places/guild/README.md), where a guild has a hall in the colors of its emblem. Members and Guild territory become their own pages instead of opening inside the tab. Guild rules do not change. Guild is [built](../places-implementation.md#guild).

He also approved the 40 [Frontier frames](../../design/places/frontier/README.md), where Frontier is a mountain: the top three stand on the summit and each league is a ledge. The title is plain, Standings and Leagues stay two tabs with a switch, there is no tab bar, and buttons are gold. Scoring, leagues, seasons and privacy do not change.

He then approved the 27 [Shop frames](../../design/places/shop/README.md), where the Shop is a market stall with an old trader. Trying on, buying and wearing happen on that one screen. "Wear it now" replaces "Save appearance" there and on earned gear, while Customize keeps it. The stall links to Collection, Coin history and Goals. Prices, coins and what is for sale do not change. With this, every place is designed.

Before implementation: the line "Only you can see these honors" goes from the app, and the server has to send honors to other players. HIGHLIGHTS still plans three chosen honors, private by default, and PETS has no name. Both contracts got their reviewed change with Profile (0051). Row R2 stays open for the best tier and chosen highlights.

### 25 December 2026 · Players to add without a search

Ismar wanted players to show up on the Friends tab without knowing a username. After three rounds of [mockups](../../design/places/players/README.md): "Yes that is great, you can build it like this".

- **Whole characters.** "if we could figure out a way to show and add friends in that way that their characters are shown and you can click on them and check their profiles too it would be cool".
- **Everyone, with a maximum.** "yes all players can be listed but lets put a max of how many are shown so the player doesn't scroll for ages". Ten in the row, six on the page, the own guild first and then the newest. This amends D25 point 1, which had no suggestions.
- **One place to add.** "it makes no sense because we already have a separate button up on the right to add people". Players to add stand on the tab only while someone has no friends. The Find players page is gone, and its search is on the Friends page.
- **Who stays out.** Anyone with an open or declined request, so a decline is still never told. Blocks in either direction and accounts that are not players too.
- **Update reminder.** Build 8 got a sheet that points to TestFlight. "dont add the discord invite button yet".

[Change 0068](../specifications/changes/0068-players-to-add.json) has the contract. It is [built](../places-implementation.md#activity), with [pictures](../evidence/players-to-add/README.md). Ismar asked for the merge to `dev` the same day.

### 25 December 2026 · Goals controls in wood, and the last pages of the older design

Ismar asked whether all main screens share one theme, and got drawings of what did not. He chose two of the three groups: "I first want to change the 1. because it is the easiest, and 3. [...] we will leave 2. for later".

- **Goals.** The round buttons and the switch are the notice board's wood, and the cave's dark blue on Trials. They were the only navy ones left over a scene.
- **Unicorn.** Before level 5 it stands in its meadow as a dark outline with a lock.
- **More equipment** lies in the chest of Collection.
- **Activity sharing.** The example zone hangs in the friends' sky. A new line says "This is all others see of your route."
- **Scoreboard settings** have white headings like the other settings.
- **XP** you earned is gold in All adventures, as everywhere else.
- **Later.** The five Frontier pages that still show the old mountain: your standing from the Map, a season starts, Season, Season change and Your contribution.

Only the look changes: no rule, reward, setting or server contract. It is [built](../places-implementation.md#shared-by-every-place), with [screenshots](../evidence/theme-leftovers/README.md).

### 25 December 2026 · This week apart from today on the notice board

Ismar: "now there is no difference between weekly and daily goals". After three rounds he approved [the board](../../design/places/goals/week/README.md): "i approve".

- **Side by side.** Today's three notes hang on the left. The week is a framed view on the right, with a tent for every day out and fog over the rest.
- **Torn when collected.** "make it so that when its collected the notices are kinda like teared". A note tears only after the server confirms, and the top half stays on its pin.
- **Nothing moves.** A finished note turns gold where it hangs instead of moving to the top.
- **Different goals.** "we should add some different ones too", and on the proposal: "i like the states, and goals". Nine daily and four weekly goals take turns. The rewards per kind and the most you can earn stay as D23 set them. The [list](../../design/places/goals/week/README.md#other-goals) has the targets.
- **The sound stays.** Three paper rips were turned down: "i dont like the sounds to be honest". Stamp and coins keep playing.

It is [built](../places-implementation.md#goals), with [screenshots](../evidence/goals-week/README.md) and no phone check yet. The turns start on the first Monday after the migration.

### 25 December 2026 · Frontier becomes a stone giant

Ismar turned down four looks for Frontier and chose [the giant](../../design/places/frontier/giant/README.md): "i like the idea with the statue". On the hands: "the statues head is kinda like a gold platform, the left hand for the second place is kinda silver and the right is for the third place color, everything else i like". On the last round: "This is great, yes the new characters can go in together with it".

- **Four places at the bottom.** "the Navigatoins for maribor, slovenia, leagues and guilds to be different and on the bottom, so it fits the users natural flow". Four stones replace both switches.
- **Leagues** show you and the player just ahead, or just behind if you lead.
- **Moving up a league.** "the statue shakes and crumbles and then it breaks into a new shell, which is the new league one".
- **Always moving.** "Make it so the giants hands are always moving slightly up and down and his head too maybe side to side".
- **The info sheet** replaces Season history and Rules and rewards. "i would also remove the season history because we don't have any season history right now, or maybe display it in a different way, the rules and rewards too."
- **Open: coins for the podium.** Coins go to the first three in walk, run and cycle and to the first three guilds, not to the first three of a municipality or of Slovenia. Ismar: "For the top three we will decide separately". Nothing about coins changes until then.

[Change 0063](../specifications/changes/0063-stone-giant.json) has the contract. Ismar approved the release the same day: "Giant and step one now, step two later".

### 25 December 2026 · A new face, a taller body and separate clothes

Ismar on the [character drawings](../../design/places/characters/README.md): "I really like what you did. we can add new face and taller body". On the questions that were open: "deep teal is perfect 2. yes 3. we sell in the shop for fewer coins. The build order works for me".

- **Face and body.** Everywhere a character is drawn large, they get the new face and the taller body. The Map's marker stays as it is. "make the characters smile please": everyone smiles. [Change 0062](../specifications/changes/0062-new-face-and-taller-body.json), [pictures](../evidence/new-characters/README.md).
- **Duster coat.** Deep teal instead of brown, because it blended in with the skin. This also holds for players who already own it.
- **Separate pieces.** Shirts, pants and shoes become separate. Who owns an outfit gets all its pieces.
- **New pants and shoes** are sold in the Shop for fewer coins than a jacket: sneakers 80, jeans 90, rain boots 100 and snow boots 120 ("yes" to these prices on 25 December).
- **Choosing an expression.** Ismar: "or that you can choose also the face of the characters if its smiling or angry or what". [Twelve faces](../../design/places/characters/twelve-faces.png) and [the screens](../../design/places/characters/choose-a-face.png) are drawn. After three rounds: "this is a lot better, for the last change make the glasses less ugly and thick". Eyes keep their white, nothing on the cheeks touches the mouth, and glasses are thin gold wire. All twelve stay, Happy too ("no i want to keep it"). Decided: faces are free, and the choice is built in step 2 with the separate pieces, because it needs a saved option.
- **Prices and start.** "yes" to the four prices also started the second part. It is built and waits for the release: [change 0064](../specifications/changes/0064-separate-pieces-and-faces.json), [pictures](../evidence/separate-pieces/README.md).
- **Order.** First the face, the body and the coat. Then the separate pieces with the new Customize screens. Another player up close comes last.
- **Release.** "Giant and step one now, step two later". The face, the body and the coat go live together with [the stone giant](#25-december-2026--frontier-becomes-a-stone-giant). The separate pieces follow in their own update.

### 25 December 2026 · The feminine body

Ismar: "on the customization nothing much changes when you click on feminine for the character, create mockups what could change". The [mockups](../../design/places/characters/feminine/README.md) had three versions.

- **Version B:** a new face, narrower shoulders, slimmer arms and a waist. "I like the new face in body just change how the eyebrows are positined becuase now by default the character looks sad". The new brows lie level.
- **Long hair.** "yes": Feminine also gives long hair while the player still wears the starting hair. Hair they chose stays.
- **Body page.** It shows the whole character and a picture of each body.
- **Glasses.** "please also change the glasses, make them black or something, because they look horrible". They are black with pale lenses on every skin, also on the Map. This replaces the thin gold wire.
- **Build and release to beta.** "I like it more, the news browsand body page are okay, and i like what you did in customize, build it, then pr and merge to dev".

[Change 0066](../specifications/changes/0066-feminine-body.json) has the contract, with [pictures](../evidence/feminine-body/README.md).

### 24 December 2026 · Onboarding as one road

Ismar: "Yeah i like the direction, and the two explanation pages can go at the end and become one, and i agree the Continue as Walker". This approves [frames 01 to 06](../../design/places/onboarding/README.md) of the road into the world.

- **One closing screen.** Lift the fog and Make your mark share the last stop. "Skip" goes.
- **"Use Walker for now" goes.** "Continue as Walker" does the same.
- **Also asked:** the season start in the style of the other places ([frames 41 and 42](../../design/places/frontier/README.md)) and a direct link to the Shop on the Profile ([frame 28](../../design/places/profile/README.md)).

Later the same day he approved the rest: "yes i approve everything".

- **Every onboarding frame** (07 to 22). "Choose municipality" replaces "Continue" while none is chosen, a country without standings has only "Continue", and a missing connection gets its own screen with "Try again".
- **The season start** (frontier frames 41 and 42).
- **Shop beside Customize** on the Profile (frame 28). The Shop rows in Customize and Collection go.
- **Old onboarding pictures** stay in the repository for the designs, [marked as no longer used](../../design/assets/onboarding/README.md).

He then approved the release of all three. **The Map restyle is not approved**, so the Map stays as it is.

**The shelf.** Ismar wants players to pick what they show off on their shelf: "crests, emblems, and league badges from previous season, and achivements". He approved [frames 29 to 34](../../design/places/profile/README.md#pick-what-is-on-your-shelf) the same day and decided that a season's badge is "the highest league reached". The rules are in [change 0056](../specifications/changes/0056-pick-your-shelf.json). A past league badge or an achievement is public only while its owner has it on the shelf.

### 24 December 2026 · The unicorn for every beta player, Scoreboard, invitations

Contract: [change 0057](../specifications/changes/0057-beta-unicorn-invites-scoreboard.json).

- **Unicorn.** Ismar: "every current beta user gets the unicorn instantly when joining the game, and the others who don't have it, get it". It is a gift at any level, for as long as an operator leaves the gift on. The end of the beta takes nothing back, and new players then earn it at level 5 again.
- **Scoreboard** replaces the word Standings on every screen. Leagues keep their name.
- **Invitations.** Friends who are in a guild are no longer on the page for inviting friends.
- **Continue with Apple and with Google** are the same size. Apple draws its own label at 43% of the button's height, so the height is 44 pt, which Apple recommends, and Google's label follows at 19 pt.
- **Released.** Ismar: "You can release the finished changes once the tests pass." The server update `202701050001` is on the hosted server since the same day. The app part is in the iOS beta (PR #103, update group `f954bed8-3b4f-461b-8902-1b1b5c5dba4d`), and the gift was then switched on: 8 players received the unicorn, 4 already had one.

### 24 December 2026 · Switching boards and new fonts

Ismar: "I pick A for frontier, and for the fonts the first one, change every text."

- **Switch.** [Scoreboard and Leagues](../../design/places/frontier/switch/README.md) stand right above the tab bar and also change by swiping sideways. Local or National and Individual or Guild stay on top.
- **Fonts.** [Signika and Jersey 20](../../design/places/fonts/README.md) replace Inter and Pixelify Sans everywhere, also in the logo, on the map and in the tab bar. Only Google's button keeps Roboto. Messages and pickers drawn by the phone itself keep the phone's font.
- **Release.** Ismar looked at [the pictures](../evidence/frontier-switch-and-fonts/README.md) of both and approved the release the same day. It is in the iOS beta (PR #104, update group `27b8debf-7586-4777-9f30-d03bc5415ee8`). Phone checks are open.

### 24 December 2026 · Default municipality in Location, Play stays put, members open

Ismar: "i want you to add to settings that you can change the default municipilty you want to compete in" and "Fix the jumping play button too". [Pictures](../evidence/default-municipality/README.md), [change 0060](../specifications/changes/0061-default-municipality-and-play.json).

- **Location** shows the country and the municipality you compete in. Only the municipality can be changed for now. The same rows stay in the Scoreboard settings, and browsing other boards in Frontier stays as it is.
- **Play** stands in the middle of the Map and never moves. The pencil stands to its left and Try again to its right.
- **Guild members.** "also change that you can click on a profile of a player in the guild": a tap on a member opens their profile. A blocked member has none.
- **Your clothes in the guild.** "change it also so your character displayed in the guild changes clothes the same time you change your clothes": the hall and the member list show the look you saved last. The others wear what they saved last each time you open the guild.

### 24 December 2026 · Adding guild members as friends

Ismar: "In the guild screen where the members are add a plus button so you can add people that are in the guild but you are not friends with them". The plus on [Members](../evidence/guild-add-friend/README.md) sends a normal friend request, which the other player still has to accept. Every member can use it ([change 0059](../specifications/changes/0059-befriend-guild-members.json)). Ismar approved the merge and the release the same day.

### 26 December 2026 · Certain captures and your own color

Ismar walked around an area and only knew after finishing what was captured: "we need to fix that and make a way that players are certain they have made a capture, and also add that you can customize which color your captures are". On [frames 36 to 43](../../design/places/map/README.md): "i agree with all your choices". [Change 0071](../specifications/changes/0071-certain-captures-and-colors.json), [built](../places-implementation.md#map).

- **You know at once.** The ground fills in your color the moment the loop closes, a flag is planted, your character says how many cells it brought, and the phone buzzes and rings. A flag at the top counts the cells of the whole adventure.
- **Pending ground is filled.** It looks like ground you own. That it counts only after finishing is said in words.
- **It stays.** Walking on can no longer undo a captured loop ([D22 amendment 4](README.md#d22-amendment-4-captured-ground-stays-captured-26-december-2026)).
- **Six colors, all free:** green, turquoise, gold, pink, purple and white. Everyone sees your ground in your color. Two players can have the same one, and the name tag tells them apart. Whoever has not chosen stays green for themselves and red for others.
- **The guild's map.** Ismar: "it should show colors of all the captured areas of the members of the guild even if you haven't discovered some parts". The hall's wall and Guild territory show it as a picture. It does not say where a place is, and the Map itself still shows only what you explored.
- **Whose ground you can take** did not change. A friend's ground can be taken like any other player's. A guildmate's is protected (D27 point 11).

### 26 December 2026 · The wardrobe in rows

Ismar wanted clothes in rows, to see what he doesn't have yet and how to get it, and buttons with personality. After [seven rounds of mockups](../../design/places/wardrobe/README.md): "i like that, implement now the changes". [Change 0072](../specifications/changes/0072-wardrobe-in-rows.json), [built](../places-implementation.md#wardrobe).

- **Customize** has three groups: You, Clothes and Camp. Things stand in rows of four, first yours, then what you don't have. The gold tick saves and the arrow takes changes back.
- **Buy it there** or open the Shop with it on you. Without enough coins it only says how many are missing. Prices and rules are the Shop's.
- **To earn:** what to do, how far you are, and a symbol that opens the place.
- **Season pieces are a secret** until you have them: a shadow, a question mark and a slight hint. The Founder's Crown is never shown to others (D24).
- **Up to six of your clothes** hang in the tent.
- **The Profile** has one low panel at the top, four colored boxes and your numbers on paper.
- **Collection** is what you earned: achievements and honors. Statistics stays as it is.
- **No generic buttons**, here or on any new screen ([rule](../../design/places/README.md#shared-by-every-place)).

Still open, with what the app does now: achievements stand in Statistics and in Collection; the season's page in Frontier still shows the season's pieces; pieces of older seasons are not shown in Customize.

### 25 December 2026 · Continuing an interrupted adventure

Ismar: "when an adventure gets interrupted the screen just says to discard the adventure, that is not good, it should also have an option to continue it". It replaces "No Continue in M2" (D17 item 4). [Frames 32 to 35](../../design/places/map/README.md), [change 0069](../specifications/changes/0069-continue-interrupted-adventure.json), [built](../places-implementation.md#map).

- **Three choices, only symbols.** Play goes on, the tick saves, a red pixel trash can throws away. Your character asks "Really throw it away?" first.
- **The same adventure goes on.** Distance, active time and new places stay. The time away and the way covered in it are not counted. The one exception is the short signal loss CAPTURE already joins.
- **Three hours.** Play is offered until three hours after the last recorded reading. After that only the tick and the trash can are left. The limit is provisional.
- **Saving ends at the last reading**, also when recording stopped while the app stayed open.

### 25 December 2026 · Music and sounds picked

Ismar listened on the sound board on 24 and 25 December and picked a track or sound for every place and moment ([picks](../../design/sound-and-motion/PICKS.md)). He then asked for the spec: [AUDIO](../specifications/audio.md), [change 0065](../specifications/changes/0065-audio.json). **The rules are approved and the build has started.**

Decided by Ismar:

- **Six tracks.** Map, campfire, market stall, peak, guild hall and tent each have their own.
- **Closing a loop** gets a sound during a walk: "Yes we could add a sound to closing a loop."
- **The trader** may mumble, but "I don't want it to be too loud". He is good at "Very quiet".
- **Dropping a league** has its own sound, "just a soft step down".
- **Kept from the suggestions:** no music while an adventure is paused, the player's own music or podcast keeps playing and ours waits, and the silent switch silences Wayborn. This closes the open questions of 21 December.

Then he answered the six open points and approved the rules:

1. **Repeating.** "it doesnt rest for a minute but maybe 15 or 10 seconds then it slowly starts again". A track plays twice, rests for 15 seconds and slowly comes back.
2. **Adventures.** Music stays off in every place, the Shop too. Short sounds there still play.
3. **The player's own music.** Short sounds still play over it.
4. **One sound at a time.** If a goal, coins and a level-up arrive together, only the level-up is heard. "i think that is okay"
5. **Guild leagues** use the same two sounds as a player's own.
6. **Settings** gets a Music and a Sounds switch, both on at first, on their own Sound page. He approved the [frames](../../design/sound-and-motion/README.md#sound-in-settings--approved) the same day.

Later that day he added the new Frontier and onboarding:

- **Onboarding.** "i like the night turns into morning for the onboarding". Crickets at the gate, more birds with every stop, and the Map track on the last screen. This replaces silence at sign-in.
- **The stone giant** has sounds from real stone. The first try was made of noise: "i think we could do better". He picked the rough boulder: only stone when the giant wakes up, stone and two happy hops when you pass somebody, and breaking stone that runs into the league sound when you move up.
- **Music in Frontier.** Up and Right stays. After every sound there it should "slowly then fade in".
- **Gaining a place on a board** uses a part of the same stone. How long the music waits and fades are trial values.

Then he asked: "will there also be sound in the customization? and opnening screens there? and changing clothes and characters". The tent got its own sounds on the board: a zipper when it opens, real cloth for clothes, snips for hair, a dab for colors, and one each for the body, the view and the unicorn. Only real doors, the stall's shutter and the tent, open with a sound.

**The go to build, 25 December 2026:** "i like it and would like to start implementing the sounds". This also accepts the two sounds for gaining a place. The recording and battery test now has to pass before the release instead of before the build.

### 24 December 2026 · Streaks become a climb to the moon

Ismar's idea: "by day 30 you are up on space or on the moon and you get a cool reward". He approved [the climb](../../design/places/streaks/climb/README.md) and that it replaces the cairn, before anything was built.

- **One day is one step up**, from the valley to the moon on day 30. The jump looks different at every height.
- **Day 30** gives the space suit and the moon backdrop, with the 100 coins.
- **A freeze** holds a missed day, with its own animation for each height.
- **Without a freeze** "you just fall back to the last coins you reached", not to the start. Coins that were paid are not paid again.
- **Several missed days in a row** drop you one coin stop each, for example 17, 14, 10. Ismar: "I agree with the proposed solution".
- **Later:** Ismar wants the design saved now and the climb built later.

Freezes, coins and the end of the day stay as in the entry below. STREAK gets its reviewed change before anything is built.

### 24 December 2026 · Streaks: a freeze, coins and four hills

Ismar: "i agree with all four". This answers the open points of [Hanan's cairn](../../design/places/streaks/README.md). The new mockups still need his approval, and STREAK gets its reviewed change before anything is built.

- **A freeze can save a missed day.** It is the wedge in the design. Every day that counts has a 10% chance of giving one. A player holds two at most, they are used automatically, and they are never sold. This replaces "no freezes" in STREAK.
- **Coins.** 5, 10, 15, 25, 30, 40, 50 and 100 for days 1, 3, 5, 7, 10, 14, 21 and 30 in a row, 275 in all, starting again after day 30. Starting over after a missed day never pays the same early days again. The special items for days 30, 60, 100, 180 and 365 get their own design later.
- **A day ends at midnight UTC**, 1:00 in winter and 2:00 in summer in Slovenia, like the daily goals. The screen shows the local time.
- **Four hills**, a new one every seven stones, then they repeat. Two of them are new.

### 24 December 2026 · Clothes, hair and no hat

Ismar approved [Hanan's set](../../design/places/avatar-options/README.md) and [eight animated pieces](../../design/places/clothes/README.md) with their prices: "I agree with everything you said." and "I really like them and the prices are good". The rules are in [change 0060](../specifications/changes/0060-clothes-and-fireflies.json).

- **Free for everyone.** All 21 hairstyles, "No hat", the headscarf and the Trail skirt.
- **In the Shop.** Twelve pieces from 100 to 600 coins. Four of them move.
- **From goals.** The first loop gives the Spark runner, 50 adventures the Wind cape, 5,000 places the Map poncho, and 30 collected daily goals the Firefly lantern. Whoever has the achievement already receives the piece with the update.
- **Firefly keeper** is the new achievement for the 30 daily goals. Every collected goal catches one firefly. Of three lanterns Ismar chose "the first one just make the character cuter that hangs on the lamp post".
- **Battery.** The player's clothes move on the map only while nothing is recorded, like the unicorn.

It is [built](../places-implementation.md#clothes) and, with Ismar's yes, in the iOS beta since the same day (PR #109, update group `c2dd9a47-ec9a-47f6-9daf-c13ea7d3f42b`). The server update `202701060001` went out first. Phone checks are open.

### 24 December 2026 · A red high-top for walking goals

Ismar chose D, the red high-top, from [four shoes](../../design/places/goals/shoe/options.png). It replaces the brown boot on the notice board, on the goal notes, in the completed goals and in the achievements ([in the app](../evidence/places-goals/shoe.png)). The small brown boot trophy on the Profile shelf first stayed as it was approved. Later that day Ismar asked for it too: "the old design of the shoe is still shown on achievements, change it to a better shoe". The achievements cabinet, its shadow before it is earned and the Profile shelf now show the high-top ([picture](../evidence/default-municipality/achievements.png)). It is in the iOS beta since the same day (PR #107, update group `f0d0b106-103c-4222-aabc-49946f66d81d`).

### 24 December 2026 · The Map in symbols, and cells everywhere

Ismar chose the first of three open styles: "I like A the most, the goals should stay as they are in A." He then approved [the whole set](../../design/places/map/README.md): "You can build it like this, change it to cells everywhere, its okay for the unicorn to say 3 cells captured."

- **No panels on the Map.** Every button is a pixel symbol without a word, and the player's character says what is going on. Screen readers still hear the words.
- **Goals during an adventure.** The notice board stays on the Map while you record or pause, and says when the adventure counts.
- **Campfire.** It stays the place where an adventure is sent. It now shows the start, the end, the active and paused time, and the average pace or speed.
- **Cells.** Ground is a number of cells on every screen, never m² or ha ([change 0058](../specifications/changes/0058-cells-and-times.json)).

This replaces "the Map restyle is not approved" from the same day. It is [built](../places-implementation.md#map) and, with Ismar's yes, in the iOS beta since the same day (PR #106, update group `c45cb81e-1c11-489a-9c8e-4ede78988f7e`).

### 24 December 2026 · Frontier in the tab bar

Ismar wants Frontier in the tab bar, because it is "the sole center of the game for people to compete on the leaderboard and be on top". He chose [option 1](../../design/places/navigation/README.md): "I agree with the first option, that goals go on the Map screen and everything else you changed with the guilds."

- **Tabs.** Map, Activity, Frontier, Guild, Profile. Five is the most Android allows, and iPhone would hide a sixth behind More.
- **Goals** opens from a button on the idle Map, under the level. A gold number counts rewards ready to collect.
- **Guild hall.** The guild's place in its league replaces the Go to Frontier button. The guild street loses its Frontier button, too.
- **Frontier** has a tab bar and no back button. This replaces "there is no tab bar" from the day before.

This replaces the older rules to keep Frontier under Guild and Goals as a tab ([change 0053](../specifications/changes/0053-frontier-tab.json)). It is [built](../places-implementation.md#tabs). The mountain scenes of Frontier come next.

### 24 December 2026 · No minimum number of players

Ismar: "change it so you don't need to wait for 5 qualifying players to be seen on the scoreboard or to see others on the scoreboard, you just need to capture 10 cells to be seen on the scoreboard, but you can already see everyone else who is qualified and on the scoreboard".

- **On the board.** Ten cells in a municipality, in the country or in one activity put you on that board, even alone.
- **Seeing it.** Everyone sees everyone who is on it, before they have ten cells themselves.
- **Unchanged.** The visibility switches in Settings, blocks, reviewer accounts, order, points and leagues. Released results are not rewritten.
- **Privacy effect.** A single player on a small municipality's board shows that they walked there. The switch in Settings still hides them.

This replaces the five-publisher minimum of S3 ([change 0054](../specifications/changes/0054-no-minimum-players.json)).

### 23 December 2026 · Open profiles

Ismar asked that titles and frames, every activity, the league and a player's progress are automatically seen by everyone. Contract: [change 0052](../specifications/changes/0052-open-profiles.json). It replaces the Friends default and the "no public audience" of D25 (points 3 and 12), and the Only me default of LEAGUES-12.

- **What everyone sees.** Everyone means any signed-in player who can open the profile. They see the level, the year they joined, the current league, the shelf, the chosen title and frame, and shared adventures. The frame stands only around the small round portraits in lists, never at the camp (Ismar, the same day). The title was under the name at the camp, and Ismar removed it the same day until it has a new position. The server still sends it. A block hides all of it in both directions.
- **Adventures.** Everyone is the default for new adventures. Friends and Private stay, for all new adventures or for one.
- **What does not change by itself.** Adventures confirmed before the update keep their audience (Ismar confirmed this). A Friends, Private or Only me that a player chose stays. Players who joined before automatic sharing were set to Private by a migration and never chose, so their next adventures follow the new default.
- **Still private.** Routes, places, exact times, exact XP, statistics, achievements, coins and unchosen honors. A stranger gets the day an adventure was shared, not the hour, because hours would show when someone is usually out. The guild on a profile stays visible to friends and fellow members only (D26).
- **No feed of strangers.** The feed on Activity still holds friends only.
- **Unicorn.** It moves at rest, from pixels of its approved stills ([poses](../../design/pets/README.md#at-rest)).

Ismar tells the players. The privacy text and the store's privacy answers have to name the new default too.
