// "Show me my unicorn": a tapped notification or inbox row asks the Map to open the trip's sheet.
import { useSyncExternalStore } from "react";

let asked = false;
const listeners = new Set<() => void>();
const tell = (next: boolean) => {
  if (asked === next) return;
  asked = next;
  listeners.forEach((listener) => listener());
};
export const requestPetSheet = () => tell(true);
export const clearPetRequest = () => tell(false);
export const usePetRequest = () =>
  useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => void listeners.delete(listener); },
    () => asked,
    () => false,
  );
