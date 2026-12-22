import { useSyncExternalStore } from "react";
import { AccessibilityInfo, Platform } from "react-native";

// One reading of the system setting for the whole app. It is asked for when the app loads, so a screen
// opened later already knows the answer on its first frame and never starts a motion it must not play.
let reduce =
  Platform.OS === "web" && typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;
const listeners = new Set<() => void>();

function set(next: boolean) {
  if (next === reduce) return;
  reduce = next;
  listeners.forEach((listener) => listener());
}

if (Platform.OS !== "web" || typeof window !== "undefined") {
  void AccessibilityInfo.isReduceMotionEnabled().then(set, () => undefined);
  AccessibilityInfo.addEventListener("reduceMotionChanged", set);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
const read = () => reduce;

/**
 * True while the system asks for reduced motion (iOS, Android and the browser's
 * prefers-reduced-motion). Motion then becomes an instant change (DESIGN_GUIDELINES,
 * Motion): the map camera jumps instead of gliding, and tiles and zoom do not animate.
 */
export function useReduceMotion() {
  return useSyncExternalStore(subscribe, read, read);
}
