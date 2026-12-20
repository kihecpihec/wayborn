# Wayborn Journeys

[Open in OpenPencil](Wayborn.fig)  |  [Walk through the app](review.html)  |  [Route coverage](routes.json)  |  [Frame index](screens.json)  |  [Journey sequences](journeys.json)

An app-wide design proposal based on the integrated routes at `f5c8131`. All 69 non-layout Expo route files have a reference. The 225 frames include representative conditions, shared views and transition states. The onboarding index and auth callback redirect in the app. A00 and A07 show their waiting context only. Render those states only while work is pending.

Start with **Explore your leagues** in the viewer. Select Silver League under the avatar, open the league heading in Frontier, then switch to Guild. OpenPencil page F2 places the two races and their league lists together.

For the map, select **Meet a territory owner**. Select Luka’s flag to open his profile, then select the crest to see Heron. The green flag opens your own territory. The [map](review.html#05), [profile](review.html#01) and [guild](review.html#S20) also open directly. In OpenPencil, page 00 groups the profile variants and page 01 starts with the map. Use Next or the arrow keys to advance time or move between snapshots. Use Hotspots to see linked controls. Back restores the last design. The frame picker opens any example directly. Keep the review folder next to the HTML file when copying it. The viewer simulates navigation with images and performs no account, purchase, tracking or permission action.

## Where the eye goes

- **Map** starts at the player and the edge of the fog. **Play** opens mode selection on all six map entry examples. The next step confirms the chosen activity. The level chip opens nearby standings. The season clock opens season context. The first map keeps the fog and uses the action area to explain how to reveal ground.
- **During a walk** the top strip holds distance, elapsed active time and mode. The middle stays clear for the trail. The bottom sheet puts the distance to close a loop above Pause and Finish. Weak signal replaces the estimate. A draft recovered after restart has a different decision from a resumable interruption.
- **After a walk** the zone shape, totals and confirmed rewards come first. The next row shows a relevant unlock or the confirmed municipal place. Offline results preserve the walk without claiming a position. In the review, S22 and 29 illustrate two outcomes. Preserve all applicable rows when they coincide.
- **Activity** puts unsynced work above older entries. Friends see authorized summaries and silhouettes. Exact tracks remain private. Guild members can reach the race immediately. Nonmembers can browse Frontier and find a guild independently.
- **Goals** leads with a claim when one is ready, otherwise a pin when present. Mastery connects repeated play to the actual wearable or landscape. A recording banner offers one action to return to the walk.
- **Profile** puts the equipped look above a full-size guild crest, name and specialty. No guild is explicit. Customize, level progress and stats follow in that order. Trying on gear, buying it and saving an appearance are separate actions. Visibility, account access and deletion stay in Settings.

## Player and guild leagues

| Ladder | Bronze | Silver | Gold | Platinum | Diamond | Master | Legend |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Player | ![Bronze player](badges/player-bronze.svg) | ![Silver player](badges/player-silver.svg) | ![Gold player](badges/player-gold.svg) | ![Platinum player](badges/player-platinum.svg) | ![Diamond player](badges/player-diamond.svg) | ![Master player](badges/player-master.svg) | ![Legend player](badges/player-legend.svg) |
| Guild | ![Bronze guild](badges/guild-bronze.svg) | ![Silver guild](badges/guild-silver.svg) | ![Gold guild](badges/guild-gold.svg) | ![Platinum guild](badges/guild-platinum.svg) | ![Diamond guild](badges/guild-diamond.svg) | ![Master guild](badges/guild-master.svg) | ![Legend guild](badges/guild-legend.svg) |

The compass identifies an individual explorer. The fortified crest identifies a guild. Each pair uses the same metal or gem color. The silhouettes change with tier and the label spells out the rank. Keep the 32 × 32 vector originals on whole pixels at display scale. The vectors in the OpenPencil file are editable.

- The [player race](review.html#S23) and [player leagues](review.html#F15) show Trailkeeper in Silver. The [guild race](review.html#S03) and [guild leagues](review.html#S24) show Heron in Gold. The guild emblem still identifies the guild itself. Tap the league header to view the ladder, then the current badge to return to its race.
- Display the confirmed current tier. Keep projected movement, lifetime best, level and local place separate. No enrollment or missing data means no invented tier. [Season final](review.html#S25) separates a reviewed promotion to Platinum from a Silver start next season. The [league contract](../../docs/specifications/competition.md#league-settlement) governs scoring and movement.
- **Proposal requiring product and privacy review.** Current tier is a new profile field. The [profile sharing](review.html#S16) control defaults to Only me. [Friends](review.html#L01) and [Everyone](review.html#L02) are separate examples of explicit permission. Existing profile data does not supply this field. Before implementation, extend the authorized profile read and agree on consent under [HIGHLIGHTS](../../docs/specifications/features.json). Keep this choice independent of best tier and publication on standings.
- The owner can open their race from the badge. A visitor sees a label only when authorized. Never expose a group link, points, local place or municipality on the profile. Recheck access after changes in friendship or visibility. Omit the badge for an unauthorized or unavailable tier. The walkthrough compares illustrative states and saves no choices.

## Season start

OpenPencil page F6 (owner approval, 20 December 2026). [FS01](review.html#FS01) opens once for each account when a season starts. It shows the player's own equipped character, the seven player badges from Bronze to Legend and three short steps: capture ground, take the podium, climb your league. [FS02](review.html#FS02) is the same screen for a player with a confirmed result from an earlier season. It marks the starting tier (START) and the lifetime best (BEST). The copy names no municipality and promises only approved outcomes: standings, the podium, league tiers and a kept lifetime best. Gem and cosmetic season rewards stay unannounced until approved.

[FS03](review.html#FS03) is the lock-screen push. It carries one generic message with no location: "The Frontier is open. New season has started. Climb the leaderboard!" [FS04](review.html#FS04) adds a Frontier switch, on by default, to Notifications. Quiet hours and the existing push rules apply. The inbox keeps the event when alerts are off.

## Territory and guild flow

- Selecting a visible owner opens the full player profile directly. Only use territory the viewer has revealed. Request profile data through the existing player lookup. Never infer guild membership or friendship from a territory tag.
- M03 shows a friend. Only authorized summaries, counts and level information appear. T01 shows a player from another guild. T02 shows a player without a guild. T03 covers an unavailable profile without revealing a block. T04 shows your own totals and opens your profile. Exact routes, live locations and private inventory stay out of visitor profiles.
- S20 and S21 keep Frontier above the guild content. The illustrated banner opens standings. Guild actions and membership details stay below it.
- Treat a short screen as a single view. The walkthrough scales the frame to the available height and shows up to five nearby steps. In a native implementation, allow scrolling when content exceeds the usable space, including larger type and keyboard states. Preserve tabs and safe areas.

## Design decisions for review

Use deep blue around the world, gold for primary actions and mint for confirmations and the player’s row. Keep words and icons alongside color. This pass uses Pixelify Sans for display text, Inter for functional text and italic headings in competition. Inter, colors, navigation styling, larger illustrations, and layout changes require review before implementation. The map uses layered terrain and fog from [Simplicity](../simplicity/README.md). Landscapes, character layers, equipment and season sprites come from the project. [Lucide licence](LUCIDE-LICENSE.txt) covers icon vectors.

The numbered examples follow the [earlier screen inventory](../simplicity/SCREENS.md). Guild member and discovery 07 and 08 are now S20 and S21. Settings 37 is S15. The S series adapts the [Frontier study](../scoreboard/frontier/README.md). 52 and F05–F10 and F16–F18 illustrate legacy competition behavior. Keep the current standings, publication choices, scoring and league rules separate from legacy rounds. The existing approvals, app, backend and release state are unchanged.

## Review evidence and limits

OpenPencil 0.18.0. The editable file has 25 pages at 390 × 844 pt per screen. Reopened and checked frame IDs. Recommended lint produced informational suggestions only. All 221 original PNGs were checked at 780 × 1688 with matching SHA-256, chunk checksums and decompression. The navigation check exercised 29 walkthroughs and 997 linked regions, including return navigation. All six map entry buttons read Play. The text measurement check found no overflow at the reference size.

A walkthrough may compare alternatives or skip time. Only highlighted controls have links. The examples use illustrative scores, dates, places, outfits and account states. The same artwork can represent different sample players. Use actual authorized data, on-device rendering and available actions in production. The screenshots do not enumerate every variation in copy, system dialog, loading response, role, tab history or error. Preserve working branches, platform controls, active recording across tabs, safe areas, disclosure and confirmation gates, accessibility settings and map attribution. No UX study, eye tracking, physical-device, GPS, native accessibility or gameplay evidence was collected.

For the next review, ask a first-time player to start a walk, explain which distance closes a loop, and find their next rival after saving. Check whether they can distinguish permanent discovery from current ownership, and a purchased item from an equipped one, without prompting.
