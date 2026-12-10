# M3 recovery strategy

For the two M3 database migrations. Written 10 December 2026.

## Phone database (SQLite `user_version` 2 to 3)

**Limit: it only goes forward.** M2 code accepts versions 0 to 2 and refuses a version 3 database
("Storage unavailable"). It deletes nothing, but saved and unsynced walks cannot be read until M3 or
later code runs again. There is no down-migration, and one cannot be added to the M2 bundle already
inside TestFlight build 3.

**What protects the data**

- The upgrade is one transaction. A failure at any point leaves version 2 untouched (MODE-10).
- `expo-updates` rolls back by itself only when a new update crashes before its content has appeared
  ([error recovery](https://docs.expo.dev/eas-update/error-recovery/)). The walk database is opened by
  signed-in screens, after the startup screen has rendered, so an automatic rollback should not follow
  an upgrade. This is read from the documentation and code, not tested on a device.

**Rules once M3 has been published to `beta`**

1. Never run `eas update:rollback`, and never republish an M2 update or "roll back to embedded".
2. Fix forward through `dev`. A revert must keep `walkStorage.ts` at version 3.
3. To switch Run and Cycle off, ship an update that offers only Walk in the chooser. Keep the version 3
   storage and the sync code, so recorded runs and rides still upload.
4. Testers must not delete or reinstall the app to fix a problem. That erases walks not yet synced.

**If a phone does show "Storage unavailable"**: keep the app installed, connect to the network, open it,
wait half a minute, close it fully and open it again. It downloads the newest update on launch and
applies it on the next one. If it persists, publish a fixed update; the data is still on the phone.

## Hosted database (`202612100001_activity_modes.sql`)

**Limit: the old constraint cannot come back once a Run or Cycle has been accepted**, because those
rows would violate it. The migration changes no existing row.

- Keep the migration. M2 apps and the M2 function work with it.
- Roll the function back only before an M3 app is distributed. After that fix forward, because the M2
  function rejects Run and Cycle permanently and the app does not retry a rejected adventure.
- Never reset the database, and never delete accepted adventures to narrow the constraint.
