import { cellToLatLng } from "h3-js";

// SCOREBOARD geographic attribution (algorithm `h3-r11-centre-inclusive-lower-code-v1`, competition.md "Boundary import").
// Runs offline while materializing a sealed boundary release into `cell_regions`; never on the phone and never under the
// capture lock. Coordinates are [longitude, latitude] in WGS84, exactly as stored in the normalized release.

export type Position = readonly [number, number];
export type Ring = readonly Position[];
/** Outer ring first, then holes. */
export type Polygon = readonly Ring[];
export type Municipality = { code: string; polygons: readonly Polygon[] };
export type BoundaryRelease = {
  version: string;
  country: string;
  /** National mask; a hole is foreign territory (enclave). */
  mask: readonly Polygon[];
  municipalities: readonly Municipality[];
};
export type Attribution =
  | { kind: "municipality"; code: string }
  | { kind: "outside" }
  | { kind: "invalid"; reason: "uncovered" | "overlap" };

function onSegment([px, py]: Position, [ax, ay]: Position, [bx, by]: Position) {
  const cross = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
  return cross === 0 && px >= Math.min(ax, bx) && px <= Math.max(ax, bx) && py >= Math.min(ay, by) && py <= Math.max(ay, by);
}

type Place = "inside" | "boundary" | "outside";
function inRing(point: Position, ring: Ring): Place {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    if (onSegment(point, ring[j], ring[i])) return "boundary";
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > point[1] !== yj > point[1] && point[0] < ((xj - xi) * (point[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside ? "inside" : "outside";
}

/** Boundary-inclusive: the polygon owns its outer edge and the edges of its holes. */
function inPolygon(point: Position, [outer, ...holes]: Polygon): Place {
  const place = inRing(point, outer);
  if (place !== "inside") return place;
  for (const hole of holes) {
    const h = inRing(point, hole);
    if (h === "boundary") return "boundary";
    if (h === "inside") return "outside";
  }
  return "inside";
}

function inAny(point: Position, polygons: readonly Polygon[]): Place {
  let best: Place = "outside";
  for (const polygon of polygons) {
    const place = inPolygon(point, polygon);
    if (place === "inside") return "inside";
    if (place === "boundary") best = "boundary";
  }
  return best;
}

export function attributeCell(release: BoundaryRelease, cell: string): Attribution {
  const [lat, lng] = cellToLatLng(cell);
  const point: Position = [lng, lat];
  if (inAny(point, release.mask) === "outside") return { kind: "outside" };
  const hits = release.municipalities
    .map((m) => ({ code: m.code, place: inAny(point, m.polygons) }))
    .filter((h) => h.place !== "outside");
  if (!hits.length) return { kind: "invalid", reason: "uncovered" };
  // A centre strictly inside one municipality and touching or inside another means the polygons overlap.
  if (hits.length > 1 && hits.some((h) => h.place === "inside")) return { kind: "invalid", reason: "overlap" };
  // Fixed-width official codes, so the lexicographically smallest is the lower code.
  return { kind: "municipality", code: hits.map((h) => h.code).sort()[0] };
}

/** Attribution always uses the release pinned to the round, so a later release never rewrites an earlier round. */
export function attributeForRound(
  round: { boundaryVersion: string },
  releases: readonly BoundaryRelease[],
  cell: string,
): Attribution {
  const release = releases.find((r) => r.version === round.boundaryVersion);
  if (!release) throw new Error(`boundary release ${round.boundaryVersion} is not available`);
  return attributeCell(release, cell);
}
