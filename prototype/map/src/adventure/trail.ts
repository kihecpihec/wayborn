// The trail drawn on the map: one polyline per segment, never joined across a pause,
// interruption or GPS gap. Display only; distance and discovery come from the rules.
import { distance, type Coordinate } from "../geo.ts";
import { MODE_RULES } from "../rules/modeRules.ts";

export type Trail = Coordinate[][];

/**
 * Archives the finished segment when the session's current path stops being an extension
 * of the previous one. walkState keeps at most 2,000 points per path, so an extension is
 * recognised by its second-to-last point rather than its first.
 */
export function nextTrail(trail: Trail, previous: readonly Coordinate[], next: readonly Coordinate[]): Trail {
  if (previous === next || previous.length === 0) return trail;
  const extended = next.length >= 2 && next[next.length - 2] === previous[previous.length - 1];
  return extended ? trail : [...trail, [...previous]];
}

/** Segments of stored samples, in recording order (restored adventures, M2-14). */
export function segmentsFromSamples(
  samples: readonly { segment: number; latitude: number; longitude: number }[],
): Trail {
  const out: Trail = [];
  let current = -1;
  for (const s of samples) {
    if (s.segment !== current) {
      out.push([]);
      current = s.segment;
    }
    // Stationary readings are evidence of reception, not route points.
    const line = out[out.length - 1];
    const point = { latitude: s.latitude, longitude: s.longitude };
    if (!line.length || distance(line[line.length - 1], point) >= MODE_RULES.walk.jitterM) line.push(point);
  }
  return out;
}
