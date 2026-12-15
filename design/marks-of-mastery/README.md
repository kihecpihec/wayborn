# Wayborn · Marks of Mastery

**M10 · Approved gameplay direction · 15 December 2026**

[Phased implementation plan](../../docs/m10-marks-of-mastery.md) · [Single owner decision list](../../docs/m10-marks-of-mastery.md#owner-decisions)

[Open the interactive gallery](gallery.html) · [Decision register](../../docs/decisions/README.md) · [Current feature contracts](../../docs/specifications/FEATURES.md)

Wayborn is a multiplayer exploration RPG. **Explore to grow, master a way of playing, change the map, and wear the proof.** A familiar walk can be a personal triumph even if it gives no discovery XP or new land. A rival should be able to recognize that achievement without seeing where it happened.

This document replaces the competing recommendations in Progression v2, Living Atlas and the first Marks of Mastery study **for M10 planning**. The decision register records direction only. Existing contracts, implementation status and seasonal authority are unchanged. Commerce is outside M10. The earlier studies remain historical references. Exact proposed values below give reviewers a single testable design.

| Status | Meaning |
| --- | --- |
| **Current** | Retain accepted rules including their existing trial status. Approval of a rule is separate from deployment and device evidence. |
| **Direction** | Marks of Mastery is the approved direction. Earned Coins and future earnable and purchasable Gems are preferred. Exact terms remain pending. |
| **Core** | Recommended gameplay additions, including exact candidate thresholds. Need a decision before implementation. |
| **Future** | Optional commercial release after gameplay, fairness and operational gates. No Gems in beta. |
| **Hold** | Explicitly outside the initial scope. No hidden dependencies on these ideas. |

**Product boundary.** M10 is separate from M9 launch readiness. The roadmap governs sequencing, consent gates and pending decisions. The schedules below are proposals unless already covered by an accepted contract. D23 and the current WALLET and COSMETIC contracts still assume earned currency and no real money. D27 adds competition Coins. New Coin grants need an economy amendment. A later Gem system needs its own explicit approval. Prices below are examples for modeling, never live offers.

## 1 · One adventure, several reasons to care

| Moment | Required experience |
| --- | --- |
| Before | Open Map with Start immediately available. Offer one optional pinned goal and at most one relevant opportunity from authorized history. Never require selecting a quest. |
| Moving | Record normally. Preserve active controls across tabs and existing capture feedback. No in-motion shop, challenges requiring phone interaction, timed roadside prompts, opponent pursuit or instructions to cross fog. |
| Finish | Persist first. Separate estimates from confirmed rewards. Show one useful observation and a private Before / After comparison, then XP, Coins, captured ground and applicable mastery. No full-screen interruption during another adventure. |
| Between adventures | Inspect a milestone, compare territory, try on an item, plan a trial or review a released result. One pinned objective can be changed without loss. No streak, energy, decay, negative return screen or permanent deficit. |
| Return | Resume the chosen objective or dismiss it. Never recalculate from the current specialization or erase progress after a break. |

Retain the five native tabs. Map owns opportunities and territory. Activity owns immutable adventure history. Guild owns competitions and long-term honors. Goals owns daily and weekly goals, paths and trials. Profile owns levels, showcase, wardrobe and private balances. Use existing native sheets, segmented controls, readable Nunito text, Pixelify Sans display moments, integer pixel art, the shared token palette, Reduce Motion and confirmation-only reward haptics. No new main destination or creative journal system.

### Current movement, XP and capture

- One lifetime level, no reset. Level n begins at **50 × n × (n − 1) XP**. Level 1 starts at zero. The next step costs 100 × n. Use the highest threshold reached. Only confirmed XP fills the bar. Keep each reward source, amount and rules version.
- First physical discovery of an H3 resolution-11 cell pays 10 XP once per account across all modes, with no daily discovery cap. Cell IDs remain strings. A capture reveal alone gives no physical discovery XP. Discovery and reveals remain permanent.
- Apply current mode validation, capture eligibility, geometry and continuity under D05/D18/D20/D22 and amendments. Username eligibility is fixed at start. Real gaps never bridge distance or discovery. A permitted capture-only continuity exception cannot create a movement link. Neither panning, developer coordinates, a permission grant nor stationary readings grant progress.
- Territory transfers obey current ownership ordering and same-guild protection. Self-owned land pays zero. Per player and transferred cell, maintain the rolling 24-hour payment restriction. D27 pays 10 XP for a first-ever payment or 5 if paid in a previous season including beta, then 5, 2 and zero for further eligible payments that season. No total seasonal XP cap. Losing ground never removes XP.
- Walk, Run and Cycle use the immutable recorded mode. The player’s chosen specialization is changeable and separate from guild role. Progress, rewards and score never depend on spending, clothing, title, guild seniority or current preference.

## 2 · Lifetime levels and the wardrobe

**Core recommendation.** Keep the modest scaled schedule from Progression v2. The later flat-five study saves 330 Coins over 495,000 XP, but leaves little recognition as levels slow. Cap ordinary payouts at ten. Do not introduce paid levels, prestige resets or another XP ladder.

| Level reached | Coins paid at that level | Authority |
| --- | ---: | --- |
| 1 | 0 | Existing Gold cap, Trail jacket and Daypack |
| 2–4 | 5 | New level grant |
| 5 | 15 | Existing achievement only |
| 6–9 | 5 | New level grant |
| 10 | 50 | Existing achievement only |
| 11–24 | 5 | New level grant |
| 25–49 | 8 | New level grant |
| 50 onward | 10 | New level grant without limit |

| Level | Cumulative XP | Exclusive additional reward | Cumulative new level Coins |
| ---: | ---: | --- | ---: |
| 5 | 1,000 | Field satchel | 15 |
| 10 | 4,500 | Ranger coat, existing | 35 |
| 15 | 10,500 | Ridgeline hat | 60 |
| 20 | 19,000 | Ridgeline jacket | 85 |
| 25 | 30,000 | Ridgeline pack | 113 |
| 30 | 43,500 | Surveyor visor | 153 |
| 40 | 78,000 | Surveyor vest | 233 |
| 50 | 122,500 | Surveyor frame pack | 315 |
| 60 | 177,000 | Nightfall hood | 415 |
| 75 | 277,500 | Nightfall cloak | 565 |
| 90 | 400,500 | Nightfall pack | 715 |
| 100 | 495,000 | Atlas mantle with constellation entrance | 815 |
| 125 | 775,000 | Expedition 125 patch | 1,065 |
| 150 | 1,117,500 | Expedition 150 patch | 1,315 |
| Every 25 after 100 | Same curve | Numbered showcase patch | 815 + 10 × (level − 100) |

The last column excludes the 65 existing level-achievement Coins. Level 100 has 880 including those two grants. A previously paid level 100 veteran with no new grants receives 815 and eleven new items, never another Ranger coat. Patches use a showcase position rather than a pack slot. Preview future thresholds and display exact XP remaining to both next level and next equipment independently of a pinned goal.

Automatically settle every crossed level from confirmed adventures or goal XP. Show a compact receipt for ordinary levels and one optional celebration for a milestone. A jump across several levels produces one summary. Dismissal, replay and equipping never change payment. Preview is unsaved until the player explicitly equips owned equipment.

### Current goals and achievements

Windows use UTC, shown locally from server time. A confirmed adventure belongs to the window of its finish. Goal receipt and claim must each precede window end plus 24 hours. Previous-window recovery remains available during grace. Late history does not reopen payouts. Keep manual claims. An automatic payout policy is held for separate review.

| Goal | Condition | XP | Coins |
| --- | --- | ---: | ---: |
| Daily distance | Floor of walking metres + 0.75 × running metres + 0.3 × cycling metres, after summing, at least 3,000 | 40 | 10 |
| Daily places | New physical cells + floor(total revisited cells / 5) at least 20 | 60 | 18 |
| Daily loop | At least one eligible confirmed capture result | 80 | 10 |
| Weekly activity | Five distinct confirmed activity days in the Monday UTC week | 180 | 40 |

One payout per shared goal per window. Maximum 38 Coins and 180 XP per day plus 40 Coins and 180 XP per week, or 306 Coins and 1,440 XP in a perfect week. This is the goal budget only.

| Existing permanent achievement | Requirement and one-time Coins | Equipment |
| --- | --- | --- |
| First steps / Regular / Veteran | 1 / 10 / 50 confirmed adventures → 10 / 30 / 100 | — |
| Trailblazer / Cartographer | 1,000 / 5,000 discoveries → 40 / 100 | Ranger hat at 1,000 |
| Level 5 / Level 10 | 15 / 50 | Ranger coat at 10 |
| First loop | One capture → 20 | — |
| Ten / Hundred kilometres | 10 / 100 km → 15 / 80 | Bedroll at 100 |
| First run / First ride | First confirmed activity in each mode → 10 each | — |

Keep all 12 identities and their 480 Coins including levels 5 and 10. The extra 320-Coin Evergreen expansion and earlier 730-Coin proposal are retired. Mastery covers that role without another checklist.

## 3 · Mastery, trials and personal opportunities

**Core.** Parallel paths progress on distinct qualifying UTC finish dates. Count at most once per path per date. A single day can advance all three. No selection, purchase, consecutive days or goal claim required. Use all ultimately confirmed eligible evidence for these permanent paths, including late syncs. Never reopen timed rewards or competitions. Missing evidence is unknown, never invented from the current map.

| Path | One qualifying day | Emblem | Signature item and default effect | Alternate style |
| --- | --- | --- | --- | --- |
| Loopkeeper | At least one valid confirmed enclosure with capture status captured. Zero transfers, self-held or protected ground qualify. | Ring | Meridian mantle · gold compass orbit | Solstice · copper orbit |
| Pathfinder | Reach the daily places threshold with new and/or revisited cells | Star | Northlight pack · blue constellation | Aurora · violet stars |
| Wayfarer | Reach the shared distance threshold in any mix of recorded modes | Wind | Windrunner hood · turquoise ribbons | Jetstream · amber ribbons |

| Qualifying days on one path | Exact grant |
| ---: | --- |
| 1 | Path emblem |
| 5 | Path name as selectable title |
| 20 | Permanent animated Signature item |
| 50 | Optional alternate colors for that same item |
| 100 | Optional matching entrance flourish, visible at rest on the character stage |
| 200 | Veteran + path name title |
| 365 | Path profile frame I |
| Every additional 365 | Next numbered frame tier, II at 730, III at 1,095 and so on |

The original look and all earlier options stay selectable. No additional Coins, Gems, slots, stats or competitive points. A player qualifying three days a week reaches the Signature in roughly seven weeks and the first frame in roughly 122 weeks. Those are examples, not deadlines. The first 20 days deliver the whole item. Later years deepen its identity without requiring a new wardrobe every quarter.

**Compass Trials** use distinct, verifiable feats. A crest is an optional showcase highlight, not another balance. Each is awarded once. No race, entry fee, assigned public location, attempt counter or manual claim.

| Trial | Rule and reward | Scope |
| --- | --- | --- |
| Triple compass | Within one confirmed adventure reach its mode’s 3 / 4 / 10 km threshold, 20 places of exploration credit and one valid enclosure. Award the Triple compass crest. | First release |
| Two horizons | One continuous accepted movement segment physically overlaps distinct cells from two older, disjoint personal footprints. One common origin, a capture-only reveal or separated segments cannot qualify. Award a private connection observation. | Optional private suggestion only. No public crest until historical proof and retention are approved |
| Twin circuit | In one confirmed adventure complete two valid enclosures with disjoint nonempty interior cell sets. A repeated loop, duplicate result or unproven count cannot pass. Proposed Twin circuit crest. | Hold for evaluator evidence and physical playtesting |
| Counterpart | Complete a mutually accepted three-result friendly series, regardless of winner. Private series record only. | Part of rivalry history, no separate economy |

**Worked example.** A 3.2 km walk with 100 revisited places and one valid loop around already held ground can earn Triple compass and advance all three paths even at zero discovery and capture XP. The player can separately claim the three daily goals under their own window rules. Splitting the route into two adventures can still qualify the day but cannot award Triple compass.

Keep one lightweight Living Atlas suggestion. A player may revisit known ground, compare a former capture or consider a connection between personal trips. Never identify home, infer passability or expose habitual places. The [current result](../../supabase/migrations/202612170001_competitions.sql) has counts and capture outcomes, not proof of historical intersections. Fall back to a general return idea. Do not extend raw-track retention for this feature.

## 4 · Territory, inspection and friendly rivalries

**Core.** Tap revealed occupied ground or a tag to open a medium sheet. Then / Now compares only the player’s original authorized captured area with present holdings in that footprint. Preserve camera, attribution and active recording. A former 24-cell capture can show 8 held and 24 still revealed. A season boundary is a reset, never portrayed as a rival takeover. No invitation to pursue a rival.

1. Revalidate the selected revealed cell, viewer, current season and ownership revision server-side. A label, cached avatar or old display name cannot authorize an inspection. A change requires a fresh tap. No hidden-area outlines, percentages, raw routes, exact locations, presence markers, account IDs or opponent timestamps.
2. Open the authorized profile and tap head, outfit or pack. Show the common source and rule, official edition and availability, plus the viewer’s own progress where applicable. A person wearing an item reveals its general requirement. Warn about this before equipping. Never infer a precise level from it. Studio origin looks identical whether Gems were earned or bought.
3. Preview on the viewer’s character without equipping. Allow a private wishlist or pinning a reachable goal. No sale prompt on the map, after a loss, in a rival result or in a notification. Keep report and block actions.

| Viewer | Authorized information |
| --- | --- |
| Fog / unoccupied | No owner request, label, comparison revealing hidden ground or hit target |
| Either-way block or unavailable identity | Anonymous occupied ground where authorized. No name, face, insignia, profile, explanation of cause or linked history |
| Unconnected or pending request | Existing public name and current appearance, ordinary item definitions |
| Explicitly published showcase | Also level, selected title or frame and zero to three verified highlights. Off by default for all accounts. Empty positions invisible |
| Same guild only | Existing authorized guild identity. No automatic friend fields |
| Accepted friend | Existing friend-level fields and selected highlights. Each activity, image and series requires its own current access |
| Offline, stale, revoked or switched account | Keep permitted map context. Hide remote identity and social detail, clear affected caches, ignore late replies, show retry or generic unavailable state |

The [territory projection](../../supabase/migrations/202612170001_competitions.sql) already clips ground, but the owner dictionary does not enforce the same blocked identity behavior as [player profiles](../../supabase/migrations/202612160001_guilds.sql). Resolve that gap across map, guild overlays, owner labels, nested views and accessibility text before enabling inspection. The opt-in is a new permission, never inherited from global board or activity visibility. Private activity, wallet, inventory, funding history and personal map observations never enter showcases.

**Founder’s Crown.** Preserve only the immutable Ismar and Hanan account entitlements. Visible when worn. Other viewers get no Crown detail, unlock prompt, missing slot, price, preview or catalog record. No role, beta, grant, replica or purchasable equivalent. Existing body, skin, hair, eyes, facial hair and details remain free on both bases.

### Parties and Group Adventures · Proposed after the core

[Party design and research](../../docs/m10-group-adventures.md) · [Interactive study](parties.html) · [Decisions 18–25](../../docs/m10-marks-of-mastery.md#owner-decisions)

Start with one friend. Each person verifies their own movement. A shared goal, a mutually approved portrait and an exclusive pack can give the pair a reason to return. Equal splitting is approved in principle. Decision 20 recommends dividing independently eligible empty and rival cells after protecting the locked party and applying guild and claim-time checks per player. Sole claims remain individual. Capture XP follows actual eligible transfers. Party acquisitions would be unranked. The preserved gallery models the earlier empty-only variant. Existing solo rules stay unchanged by default. Social days are separate from mastery and never trigger gifts or Gem credits.

### Friendly series

Two accepted friends explicitly agree to one recorded mode before the first eligible round starts. One open series per pair. Compare the next three common **released official** rounds in which both players qualify on that mode board with ten or more eligible cells each. No retroactive selection, extra scoring, local opponent matching or automatically renewed rematches.

- Compare published points, higher wins one, equal draws. Most wins after three compared rounds wins, equal totals draw. This private comparison does not change board tiebreakers. Two wins do not truncate the third meeting. For example, 216 versus 208 cells yields 204 versus 202 points.
- Weeks off, one-sided qualification, cancellation or pre-release exclusion skip the result without naming a reason. No missed-week loss. Post-release flags follow D27. The series can span official seasons. New rounds compare only after normal review. No live opponent data, in-progress chase notifications or additional rewards.
- Either player may decline or leave without penalty. No repeat invitation while pending. Withdrawal, unfriend or block terminates sharing and removes access to the private series including cached copies. Separate official results retain their existing audiences. A new series needs both people again.

## 5 · Guild legacy and official competitions

**Current.** Preserve D26 membership, one guild at a time, roles, 30-member cap, approval and departure rules. Keep specialization separate from permissions. Guild contributions based on current owned area, released round points and the proposed legacy record are distinct. Guild ground stays clipped to the viewer’s revelations. No paid guild features.

### Long-term guild legacy · Core proposal

One permanent **mark** per qualifying released official round, never spendable. Two distinct eligible members from the guild’s locked roster must each satisfy at least one route below. More members, more land and higher rank never multiply the mark.

- Score at least ten qualifying member cells for that guild under the existing round rules.
- Alternatively, contribute a qualifying mastery day within the round. This lets quiet areas progress. Require explicit permission before that round for this new use. Only count work finished in that round and accepted before its close. A combined effort uses only those eligible events. No late retroactive guild contributions. Consent can be withdrawn before release. Never expose a member’s private path, location, daily count or opt-out.

Exclude cancelled rounds, pre-release disqualifications and late joiners. Two people may qualify by different routes. The alternative never confers a competitive cell, podium eligibility, Coins, title or season item. A released mark is historical and never removed for inactivity, roster changes or losing land. No public list of absent contributors. Small groups can still infer participation, so consent and aggregation need privacy review. If that cannot be met, ship only the existing scored-member route until resolved.

| Total marks | Permanent guild presentation |
| ---: | --- |
| 1 | Guild chronicle opens with first qualifying round |
| 4 / 8 / 16 | Bronze / silver / gold trim for the guild emblem |
| 32 | Animated guild standard on the guild detail screen |
| 52 | Legacy crest I |
| Every further 52 | Next numbered crest, II at 104 and III at 156 |

Only the guild owns these display options. They confer no roster capacity, permissions, player power, map visibility or rank. Keep the existing public emblem footprint. Detailed history stays members-only. Leaving removes use of live guild identity, never personal season equipment. Marks do not transfer on disbandment, re-creation or switching. Reconcile available released official results by guild and round. Never backfill private mastery use without prior authorization. No beta marks. One qualifying round a week gives a first crest after 52 such rounds.

**Strategy without a new scoring system.** A practice board holds 13 scores above 210, then Mira at 200, another member at 30 and Luna at 20. Forty new eligible cells for Mira add 10 points. For Luna they raise 20 to 60 and displace 30, adding 30. Repeated cells already counted for that player and guild add zero. Use synthetic practice or authorized released data only. This replaces guild murals, extra guild currencies and compulsory multi-mode formations.

### Current D27 settlement

- UTC Monday weekly rounds, half-open windows and server receipt at commit. Roster locks at start. A competing guild needs two members. Later joiners can score individually and join guild scoring next round. No late offline points. Score each eligible cell once per player and once per guild per round. First claim mode chooses the board. Protected same-guild land cannot transfer.
- Points are min(n, 200) + floor(max(n − 200, 0) / 4). Count the best 15 member scores. Individual Walk, Run and Cycle boards require ten cells. Visibility is self, friends, guild mates and opted-in global players subject to blocks. Guild standings are public. Ties use points, then ground held at freeze, then earlier last claim. Exact ties share rank.
- Freeze for 24-hour review. Pre-release disqualification removes and reranks. After release flag only, no clawback. Guild first / second / third pays 100 / 60 / 40 Coins to qualifying rostered members, including outside the best 15. Otherwise qualifying participation pays 15. Add only the best single individual podium reward of 60 / 40 / 25. Official guild places need two scoring guilds. Maximum 160 per player per round.
- Official season standings sum released eligible guild points, excluding cancelled and disqualified results. At least two scoring guilds are needed for podium and title. Equal totals share rank. Award a cap for ten eligible personal cells in each of two released rounds, solo eligible. The pennant requires two ten-cell rounds for the same top-three guild. The laurel and 300 Coins once require that service for a champion guild. Cap and laurel share the head slot, pennant uses pack. Settle once after final review, even if the last scheduled round was cancelled. No qualifying rounds means no awards.
- Preserve the open beta preseason, existing flagged round Coins, lifetime progress and current ground. No official trophies, champion bonus, legacy marks, series, Gems or payments. Season 1 starts only through explicit scheduling for a Monday UTC at least 24 hours ahead. Eight weekly rounds by default, subsequent official seasons created ahead under D27. Archive and clear ownership atomically once at the boundary. Permanent discovery, reveals, XP, wallet, inventory, achievements, history, mastery and guild honors remain. Pre-boundary activity cannot take new-season ground. Invalidate outdated territory caches under D27.

The COMPETITION wording concerning guild service for the cap conflicts with the specific D27 rule and current settlement. Keep solo eligibility and reconcile that text during future specification review.

### Official collections · Existing eligibility, proposed art

Use the official number for permanent item identities such as s2_cap, s2_pennant and s2_laurel. Each season needs visibly different silhouettes at map scale. Protect issued gear and approved Season 1 assets. These are art studies.

| Edition | Participation cap | Guild podium pennant | Champion laurel |
| --- | --- | --- | --- |
| 1 · Summit | Alpine felt and pin | Peak flag | Gold leaves |
| 2 · Tidelands | Folded sailor brim | Forked wave | Curved kelp |
| 3 · Emberwood | Acorn hood | Tapered oak leaf | Copper oak spray |
| 4 · Polar Night | Earflaps | Aurora ribbons | Frost branches |

Every later season needs its own motif, silhouette and item-specific animation or still. Keep historical items earned only, permanently usable and never reissued through purchases or recolors. Archive closed editions without a lifetime completion penalty. Do not copy the S1 catalog and generic shapes into later releases. Budget one three-piece set per eight weeks, about 19–20 official pieces a year. Prepare two sets ahead. Check both bases, map, portraits, old clients and catalog availability before automatic scheduling. A delayed image must never delay an earned right, duplicate a payment or substitute a different trophy. Cut elective shop artwork first.

## 6 · Coins, animated cosmetics and the future Gem economy

### Core · Coins are earned only

**Yes to buying equipment with Coins. No to selling Coins for cash, converting Gems to Coins or converting Coins to Gems.** Selling Coins would attach a price to competition payouts and reduce the distinction between long-term play and premium style. Selling both currencies also makes price comparison harder. Keep one closed, account-bound Coin wallet, one future Gem wallet, no Studio picks, tokens, trading, subscriptions, rentals, loot boxes, passes, cash-out or paid shortcuts.

Keep existing inventory, ownership and all eight prices. Straw hat 90, Star beanie 120, Goggle cap 150, Rain slicker 160, Rust poncho 220, Map tube pack 260, Star coat 300, Lantern pack 480. Total 1,780 Coins. Starter items, level, achievement, mastery, founder, guild and season honors are never sold.

**Proposed recurring shop gift.** Credit 40 Coins automatically for each ten distinct qualifying days after the gift program activates. A qualifying day is any UTC day earning one or more mastery-day credits. At most one day across all three paths, even if progress is later reconciled in batches. The gift is a guaranteed amount, no ad, daily attendance, shop visit, purchase or claim. Show cumulative progress and the ledger entry. Unspent Coins never expire. Do not also introduce the proposed 60-Coin welcome grant, extra achievement currency or weekly login bonus. At 28 goal Coins per ordinary distance-and-places day the 90-Coin item already takes four days before one-time grants. The proposed gift and new level payouts require D23 review.

### What the player sees

Separate **source**, **art tier** and **collection**. A tier is a craft promise, never drop odds or competitive power. Free and paid pieces use the same visual quality limits.

| Tier | Visual scope | Standard shop · Coins | Future Studio · Gems | Example cash equivalent |
| --- | --- | ---: | ---: | ---: |
| Classic | Existing static equipment | Retain 90–480 | — | — |
| Rare | Distinct modeled silhouette | Storm cap · 240 | Foxfire hood · 300 | €3 |
| Epic | Custom idle or material animation | Storm jacket · 480 | Wisp lantern · 600 | €6 |
| Signature | Bespoke entrance, motion and light with a strong still | Stormglass pack · 1,080 | Twilight wings · 900 | €9 |
| Set total | Three independently available pieces | 1,800 | 1,800 | €18 |

Equal totals do not establish an exchange rate. Within one collection the full look must label its individual pieces and total. Never require the whole outfit. Never resell an owned piece. No forced bundle, false sale, personalized price or deadline. Studio is a collection source, not a third currency. The full catalog is permanent. Featured displays change without removing stock. Show owned, preview, locked, closed season, unavailable and pending distinctly. Preview on the player, compare saved look, test motion and inspect static map scale. Wishlist is private and silent. Players can hide commercial offers without losing earned previews.

**Parity rule.** Demonstrate at least one free Signature item before commerce. For every new Studio Signature, provide at least one new Signature earned without Gems at comparable art quality. Mastery remains an additional free path. The default 20-day effects, rare trophies, exact seasonal motifs and numbered honors cannot be purchased. Personal appearance, free controls and slots never become paid features. At most one lead entrance at a time. No automatic sound, flashing, animated territory, effects during active recording, enlarged hit areas, obstruction of attribution, or paid visibility. Full effects live on the character stage. Use legible stills on the map, small chips, low power and Reduce Motion. Preserve face, silhouette and anchor.

**Assortment.** Test Stormglass and Twilight first. If demand and production capacity justify growth, add coin sets Orchard, Courier and Alpine Weather, plus Studio set Clockwork. Four three-piece Coin sets plus two Studio sets and the existing eight items yield 26 shop pieces. This is a staged capacity target, not a minimum launch requirement. Official art and earned equipment take priority.

### Future · One earnable and purchasable Gem balance

**Preferred modeling rate is 10 Gems per distinct qualifying day**, once across all paths. No extra Gems for long distances, more modes, higher rank, paid gear or invitations. Auto-credit, no cap beyond one qualifying credit per UTC day. No decay, reset, forced redemption or timed promotion. Real-money purchases and free Gems unlock identical permanent Studio equipment. Use the same free balance for every single piece. A non-qualifying short outing still advances ordinary progress where eligible. Never instruct the player to continue to earn currency.

| Alternative | Days for 300 / 600 / 900 Gems | 156 qualifying days per year | Assessment |
| --- | --- | ---: | --- |
| 5 per day | 60 / 120 / 180 | 780 Gems | More than a year for one Signature at three days per week |
| **10 per day** | **30 / 60 / 90** | **1,560 Gems** | A top-tier choice in 30 weeks at three days per week, 18 at five |
| 15 per day | 20 / 40 / 60 | 2,340 Gems | Stronger free access, faster exhaustion of a small catalog |

**Future funding example.** At 100 Gems per illustrative euro, after 42 qualifying days someone has 420 Gems and four 40-Coin gifts if both programs began together. The lantern needs 180 more Gems, equivalent to 18 qualifying days or an exact €1.80 top-up. The wings need 480 more, or 48 days / €4.80. Those are alternatives using the same balance. A player buying the hood would have 120 Gems remaining. Show total Gem price, full localized money equivalent, balance applied, real money due and remainder before confirmation. No compulsory leftover, multi-step conversion or volume bonus. If exact fair regional top-ups are infeasible, defer purchasable Gems in that storefront. No automatic fallback to cash-only exclusives.

Coin and Gem programs have independent effective dates. Start each at a published UTC midnight for all eligible accounts. Grant from that date forward only, using confirmed qualifying dates even after delayed sync. Retroactive lifetime level, mastery and achievement credit does not mint years of hypothetical shop gifts or Gems. The gift may be considered after separate approval. Neither new program launches with this specification. No Gems accrue in beta. No existing balance is reduced.

### Eight-week balance model

Illustrations assume all eligible goals claimed and both future programs active from day one with zero prior gift progress. Exclude lifetime achievements and level grants. Maximum-ranked assumes eight qualifying rounds and one eligible official championship. Only actual cash top-ups are cash receipts.

| Activity pattern | Existing recurring Coins | Gift Coins | Combined Coins | Earned Gems |
| --- | ---: | ---: | ---: | ---: |
| 3 days/week, distance and places | 672 | 80 | 752 | 240 |
| 5 days/week, same plus weekly goal | 1,440 | 160 | 1,600 | 400 |
| All goals | 2,448 | 200 | 2,648 | 560 |
| All goals plus ordinary participation each round | 2,568 | 200 | 2,768 | 560 |
| All goals, first guild and best board every round, champion | 4,028 | 200 | 4,228 | 560 |

At five qualifying days per week with distance, places and the weekly goal, the 1,080-Coin pack is affordable within six weeks. Nine full weeks yield 1,780 Coins including four gifts. The 1,800-Coin set is affordable on the first such day of week ten. A 20-day mastery Signature takes four weeks at that pace. A 900-Gem piece takes 18 weeks. Therefore free access to impressive equipment does not depend on Gem patience. A well-funded veteran will still carry surplus Coins. Monitor balances relative to desired unowned stock, use after 30 and 90 days and time to first desired look. Do not invalidate banked Coins or force purchases to consume them.

### Commercial feasibility and safeguards

- Illustrative monthly model in the gallery. At 50,000 active accounts, 2% paying, €9 average monthly gross per payer and 65% retained after hypothetical deductions, €9,000 gross yields €5,850 retained. A €5,000 incremental collection budget leaves €850 before general costs. It takes 855 payers at that spend to cover only that budget. At 1% paying the result is −€2,075. These are scenarios, not forecasts or platform fee claims.
- Stress-test supply. Six three-piece Studio collections would add 10,800 Gems of new stock per year. A returning buyer owning all previous items, qualifying 260 days and spending all 2,600 earned Gems on those releases has at most 8,200 Gems (€82 in the example) of fresh stock left to fund with cash. Even buying everything new cannot sustain €9 per month for this player. At €82 and 65% retained, at least 1,126 such buyers would be needed to cover €60,000 annual content cost. Actual preferences, previous balances and refunds could lower the available spend. Model back catalog and new accounts separately. Do not count unspent Gems as repeat demand.
- A six-cycle year with three official, three Coin and three Studio pieces per cycle would require 54 pieces before mastery or level art. This is a stress case. Budget production, pairing QA, performance, support, localization, moderation and platform work. If the business case fails, reduce elective cadence or defer commerce. Do not create scarcity or sell power.
- Before a commercial release, obtain jurisdiction and platform review of native billing, family controls and minors, local prices and taxes, withdrawal/refund rights, receipts, spending controls, account deletion and recovery. Recheck [Apple’s guidelines](https://developer.apple.com/app-store/review/guidelines/), [Google Play payments policy](https://support.google.com/googleplay/android-developer/answer/9858738?hl=en) and [EU CPC virtual currency principles](https://commission.europa.eu/document/download/8af13e88-6540-436c-b137-9853e7fe866a_en?filename=Key+principles+on+in-game+virtual+currencies.pdf). No commercial approval or legal conclusion is implied.
- Design rationale comes from [Supercell’s Bling review](https://supercell.com/brawlstars/en/blog/news/changes-to-bling-shop-and-cosmetics/), [Fortnite’s cosmetic tier changes](https://www.fortnite.com/news/new-and-upcoming-fortnite-shop-and-locker-changes?lang=en-US) and [research on player motivations](https://doi.org/10.1002/cb.2490). None supplies a Wayborn conversion rate. Test preference and understanding before committing to pricing.

## 7 · Settlement, recovery and acceptance

All amounts are nonnegative whole units. Server derives account identity, rules version, confirmed events, XP, prices, eligibility, ownership and wallet changes. Clients never declare eligibility or a payable amount. Record immutable grant identity separately from rules version and UI acknowledgment. Future definitions may append entitlements, never reset existing identities by changing version.

| Award | Stable identity within its own reason |
| --- | --- |
| Discovery / capture / goal / existing achievement / competition | Preserve all existing identities, ledger reasons and settlement boundaries |
| Level Coins | Account + lifetime level, excluding 1, 5 and 10 |
| Cosmetic, title, frame, crest or patch | Account + permanent entitlement ID, including path and threshold where applicable |
| Mastery | Account + path + UTC date for credit, account + path + milestone for unlock |
| Recurring shop gift | Account + program + completed ten-day block ordinal |
| Earned Gems | Account + Gem program + qualifying UTC date |
| Guild legacy / series | Guild + official round, series + official round respectively. A rereleased result must never advance twice |
| Shop / future purchased Gems | Existing purchase replay identity and unique inventory. Future provider + verified transaction identity for settlement, with reversal linked to original |

Reconcile from trusted history in restartable batches, with a dry run of liability by account cohort. Synchronize level and achievement evaluation with expedition finalization, goal claims and wallet changes. Commit dependent grants, inventory, ledger and balance atomically. Persistent projections for later evaluation must be replayable after crashes. Match the same identities on backfill and live settlement. Never treat a banner as settlement. Use a single summary for missed rewards. Mark uncertain dates accurately. No requalification if trustworthy earlier evidence exists. No extra storage of raw tracks.

Distinguish funding origin privately for future paid and earned Gems. Present one spendable balance. Proposed redemption order is earned first, with explicit breakdown before confirmation. Never double-debit across competing requests or devices. Pending or failed verification cannot raise balance. Restore, refund and duplicate callback policy must preserve independent earned rights. Never use XP, earned Coins, map or competition locks to resolve financial disputes. Future refunds after spend require explicit policy review before release.

Use per-account caches and queues. Offline saves cannot increase spendable balances. Missing progress shows loading, unavailable or retry, never fabricated zero. Stale inventory, price changes, ownership revision, insufficient funds, already owned and revoked access have distinct recoverable states. Never silently purchase on reconnect. No logging of coordinates, credentials or sensitive financial data.

### Acceptance examples for a later implementation

- Given 18,360 confirmed XP, when 760 XP confirms, then level 20 has 120 / 2,000 XP, five new Coins and one jacket. Replays produce nothing. Pending XP cannot move the confirmed bar.
- Given level 4, when a single sync reaches 11, then the five ordinary levels plus both existing achievements give 90 Coins, a satchel and one coat. A paid level 100 veteran receives only missing grants up to the 815 new level Coins.
- Given all paths at 19, when the 3.2 km, 100-revisit loop confirms, then the account can reach all three 20-day rewards, one Triple compass crest and only one qualifying program date. Two partial outings may reach daily goals without the crest. A late confirmation never reopens a lapsed goal.
- Given program day 9, when day 10 arrives from two devices, then one 40-Coin block and one 10-Gem date credit post if active. A beta date never earns Gems. A late day cannot shift the block identity and generate a duplicate.
- Given 7 guild marks, when two eligible rostered members qualify in a released official round, then the guild reaches silver once. One member, cancellation or beta leaves it at 7. A mastery-only participant never receives D27 cell credit.
- Given a 1–1 series, when one member skips, then it stays 1–1. A later shared released 204–202 result settles 2–1. A block during profile inspection closes the item view and removes subsequent access. Under fog no hit target exists.
- Given a solo player with two qualifying rounds, when an official season settles twice, then one cap is issued. A one-guild season has no champion or podium. Beta issues only flagged round Coins. A later season retains all earlier earned items and never reuses their art identity.
- Given identical confirmed tracks, when accounts differ only in level, guild honors, appearance or spending, then validated movement, discovery, transfer eligibility, XP and scoring are identical under the same world and roster state. An unentitled account cannot access a Crown offer, even through a stale link.

## 8 · Development order and remaining decisions

The [M10 roadmap](../../docs/m10-marks-of-mastery.md#delivery-plan) sets the development order. The first release prioritizes level rewards, mastery, territory inspection and social recognition. Duo Parties complete the priority sequence before advanced rivalries or shop work. Further scope is frozen. The [owner decision list](../../docs/m10-marks-of-mastery.md#owner-decisions) is the sole pending register. Gems and commerce are future studies outside M10.

**Superseded or excluded.** Direct cash item pricing as the default, Studio picks, selling standard Coins, welcome grant, extra achievement ladders, creative journals, illustrated panoramas, premium passes, automatic goal settlement, public rivalry rankings and forced attendance are outside this plan. No paid XP, boosts, defenses, territory protection, enlarged avatars, seasonal eligibility, authority, random purchases or competitive advantage.

### Review guide

Open [gallery.html](gallery.html) offline. Use the selector above the phone on narrow screens. Try mastery at 19, 20, 50 and 100 days. Simulate level 20. Compare the three trial outcomes. Switch Then / Now, inspect Luna and change access while an item is open. Try a skipped rivalry, released and cancelled guild rounds, all four seasonal studies and beta. Compare free and Studio animations, move the 42-day wallet example to 90 and adjust the cash sensitivity assumptions.

The gallery is a self-contained HTML design study with independent synthetic states. No API, GPS, storage, billing, invitations or production routes. The revenue lab is a review tool only. It demonstrates selected decisions, not complete native navigation, all equipment combinations, actual permissions, persistent settlement, final art or device performance. It reuses approved sprite-grid data, map, icons and fonts plus concept artwork from the preceding studies. Canonical frames, app code, migrations and frozen specifications are untouched. For future implementation follow [design guidance](../DESIGN_GUIDELINES.md), [specification workflow](../../docs/specifications/README.md) and [device and service evidence requirements](../../docs/testing/README.md).
