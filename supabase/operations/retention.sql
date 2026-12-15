-- Operator step for the hosted project (not a migration; applied to the beta project on 15 December 2026). It makes the daily retention jobs run, and they
-- delete data (raw GPS samples older than 90 days, old terminal push records, resolved reports older than 12 months).
-- Apply only after the owner approves, after migration 202612220001, and after a fresh encrypted backup
-- (scripts/staging_backup.sh). Look at what is due first with the read-only queries below.
--
-- What would be deleted by the next run (counts only):
--   select count(*) as chunks_due, count(distinct (e.user_id, e.id)) as adventures_due
--   from public.expeditions e join public.expedition_chunks c on c.user_id = e.user_id and c.expedition_id = e.id
--   where c.expires_at is null and e.received_at < (extract(epoch from now() - interval '90 days') * 1000)::bigint;
--
-- Daily, quiet hour (UTC). Each call deletes at most 2000 chunk rows; the second line drains a backlog the first night
-- and does nothing afterwards.
select cron.schedule('wayborn-retention-samples', '23 3 * * *', $$
  select public.retention_purge_raw_samples(2000);
  select public.retention_purge_raw_samples(2000);
$$);
select cron.schedule('wayborn-retention-operational', '41 3 * * *', 'select public.retention_purge_operational()');
-- Stop with: select cron.unschedule('wayborn-retention-samples'); select cron.unschedule('wayborn-retention-operational');
--
-- Restoring a backup into a live project. A backup taken before an erasure holds neither the erasure nor its record, so
-- the records must be carried over from the database being replaced:
--   1. BEFORE restoring, save them (hashes only):  select encode(user_hash, 'hex'), erased_at from public.erasure_tombstones;
--   2. Restore.
--   3. Load them back, one row each:
--        insert into public.erasure_tombstones (user_hash, erased_at) values (decode('<hex>', 'hex'), '<erased_at>') on conflict do nothing;
--   4. select public.retention_reapply_erasures();  then reopen the project.
-- If the old database cannot be read, erasures made after the backup cannot be replayed automatically: tell the owner,
-- who must repeat those requests before reopening.
-- Check: select * from public.retention_log order by id desc limit 10;   (counts only, no identifiers)
select jobid, jobname, schedule, active from cron.job where jobname like 'wayborn-retention-%';
