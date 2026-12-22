// The app's motion timings in milliseconds, and the pure sums behind the animated components
// (motion.tsx). Interface motion answers an action, so everything here stays under 600 ms.
export const motionMs = {
  /** A control answers the finger. */
  press: 90,
  release: 200,
  /** A check mark, a turned chevron, a sheet leaving. */
  quick: 180,
  /** Content that replaces other content; a selection sliding to its new place. */
  enter: 240,
  /** A sheet rising. */
  sheet: 300,
  /** A reward piece landing in its scene. */
  land: 420,
  /** A progress track or a balance moving to its new value. */
  fill: 560,
} as const;

/** Points a released drag must pass, or the speed (points per ms) of a flick, to dismiss a sheet. */
export const DISMISS_DISTANCE = 30;
const DISMISS_SPEED = 0.5;

/** Whether letting go of a sheet's handle dismisses it. A drag back up never does. */
export const dismisses = (dy: number, vy: number) => dy > DISMISS_DISTANCE || (dy > 8 && vy > DISMISS_SPEED);

/** The whole number shown part of the way from one balance to the next; exact at both ends. */
export function countStep(from: number, to: number, progress: number) {
  if (progress >= 1) return to;
  if (progress <= 0) return from;
  return Math.round(from + (to - from) * progress);
}
