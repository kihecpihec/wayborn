# Screen-by-screen implementation requirements

[Handoff](HANDOFF.md) · [Copy register](COPY.md) · [OpenPencil IDs, text and artwork](screens.json)

Each link opens the approved 2× frame. Follow its spacing, reading order, visible wording and actions. These rows specify how to bind it to the application. Numbers, names, icons for particular items, balances, times and selected states reflect the illustrated case. Bind them to live authorized data. Rows outside the first viewport must remain reachable. Alternate states use the same underlying view and handlers.

## Identity, progression and records

| Frame | Required implementation and interaction |
| --- | --- |
| [01 Profile](review/01.png) | Editable name, balance, settings and identity line above the centered full scene. One Customize button below. One tappable level row with XP remaining and track, then Adventures, Explored and Held now. End with Stats & achievements and Collection. Preserve conditional username and pending sync actions. |
| [53 First profile](review/53.png) | Use the starter scene, real default look, level, empty track and confirmed zeros for a genuinely new account. No guild separator when absent. Never substitute this state for unavailable data. |
| [56 Equipped aura](review/56.png) | Use the identical Profile layout with the saved scenery, gear, palette and effects. Nothing from a canceled preview may appear here. Keep the whole scene and character centered. |
| [17 Level progress](review/17.png) | Level in the title, saved look, confirmed total, progress within current level, remaining XP and next coin reward. Next equipment opens its item. Expose roadmap and available history. Help holds XP rules. Support first level, high levels and post-100 patches. |
| [59 Large text](review/59.png) | Stack confirmed total, status, track, remaining amount and next reward in that order. Scroll to further actions without hiding them behind the tabs. Never shrink critical labels to force a fit. |
| [64 Offline progress](review/64.png) | When no usable cache exists, replace the level contents with the offline icon, explanation and Try again. Preserve saved values when available. Keep loading, error and inactive-progression branches distinct. |
| [18 Reward roadmap](review/18.png) | Keep both level ranges. Each row has art, name, level, cumulative threshold and applicable Owned or Next state. Reached rows open replay detail, future items open preview. Keep the full schedule and Coin rewards explanation. |
| [32 Past rewards](review/32.png) | Group verified historical grants by source. Link coin groups, paths, items and scenes to their existing destinations. Show the missing-record note only for incomplete history. Preserve empty, many-level and late receipts. No new grants on open. |
| [19 Statistics](review/19.png) | Open on Records. Lead with confirmed distance, then longest adventure, lifetime exploration and current territory. Follow with total adventures, each mode's count and distance. Keep lifetime and mutable amounts distinct. |
| [20 Achievements](review/20.png) | Switch within Statistics. Show unlocked count, unfinished rows with track, target and actual prizes, followed by unlocked rows and dates. Preserve all achievements, including those with no item or coin reward. No claim action for automatic awards. |

## Goals, Mastery and Trials

| Frame | Required implementation and interaction |
| --- | --- |
| [02 Goals · Now](review/02.png) | Keep history in the header and Now selected. One private pin with actionable objective, path progress and prize. Open its existing destination on tap. Keep daily and weekly windows, countdowns, confirmed progress, XP and coins in flat rows. |
| [54 First goals](review/54.png) | Omit the pin area completely. Start with Daily and actual targets for each mode, then Weekly. Zero is valid only after the account's data loads. |
| [68 Ready to claim](review/68.png) | Put actionable rewards and the actual claim deadline first. Keep other windows and a pin when present. Each eligible goal/window gets one claim action, including prior windows in grace. Preserve collected and expired states. |
| [13 Daily goal](review/13.png) | Preserve selected ID, cadence and window. Show progress, nearest relevant conversion, reward amounts and separate finish and sync/claim cutoffs in local time. What counts? expands details. Go to Map returns to Map without starting. Use the same pattern for weekly goals and current claim state. |
| [31 Claim reward](review/31.png) | Keep the goal artwork, burst, confirmed target, XP, coins, Collect rewards and Not now. Dismissal leaves it unclaimed. Keep in-flight protection and failure feedback. Wait for server confirmation before success. |
| [69 Collected](review/69.png) | Display confirmed award totals on the saved look, updated XP progress and Done. Keep existing level-crossing and multi-award flows when triggered. Never add a grant twice. |
| [50 Completed goals](review/50.png) | Preserve This week and Last week, actual totals collected, status and per-goal rewards. Use stored historical values. Keep unclaimed and zero-collection cases distinguishable. |
| [03 Mastery](review/03.png) | Present Loopkeeper, Pathfinder and Wayfarer in order. Each row shows the qualifying action, accumulated days against the next milestone, track and next reward art and name. The whole row opens the path. End with How mastery works. |
| [55 First mastery](review/55.png) | Show all three paths immediately with first emblem targets and zero progress. No forced path choice or introductory panel. Each path remains independently accessible. |
| [58 Recording in Goals](review/58.png) | Keep compact path rows showing confirmed values, the pending confirmation note and the live adventure accessory above tabs. Accessory returns to Map. Preserve all routes and avoid granting preview progress. |
| [14 Loopkeeper](review/14.png) | Preview the qualifying reward over the saved scene. Separate accumulated days from today's valid loop. Already held or protected ground can count. Keep help, All rewards and Pin objective or Remove pin according to the saved pin. |
| [65 Pathfinder](review/65.png) | Show the next applicable item or palette and its day target. Show daily place credits separately. Keep the new-place and revisit conversion and path-specific ladder and pin controls. |
| [66 Wayfarer](review/66.png) | Show next prize and day progress, then today's walking-equivalent progress and proportional mode conversions. Keep the immutable recorded modes. All rewards and pin use this path. |
| [15 Path rewards](review/15.png) | Show the selected path's full ladder with art and earned or threshold labels. Keep both signature and backdrop at day 20, palette, entrance, veteran and repeating annual frames. Preserve high tiers and all earlier unlocks. |
| [49 Mastery help](review/49.png) | Give each path its own icon and rule. Explain one day per path, UTC finish date with the current local equivalent, no streak, late sync and expired goals. Keep this copy behind help. |
| [71 Replace pin](review/71.png) | Identify old and new objectives and explain privacy before replacement. Confirm or cancel using the native confirmation pattern. Preserve remove confirmation, rollback on failure and the completed pin until explicit removal or replacement. |
| [04 Compass Trials](review/04.png) | Open directly on Triple compass, its crest, the single confirmed adventure requirement and all three feats. Keep credit details in What counts? Display Today’s result only when eligible. Preserve private pin controls and deep links. |
| [16 Trial result](review/16.png) | Show advanced path emblems and the single-adventure condition. List each applicable activity's mode, distance, places and loop outcome. View mastery selects Mastery. Keep the empty comparison case after date rollover. |
| [67 Earned crest](review/67.png) | Present Earned, actual qualifying mode and metrics, one-time award note and View collection. Keep pin removal if still pinned. Do not offer a repeat award. |

## Character, equipment and currency

| Frame | Required implementation and interaction |
| --- | --- |
| [21 Customize · Appearance](review/21.png) | Center the unsaved look and keep the map proof separate. Body, Hair and Face retain every base, skin, hair, facial hair and detail choice. Preserve bare-head editing, selected indicators, Save appearance and Reset. |
| [25 Customize · Equipment](review/25.png) | Keep appearance draft across segments. Head, Outfit and Pack change the slot. Show equipped and preview states, item art, map proof and Shop. Respect availability, saved choice, Reset and explicit save. |
| [22 Customize · Backdrops](review/22.png) | Show the full selected environment with the current draft. Six named thumbnails in the approved order with separate equipped check, selected outline and locks. Preview leaves the saved choice intact. Save updates every showcase only on confirmation. Reset restores saved state. |
| [72 Locked backdrop](review/72.png) | Keep the preview visible, mark Locked, name the saved scene and show the actual requirement and progress. Link to the corresponding mastery path or level source. No save or purchase for a locked scene. |
| [23 Collection](review/23.png) | Open on Equipment. Present the level grid, ownership or requirement, All level rewards, Mastery gear, More equipment and Shop. Keep the complete catalog, recent acquisitions, counts, filters, slot/source information and access to every preview. |
| [24 Honors](review/24.png) | Show saved private title and frame with portrait and scenery. Keep title, frame and crest/emblem rows, earned counts and privacy note. Retain all selection, clear, save and locked states. |
| [26 Item preview](review/26.png) | Preserve item sheet dismissal and Preview versus Saved look. Show scene, on-map result, slot, source and ownership. Only offer a valid action for that item. Preserve signature controls, locked guidance, purchase details, already equipped, saving, retry and stale-collection behavior. |
| [51 Colors and entrance](review/51.png) | Show the correct signature item and palette, Play motion, entrance choices and Save appearance. Keep day gates, preview-only behavior for locked choices and eligible entrance priority. Apply the same controls to the corresponding variants. |
| [60 Reduce Motion](review/60.png) | Show the composed still and palette choices. Hide replay and entrance controls, preserve the saved entrance and use the correct note for the player's unlock state. No change to ownership or progress. |
| [27 Shop](review/27.png) | Preserve awning, wallet shortcut, slot filters, item art, names and prices. Retain owned and shortfall states and all stock. Open item sheet before purchase. Keep confirmed price, resulting balance, failure handling and the distinction between buying and equipping. |
| [28 Coins](review/28.png) | Show one balance and signed ledger entries grouped by date. Preserve every source, adjustments, paging, empty state and retry. Never reconstruct balances from the visible subset. |

## Map, session and results

| Frame | Required implementation and interaction |
| --- | --- |
| [05 Map](review/05.png) | Prioritize world, avatar and Start adventure. Keep contextual reset, layers, recenter, attribution and native tabs. Preserve live owner visibility, selection, zoom, username capture prompt, location guidance and tile availability. |
| [09 Choose mode](review/09.png) | One chooser over Map. Show all three pictograms and a clear selected/default distinction. Use the saved preference initially. Keep the fixed-mode warning, Begin adventure and Cancel. Cancel returns to idle. |
| [45 Waiting for GPS](review/45.png) | Clearly show that recording has not started. Cancel stops search. Keep delayed search, denied, imprecise and unavailable GPS remedies. Permission alone never starts tracking. |
| [10 Recording](review/10.png) | Distance, active time and mode in the HUD. Preserve applicable rate, estimates, conditional closure guidance and status. Keep layers, recenter, attribution and tabs. Pause and labelled Finish are distinct actions. |
| [11 Weak GPS](review/11.png) | Replace lower-priority guidance with the weak signal notice. Show recording status, excluded distance and recovery guidance. Retain the distinct lost signal state. Do not join missing segments. |
| [46 Paused](review/46.png) | Show distance, active time, excluded pause time and 15 m loop continuity warning. Resume respects the valid-fix gate. Finish still requires confirmation. No progress while paused. |
| [12 Interrupted adventure](review/12.png) | For a saved draft after restart, show only accepted totals with Finish and save and confirmed Discard. Keep Resume for a different, resumable interruption. Retain save retry and recovery after failure. |
| [70 Finish confirmation](review/70.png) | Native confirmation with actual mode, distance, active time, storage and sync context, and finality. Cancel restores the prior state unchanged. Confirm saves through the existing guarded finish flow. |
| [29 Adventure result](review/29.png) | One confirmed XP total with distance, time, coins, level progress and applicable grants and paths. Keep expandable discovery/capture breakdown, places, area, zone, trial comparison and audience action when available. Preserve zero-XP outcomes, opening an item, and Done. |
| [30 Level up](review/30.png) | Keep dismissible animated reward, actual level, preview, item, coin amount, XP to next level and Try it on. Preview does not equip. Keep distinct level-only, multi-level, replay, past and mastery variants. |
| [47 Saved offline](review/47.png) | Show local persistence only after success, waiting state, totals, estimated XP, explicit confirmation dependency and sync recovery. Done preserves the queue. Keep alternate saving, failed-storage and browser-only messages truthful. |
| [48 Not accepted](review/48.png) | Use actual mode, totals and rejection reason. No reward granted. Keep on this device and confirmed Discard remain available under existing safeguards. Do not hard-code the illustrated GPS reason. |

## Activity, people, Guild and Frontier

| Frame | Required implementation and interaction |
| --- | --- |
| [06 Journal](review/06.png) | Keep private Journal and Friends segment, Inbox and directory actions. Group entries by date with mode art, distance, time and confirmed XP or a prominent sync exception. Preserve pending count, Sync now, paging, interrupted drafts, exact details and errors. |
| [57 Empty journal](review/57.png) | Only after a successful empty load, show the mode illustration, No adventures yet and Go to Map. The action does not start recording. |
| [33 Friends feed](review/33.png) | Use author portrait, time and permitted summary. Render only an authorized zone silhouette when shared. Preserve loading, paging, revocation and unavailable states. Never expose a route or live position. |
| [34 Friends](review/34.png) | Keep the directory, Find players, Requests and per-person menu. Maintain incoming and outgoing actions, remove friend, block, report and their confirmations and results. |
| [35 Inbox](review/35.png) | Keep all four filters, unread state, Mark all read, settings, dated events and appropriate inline responses. Keep paging, revoked-event recovery and existing event deep links without affecting recording. |
| [36 Friend profile](review/36.png) | Show the viewed player's authorized appearance and saved environment. Preserve relationship, guild, permitted figures, shared activities, safety menu and privacy statement. Keep non-friend, incoming, blocked and unavailable cases restricted. |
| [07 Member guild](review/07.png) | Show identity and role, conditional join requests, the three figures, revealed guild zone, Members and Weekly Frontier. Keep guild detail menu, management, moderation and territory controls gated by role. |
| [08 Guild discovery](review/08.png) | Create guild remains secondary to search and sorting. Use compact emblem rows with membership and area. Preserve invitations, pending requests, waiting periods, joining restrictions and Frontier access for nonmembers. |
| [52 Weekly Frontier](review/52.png) | Season artwork, live phase, time, race and standings precede contribution, individual rankings, rules and history. Preserve full standings, visibility, season details, eligibility, no-round and review states, release-gated rewards and seasonal gear. |

## Account, setup and access

| Frame | Required implementation and interaction |
| --- | --- |
| [37 Settings](review/37.png) | Use the eight rows in approved order. Keep current values, identity and routes to Account, Specialization, Map & display, Activity sharing, Notifications, Blocked players, Location and Map data and licences. |
| [38 Account](review/38.png) | Keep private email, username and visibility, linked sign-in methods and verified-email explanation. Preserve rename, Sign out and Delete account. Sign-out still protects active and unsynced work. |
| [39 Delete account](review/39.png) | Keep permanence, affected data, released territory, unsynced losses, backup retention, typed confirmation, disabled destructive button and Cancel. Match username or existing fallback. Preserve active-session block, connectivity and failure states. Never submit via the review. |
| [40 Location](review/40.png) | Show actual access, idle behavior, adventure-only recording including background and lock, route privacy and system Settings action. Preserve precise-location guidance, denial recovery and platform-specific limitations. |
| [62 Notifications](review/62.png) | Keep master permission, per-category toggles, quiet hours and time controls, and How alerts work. Retain platform permission prompts, delivery limitations, failed-save rollback and full Inbox access when alerts are off. |
| [63 Activity sharing](review/63.png) | Show the real selected default for new adventures. Explain friend-visible content, blocking, private routes and unchanged history. Individual changes remain in Activity. Preserve failure recovery and private selection copy. |
| [41 Username](review/41.png) | After authentication show step one, saved look, visibility, input, character constraints, Save name and deferral. Preserve validation, moderation, availability, rename cooldown and capture restrictions. |
| [42 Specialization](review/42.png) | Step two shows all three options, selected preference, dynamic Continue label and existing Walker fallback. Changing preference never alters an active or historical mode, permission or guild role. |
| [43 Location permission](review/43.png) | Step three explains recording, screen lock, private route and friend-sharing default before the system request. Preserve Not now and later contextual requests. Neither action grants a GPS fix. |
| [61 Lift the fog](review/61.png) | First intro page preserves exploration artwork, movement modes and permanent discovery. Next opens 44. Skip completes the intro under existing onboarding rules. |
| [44 Enter the world](review/44.png) | Second intro page uses full scenery and wearer. Keep capture versus permanent discovery and explicit safety and private-land warning before Enter the world. Preserve first-capture education at its existing event. |
