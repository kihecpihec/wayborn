// Idle positioning rules (D21, MAP-07..10). Pure. The Map shows the player without an adventure;
// that reading is for display only and never reaches the adventure session, storage, fog or XP.
import type { Coordinate } from "../geo";
import type { MapMode } from "../map/mapScreen";

/** An adventure's own last accepted point is what the Map shows in these states. */
export const adventureUnderway = (mode: MapMode) =>
  mode === "recording" || mode === "paused" || mode === "interrupted" || mode === "recovery";

/** The position is read only for a visible Map in the foreground, with permission and no adventure. */
export function idleAllowed(input: { mode: MapMode; granted: boolean; mapVisible: boolean; appActive: boolean }) {
  return input.granted && input.mapVisible && input.appActive && (input.mode === "idle" || input.mode === "finished");
}

export function shownPosition(mode: MapMode, adventure: Coordinate | null, idle: Coordinate | null) {
  return adventureUnderway(mode) ? adventure : (idle ?? adventure);
}
