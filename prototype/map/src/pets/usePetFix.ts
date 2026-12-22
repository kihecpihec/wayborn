// The precise position for a capture, read only while the capture sheet is open. It never touches the walk session:
// an adventure keeps its own samples, and this position is kept in memory only.
import { useEffect, useState } from "react";
import * as Location from "expo-location";
import { petFix, steadyFix, usableFix, type PetFix } from "./model";

const POLL_MS = 3_000;

export function usePetFix(open: boolean): PetFix | null {
  const [fix, setFix] = useState<PetFix | null>(null);
  const [now, setNow] = useState(0);
  if (!open && fix) setFix(null);
  useEffect(() => {
    if (!open) return;
    let live = true;
    let latest = Date.now();
    let subscription: Location.LocationSubscription | undefined;
    const take = (location: Location.LocationObject) => {
      // A position another app made up is never used.
      if (!live || location.mocked) return;
      latest = Date.now();
      const next = petFix({ ...location.coords, timestamp: location.timestamp }, latest);
      setNow(latest);
      setFix((shown) => steadyFix(shown, next, latest));
    };
    void Location.watchPositionAsync({ accuracy: Location.Accuracy.BestForNavigation, distanceInterval: 0, timeInterval: 1000 }, take).then(
      (value) => {
        if (live) subscription = value;
        else value.remove();
      },
      () => undefined,
    );
    // Standing still can end the updates; ask again before the last reading grows old.
    const timer = setInterval(() => {
      setNow(Date.now());
      if (Date.now() - latest < POLL_MS) return;
      latest = Date.now();
      void Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.BestForNavigation }).then(take, () => undefined);
    }, 1000);
    return () => {
      live = false;
      clearInterval(timer);
      subscription?.remove();
    };
  }, [open]);
  return open && usableFix(fix, now) ? fix : null;
}
