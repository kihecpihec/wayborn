# Guild options · Approved design

[Editable OpenPencil file](Guild.fig) · [Interactive comparison](review.html) · [Current Guild home](../frontier-review/README.md)

**Members and Territory belong on the Guild tab.** The header’s “…” opens a single sheet over the current view. It contains the full description, activity mix, joining policy and actions available to the viewer. Done, swipe down and system back restore the same segment and scroll position. There is no second guild dashboard, tab switcher or nested menu in the sheet.

## Review paths

The [OpenPencil page](Guild.fig) has four rows of four editable 390 × 844 pt frames. Ismar approved them on 21 December 2026 and they are built ([implementation record](../../docs/journeys-implementation.md#guild-options--one-home-for-members-and-territory), [comparisons](../../docs/evidence/guild-options/README.md)). Names, roles and totals are illustrative.

| Start | First tap | Next steps |
| --- | --- | --- |
| [01 Officer on Members](review/01.png) | [02 About Heron](review/02.png) | [03 Report](review/03.png) or [04 Confirm leaving](review/04.png). An ordinary member gets the same sheet without staff privileges on the roster. |
| [05 Leader on Territory](review/05.png) | [06 About Heron](review/06.png) | [07 Edit](review/07.png), [16 Report](review/16.png) or [08 Confirm disbanding](review/08.png). |
| [09 Leader on Members](review/09.png) | [10 Luka’s row menu](review/10.png) | [11 Confirm transfer](review/11.png) or [12 Confirm removal](review/12.png). Keep promotions, demotions, player reports and blocking on the affected row. |
| [13 Officer on Territory](review/13.png) | [14 About Heron](review/14.png) | Dismiss to 13. The [leader on Members](review/09.png) can open [15 About Heron](review/15.png) and dismiss to 09. |

The officer and leader examples use separate snapshots. Changing segments never changes the viewer’s role. Confirmations replace the sheet and cancel back to the original view. The waiting period shown after leaving or removal follows [TEAM-09](../../docs/specifications/FEATURES.md). A leader with other members transfers leadership using a member’s menu before leaving. The single remaining leader case must preserve the existing server behavior and must never suggest transferring to a nonexistent member.

## Navigation and verification

- Keep Frontier, the crest and both inline panels in their [approved positions](../frontier-review/README.md). Requests and invitations stay on Members, revealed ground and Show on map stay on Territory.
- For an authorized link to the viewer’s guild, resolve a requested Members or Territory segment on the Guild tab. A plain link can open the same information sheet. Back returns to the originating screen. Never render a second copy of the panels in the old detail route.
- Keep discovery, pending requests and other guilds on their existing public summaries. Recheck membership and role before displaying private information and after mutations. On lost access close private views and refresh. Respect blocks and the existing server restrictions on role changes, reporting and visibility. Use the existing loading, offline retry and error patterns.
- Keep the system sheet scrollable with larger text, a descriptive header button, modal focus and a named Done action. Restore focus, honor Reduce Motion and retain existing confirmation feedback. No extra haptic on opening.
- Sources are the [Journeys file](../journeys/Wayborn.fig) and [Frontier review](../frontier-review/Frontier.fig) at f976beb. Reused S20, U01–U03, U05 and U07–U12. Nika’s example specialization follows U02. The current join request response still lacks this field. Never invent it in the app.
- Check both segments before and after dismissal, stale membership, blocked member controls, the 24-hour warning, and role changes. These frames are design exports, not app or device evidence.
