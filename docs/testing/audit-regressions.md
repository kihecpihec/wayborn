# M8 integration regressions

Scope covers the M8 scheduler and existing player flows on dev. The owner of this change coordinates shared migrations, app contracts, map and social providers, screens and acceptance adapters. The server remains authoritative. No change to XP rules, tracking thresholds or audiences. D25 point 12 supersedes the older private-default design copy.

| Given | When | Then |
| --- | --- | --- |
| A due reward and a simultaneous capture for one player | Both transactions acquire locks | Both finish once, territory before player, including recovery |
| A frozen score | A player is deleted before or after release, including a disqualified player | Nobody pays a deleted identity, remaining payouts succeed once and released ranks survive anonymization |
| A confirmed walk with a pause | A friend reads its card | Only the active duration is counted |
| A Friends default | Audience lookup fails or a save is in flight | No false privacy promise or overlapping write |
| A cached feed or player profile | Five minutes pass offline or a block succeeds | No cached card remains readable |
| Tied card times and a new page | A card reappears | Cursor order follows time and ID and the authorized card replaces a placeholder |
| A pending request | A filter, account or search changes | Old responses cannot overwrite the new view and retry issues a new request |
| A fresh device | A result arrives or an absent ID is opened | Exactly one confirmed journal entry or an honest unavailable state |
| A 40 XP discovery and 70 XP capture | Results open at compact height | Both components add to 110 and all content and Done are reachable |
| A corrected clock or rate limit | Retry is requested | Only the requested clock hold bypasses backoff and server limits still apply |
| A named player changes mid-walk or rules change after recording | Replay and submit | Recorded eligibility and version apply, unsupported versions are explicit |
| A large territory or a season boundary | Refresh paginates or fails | Only a complete snapshot replaces the prior one and expired ownership is hidden |
| A permitted phone with failed registration | Foreground or logout | Registration is retried and an unregistered device is never described as ready |

Keep existing scenario IDs, exercise the production paths and retain device and hosted gates. Test fixtures never enter production flows.

## Integration notes

Apply the two forward migrations after the weekly beta scheduler. Deploy the shared evaluator
with the expedition function. Older checkpoints use the database duration fallback described in
[the social contract](../m6-social.md#card-privacy-and-time). No client schema upgrade or
submission format change is needed. See [payout and deletion](../m8-competitions.md#payout-and-deletion)
for how erasure affects ranks before and after release.

## Screen review

Compared the web app at 390 × 844 with ENT-06, ACT-01, MAP-05, M2-07, SOC-01 and SOC-04.
The fixture uses a local account, synthetic activity, the SQLite test bridge and controlled
network failures. The 375 × 667 result also scrolls between the heading and Done.

The design is on the left and the browser capture on the right in each comparison.

| Onboarding | Activity | Social |
| --- | --- | --- |
| [Location](audit-screens/comparison-onboarding.png) | [Journal](audit-screens/comparison-journal.png) | [Friends feed](audit-screens/comparison-friends.png) |
| | [Accepted result](audit-screens/comparison-result.png) | [Search retry](audit-screens/comparison-search.png) |
| | [Audience retry](audit-screens/comparison-retry.png) | |

[Sharing settings and the compact result](audit-screens/settings-results.png) shows two browser captures.

- The location step replaces the older sharing promise with the D25 new-player default.
  The first row wraps to explain map access outside recording. The web view omits the native
  status bar and back control. The illustration includes the location label. All three reference sizes
  fit without scrolling.
- The journal uses dates and shape-only previews. A server-only entry omits unavailable
  local timing. It shows the reward once and a separate confirmation status.
- The accepted result opens over its source screen and includes capture and audience controls.
  Total XP appears above the breakdown. Tap the verified audience to expand its controls. On compact displays the body scrolls under the handle.
- D25 replaces the older illustrated friends map with a silhouette or a summary. Friend
  statistics wrap as needed. Failed searches offer a retry. The sharing preference uses the
  Specialization list pattern because it has no dedicated canonical screen.
- Browser navigation, safe areas and symbols differ from native controls. The review does
  not establish native detents, Dynamic Type, safe-area behavior or physical GPS performance.

## Local verification

After integrating the UX updates from dev, the local Supabase rebuild applied all 17
migrations. The merged app passed 301 unit tests and 268 acceptance tests. The 37 TODO
cases remain planned. All 30 gallery scenarios, three onboarding layouts and three FEED-11
browser checks passed. TypeScript, lint, the expedition function check and the web, iOS
and Android JavaScript exports passed.

Keep the Summit comparison gallery, component showcase and location feasibility build separate
from production. They support design review and device checks. Before release, verify the hosted
migration ledger, run simultaneous capture and payout on staging, and check native tracking,
push registration, logout, offline recovery and account changes on a physical phone.
