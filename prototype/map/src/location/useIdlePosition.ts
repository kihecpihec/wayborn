// The player's position on the open Map without an adventure (D21). A foreground-only reading kept in
// memory for display. This module deliberately knows nothing about the walk session or storage.
import { useCallback, useEffect, useState } from "react";
import { AppState, Linking, Platform } from "react-native";
import * as Location from "expo-location";
import { useFocusEffect } from "expo-router";
import type { Coordinate } from "../geo";
import { adventureUnderway, idleAllowed } from "./idlePosition";
import { afterPrompt, explanationNeeded, nextStep } from "./locationAccess";
import { markLocationExplained, wasLocationExplained } from "./locationExplained";
import { blockedMapLocation, contextualMapLocationRequest } from "./locationExplanation";
import type { MapMode } from "../map/mapScreen";
import { confirmAction } from "../ui";

/** Readings vaguer than this would put the player in the wrong street; the last one is kept. */
const MAX_ACCURACY_M = 100;

export function useIdlePosition(mode: MapMode) {
  const [granted, setGranted] = useState(false);
  const [mapVisible, setMapVisible] = useState(false);
  const [appActive, setAppActive] = useState(() => AppState.currentState !== "background");
  const [position, setPosition] = useState<Coordinate | null>(null);
  // Counts openings of the Map with permission, so the camera returns to the player each time.
  const [openings, setOpenings] = useState(0);

  useFocusEffect(
    useCallback(() => {
      setMapVisible(true);
      return () => setMapVisible(false);
    }, []),
  );
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => setAppActive(state === "active"));
    return () => subscription.remove();
  }, []);

  // Read, never ask: permission may have changed in onboarding or in the system settings.
  useEffect(() => {
    if (!mapVisible || !appActive) return;
    let live = true;
    void Location.getForegroundPermissionsAsync().then(
      (permission) => {
        if (!live) return;
        setGranted(permission.granted);
        // A phone that already granted access needs no explanation later (ACCESS-04).
        if (permission.granted) void markLocationExplained();
        if (permission.granted) setOpenings((count) => count + 1);
        else setPosition(null);
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [mapVisible, appActive]);

  // An adventure shows its own points; nothing from before it may reappear after it.
  if (position && adventureUnderway(mode)) setPosition(null);

  const allowed = idleAllowed({ mode, granted, mapVisible, appActive });
  useEffect(() => {
    if (!allowed) return;
    let live = true;
    let subscription: Location.LocationSubscription | undefined;
    const read = (location: Location.LocationObject): Coordinate | null =>
      (location.coords.accuracy ?? 0) <= MAX_ACCURACY_M
        ? { latitude: location.coords.latitude, longitude: location.coords.longitude }
        : null;
    // A recent reading shows the player at once; any watched reading replaces it.
    void Location.getLastKnownPositionAsync({ maxAge: 60_000, requiredAccuracy: MAX_ACCURACY_M }).then(
      (location) => {
        const point = location && read(location);
        if (live && point) setPosition((current) => current ?? point);
      },
      () => undefined,
    );
    void Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, distanceInterval: 5 },
      (location) => {
        const point = read(location);
        if (live && point) setPosition(point);
      },
    ).then(
      (value) => {
        if (live) subscription = value;
        else value.remove();
      },
      () => undefined,
    );
    return () => {
      live = false;
      subscription?.remove();
    };
  }, [allowed]);

  /** Recenter without a permission: explain once, then ask; a blocked one points to Settings. */
  const askToLocate = useCallback(async () => {
    try {
      const reading = await Location.getForegroundPermissionsAsync();
      let step = nextStep(reading);
      if (step === "ask") {
        if (explanationNeeded(true, await wasLocationExplained())) {
          if (!(await confirmAction(contextualMapLocationRequest))) return;
          await markLocationExplained();
        }
        const result = afterPrompt(await Location.requestForegroundPermissionsAsync());
        step = result === "granted" ? "proceed" : result === "blocked" ? "blocked" : "ask";
      } else if (step === "blocked") {
        // A browser manages its own permission; there is no settings page to open.
        if ((await confirmAction(blockedMapLocation)) && Platform.OS !== "web") await Linking.openSettings();
        return;
      }
      if (step === "proceed") setGranted(true);
    } catch {
      // Location services are unavailable: the Map stays as it is.
    }
  }, []);

  return { position, granted, openings, askToLocate };
}
