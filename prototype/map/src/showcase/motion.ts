// Frame timing of the approved motion (design/m10-1/motion.json). Frames are whole steps with no interpolation.
// Pure; no react-native.
export const STRIP_FRAMES = 8;
export const AMBIENT_FRAMES = 12;
export const ENTRANCE_MS = 100;
export const IDLE_MS = 200;
export const ENTRANCE_DURATION_MS = STRIP_FRAMES * ENTRANCE_MS;
export const REVEAL_STEPS = 4;
export const REVEAL_STEP_MS = 40;

export const loopFrame = (elapsedMs: number, frameMs: number, frames: number) => Math.floor(Math.max(0, elapsedMs) / frameMs) % frames;
/** null once a one-shot has finished. */
export const onceFrame = (elapsedMs: number, frameMs: number, frames: number) => {
  const frame = Math.floor(Math.max(0, elapsedMs) / frameMs);
  return frame < frames ? frame : null;
};

export type MotionState = { entrance: number | null; idle: number | null; ambient: number | null };
export const STILL: MotionState = { entrance: null, idle: null, ambient: null };

/**
 * What moves at one moment. `still` (hidden surface or Reduce Motion) draws no effect at all: the composed wearer on
 * the still scene. Ambient waits for an entrance to finish and stops while an adventure is recording.
 */
export function motionAt(elapsedMs: number, options: { still: boolean; recording: boolean; entrance: boolean; ambientMs: number | null }): MotionState {
  if (options.still) return STILL;
  const entrance = options.entrance ? onceFrame(elapsedMs, ENTRANCE_MS, STRIP_FRAMES) : null;
  if (entrance !== null) return { entrance, idle: null, ambient: null };
  return {
    entrance: null,
    idle: loopFrame(elapsedMs, IDLE_MS, STRIP_FRAMES),
    ambient: options.recording || options.ambientMs === null ? null : loopFrame(elapsedMs, options.ambientMs, AMBIENT_FRAMES),
  };
}

/** The part of the 160 x 100 scene shown in a stage, with the character's feet at grid (80, 87). */
export function placeScene(width: number, height: number, footX: number, footY: number) {
  const scale = Math.max(width / 160, height / 125);
  return { scale, left: footX - 80 * scale, top: footY - 87 * scale, width: 160 * scale, height: 100 * scale };
}
