# M10.1 · Progression & Mastery implementation handoff

**Design freeze · 15 December 2026 · Ismar**
Base `origin/dev` at `56645b5`. Planning authority is the M10 register on `t3/m10-marks-of-mastery-plan` at `aef2a20`, rows 01–06 and the companion design tables in sections 2–3. This branch carries the design package independently of that planning branch.

**Approved.** Preserve the M10.1 screens and artwork. Backdrops are one global appearance category, with Sunward Vale free for new and existing accounts. Other scenes come from levels and mastery. Implement every designed effect with an immediate static alternative for Reduce Motion. No production changes, entitlement writes, rollout or release are authorized here. M9 device verification remains separate.

## Files to use

| Deliverable | Authority and usage |
| --- | --- |
| [Mastery.fig](Mastery.fig) · [index](screens.json) · [walkthrough](README.md) | 56 UI states and eight art boards. L levels, M paths, T objectives, R receipts, C collection, S recovery, D details, A artwork. |
| [Backdrops.fig](../backdrops/Backdrops.fig) · [index](../backdrops/screens.json) · [integration notes](../backdrops/README.md) | 31 frames including B01–08, V01–08 and 15 existing app surfaces. B07 now uses the locked mastery treatment for Honeywind Hill. This supersedes its earlier shop suggestion. |
| [Landscapes.fig](../backdrops/Landscapes.fig) · [pixel source](../backdrops/landscapes.mjs) | Six editable layered scene masters. The screen files contain independent embedded crops. Re-export affected crops if the masters change. |
| [Character source](atelier.py) · [layer data and digests](art/layers.json) · [scene catalog](../backdrops/art/catalog.json) | Use layer definitions, icons, honors, sprite strips and transparent shadows. Compose with the actual saved character. The worn, face and map examples are visual references for alignment and visibility. |
| [Playback manifest](motion.json) · [stage placements](../backdrops/placements.json) | Strip paths relative to this directory. Coordinates and timing below. New appearance IDs require a reviewed server mapping. |
| [Motion review](review.html#9) · [picker and cross-screen review](../backdrops/review.html) | Local browser references. The picker uses synthetic ownership. The 30 comparison images show six scenes across five hosts. Use the FIG files for native layouts and 2× PNG exports for comparison. |

The two screen indexes map stable frame names to 390 × 844 pt frames and 780 × 1688 PNGs. For overlapping references, the current Mastery frame owns the M10.1 flow and the Backdrops frame owns scene placement. Preserve existing behavior beyond those changes. The original [Pencil document](../wayborn.pen), [OpenPencil import](Wayborn-reference.fig) and [previous Mastery pass](Mastery-before-backdrops.fig) are provenance, not additional screens to ship. Keep the existing five tabs, page 03 components, tokens, fonts, avatar slots and Founder restrictions.

## Owner decisions still open

The following values are recommendations for the owner. Do not seed them from mockups. Record the owner response, reviewer, date and effective rules version before implementing dependent rewards. The register describes recommended dispositions. Visual approval alone does not amend D23.

### Exact backdrop proposal

| Appearance ID | Scene | Permanent requirement | Status |
| --- | --- | --- | --- |
| `sunward` | Sunward Vale | Free on account creation and available to every existing player. Use as the starter when no saved choice exists. | Approved |
| `beacon` | Beacon Bay | Reach lifetime level 10, at least 4,500 confirmed XP. | Proposed |
| `frost` | Frostveil | Reach lifetime level 50, at least 122,500 confirmed XP. | Proposed |
| `bloom` | Petal Crossing | 20 distinct qualifying Pathfinder days. | Proposed |
| `harvest` | Honeywind Hill | 20 distinct qualifying Wayfarer days. | Proposed |
| `hollow` | Prism Hollow | 20 distinct qualifying Loopkeeper days. | Proposed |

These reuse two existing gear milestones and each path’s first Signature milestone. No new counter, streak, claim, price, required equipment or extra currency. Add each missing permanent entitlement once on authoritative settlement or same-environment historical reconciliation. Keep earlier gear, the existing Ranger coat, Coins and saved appearance. Combine simultaneous unlocks into one skippable receipt. Distinguish gear and backdrop counts. R05 and D04 still show 11 new level equipment pieces. A qualifying veteran can also receive two level backdrops and any proven mastery backdrops. Never silently equip them.

### M10 register and behavior

| Decision | Recommended approval for the implementation contract |
| --- | --- |
| 01 · Level Coins | Keep lifetime XP threshold 50 × n × (n − 1). Level 1 pays zero. Pay 5 Coins at 2–24 except 5 and 10, 8 at 25–49 and 10 at 50 onward. At 5 and 10 only the existing 15 and 50 achievement Coins settle automatically. Preserve manual daily and weekly claims. Amend D23. |
| 02 · Equipment | Use the exact schedule below, show next level and next equipment independently of pins, one dismissible receipt per batch. |
| 03 · Existing players | Reconcile only missing rights from provable levels, UTC dates and feats within each environment. Include eligible beta history there. No cross-environment carryover or reconstruction of unknown dates. |
| 04 · Qualifying days | At most one credit on each path per UTC finish date. Paths run in parallel. Late confirmations count toward permanent progress without reopening expired goals. |
| 05 · Honors | Per path at 1/5/20/50/100/200 days award emblem, title, Signature with idle, alternate palette, optional entrance and Veteran title. At each multiple of 365 days unlock the next numbered frame. Retain every earlier choice. |
| 06 · Objectives | One replaceable private pin. Triple compass grants one permanent crest for all three thresholds in one confirmed adventure. No Twin circuit or historical matching. |
| Completed pin | Keep it marked complete until the owner removes or replaces it. Do not advance it automatically. |
| Overlapping entrances | For an explicit replay or preview, lead with that item. Otherwise play the most recently explicitly equipped or enabled eligible entrance. Resolve a tie in outfit, head, pack order. Keep all saved choices. No additional slot or stacked entrances. |
| Social appearance | Include only the equipped backdrop ID wherever an authorized viewer already receives a full character showcase. Keep inventory, source, unlock date and progress private. No expansion of audience or public honors. Until approved, show the starter on remote authorized stages. Suppress the whole identity where access is denied. |

**Level equipment** follows 5 Field satchel, 10 existing Ranger coat, 15 Ridgeline hat, 20 Ridgeline jacket, 25 Ridgeline pack, 30 Surveyor visor, 40 Surveyor vest, 50 Surveyor frame pack, 60 Nightfall hood, 75 Nightfall cloak, 90 Nightfall pack and 100 Atlas mantle. At 125 and every further 25 levels use the Expedition patch with a separate level string. Reuse the [Ranger coat](../assets/cosmetics/outfit-ranger-coat.png). Keep titles, frames, patches and backdrops separate from equipment slots.

**Path evidence** uses confirmed UTC finish dates. Pathfinder requires new places plus floor of total revisits divided by five ≥ 20. Wayfarer requires floor of the sum of walking metres + 0.75 × running metres + 0.30 × cycling metres ≥ 3,000. Loopkeeper requires a valid captured enclosure even with zero transfers, including held or protected ground. For Triple compass apply the place and enclosure rules to one adventure with its immutable 3 km Walk, 4 km Run or 10 km Cycle threshold. Never infer activity from the map, current specialization or appearance.

## Runtime integration contract for the next implementation

Use one account-scoped saved backdrop ID and one local preview override in the shared character showcase. Preserve the same saved scene through equipment, body, palette and title changes. A validated appearance save must include the backdrop atomically with the other appearance fields. Legacy clients omitting the field must preserve the saved choice. Validate entitlement on the server. Separate permanent grant identity from rules version, receipt acknowledgment and replay. No new raw tracks, exact locations or purchase history are needed.

| Host in `prototype/map/src` | Integration and verification |
| --- | --- |
| `ui/Profile.tsx` · `profile/ProfileScreen.tsx` | Replace the hero stage only. D01 and PRF-01 position the feet left of the stats. Keep the map tile on map terrain. |
| `economy/AvatarStage.tsx` · `CustomizeScreen.tsx` · `ItemSheet.tsx` | Reuse the wardrobe and detail variants. Preserve the bare-head preview, saved look comparison and static mini. Customize owns the Backdrops segment. Collection and shop try-on use the same stage. Keep the shop grid and awning. |
| `economy/GoalsScreen.tsx` · `CollectedScreen.tsx` · `AdventureResult.tsx` | Use compact and reward crops for Goals, progress, mastery, path, trial and receipt surfaces. Use the saved scene behind preview gear. Avoid a foot shadow for floating objects. No celebration during recording or before settlement. |
| `competition/Frontier.tsx` · `competition/pieces.tsx` | Reuse the personal stage for gear and individual reward reveals. Keep group podium and event scenery. |
| `entry/EntryScaffold.tsx` · `EntryArt.tsx` | Use Sunward Vale before a confirmed preference is available. Replace the old stage and duplicate rings together. No account lookup for anonymous entry. |
| `social/FriendsScreens.tsx` | Render only the authorized subject. Recheck on revocation, block or account change. Never apply the viewer’s scene to somebody else. |

[Placements](../backdrops/placements.json) give stage-local point bounds, foot anchor, shadow flag and example scene for each use in document order. The scene field is a fixture. Align the 160 × 100 scene at grid coordinate (80,87) to the indicated feet and apply one identical transform to terrain, ambient strip and shadow. Follow the crop calculation in landscapes.mjs. Use nearest-neighbor sampling and whole device pixels. Keep foreground type and action chips unobscured. Apply the 21 × 26 wearer grid and [face and map anchors](art/layers.json) independently. Draw sky and terrain, ambient, contact shadow, gear effects, wearer and native controls in order.

## Motion acceptance contract

All supplied animations are required for normal motion. The two HTML previews exercise the reusable strips independently. Do not substitute generic particles, reverse frames, smooth pixels or infer timing from an export. Use left-to-right horizontal frames, no interpolation, elapsed time and the first frame at time zero. Frame index is floor of elapsed milliseconds divided by frame duration, modulo frame count for loops. Stop one-shots at their duration. Never queue unseen cycles when a surface becomes visible again.

| Sequence | Asset and timing | Static behavior |
| --- | --- | --- |
| Level milestone or unlock | L02, R03 and D06. Reveal the approved reward composition over 160 ms in four 40 ms steps. Use the existing [burst](../assets/goals/burst.png) only where drawn. Keep amounts and dismissal accessible immediately. Follow with the eligible lead entrance. | Show the final composition immediately. |
| Signature entrance | Meridian compass orbit, Northlight constellation or Windrunner ribbons, including Solstice, Aurora and Jetstream respectively. Eight 41 × 34 cells, 100 ms each, one 800 ms pass when unlocked and enabled. A preview may demonstrate locked motion without saving. | Draw the current equipped palette and silhouette with no moving overlay. |
| Signature idle | Eight 41 × 34 cells, 200 ms each, continuous 1,600 ms loop. Available from day 20. Start after the lead entrance, or immediately without one. Apply only the selected variant per item. | Use the composed wearer. Preserve palette and entrance choices. |
| Atlas mantle | One 800 ms constellation entrance at level 100, then hold the wearer. No Atlas idle strip. | Show the mantle immediately. |
| Backdrop ambient | Transparent 12-frame strips. Per-frame and cycle times in milliseconds are Sunward 440/5,280, Beacon 520/6,240, Frostveil 520/6,240, Petal 470/5,640, Honeywind 500/6,000 and Prism 450/5,400. Pause for the lead entrance. | Use scene PNG plus shadow where applicable. |
| Existing seasonal showcase | Preserve the current 420 ms rise from +24 pt and opacity 0 to resting position and opacity 1. Existing glints start at 350 ms plus 48 ms per index. Retain existing coordinates and native transition behavior. | Show the fully visible resting pose. |

The [machine-readable manifest](motion.json) resolves all 19 strips. Place the full wearer at (10,4) inside an effect cell. The `-worn.png` images demonstrate static looks. `-still.png` shows an effect keyframe for art review. Never replace a personalized avatar with a flattened example. Honor Reduce Motion on first render and immediately if changed during playback. Stop timers on hidden surfaces. Use stills for low power, active recording, lists, face chips, map and small previews. Preserve native navigation, no audio or flashing, one confirmation haptic per newly confirmed batch and none on preview, historical review, skip or replay.

## Acceptance and release boundary

Use the [walkthrough](README.md#walkthrough-and-acceptance-examples) and [picker checks](../backdrops/README.md#interaction-checks-for-implementation) as independent implementation fixtures. Add real behavior adapters and reviewed contract changes before product work. These are additional checks for the proposed rules.

- Given 4,499 or 122,499 confirmed XP, when only an estimate crosses the boundary, the backdrop remains locked. At 4,500 or 122,500 confirmed XP the corresponding scene unlocks once. No additional Coin entry, equipment replacement or automatic equip.
- Given all paths at 19, when the confirmed 3.2 km, 100-revisit self-held loop qualifies, all three Signature items and three proposed scenes arrive together with the first eligible crest. Replaying, late confirmation or a second device cannot duplicate grants. Two partial walks may qualify the days without the crest.
- Given an owned scene, when a preview changes, other screens retain the saved value. On confirmation all authorized personal stages update. On failure retain the draft and previous saved state. Do not submit on reconnect. A missing asset falls back locally without erasing ownership. On logout discard the draft and ignore late responses.
- Given normal motion, inspect the first and last cells and loop seam of every strip, both palettes, both bases, stacked equipment and a single lead entrance. Given Reduce Motion toggled mid-entrance, immediately stop at the composed still. Confirm no change to receipt, balance, ownership or appearance settings.
- Verify 390 × 844 pt side-by-side captures, large type, VoiceOver/TalkBack, actual low power and foreground recording on devices. Recheck offline recovery, two-device races, entitlement validation, historical backfill and block/revocation on the backend. These tests remain outstanding. A design export does not establish runtime behavior.

The design package changes no app dependencies, migrations, production code, frozen specifications or live data. The next step is owner disposition of the proposals above, followed by reviewed contracts and evidence before implementation.
