-- Operator step for the hosted project (not a migration: local and test databases call the function themselves).
-- Run once after 202612310001_pet_trips.sql. A trip then ends within a minute of its time and its notification is queued
-- in the same transaction. Without this job a trip ends when its player next opens the app.
create extension if not exists pg_cron;
select cron.schedule('wayborn-pet-trips', '* * * * *', 'select public.pet_trips_tick()');
-- Stop with: select cron.unschedule('wayborn-pet-trips');
-- Check it works: select jobid, status, return_message from cron.job_run_details order by start_time desc limit 5;
--   select count(*) from public.pet_trip where settled_at is null and due_at < public.economy_now_ms() - 180000;  (should be 0)
