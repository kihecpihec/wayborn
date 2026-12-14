# M8 · Weekly Frontier design review


[Integration handoff for Sonnet](HANDOFF.md)
Approved design package for COMPETITION and EVENT only. The goal is to make the weekly race, the season boundary and permanent progress distinguishable. Use only synthetic, confirmed standings. No scoring engine, writes, account access or production routes. Ownership stays with the backend track for all eligibility, timestamps, ranking, settlement and archive data.

## Acceptance examples

- Given a live round, switching to individual standings shows Walk first. Switching to Cycle changes the field. Global visibility starts off.
- Given a frozen week, opening review explains the hold. Only released results show a reward reveal.
- Given a season boundary, advancing to the reset clears ownership and keeps discovery. Old results remain reachable.
- Given an offline or failed board, retry restores the fixture. A missing roster must leave individual competition accessible.
- Given seasonal gear, changing items shows both character bases at wardrobe and map scales without saving anything.

## Local review

Run these commands from the repository root with the app dependencies installed via `npm ci` in `prototype/map`.

```sh
cd prototype/map
node m8/serve.cjs
```

Open [the gallery](http://127.0.0.1:8188/) once Expo is ready. Both the review host and Metro (8189) bind to loopback. Reload after startup if necessary. No environment file, Supabase or login is needed. Stop with Ctrl+C. The browser uses React Native Web with a separate AppRegistry root. No imports from production routes, distribution changes or new packages.

- **Summit** is the approved direction for standings and results. The valley changes from dawn to moonlight. Crests or characters rise in third, second, first order. The crown marks the leader, never an inventory grant.
- **Field guide** opens with the map and your guild’s score. It uses a compact list for frequent checks. Switch directions on the overview, both boards, review and results. Other screens share a design.
- Use the left rail to jump between independent time snapshots. On narrow screens open the gallery menu at the top. Direct screen URLs omit that menu for screenshots. Replay restarts motion. Reduced motion skips the entrance and shows the cleared map immediately.
- [Overview](http://127.0.0.1:8188/?screen=overview) → Full standings → Individual → Run shows a filtered board with missing ranks. Visibility opens a sheet. The switch is local and resets on reload.
- [Season 1](http://127.0.0.1:8188/?screen=season) shows the cutoff in the device time zone. [Reset](http://127.0.0.1:8188/?screen=reset) clears ownership while keeping the terrain and player. [History](http://127.0.0.1:8188/?screen=history) opens the season or a past week.
- [Results](http://127.0.0.1:8188/?screen=results) → Reveal rewards → select an item. [Seasonal gear](http://127.0.0.1:8188/?screen=gear) compares both bases and miniatures. The founding set uses a gold star on blue felt, a matching pack pennant and a blue stone in the gold laurel. Try-on never equips or purchases.
- [All 2× comparisons](comparisons.md) · [Desktop preview](screens/gallery.png). Captures show the first viewport. Scrolling exposes remaining rows.

## Integration gate

Approved on `t3/m8-competition-design-gallery`. Only [prototype/map/m8](../../../prototype/map/m8) and this folder belong to this package. The separate backend worktree also has art exploration. Use Summit and its founding wearable set. Reconcile duplicate assets with the backend owner before integrating. Keep the fixture catalog, launcher, tests and gallery controls out of the app. No canonical Pencil changes, schema, migration or baseline edits.

- [pieces.tsx](../../../prototype/map/m8/pieces.tsx) exports Podium, RankList, ResetMap, Countdown, Scene, Sprite, LinkRow, Rise and Glints. [art.ts](../../../prototype/map/m8/art.ts) generates indexed pixels with the shared PNG writer and layered characters. The pennant extends beyond the base silhouette. Review its footprint and collisions across hairstyles, outfits and packs before adopting. Only the two pictured looks have been checked.
- The backend owner supplies CompetitionState, Round, CompetitionRules, BoardView, MyRound and HistoryRound. Bind countdown to server time, never to the fixture duration. Use returned rank, filtered rows, counted contributions and review status. Suppress stale territory until the current projection loads. Use a single reset notice. The stepped map overlays here are synthetic illustrations. Never use them for real geometry.
- The examples follow the approved amendments and the in-progress competition-rules-v1 draft. Confirm the top 15, ten-cell thresholds, individual tie handling, reward stacking, disqualification copy and two-round cosmetic qualification against the approved contract. No production constants are set here. Season totals, exact schedule, winners, award combinations and release times are illustrative. Season aggregate results and detailed flags require authorized read models before integration.
- Use native stack pushes under Guild, a real visibility form sheet, Profile history, and the Map countdown in the approved implementation. Preserve active-adventure banners and tabs. Selection haptic for segments, light impact on primary action, failure on error, success only for a newly confirmed grant. Replaying a reveal never pays or fires success again.

## Differences from the exports

GLD-12 (CsaQs, page 08) predates the individual boards and reward decisions. The overview keeps the race summary. The boards replace Standings / Territory / Rules with Guilds / Individual, recorded-mode controls and a rules button. The player’s row is green and marked as theirs. Points replace area in competition totals. Held area stays separate on the member screen. Dates show local time with UTC in Rules. Summit uses original scenery and stepped plinths. Field guide keeps the map and trades podium space for rows. The gold timer is reserved for the overview. These are approved visual choices.

GLD-07 supplies the member-list pattern. COS-04 supplies the preview stage without shop actions. GOL-04 supplies the confirmed reveal pattern with coins and seasonal items instead of goal XP. The other states extend these patterns without exact M8 exports. No system status bar, native tab bar, safe-area simulation or platform gestures are drawn in the web frame. Shared Nunito, Pixelify Sans, tokens, Material symbols and glass fallbacks come from the app. Selection, press feedback and blur may differ on device. No device, haptic, native accessibility, live clock, settlement or reset execution evidence is claimed.

## Verification

With the server running, use a second terminal in `prototype/map` with Playwright Chromium installed.

```sh
node m8/review.mjs
node --import tsx m8/capture.mjs
```

The second command regenerates only the review screenshots and comparison index. These checks cover the gallery. The production COMPETITION and EVENT scenarios remain planned in this checkout.
