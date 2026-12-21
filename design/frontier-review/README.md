# Frontier, Guild and Map review

Open [Frontier.fig](Frontier.fig) in OpenPencil. This editable study uses the Journeys frames at `6aa8824`. Its one page contains eight 390 × 844 pt frames. The images below are 2× exports. Ismar approved all eight frames on 21 December 2026 ([decision register](../../docs/decisions/next.md)). They are built as described in [the implementation log](../../docs/journeys-implementation.md#frontier-review--standings-leagues-guild-and-map). The examples use illustrative scores and players.

| Frames | What to check | Source frames |
| --- | --- | --- |
| [01 Local](review/01.png) and [02 National](review/02.png) | One Standings view switches between municipality and country. Retain the activity filter, browsed municipality and selected scope when returning. | S01, S02, F15, S24 |
| [03 Individual](review/03.png) and [04 Guild](review/04.png) | One Leagues view switches between the two races. The heading opens the seven-tier guide. Preserve the badges, contribution, history and rules. | S23, S03, F15, S24 |
| [05 Members](review/05.png) and [06 Territory](review/06.png) | Keep Frontier above the crest. Switch the content under the crest in place. Staff can handle requests and invitations. Territory includes only revealed ground. Keep guild details and management in the existing overflow flow. | S20, U02, U03 |
| [07 Current map](review/07.png) and [08 Proposed map](review/08.png) | Clear the strip across the terrain. Keep the provider links on a single line under Play, readable on the navy fade. | 05 |

Tapping the league badge on a profile still opens the owner's own race. A shared badge never reveals the group. Individual league entry is automatic regardless of publication. No new audience, score or guild permissions follow from these layouts.

The [OSM tile policy](https://operations.osmfoundation.org/policies/tiles/) requires visible attribution. The [OSMF guidance](https://osmfoundation.org/wiki/Attribution_Guidelines) allows the shorter credit. Keep [OpenFreeMap and OpenMapTiles](https://openfreemap.org/quick_start/) when used. The compact credit applies only to the idle Map. Check narrower phones, larger text, ongoing recording and sheets before using it elsewhere.
