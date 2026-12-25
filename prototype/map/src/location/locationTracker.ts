import * as Location from "expo-location";
import { createTracker, type PlatformLocation } from "./trackerCore";
import { settleAccess, type LocationAccessResult } from "./locationAccess";

/** The browser cannot record in the background: leaving the page interrupts the adventure. */
export const backgroundTracking = false;

let subscription: Location.LocationSubscription | undefined;
let publish: (locations: PlatformLocation[]) => void = () => undefined;
let fail: () => void = () => undefined;

const tracker = createTracker({
  isRunning: async () => subscription !== undefined,
  end: async () => {
    subscription?.remove();
    subscription = undefined;
  },
  begin: async () => {
    subscription = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, timeInterval: 2000 },
      (location) => publish([location]),
      () => fail(),
    );
  },
});
publish = tracker.deliver;
fail = tracker.fail;

export const startTracking = tracker.start;
export const resumeTracking = tracker.resume;
export const stopTracking = tracker.stop;
export const discardStaleTracking = tracker.discardStale;

export function ensureLocationAccess(): Promise<LocationAccessResult> {
  return settleAccess(Location.getForegroundPermissionsAsync, Location.requestForegroundPermissionsAsync);
}
