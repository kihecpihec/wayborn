# Data inventory and retention map (M9A, P0-2)

**Status: draft for owner and legal review.** It is the input for the privacy policy, the App Store privacy answers and the retention job.
It records what the database holds today (the 54 `public` tables of the 17 migrations on `dev`, checked against the schema, not against
the app. Catalogs without personal data are omitted: `achievement_definitions`, `cosmetic_items`, `goal_definitions`,
`competition_settings`, `seasons`, `competitions`. `guilds`, `guild_snapshots` and `competition_disqualifications` carry user-chosen text or ids and follow the Social and Competitions rows) and what each class should do. Retention periods below are proposals except where D28 decided them. Nothing here has been
applied, and no player data has been deleted or migrated (D28).

## Findings that change the plan

1. **Raw GPS samples are kept forever today.** `expedition_chunks.samples` holds the submitted samples. A chunk is deleted only while it is
   staged (`expires_at` set, removed by `wayborn-expire-staged-chunks`). Committing an expedition sets `expires_at = null`
   (`202612060002_expedition_staging.sql:221`), after which nothing ever removes it. The hosted project has 24 expeditions and 24
   chunk rows. D28 sets a 90-day maximum, so a retention job and its policy text are a launch blocker (P0-2).
2. **No Storage buckets exist** (`storage.buckets` is empty). Activity cards and silhouettes are drawn from database rows, so there are no
   image files to retain or delete.
3. **Where the derived data lives is separate from the raw track.** `discoveries`, `territory`, `xp_events`, `captures` and
   `expeditions.result` are derived, not the track. Deleting raw samples after 90 days does not change totals, which is what D28 intends.
4. The 90-day job must not delete a chunk that a retry or `capture_recoveries` still needs. Verify against `commit_submission` and
   `recover_capture` before enabling it (both are changed by #59, so write the job after #59 merges).

## Data classes

| Class | Tables / columns | Personal or location data | Proposed retention | Deletion on account erasure |
| --- | --- | --- | --- | --- |
| Account | `auth.users` (e-mail, provider ids), `profiles.display_name` | E-mail, name chosen by the player | Life of the account | Delete the auth user; the display name is anonymized where other players' history refers to it |
| Raw track | `expedition_chunks.samples` (and `expeditions` timing) | **Precise location over time** | **At most 90 days (D28)**, then delete the samples | Delete at once |
| Derived exploration | `discoveries`, `progress`, `capture_reveals` | Which cells a player visited (coarse, H3), no timestamps beyond first expedition | Life of the account | Delete |
| Territory | `territory`, `territory_archive`, `capture_transfers`, `captures`, `capture_rewards`, `capture_season_rewards`, `capture_recoveries` | Ownership of cells, with owner id | Life of the account; archive per season | Cells return to unowned; history keeps an anonymous owner where other players' standings depend on it |
| Rewards and economy | `xp_events`, `coin_ledger`, `wallets`, `inventory`, `cosmetic_entitlements`, `goal_claims`, `achievements` | Progress, virtual currency | Life of the account; ledger kept as an anonymous audit record only if required | Delete or anonymize |
| Social | `friendships`, `blocks`, `guild_members`, `guild_membership_log`, `guild_requests`, `guild_invites`, `guild_exits`, `reports`, `inbox_events` | Relationships, free-text `reports.note` and `guilds.name/description` (user content) | Life of the account; reports kept for moderation up to a fixed period (to decide) | Delete the player's rows; reports about others are kept without the reporter id |
| Competitions | `competition_*` | Scores, ranks, rewards | Published ranks survive anonymization (#59, to be reviewed by the owner) | Anonymize, per the competition deletion policy |
| Notifications | `push_tokens`, `push_outbox`, `push_tickets`, `notification_prefs` | Device push token, quiet hours | Token until revoked or the account is deleted; outbox and tickets short-lived (to decide) | Delete |
| Sharing | `sharing_prefs`, `capture_shares`, `competition_prefs` | Audience choices | Life of the account | Delete |
| Rate counters | `social_rate`, `submission_rate`, `territory_rate` | Per-player counters | Rolling window; clean old windows | Delete |

## Open decisions for the owner

- Retention of moderation `reports` and of the anonymous economy ledger (a legal question as much as a product one).
- Retention of `push_outbox` and `push_tickets` rows (proposal: 30 days after delivery).
- Backups: D28 requires the policy text to state the maximum time a deleted account can remain in a backup (the shorter of the backup
  retention and 30 days).
- Whether the e-mail address may be used for support replies (privacy policy wording).

## Next work (after #59 merges, owner approval for any hosted deletion)

1. Retention job: delete committed chunks older than 90 days, daily, in small batches; local database test that old samples are gone and
   totals are unchanged (DELETE-02). Do not enable on the hosted project without approval, because it deletes data.
2. Account deletion (DELETE-01/02) against this table list: one function, tested for every table above, idempotent.
3. Privacy policy and terms text from this inventory; App Store privacy answers (precise location, user content, identifiers, usage data).
