-- Operator step for the hosted project (not a migration: it holds a secret). Run once in the SQL editor after
-- deploying the push-worker function and setting its secrets:
--   supabase secrets set PUSH_WORKER_SECRET=<random 32+ chars> [EXPO_ACCESS_TOKEN=<expo token>]
--   supabase functions deploy push-worker --no-verify-jwt
-- Store the same secret in Vault, then schedule the call. Replace hltnlqwlfswepktnkcvp and the secret name as needed.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select vault.create_secret('<the same PUSH_WORKER_SECRET>', 'push_worker_secret');
select cron.schedule('wayborn-push-worker', '* * * * *', $$
  select net.http_post(
    url := 'https://hltnlqwlfswepktnkcvp.supabase.co/functions/v1/push-worker',
    headers := jsonb_build_object('x-worker-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'push_worker_secret')),
    timeout_milliseconds := 20000);
$$);
-- Stop with: select cron.unschedule('wayborn-push-worker');
-- Retention (operator task): delete read inbox events older than 90 days.
--   delete from public.inbox_events where read_at < now() - interval '90 days';
-- Check it works: select status, count(*) from public.push_outbox group by 1;  (pending rows should drain)
--   select jobid, status, return_message from cron.job_run_details order by start_time desc limit 5;
--   select count(*) from public.push_tickets;  (receipts are checked 15 minutes after sending)
