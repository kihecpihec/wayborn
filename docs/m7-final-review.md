# M7 — Guilds: final review before deployment

Date: 13 December 2026. Branch `t3/m7-guilds-1`, PR to `dev`. Nothing is deployed. D26 records the owner's answers.

## What changed

- **Decision D26** (`guild-rules-v1`, trial): one guild per player; join by request, open guild or friend invitation;
  Leader / Officer (max 5) / Member; 30 members; 24 h wait after leaving or removal (none after a disband); contribution = ground a member
  holds now; guild area = sum over members (no double counting). Spec: TEAM rules and TEAM-05..14 (TEAM-01..04 unchanged, now executed).
- **Backend**: `supabase/migrations/202612160001_guilds.sql` (additive). 7 tables, 23 client RPCs, 2 service-role functions,
  new inbox kinds, a Guild alert preference and push category. Docs: `docs/m7-guilds.md`.
- **App**: Guild tab (Discover / Overview), guild details (About, Members, Territory), Create and Edit, Invite, inbox Guild
  filter and rows, "Guild news" switch, badge sync of the saved Walker/Runner/Cyclist preference. New route group `guild/`.
  No new dependency or native module.
- **Specs/tests**: `acceptance/guild.test.ts` (25 database cases), `src/guildModel.test.ts` (6), runner `exerciseGuild.ts`
  (child process, `--max-old-space-size=384`), baseline + change record `0035-m7-guilds.json`.

## Evidence (this machine, real local Supabase)

| Check | Result |
| --- | --- |
| `guild.test.ts` under a 384 MB heap cap | 25 / 25 pass (incl. 30-member race, privacy, snapshots, push) |
| `social.test.ts` (M6 regression: friends, feed, inbox, push, receipts) | 30 / 30 pass |
| `specifications.test.ts` TEAM-01..14 + coverage gate | 15 / 15 pass |
| Unit tests | 288 / 288 pass before the M7 spec registration (full run) |
| `typecheck`, `lint`, `build:web` | pass |
| Playwright `navigation`, `map`, `social` | pass (NAV-04/06/07 and the map spec updated: Guild heading is "Discover") |
| `check_docs`, `specifications`, `check_baseline --base-ref HEAD`, `test_baseline` | pass |
| Full `npm run test:acceptance` | **Not green on this machine**: API-*, CAPTURE-*, CLAIM-*, GEO-01 fail with HTTP 503 because the local Edge function is not served here (environment, not caused by M7; they need `supabase functions serve`). Not re-verified against the base commit. Run in CI or with the function served before merging. |

Screenshots and side-by-sides with the 2x exports: `docs/m7-screenshots/` (web renders, not device evidence).

## Not tested

Any iPhone behavior: layout on device, native action sheets, haptics, Reduce Motion, VoiceOver, push delivery of guild alerts, the OTA update
path. The hosted backend: the migration has only run on the local database. Load: `guild_discover` "near" ranks by the viewer's revealed
cells joined to territory; fine at beta size, to be measured before large guild counts.

## Decisions needed / risks

1. **Design**: 12 proposals in `docs/m7-design-proposals.md` (requests, invitations, menus, confirmations, edit, territory, states). Approve or replace.
2. **Weekly standings / "#2 this week"** omitted (M8). Confirm the third stat "Your share" is acceptable.
3. **Guild on the Map**: "Show on map" frames the ground; the Map still shows owner names only (no guild tint or badge). Proposal for M8 or a follow-up.
4. **Player profile guild chip** (SOC-14) not built; needs a visibility rule (friends only?).
5. A member who blocks another member of the same guild still shares the roster with them; only invitations/requests/discovery honour blocks. Reporting exists.
6. Name moderation is report-then-operator (`guild_admin_disband`); no profanity filter.
7. D26 contribution semantics need Hanan's review before M8 scoring (D08 competition snapshots use `guild_snapshot_take`).
8. Installed (M6) apps do not show guild events in their inbox and their badge count includes them until they update; they otherwise keep working.

## Deployment plan (not executed)

1. Apply `202612160001_guilds.sql` to the hosted project (additive, apply first).
2. Redeploy nothing else: the push worker is unchanged and reads the new category through `push_claim`.
3. Publish the OTA update on the current build channel (no native change; fingerprint unchanged; verify with `expo-updates` fingerprint before publishing).
4. Smoke test with two accounts: create, request, accept, leave wait, invite, push, restart.
