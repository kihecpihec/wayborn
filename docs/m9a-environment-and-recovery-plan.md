# Environment separation and recovery plan (14 December 2026)

Plan only. Nothing was provisioned, purchased, migrated, deleted or deployed. The hosted queries behind the "current state" section were read-only.
Covers audit items P0-4 (environments and release pipeline), P0-5 (backup, restore, kill switches) and part of P1-13. Decisions are recorded as D28 in the
[decision register](decisions/README.md).

## 1. Decisions this plan implements (approved 14 December 2026)

| Decision | Consequence for this plan |
| --- | --- |
| Production Supabase is a **separate project** from the current beta/staging project | A new project; the current one becomes staging |
| **Preserve beta data in staging**, plan a **fresh production world**; do not delete or migrate player data yet | No data copy to production. Production starts empty. Staging is never wiped without a new decision |
| iOS first, Android deferred | One platform in the release pipeline; no FCM, no Play setup |
| Sign in with Apple alongside Google and email | Apple and Google credentials must exist per environment (section 4) |
| Raw GPS samples kept at most 90 days (proposed, to be documented) | Backups, restore and deletion policy must agree with it (section 6) |

## 2. Current state (verified read-only on 14 December 2026)

| Item | Finding |
| --- | --- |
| Hosted project | One project, "Wayborn", ref `hltnlqwlfswepktnkcvp`, eu-west-1, Postgres 17, 19 MB, 15 of 15 migrations applied, 5 users, no preview branches |
| Plan and backups | `backups list` returns **no backups**, `pitr_enabled: false`. That is consistent with the Free plan, so there is currently nothing to restore from. Confirm the plan in the dashboard (the CLI does not show it) |
| Scheduled jobs | `wayborn-competition-tick` (5 min), `wayborn-push-worker` (1 min), `wayborn-expire-staged-chunks` (hourly), all active and succeeding. The staged-chunk cleanup is confirmed (the audit had it as unverified) |
| Edge functions | `expeditions` v5 (deployed 10 Dec 22:37 UTC, after the last code change at 22:06 UTC, so no drift) and `push-worker` v1. Both were deployed by hand from temporary directories, so there is no repeatable, reviewed deploy |
| App builds | `development`, `beta` and `beta-android` profiles embed this one project's URL and key. The `production` profile embeds none (its values must come from an EAS "production" environment; not verified) |
| Repository | Public, no branch protection, no rulesets; `main` untouched since PR #12 |
| Hidden coupling | The `expeditions` function imports app source (`prototype/map/src/rules`, `contracts`). A refactor of those folders changes the deployed function, so Hanan's cleanup PR must be checked against `deno check` and a function deploy before it merges |
| Account-specific seed | `202612130001_personalization.sql` grants the Founder's Crown to two hard-coded user ids. They will not exist in a fresh production project (section 7) |

## 3. Target topology

| | Local | **Staging** (current project, renamed "Wayborn Staging") | **Production** (new project) |
| --- | --- | --- | --- |
| Purpose | Development and CI (Docker) | TestFlight beta, rehearsals, load tests, restore and reset drills, release candidates | Public App Store users |
| Data | Disposable | Existing beta data **preserved**; no wipe without a decision | Fresh world: no migrated players |
| App build | `development` client | `beta` (bundle `app.wayborn.beta`, scheme `wayborn-beta`, channel `beta`) | `production` (bundle `app.wayborn`, scheme `wayborn`, channel `production`) |
| Deploys | Manual | Automatic on merge to `dev` (migrations, functions) once the pipeline exists | Manual approval from `main` only |
| Test controls (`competition_settings`) | Allowed | **Allowed on staging only**, so Season 1 and resets can be rehearsed with real timers | Never |
| Backups | None | Daily if on Pro, plus a periodic logical dump (section 6) | Daily plus point-in-time recovery |
| Region | n/a | eu-west-1 | eu-west-1 recommended, for parity with staging so load-test numbers transfer. Region cannot change later; Frankfurt is closer to Slovenia, both are EU. Your call |

Staging gets the test-control row; production must never receive one. That is the main reason for a separate project: until now every rehearsal had to avoid the only hosted database.

## 4. Configuration and secrets per environment

Nothing secret goes in the repository. Publishable keys are public by design but should still come from the environment, not from `eas.json`.

| Setting | Staging | Production | Where it lives |
| --- | --- | --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL`, `..._PUBLISHABLE_KEY` | current values | new project values | EAS environments (`preview` for beta, `production`), not `eas.json` |
| `PUSH_WORKER_SECRET` | existing | new, random | Edge function secret and Vault (the cron job reads it) |
| Service role key | never leaves Supabase and the Edge runtime | same | Supabase |
| Google sign-in | existing Web client | **new client or an added redirect**: `https://<production-ref>.supabase.co/auth/v1/callback` plus the app scheme `wayborn://auth/callback` | Google Cloud, Supabase Auth |
| Sign in with Apple | Services ID, key (`.p8`), Team ID | the same Apple Developer account with its own Services ID and key per Supabase project | Apple Developer, Supabase Auth |
| Email (Resend) | `noreply@wayborn.ismarr.eu` | decide: same sender domain with a separate API key, or a Wayborn domain | Resend, Supabase Auth SMTP |
| Auth settings | recorded as in P1-8 | identical, reviewed: password length, rate limits, redirect allow list, JWT lifetime, CAPTCHA if chosen | dashboard, then a dated snapshot in `docs/` |
| Apple push key | existing (EAS credentials) | the same key works for both bundle ids | EAS |
| GitHub secrets | `SUPABASE_ACCESS_TOKEN`, staging DB password, `EXPO_TOKEN` | production token and DB password only in a protected GitHub "production" environment with required reviewer | GitHub |

A guard that fails the build when a `production` build is pointed at the staging project (a unit test on `app.config.ts` plus a startup assertion) is part of S2 below.

## 5. Release and migration flow

1. A PR runs the existing CI on a clean local Supabase (unchanged).
2. Merge to `dev`: CI applies migrations to **staging** with `db push --linked`, deploys both functions from the repository with a script (replacing the temporary-directory deploys), and publishes the OTA to beta testers. A failed migration stops the job before the OTA step.
3. A release candidate is a commit on `dev` that has passed the staging checks: the competition monitor `preflight`, the device matrix on that build, and a restore drill within the last 30 days.
4. Promotion to `main` is a reviewed PR from `dev`, with branch protection and required checks. Merging it starts a **manual** job in the protected "production" environment: dry-run `db push`, approval, migrate, deploy functions, then build/submit the production app.
5. Rollback: the app rolls back by publishing the previous OTA on the same channel (never "roll back to embedded", per the M3 recovery note); functions roll back by redeploying the previous commit; migrations are forward-only, so a faulty one is fixed by a new migration, or by a point-in-time restore for data damage (section 6).
6. Every deployment writes a record in the style of `docs/testing/m8-hosted-deployment.md` (counts and checksums before and after).

## 6. Backup and recovery plan

Targets (proposed, to approve): production data loss window (RPO) of 5 minutes with point-in-time recovery, restore time (RTO) of 2 hours. Staging: 24 hours and best effort. The beta period itself can accept the staging targets.

| Layer | What | When |
| --- | --- | --- |
| Provider backups | Daily backups (Pro plan) and point-in-time recovery (production only; it requires at least a Small compute size) | Before production launch; **staging holds the beta data you asked to preserve, so it needs at least one off-provider copy now** |
| Logical dump | `supabase db dump` of schema and data, encrypted before storage, kept off the laptop and off Supabase. Contains personal data, so access is limited and retention matches D28 | Now for staging (free, a few minutes), weekly afterwards |
| Restore drill | Restore into a throw-away project (never in place first), run the `competition_watch.py preflight` snapshot against it, compare counts and checksums with the source, time every step, write the result in `docs/testing/` | Staging before production exists; production once before the public launch; then every 30 days |
| Edge functions and cron | Recreated from the repository by script; the cron statements move into `supabase/operations/` (the competition tick is only in a deployment note today) | Part of S2 |
| Kill switches | A small `feature_switch` table read through an RPC (capture, sync intake, competitions, push, sign-up), with a "paused" state in the app. Existing recorded walks stay queued on the phone | Part of S5 |
| Deleted accounts in backups | A backup keeps deleted data until it expires. State the maximum (the shorter of the backup retention and 30 days) in the privacy policy; never restore deleted accounts back into production without re-applying deletions | With D28 and the deletion work |
| Scheduler failure | Read-only monitor and runbook already prepared: [competition monitoring](testing/m9a-competition-monitoring.md) | Done |

## 7. Costs

Prices from the providers' public pages on 14 December 2026 as found by search; several third-party mirrors disagree by a few dollars, so **confirm each figure on the vendor page before approving**. Amounts exclude tax and usage beyond the included allowance.

| Item | Needed when | Approx. monthly | Note |
| --- | --- | --- | --- |
| Supabase staging on the Free plan | now | $0 | Free projects have no backups and pause after a week of inactivity; acceptable only if the logical dump exists. The plan applies per organization, so a Free staging project and a Pro production project need two organizations |
| Supabase Pro organization | production | $25 | Includes $10 compute credit and daily backups, per the [Supabase pricing](https://supabase.com/pricing) |
| Compute | production | Micro about $10 (covered by the credit for one project); Small about $15 | [Compute usage](https://supabase.com/docs/guides/platform/manage-your-usage/compute) |
| Point-in-time recovery | production, before the public launch | about $100 (7 days) | [PITR usage](https://supabase.com/docs/guides/platform/manage-your-usage/point-in-time-recovery); not covered by the spend cap; needs Small compute or larger |
| Second project in the same Pro organization (if staging moves there too) | optional | about $10 to $15 more | Gives staging daily backups and no pause |
| Expo EAS | before launch | $0 now; Starter $19 plus usage ($45 build credit, updates for 3,000 monthly users) | [EAS plans](https://docs.expo.dev/billing/plans/); Production is $199 plus usage and is not needed at launch |
| Apple Developer Program | already held for TestFlight | $99 per year | Also covers Sign in with Apple and push |
| Email (Resend) | before launch | $0 to about $20 | Check the free tier's daily limit against expected sign-ups |
| Domain, privacy policy page, status page | before launch | about $1 to $3 | A static page on GitHub Pages is free |
| Error reporting | before launch | $0 to $26 | EAS Observe is included from Starter; Sentry's free tier is an alternative |

| Scenario | Monthly total | What you get |
| --- | --- | --- |
| **Lean** (until the public launch) | about $25 to $35 | Production on Pro with daily backups, staging Free, weekly logical dumps |
| **Recommended at launch** | about $140 to $155 | Pro, production on Small with 7-day PITR, staging in the same organization, EAS Starter |
| **Comfortable** | about $170 or more | Adds a 14-day PITR window (about $200) or larger compute if the load test (P1-3) asks for it |

Nothing here is purchased. A Pro organization and PITR are only needed when the production project is created for launch; the lean scenario is enough to rehearse the whole pipeline.

## 8. Manual setup I need from you (nothing is done until you approve)

In order, with rough time:

1. **Confirm the plan and billing owner** in the Supabase dashboard (Organization, Billing) and tell me whether the current organization is Free (5 minutes).
2. **Approve the cost scenario** (lean now, recommended at launch).
3. **Create the production project** (10 minutes): choose organization, name "Wayborn Production", region, a strong database password stored in your password manager. Send me only the project ref. Do not paste keys or passwords into the chat; I will ask for secrets through the secure prompt when a step needs them.
4. **Create GitHub secrets and a protected "production" environment** (15 minutes): `SUPABASE_ACCESS_TOKEN`, staging and production DB passwords, required reviewer = you. I can list the exact names.
5. **Sign in with Apple** (30 minutes): Apple Developer Services ID, key with Sign in with Apple enabled, Team ID; enter them in each Supabase project's Auth provider.
6. **Google sign-in**: add the production callback and redirect to the Google client (10 minutes).
7. **EAS environments**: create `production` variables for the production URL and key with `eas env:create` (5 minutes; I provide the commands).
8. **Rename the current project** to "Wayborn Staging" (cosmetic, optional; the ref does not change).
9. **Legal and retention text** (D28): privacy policy and terms with your name or entity and a support address (separate task, needs your review).

What I can do without any of this: the logical dump of staging (with your go-ahead for a database export), the deploy and migration scripts, the CI changes behind a disabled production job, the `app.config.ts` environment guard, the cron SQL files, kill-switch design, and the restore-drill script and record template.

## 9. Work packages (Sonnet, after your approval)

| ID | Task | Depends on | Notes |
| --- | --- | --- | --- |
| S2a | Backend deploy scripts, cron SQL in `supabase/operations/`, staging deploy job, deployment record template | none | Touches `.github/` and `supabase/` only |
| S2b | Environment guard and EAS variable move, production profile hardening | step 7 | `app.config.ts`, `eas.json`, one test. Avoid the folders Hanan is refactoring |
| S2c | Branch protection and required checks | owner approval | Repository settings via `gh`, reversible |
| S2d | Staging logical dump and first restore drill | step 1 | Needs a place to keep the encrypted dump |
| S2e | Production bootstrap runbook: apply migrations, create nothing else, schedule Season 1 through the explicit function, grant the Founder's Crown by a service-only operator step instead of hard-coded ids | step 3 | Needs a small follow-up migration (new, never an edit of an applied one) |
| S5 | `feature_switch` table, RPC and client "paused" handling | S2a | Needs design for the paused state (Astra A7) |

## 10. Risks and open questions

- **No backup exists today for the hosted data.** Until step 1 and the dump (S2d) are done, a mistaken migration or a deleted row on the only project has no recovery path. This is why the dump comes first.
- **Founder's Crown:** two user ids are hard-coded in an applied migration. In a fresh production world the founders sign up with new ids. The bootstrap needs an explicit grant (S2e), not a migration edit.
- **Production season bootstrap:** every project begins with the open-ended "Beta preseason" row from the M8 migration. Production should either use that row for a short soft launch, or start Season 1 immediately with `season_launch_official` (confirmation phrase, a Monday at least 24 hours ahead). Decide before the first production player.
- **Overlap with Hanan's cleanup:** nothing in S2a, S2c or S2d touches `prototype/map/src`. S2b edits `app.config.ts` and `eas.json` only. Review his PR before any change under `prototype/map/src/rules`, `contracts` or the function imports.
- **Beta testers on staging:** they remain on the `beta` build and the staging project after launch. State this in the TestFlight notes so nobody expects beta progress in the App Store build.
- **Data-subject requests during the preserve period:** deletion (P0-1) must also work on staging while beta data is kept.

## 10. First backup and restore rehearsal (14 December 2026)

Done before the two #59 migrations (`202612200001_competition_integrity`, `202612200002_activity_duration`) reach the hosted project.

| Step | Result |
| --- | --- |
| Logical dump of the hosted `public`, `auth` and `storage` schemas and data (read-only, `scripts/staging_backup.sh`) | Succeeded; 91 tables |
| Restore into an isolated throwaway local PostgreSQL 17 container (never the hosted project, never the local development stack) | Schema and data restored with zero errors |
| Row counts of all 91 tables, hosted against restored | Identical for every data table. Only the two managed migration-tracking tables differ (`auth.schema_migrations`, `storage.migrations`), because the container image creates those itself |
| #59's two migrations applied to the restored copy in one transaction each | Both applied cleanly; counts unchanged |
| Encryption | AES-256 symmetric GPG; decryption verified; SHA-256 recorded next to the archive |

Where the copy lives: `~/wayborn-backups/` on the owner's computer, outside the repository, mode 700. The passphrase is in `passphrase.txt` in the same directory; **move a copy into a password manager and keep it away from the archive**, because losing it makes the archive useless. The archive holds player data (e-mail addresses, tracks), so never upload it to the repository, an issue or a chat.

Findings:

- The hosted dump writes `ALTER COLUMN ... SET (pg_attver=...)` for 706 columns, which PostgreSQL rejects on restore. The script strips them; they are Supabase bookkeeping and carry no data.
- The dump needs no database password: the CLI creates a temporary login role.
- This is a logical dump from a Free project, not a provider backup. It is point-in-time as of the dump and loses everything after it. Repeat it before every hosted migration or function deployment (`scripts/staging_backup.sh [migration.sql ...]`, the extra files being rehearsed on the restored copy first).
- It does not cover Vault secrets, Edge Function secrets, cron job definitions and the `extensions` and `vault` schemas. The cron SQL is in the competition runbook; secrets are re-entered from their sources.

