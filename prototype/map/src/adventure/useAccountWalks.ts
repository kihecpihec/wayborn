import { useEffect, useMemo, useSyncExternalStore } from "react";
import { createAccountWalkStore } from "../storage/accountWalkStore";
import { useSeason } from "../competition/useSeason";
import { territoryForSeason } from "../competition/model";
import { openWalkDatabase } from "../storage/walkDatabase";
import { migrateWalkStorage } from "../storage/walkStorage";

let database: ReturnType<typeof openWalkDatabase> | undefined;
/** The one migrated walk database connection of this app run (null where there is no durable storage). */
export function sharedWalkDatabase() {
  if (!database) {
    const opening = openWalkDatabase().then(async (db) => {
      if (db) await migrateWalkStorage(db);
      return db;
    });
    database = opening;
    void opening.catch(() => {
      if (database === opening) database = undefined;
    });
  }
  return database;
}

export function useAccountWalks(accountId: string) {
  const controller = useMemo(
    () => createAccountWalkStore(accountId, sharedWalkDatabase),
    [accountId],
  );
  const snapshot = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getSnapshot,
  );
  useEffect(() => {
    void controller.load();
    return () => controller.dispose();
  }, [controller]);
  // Apply the same season boundary to the map, results and inbox. Keep the
  // raw snapshot so a bad offline phone clock cannot erase ownership.
  const frontier = useSeason();
  return useMemo(
    () => ({
      ...snapshot,
      frontier,
      territory: territoryForSeason(snapshot.territory, frontier.now, frontier.season?.id),
      refresh: controller.refresh,
      retry: controller.load,
      retryClock: controller.retryClock,
      settle: controller.settle,
      discardRejected: controller.discardRejected,
    }),
    [snapshot, controller, frontier],
  );
}
