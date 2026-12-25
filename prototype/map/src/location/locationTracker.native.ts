import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { advertisedLocationUse } from "./locationExplanation";
import { createTracker, type PlatformLocation } from "./trackerCore";
import { settleAccess, type LocationAccessResult } from "./locationAccess";

/** The native build records with the screen locked or another app open (D19). */
export const backgroundTracking = true;

const TASK = "wayborn-adventure-location-v1";

const tracker = createTracker({
  now: Date.now,
  isRunning: () => Location.hasStartedLocationUpdatesAsync(TASK),
  end: () => Location.stopLocationUpdatesAsync(TASK),
  begin: () =>
    Location.startLocationUpdatesAsync(TASK, {
      // `High` asks iOS for "nearest ten metres"; capture joins passes 25 m apart, so it needs the best fix.
      accuracy: Location.Accuracy.Highest,
      timeInterval: 2000,
      // Every reading, moving or not. Android otherwise waits for 25 to 50 m of movement, which at walking
      // speed is longer than the 15 s gap: every reading would start a new segment and nothing would count.
      distanceInterval: 0,
      activityType: Location.ActivityType.Fitness,
      pausesUpdatesAutomatically: false,
      // iOS: the blue status-bar pill tells the player that Wayborn is recording.
      showsBackgroundLocationIndicator: true,
      // Android: a visible foreground service keeps recording alive while another app is open.
      foregroundService: advertisedLocationUse.notification,
    }),
});

// Top level on purpose: the system can start the task before any screen exists.
TaskManager.defineTask<{ locations: PlatformLocation[] }>(TASK, async ({ data, error }) => {
  if (error) tracker.fail();
  else if (data?.locations?.length) tracker.deliver(data.locations);
});

export const startTracking = tracker.start;
export const resumeTracking = tracker.resume;
export const stopTracking = tracker.stop;
export const discardStaleTracking = tracker.discardStale;

export function ensureLocationAccess(): Promise<LocationAccessResult> {
  return settleAccess(Location.getForegroundPermissionsAsync, Location.requestForegroundPermissionsAsync);
}
