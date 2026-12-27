import { useCallback, useEffect, useReducer, useState } from "react";
import * as Location from "expo-location";
import { Coordinate, Fix } from "./geo";
import { initial, walkReducer } from "./walkState";

export function useWalk() {
  const [walk, dispatch] = useReducer(walkReducer, initial);
  const [source, setSource] = useState<"gps" | "spoof">("gps");
  const fix = walk.position;
  const [status, setStatus] = useState("Requesting location permission…");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!walk.running) return;
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      dispatch({ type: "tick", seconds: (now - last) / 1000 });
      last = now;
    }, 1000);
    return () => clearInterval(id);
  }, [walk.running]);
  useEffect(() => {
    if (source !== "gps") return;
    let cancelled = false;
    let subscription: Location.LocationSubscription | undefined;
    async function start() {
      setStatus("Finding your location…");
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (cancelled) return;
        if (permission.status !== "granted") {
          setStatus("Location permission denied. Allow location, then retry.");
          return;
        }
        const watcher = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            distanceInterval: 3,
            timeInterval: 2000,
          },
          (location) => {
            if (cancelled) return;
            const next: Fix = {
              ...location.coords,
              timestamp: location.timestamp,
              receivedAt: Date.now(),
              // Simulated routes stay usable while developing the app.
              mocked: !__DEV__ && location.mocked === true,
            };
            dispatch({ type: "fix", fix: next });
            setStatus(
              next.mocked
                ? "Simulated location detected · progress is not counted"
                : next.accuracy === null ||
                    !Number.isFinite(next.accuracy) ||
                    next.accuracy < 0 ||
                    next.accuracy > 50
                  ? "Weak GPS · waiting for a more accurate fix"
                  : "",
            );
          },
          (error) => {
            if (!cancelled) {
              dispatch({ type: "interrupt" });
              setStatus(`GPS unavailable: ${error}`);
            }
          },
        );
        if (cancelled) watcher.remove();
        else subscription = watcher;
      } catch (error) {
        if (!cancelled) {
          dispatch({ type: "interrupt" });
          setStatus(
            error instanceof Error
              ? error.message
              : "Could not start GPS. Please retry.",
          );
        }
      }
    }
    void start();
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [source, retry]);
  const spoof = useCallback((point: Coordinate) => {
    // Starts a fresh walk and moves the marker without granting progress.
    dispatch({ type: "place", point });
    setSource("spoof");
    setStatus("Developer coordinates active · GPS disconnected");
  }, []);
  const enableGPS = useCallback(() => {
    dispatch({ type: "reset" });
    setSource("gps");
    setRetry((value) => value + 1);
  }, []);
  return { walk, source, fix, status, spoof, enableGPS, dispatch };
}
