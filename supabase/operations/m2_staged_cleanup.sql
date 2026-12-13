-- Apply only after approval and after the M2 migrations, as the database administrator.
-- Enable Supabase Cron (pg_cron) in the dashboard first if it is not installed.
-- A repeated call with this job name updates the existing job instead of duplicating it.
select cron.schedule(
  'wayborn-expire-staged-chunks',
  '17 * * * *',
  'select public.expire_staged_chunks()'
);

select jobid, jobname, schedule, active
from cron.job where jobname = 'wayborn-expire-staged-chunks';
