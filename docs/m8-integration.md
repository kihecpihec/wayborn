# M8 integration handoff for Sonnet

Continue from **t3/m8-integration**. Merge 0f07b83 combines backend e42580f and approved design 94242be. The following integration commit includes the production changes, handoff and screenshot evidence.

Guild opens Weekly Frontier. Profile opens season history. Map and inbox link to relevant rounds or seasons. The pushed Frontier route takes page, round id, season id and board mode as applicable. Visibility uses a separate sheet. Keep the authenticated RPCs in src/competition/api.ts and the contract in [m8-competitions.md](m8-competitions.md) aligned. Production shares Summit art and components with the gallery. Keep the gallery entry and fixtures out of the shipped app.

## Evidence

Playwright captured the signed-in production web routes at 390 × 844 points, 2×, against disposable local Supabase. Local fixtures seeded a beta round and owned seasonal items. The cap is an unsaved preview. Official awards and native devices still need verification. Compared with Summit, live rows use actual scores, compact lists and native item controls. Beta rewards show wallet credit.

| Summit reference | Production web |
| --- | --- |
| <img width="220" alt="blank" src="../design/m8/summit/screens/blank.png"> | <img width="220" alt="preseason" src="m8-screenshots/preseason.png"> |
| <img width="220" alt="overview" src="../design/m8/summit/screens/overview.png"> | <img width="220" alt="overview" src="m8-screenshots/overview.png"> |
| <img width="220" alt="guilds" src="../design/m8/summit/screens/guilds.png"> | <img width="220" alt="podium" src="m8-screenshots/podium.png"> |
| <img width="220" alt="members" src="../design/m8/summit/screens/members.png"> | <img width="220" alt="contributions" src="m8-screenshots/contributions.png"> |
| <img width="220" alt="visibility" src="../design/m8/summit/screens/visibility.png"> | <img width="220" alt="visibility" src="m8-screenshots/visibility.png"> |
| <img width="220" alt="review" src="../design/m8/summit/screens/review.png"> | <img width="220" alt="review" src="m8-screenshots/review.png"> |
| <img width="220" alt="reward" src="../design/m8/summit/screens/reward.png"> | <img width="220" alt="reward" src="m8-screenshots/reward.png"> |
| <img width="220" alt="history" src="../design/m8/summit/screens/history.png"> | <img width="220" alt="history" src="m8-screenshots/history.png"> |
| <img width="220" alt="gear" src="../design/m8/summit/screens/gear.png"> | <img width="220" alt="cap" src="m8-screenshots/cap.png"> |
| <img width="220" alt="gear" src="../design/m8/summit/screens/gear.png"> | <img width="220" alt="wardrobe" src="m8-screenshots/wardrobe.png"> |

## Remaining gate

1. Review the draft migration in this tree. Add a transaction test at the exact boundary with cron delayed. Verify the first eligible new capture survives the next tick, old territory disappears, permanent progression remains and retries pay once. Check roster races, cancellation of the last round, two scoring guilds for official awards, friendly territory, discovery filtering and build 5 cache compatibility. Keep D27 points and XP. Verify ordinary beta scheduling with test controls absent.
2. Run one serial regression on a clean local stack with expedition functions available. Use a 1536 MiB Node heap and one database worker. Include baseline, specifications, app checks and web distribution inspection. Recheck board selection after closing Visibility and countdown rollover. The screenshot spec requires M8_SHOTS and a disposable local database with test controls. Do not enable them on hosted beta.
3. Review the committed integration on t3/m8-integration. Open one consolidated PR explicitly against dev referencing [draft #54](https://github.com/kihecpihec/wayborn/pull/54) as superseded. Do not merge either PR, deploy or launch Season 1.
