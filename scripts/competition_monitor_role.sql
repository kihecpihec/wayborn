-- Read-only database role for the competition monitor (scripts/competition_watch.py --db-url-env).
-- NOT applied anywhere yet: running it on the hosted project is a hosted write that needs the owner's approval.
-- Replace the placeholder with a generated password in the SQL editor only; never commit or paste a real one.
-- The role can read the tables the monitor counts and the pg_cron job tables. It cannot write, cannot see
-- auth.users, e-mail addresses, push tokens or raw tracks, and the monitor itself prints no player identifiers.
create role wayborn_monitor login password 'REPLACE_WITH_GENERATED_PASSWORD' nosuperuser nocreatedb nocreaterole noinherit;
alter role wayborn_monitor set default_transaction_read_only = on;
alter role wayborn_monitor set statement_timeout = '60s';
grant usage on schema public to wayborn_monitor;
grant select on public.capture_transfers, public.coin_ledger, public.competition_results, public.competition_rewards, public.competition_rosters, public.competition_scores, public.competition_settings, public.competitions, public.expeditions, public.inbox_events, public.inventory, public.profiles, public.progress, public.push_outbox, public.seasons, public.territory, public.wallets to wayborn_monitor;
-- Hosted only (pg_cron). Skip these two lines on a stack without the cron schema.
grant usage on schema cron to wayborn_monitor;
grant select on cron.job, cron.job_run_details to wayborn_monitor;
