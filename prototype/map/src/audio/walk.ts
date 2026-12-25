// The sounds of an adventure, read from the change of its state like today's vibrations (AUDIO). Pure; no react-native.
import type { foregroundWalk } from "../adventure/foregroundWalk.ts";
import type { SoundId } from "./catalog.ts";

type Session = Pick<ReturnType<typeof foregroundWalk>, "phase" | "track">;
/** A reading older than this was delivered late, for example after unlocking the phone: its loop is on the Map, silently. */
const FRESH_MS = 10_000;

/** `finishing`: finishing pauses the recording first, which is not a pause of the player's. */
export function walkSound(before: Session, after: Session, finishing: boolean): SoundId | null {
  if (before.phase === after.phase) return null;
  if (after.phase === "waiting") return before.phase === "paused" ? "resume" : before.phase === "interrupted" ? null : "start";
  // Only the first accepted fix: a signal that comes back, or a resumed adventure, stays silent.
  if (after.phase === "active") return before.track.position ? null : "gps-found";
  return after.phase === "paused" && !finishing ? "pause" : null;
}

/** A new loop of this adventure, found from a reading that has just arrived. */
export const loopSound = (before: number, loops: number, readAt: number, now: number): SoundId | null =>
  loops > before && now - readAt < FRESH_MS ? "loop-closed" : null;
