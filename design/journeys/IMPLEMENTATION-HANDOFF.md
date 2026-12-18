# Screen implementation handoff

Ismar approved the Journeys design direction and requested implementation screen by screen. Use design/journeys/Wayborn.fig as the visual reference for this work, with screens.json for page/frame IDs, review/ for 2× exports, routes.json for route mapping and journeys.json for flow context. The earlier design/scoreboard/frontier study is supporting exploration. Journeys takes precedence for presentation. Preserve the Play label, prominent guild identity, territory-to-profile flow, distinct player/guild league badges and Frontier placement.

Start from current dev in a dedicated dev-based worktree. Read repository AGENTS.md, prototype/map/AGENTS.md and applicable feature contracts before implementation. This design approval authorizes presentation work. It does not activate deferred gameplay, change scoring, grant new public data access or approve missing backend contracts.

Implement shared tokens and reusable components first, then work through Map and adventure states, results/sync, Activity and player profiles, Guild and Frontier, Goals, customization and Settings/auth. Choose one coherent route and its states at a time. Use routes.json to enumerate every relevant frame before changing code. Preserve real data, authorization, persistence, offline behavior and active-session continuity.

For each screen:
1. Inspect the exact OpenPencil frame, its dimensions, nested layers, artwork, text, spacing and interactive regions. Use the 780×1688 PNG as the comparison reference for a 390×844-point viewport.
2. Reuse shared components and existing artwork. The 14 league SVGs are in badges/. Keep their pixel edges sharp. Fonts, palette and navigation in this proposal differ from older canonical material. Implement the approved Journeys appearance consistently and document platform adaptations.
3. Match hierarchy, alignment, padding, colors, typography, artwork scale and safe areas. Fit short screens without forced scrolling. Permit scrolling when content, larger text or keyboard requires it. Use platform-native navigation and accessible controls while preserving the visual intent.
4. Implement loading, empty, error, offline, retry and recovery states associated with the route. Walkthrough data is illustrative and must never become production seed data.
5. Test actual behavior and capture screenshots at the reference viewport. Compare side by side and with an overlay against the export. Fix unintended differences before moving on. Record every unavoidable deviation and its reason. A web screenshot does not establish native-device fidelity.
6. Run focused acceptance and regression checks, then the required repository checks. Keep implementation and visual evidence in the PR and update progress in this handoff or a linked log.

League profiles need an explicit authorized current-tier field and separate sharing permission. The examples default to Only me and illustrate Friends and Everyone. HIGHLIGHTS/SHOWCASE privacy contracts require reconciliation before implementing that new publication behavior. Never infer a tier from level, appearance, local place or guild membership. Never expose peer group membership, points, municipality or private profile data through a badge. Current tier and projected promotion are separate. Missing/unavailable data must not fabricate Bronze. Keep player and guild ladders independent.

Territory opens an authorized player profile only for visible revealed ground. Preserve block handling, existing audience rules and private routes/live locations. A profile guild link opens the guild. Only the owner's league badge opens their own race.

Follow the approved feature contracts for scoring, settlement, enrollment, permissions and lifecycle. Report a concrete contract conflict for the affected feature and continue other authorized presentation work. Do not silently substitute mock behavior for missing services.

Completion means every applicable route/state is traced to its frame, real behavior works, reference screenshots and deviations are recorded, accessibility is checked, and required CI passes. Do not claim pixel-perfect device fidelity without device evidence. Do not modify main or release the app as part of this handoff.
