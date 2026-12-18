import { useState, useCallback } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import * as Location from "expo-location";
import { useOnline } from "../useOnline";
import { locate, type AreaHint } from "./areaLookup";

// Existing foreground permission only. No reverse-geocoding service and no writes on a GPS change.
export function useAreaHint(enabled: boolean) {
  const online = useOnline();
  const [hint, set] = useState<AreaHint | null>(null);
  useFocusEffect(
    useCallback(() => {
      set(null);
      if (!enabled || !online || AppState.currentState === "background") return;
      let live = true;
      const stop = () => {
        live = false;
        set(null);
      };
      const sub = AppState.addEventListener("change", (state) => {
        if (state !== "active") stop();
      });
      void (async () => {
        if (!(await Location.getForegroundPermissionsAsync()).granted || !live) return;
        const fix = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (!live || fix.mocked || Math.abs(Date.now() - fix.timestamp) > 30000) return;
        set(locate(fix.coords.latitude, fix.coords.longitude, fix.coords.accuracy));
      })().catch(() => {
        /* Manual selection stays available. */
      });
      return () => {
        live = false;
        sub.remove();
      };
    }, [enabled, online]),
  );
  return online && enabled ? hint : null;
}
