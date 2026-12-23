// What the unicorn does while it stands with you (design/pets, "At rest"): it blinks, flicks an ear, looks down, swishes
// its tail and, on open ground, hops. Whole poses shown one after another, never blended. Pure; no react-native.
import type { PetArt } from "./art.ts";

/** One pose: the art, how many art pixels it is off the ground, and how long it lasts. */
export type Pose = { art: PetArt; lift: number; ms: number };

const swish = [["bigTail", 110], ["bigSwish", 160], ["bigTail", 110]] as const;
const hop = [["big", 80, 1], ["big", 90, 2], ["big", 120, 3], ["big", 90, 2], ["big", 80, 1]] as const;
const round = [
  ["big", 1400], ["bigBlink", 150],
  ["big", 1300], ...swish, ["big", 130], ...swish,
  ["big", 1500], ["bigEar", 130], ["big", 110], ["bigEar", 130],
  ["big", 1100], ["bigNod", 140], ["bigLow", 700], ["bigNod", 140],
  ["big", 1200], ["bigBlink", 130], ["big", 130], ["bigBlink", 130],
  ["big", 1500], ...hop, ["big", 150], ...hop,
  ["big", 1300], ...swish,
] as readonly (readonly [PetArt, number, number?])[];

/** The small art has a blink and a tail only; the rest of the round it stands. */
const SMALL: Partial<Record<PetArt, PetArt>> = { bigBlink: "miniBlink", bigTail: "miniTail", bigSwish: "miniTail" };

/** One round of about 14 seconds, repeated. `hops` only where nothing is above or behind its hooves. */
export function idleRound(art: "big" | "mini", hops = false): readonly Pose[] {
  const poses: Pose[] = [];
  for (const [pose, ms, lift = 0] of round) {
    const next = { art: art === "mini" ? SMALL[pose] ?? "mini" : pose, lift: hops ? lift : 0, ms };
    const last = poses.at(-1);
    if (last && last.art === next.art && last.lift === next.lift) last.ms += next.ms;
    else poses.push(next);
  }
  return poses;
}

/** The same round for the map document, which draws the small art itself: [which art, for how long]. */
export const REST_ART = ["mini", "miniBlink", "miniTail"] as const satisfies readonly PetArt[];
export const restBeats: readonly (readonly [number, number])[] =
  idleRound("mini").map(({ art, ms }) => [REST_ART.indexOf(art as (typeof REST_ART)[number]), ms]);
