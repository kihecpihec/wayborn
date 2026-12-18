// "Show on map" (D25 amendment): ask the Map tab to frame an area the player already knows. The area is built only
// from cells inside the player's revealed map, so framing never discloses fog.
import { useSyncExternalStore } from "react";
import { cellToBoundary } from "h3-js";

export type MapFocus = { north: number; south: number; east: number; west: number; nonce: number };

/** The box around the part of `cells` that is revealed on this device, or null when none of it is. */
export function focusBounds(cells: readonly string[], revealed?: ReadonlySet<string>): Omit<MapFocus, "nonce"> | null {
  let north = -90, south = 90, east = -180, west = 180, used = 0;
  for (const cell of cells) {
    if (revealed && !revealed.has(cell)) continue;
    for (const [lat, lng] of cellToBoundary(cell)) {
      north = Math.max(north, lat); south = Math.min(south, lat);
      east = Math.max(east, lng); west = Math.min(west, lng);
    }
    used += 1;
  }
  return used ? { north, south, east, west } : null;
}

let current: MapFocus | null = null;
let nonce = 0;
const listeners = new Set<() => void>();
export function requestMapFocus(bounds: Omit<MapFocus, "nonce">) {
  nonce += 1;
  current = { ...bounds, nonce };
  listeners.forEach((listener) => listener());
}
/** Recentering on the player ends a "Show on map" request. */
export function clearMapFocus() {
  if (!current) return;
  current = null;
  listeners.forEach((listener) => listener());
}
export function useMapFocus(): MapFocus | null {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => void listeners.delete(listener); },
    () => current,
    () => null,
  );
}
