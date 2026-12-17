# Wayborn · Approved UX implementation handoff

**Approved by Ismar on 16 December 2026 for the app after M10.1, before M10.2.** Implement the approved designs faithfully. No additional design or simplification pass is authorized. This package makes no runtime, backend, migration, activation or release change.

[OpenPencil](Simplicity.fig) · [Review all screens](review.html) · [Screen requirements](SCREENS.md) · [Removed and relocated copy](COPY.md) · [Audit](README.md) · [Screen index](screens.json) · [Artwork inventory](artwork.json)

## Which source governs

1. **Start from integrated dev.** The inspected application was `4a7aa672f66b8ba192cb7120dc8735746d63288c`. This design branch also contains earlier design work and predates the integrated M10.1 app. Bring the design commit into the engineering checkout without replacing application files. Use the dev version of D30, decisions 01–06, the feature specifications, baselines and current public routes. Keep all existing business logic, privacy checks, grants, eligibility, event timing and failure handling.
2. **Build only the approved side.** The [index](screens.json) selects exactly 72 entries with `kind: Approved`. The unmodified OpenPencil document retains its review-era layer names containing “Proposal”. Those numbered frames are now approved. The 56 B-prefixed frames, Evidence, Icons and libraries are comparison or source material. Do not copy their historical controls, data or wording onto the approved screens.
3. **Match each frame.** Resolve the page and frame IDs in OpenPencil. Use the [requirements](SCREENS.md) for behavior and the corresponding 2× export for appearance. Preserve hierarchy, artwork scale and crop, text, alignment, spacing, dividers, empty space, number of visible actions and selected state. Do not add a hero, explanatory card, label or duplicate shortcut, flatten a remaining grouping, replace icons with emoji or move interactions. Do not ship screenshots as UI.
4. **Preserve conditional states.** A frame shows one state. Keep every working branch that is absent from the sample, including first capture, expired windows, disabled controls, empty or stale data, moderation, offline recovery and server errors. Keep existing unpictured screens and links. Apply the nearest approved shared component where required. If a necessary change would conflict with a frame or behavior, document the specific conflict and obtain a decision before changing that part. Never silently remove functionality to match a still.
5. The review links demonstrate selected paths. Browser shortcuts, simulated state changes and example account values do not define native routing, copy variants, thresholds or test data. No new gameplay, automatic claims, parties, payments, inspection features or production assets are authorized.

## Navigation contract

Keep the native tab order **Map → Activity → Guild → Goals → Profile**. The first signed-in destination remains Map after the existing onboarding gate. Preserve independent navigation history, system back, sheet dismissal, deep links, push destinations, safe areas and platform fallbacks. Any new screen names below describe UI locations, without prescribing new public URLs. Reuse existing routes and parameter values. Return to the originating tab, segment, item and scroll position when backing out.

| Existing surface | Approved entry and destination | Retired entry or duplicate |
| --- | --- | --- |
| Map `/` | 05 → 09 → permission or search 45 → recording 10. Reset opens Frontier season context. Owner details, layers and recenter stay on Map. | Idle portrait and level chip. No second route to progression on the idle map. |
| Activity `/activity` | 06 Journal / 33 Friends. Bell → `/inbox` (35), people → `/friends` (34) → `/find`. Journal entry → `/adventure/[id]`. A shared author opens `/players/[name]` under existing authorization. | Repeating full breakdowns on journal rows. The Friends segment remains a feed, distinct from managing people. |
| Guild `/guild` | 07 for members, 08 for discovery. Both keep `/frontier` (52) and the existing pages for season, history, rules, rewards and standings. Preserve guild detail, creation, edit and invite routes. | Standalone season history on Profile. Search precedes secondary creation. |
| Goals `/goals` | 02 Now / 03 Mastery / 04 Trials. Preserve the existing default segment key and `section=mastery`. History → `/goals/history` (50). Preserve goal ID and window through detail, claim and receipt. | Profile, wallet and XP banner, duplicated pin and second introduction to Trials. |
| Mastery and Trials | `/goals/mastery/[path]` → `/goals/rewards/[path]`. Help → `/goals/mastery-how`. `/goals/trial` must resolve to the same checklist or earned state as Trials. Keep `/goals/trial-result` and return to Mastery. | The introductory “View requirements” step. Keep contextual “What counts?” for credit rules. |
| Profile `/profile` | Name edit → `/username`, balance → wallet, gear → settings. Preserve specialization and guild destinations. Customize → 21/25/22. Level row → 17 → 18 or 32. Stats & achievements → 19/20. Collection → 23/24. | Root three-way segmented control, extra level-reward link, embedded collection preview and map-size tile. Preserve recent items in Collection and map proof in customization. |
| Wardrobe and grants | Keep `/profile/customize` including `section=backdrops`, collection, honors, signature, wallet, shop, level, level-rewards, level-reward detail and past-rewards routes. Keep `/item/[id]`, `/claim`, `/collected` and `/reward` with original return, confirmation and acknowledgment behavior. | Repeating Shop or Customize as multiple primary actions on the same screen. A preview never equips or purchases. |
| Settings | `/profile/settings` → `/profile/account` → `/sign-out` or `/delete-account`. Keep sharing, notifications, blocked players, specialization, map display, location and licence routes. Inbox retains its notification settings shortcut. | No direct sign-out or deletion on the Settings root. |

The adventure session stays above every stack. Searching, recording, paused and recoverable sessions survive tab changes, sheets and notifications. Use the existing accessory or banner on non-Map tabs. Its only action returns to Map. It must not cover the last interactive row.

## Artwork and motion

[Artwork inventory](artwork.json) pins the editable file and the shared source files by SHA-256. Paths are relative to [design](../README.md). Each approved entry in [screens.json](screens.json) identifies the artwork pictured. The original, already versioned files remain the single source. The editable document embeds the review illustrations. The inventory includes variant strips and unused-in-this-state equipment to preserve all looks. Use the existing runtime renderer, dynamic maps, silhouettes, current avatars and guild emblems. Static wearer, map and portrait examples illustrate composition only.

- Use [tokens](../tokens.json), [design guidelines](../DESIGN_GUIDELINES.md) and shared native controls. Nunito for controls, estimates and ≈. Pixelify Sans for display names and numbers. Use platform symbols for functional icons and the supplied pixel art for the world. Preserve existing map rendering, fog, attribution and motion.
- Use one shared CharacterShowcase. Compose full saved terrain, ambient layer, contact shadow, equipped effects and actual wearer in that order. Keep the 160 × 100 grid, feet at (80, 87), whole pixel edges and nearest-neighbor sampling. Fit the full scene. Profile is 390 × 244 pt at y 128, centered, without a gradient, statistics, chips or lettering over the scene. The primary action begins at y 391. Standard inset scenes are 350 × 219 pt. Inspect the specific frame for full-width variants and preview labels.
- Honor the subject's equipped scene on every authorized character host including customization, shop try-on, equipment, progression, mastery detail, honors, rewards, onboarding and social or seasonal profiles. Use a local preview only where explicitly selected. Unknown scene falls back to Sunward Vale. No backdrop on map markers. Never expose inventory through a public profile.
- **Naming discrepancy.** The integrated D30 paragraph uses different landscape names. The approved art, frame 22 and dev's `progression/rules.ts` agree on the following display names. Keep these exact IDs, names and unlocks. No renaming, regranting or migration.

| ID | Display name | Existing source | Ambient step / 12-frame loop |
| --- | --- | --- | --- |
| sunward | Sunward Vale | Free starter | 440 / 5,280 ms |
| beacon | Beacon Bay | Level 10 | 520 / 6,240 ms |
| frost | Frostveil | Level 50 | 520 / 6,240 ms |
| bloom | Petal Crossing | Pathfinder day 20 | 470 / 5,640 ms |
| harvest | Honeywind Hill | Wayfarer day 20 | 500 / 6,000 ms |
| hollow | Prism Hollow | Loopkeeper day 20 | 450 / 5,400 ms |

Use [layer definitions](../m10-1/art/layers.json), [layered landscapes](../backdrops/Landscapes.fig), [motion manifest](../m10-1/motion.json) and the [existing motion contract](../m10-1/HANDOFF.md#motion-acceptance-contract). Preserve all animation triggers and haptics, including existing native transitions, map behavior, onboarding and seasonal reveals.

- Reward reveal uses four 40 ms steps. Keep totals and dismissal accessible immediately. Use the approved burst where drawn. Do not replay a grant when revisiting a screen.
- Equipment strips run left to right with eight 41 × 34 cells and avatar origin (10, 4). One eligible lead entrance runs once at 100 ms per frame, then selected idle variants loop at 200 ms per frame. Explicit preview has priority, otherwise the most recently equipped eligible entrance leads. Keep all three signature items and alternate palettes. Atlas has an entrance only.
- Ambient waits for entrance completion and stops during recording. Keep offscreen, background and list restrictions. Preserve the seasonal 420 ms rise from +24 pt and opacity 0, with glints starting at 350 ms plus 48 ms per index.
- With Reduce Motion, show the final composed still immediately, including when toggled mid-animation. Disable ambience, animated reveal, entrances, idle effects, replay and glints. Leave ownership, colors and entrance preferences intact. A still with drawn sparks is a review keyframe, never a frozen effect required in reduced motion.

## Acceptance and evidence for the implementation PR

- For each of the 72 IDs, attach the matching device or simulator state side by side with its indexed 780 × 1688 export at 390 × 844 pt. List OS, text scale, motion setting, state and deviations. Native symbol and safe-area differences must be explained. Account for all 72, including conditional and destructive states using safe fixtures. No discretionary redesign or copy rewrite.
- Verify Dynamic Type, small devices, long names, localized time, large rewards, screen readers and keyboard/switch focus. Stack and scroll before clipping. Minimum touch areas are 44 pt on iOS and 48 dp on Android. Label icon-only actions, selections, locks, progress and units. Do not encode state in color, haptics or animation alone. Restore focus after sheets and announce state changes without timer chatter.
- Exercise all five tabs during recording, nested back paths, deep links, permission denial, signal gaps, offline recording, stale maps, interrupted recovery and pending versus confirmed rewards. Verify rejection, retry, duplicate submission, late sync, competing saves, notification routing, account switching and active-adventure deletion protection. Preserve existing acceptance coverage and baselines.
- Check every saved backdrop across hosts, all variants, motion seams, timing and mid-animation Reduce Motion changes. Verify privacy for authorized, unrelated and blocked players. Keep server-derived state authoritative. Run the repository's applicable app, specification, baseline and backend checks and collect required physical-device evidence before marking implementation complete.

Design verification and first-use assumptions are in the [audit](README.md). This approval is for the design only. It supplies no device, production or usability-study sign-off.
