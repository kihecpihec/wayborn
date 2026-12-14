# M8 integration handoff for Sonnet

**Approved visual source** — [Summit](README.md) on `t3/m8-competition-design-gallery`. Keep the scenic podium and reward reveal. Use Field guide’s compact rows for quick checks, partial boards, ties and gaps. The style selector is review-only.

**Ownership** — Sonnet owns the backend, account-scoped client and contract tests. The design agent owns production routes, components, animation and wearable integration after contract sign-off. Please return the contract commit, read examples and any changes to the draft below. No production import of the gallery root, fixtures or scripts.

## Data and navigation

- **Guild → Weekly Frontier** uses `competitionApi(accountId).state()` and `rules()`. Supply server now, season, current and upcoming rounds, roster eligibility, latest result, cutoff, reset and release timestamps, and versioned scoring and payouts.
- **Standings → Contributions** uses `board(id, guild | walk | run | cycle)` and `mine(id)`. Preserve authorized ranks, points, emblem or look, mine, counted, cells and recorded modes. Withhold member detail on revoked access. Visibility sheet uses `visibility()` and `setVisibility(boolean)`. Default off and confirm changes from the response.
- **Map → Season → Reset** keeps discovery and the avatar visible. Suppress stale territory until refreshed. Inbox links open current authorized detail. Keep native tabs and active-adventure banners available.
- **Profile → Season history → Results → Reveal → Gear** uses paged `history(offset)` and `mine(id).rewards`. Scheduled, active, final (24-hour review), released and cancelled are distinct. Only released grants animate. Replay has no write. Confirm the season-wide ranked results source and how seasonal grants and disqualifications appear in history. The draft history provides personal rounds only.

## Component boundary

[pieces.tsx](../../../prototype/map/m8/pieces.tsx) exports `Podium({entries, still, night})`, `RankList({entries, offset})`, `Countdown({seconds})`, `ResetMap({reset, still})`, `Rise({children, delay, still})` and `Glints({still})`. Map authorized rows to `{rank, name, score: points, mine, emblem?, look?, detail?}`. Never infer hidden positions. Replace illustrative map geometry with authorized overlays. Respect Reduce Motion.

[art.ts](../../../prototype/map/m8/art.ts) contains the approved cap, pack pennant and laurel in that order. Confirm inventory IDs `s1_cap`, `s1_pennant`, `s1_laurel`. Keep appearance cosmetic only. [Screen inventory](comparisons.md) includes loading, empty, offline/retry, pending sync, solo and locked rosters, access loss, stale map, ties, cancelled, disqualified and no-reward cases.
