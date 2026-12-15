# M9 retention and account erasure

Implements D28 and D29 locally. **Nothing here runs on the hosted project yet**: the migration, the daily schedule and any deletion need the owner's approval.
Evidence: `prototype/map/acceptance/retention.suite.ts` (14 cases against the real local database; DELETE-02 is registered, DELETE-01 stays planned).
The data classes are in the data inventory (`docs/privacy-data-inventory.md`, PR #63).

## Numbers (enforced by the database)

| Data | Rule | Where it is enforced |
| --- | --- | --- |
| Committed raw GPS samples (`expedition_chunks`) | Deleted 90 days after the server received the adventure, daily, in batches of at most 5,000 rows (the schedule asks for 2,000) | `retention_purge_raw_samples`; ceiling in `retention_policy` (`days between 1 and 90`) |
| Flagged anti-abuse case | One hold per adventure, reason required, placed before day 90, keeps the samples to day 120 at most; the hold text is deleted with the samples | `retention_holds` (purpose list closed to `abuse_review`), `retention_hold_place` |
| Terminal push outbox rows and push tickets | 30 days | `retention_purge_operational` |
| Moderation reports | 12 months after resolution; after the reporter's account is erased the case stays without the reporter | `retention_purge_operational`; `reports.reporter` is now `on delete set null` |
| Our own backups | 30 days at most (newest three always kept) | `scripts/staging_backup.sh`; provider backups follow the plan chosen for production |
| Erasure tombstones | 35 days | `erasure_tombstones` |

Changing a number upwards needs a migration (the `max_days` column) and the policy text, which is the review point D29 asks for.

## What a 90-day limit does not touch

Confirmed adventures keep `expeditions.result`, `active_ms`, discoveries, ownership history, XP and the ledger. Retries and recovery never read a committed chunk
(checked in the migrations on `dev`), so deletion cannot corrupt history (test: totals and results are identical before and after).

## M10 and party settlement (not implemented)

Parties settle territory from independently evaluated, derived enclosure cells and validated time intervals, with their own cutoff
(48 hours after the window plus 24 hours of processing). The retention architecture reserves nothing from raw samples for them:

1. **No purpose can extend raw retention.** `retention_holds.purpose` accepts only `abuse_review`. A party feature that wants raw samples held must change that
   check, the policy numbers and this document in a reviewed migration (a test fails if a gameplay purpose is inserted).
2. **Settlement inputs are derived rows written at commit** (claimed cells, validated intervals), deleted at settlement or at their own limit. A settlement that
   needs a disputed expedition uses the abuse hold, which is bounded at 30 days and logged.
3. **Erasure registry.** Every foreign key from a public table to `auth.users` must cascade or set null (a test enumerates them). Every M10 table that
   names a player therefore has to choose; a table that keeps a player id after erasure fails the sweep test, which searches every uuid, text and jsonb column
   of every public table for the erased id. Party rosters, receipts and intervals must be removable per player, and a deleted identity is excluded from a
   pending settlement without revealing who was missing.
4. **Replay receipts and entitlements** that must outlive a player are anonymous (no user id), as the competition results already are after #59.

## Account erasure

`account_erase('delete my account')` is callable by the signed-in player only (the account comes from the token, never from a parameter). It prepares and then deletes the auth user, and everything else cascades:

- Guild: a leader with members hands leadership to the first officer (else the longest-standing member); a guild left empty is disbanded.
- Device tokens: push tickets carry a token but no account reference, so they are deleted explicitly.
- Reports by the player keep their case without the reporter; reports about the player disappear with them.
- Competition rows: handled by the deletion policy of #59 (anonymous published ranks, scores removed before payout).
- The tombstone (a SHA-256 of the account id) is written for 35 days. After restoring any backup run `select public.retention_reapply_erasures()`, which erases again every restored account that has a tombstone.

Settings flow (SET-09, `prototype/map/src/profile/DeleteAccountSheet.tsx`, reached from Account > Delete account): not offered during an adventure; lists what is removed and how many unsynced adventures
go with it; asks for the username (or "delete" without one) to be typed; calls `account_erase`; only after an explicit `ok` does it clear this device (saved adventures, outbox, cached settings, push token key of that account
only; a test fails when a new account-keyed key is not covered) and end the session without the expiry message. A failed or offline call changes nothing locally.
Deviations from the design: the footnote about the undecided retention policy is replaced by the D29 text; the "sign in again first" line is dropped because no re-authentication step exists; the typed word is a design proposal.
Still needed before DELETE-01 can be marked implemented: iPhone evidence of the sheet and of a real deletion on the beta project, and Sign in with Apple token revocation once that sign-in exists (Apple requires it).
Deleting through the Supabase dashboard or admin API also works (the cascade is the same), except that it does not hand over a guild or clear push tickets: use `account_erase` or `erase_account_prepare` first.

## Backup expiry policy (recommended, adopted in D29)

1. Every backup lives at most 30 days: provider backups (the production plan's retention must be 30 days or less; confirm the exact period of the chosen Supabase plan) and our encrypted dumps.
2. State in the privacy policy that erased data can remain in a backup for up to 30 days and is never used for anything else.
3. A restore into a live project is followed by `retention_reapply_erasures()` before the project is reopened; restores happen on an isolated copy first (the rehearsal in the recovery plan).
4. Backups of production are not restored into staging, and staging backups (beta data) are not restored into production.

## Operator steps (all need approval)

1. Fresh `scripts/staging_backup.sh` with the new migration as an argument (rehearsal on a restored copy).
2. Apply migration `202612220001`, after #59's two migrations and #60's `202612210001`.
3. Look at the counts of due rows (queries in `supabase/operations/retention.sql`), then schedule the two jobs from that file.
4. Check `retention_log` the next day (counts only).
