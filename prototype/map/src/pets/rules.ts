// PET_CAPTURE geometry and fix limits (pet-trip-v1, change 0050). Shared by the server, which decides, and the phone,
// which only previews. Pure; no react-native.
import { cellToBoundary, cellToLatLng, gridDisk, latLngToCell } from "h3-js";

export const PET_TRIP_RULES = {
  id: "pet-trip-v1",
  /** Every place this circle touches is captured whole. It grows with the distance walked together (PET_GROWTH). */
  reachM: 20,
  maxReachM: 30,
  resolution: 11,
  /** Trial limits (D31): both need field evidence before activation. */
  maxAccuracyM: 10,
  maxAgeMs: 10_000,
} as const;

const RADIUS_M = 6371000;
const RAD = Math.PI / 180;

/** Metres from the origin to the segment a–b on a local plane. */
function segmentDistance([ax, ay]: number[], [bx, by]: number[]): number {
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(ax + t * dx, ay + t * dy);
}

/** Every resolution-11 place the circle around a position touches, sorted. */
export function touchedCells(latitude: number, longitude: number, reachM: number): string[] {
  const own = latLngToCell(latitude, longitude, PET_TRIP_RULES.resolution);
  const east = RADIUS_M * RAD * Math.cos(latitude * RAD);
  // Two rings are enough: the first alone is wider than the largest reach.
  return gridDisk(own, 2)
    .filter((cell) => {
      if (cell === own) return true;
      // At this size a plane around the player differs from the sphere by far less than a millimetre.
      const ring = cellToBoundary(cell).map(([lat, lng]) => {
        const turn = ((lng - longitude + 540) % 360) - 180;
        return [turn * east, (lat - latitude) * RAD * RADIUS_M];
      });
      return ring.some((point, i) => segmentDistance(point, ring[(i + 1) % ring.length]) <= reachM);
    })
    .sort();
}

/** The places' centres as `scoreboard_map_cells` takes them. */
export function centres(cells: string[]): { p_lng: number[]; p_lat: number[] } {
  const at = cells.map((cell) => cellToLatLng(cell));
  return { p_lng: at.map(([, lng]) => lng), p_lat: at.map(([lat]) => lat) };
}

export type FixRefusal = "weak_fix" | "stale_fix";
/** Why a position can't be used, or null. A missing or invalid accuracy is never accepted. */
export function fixRefusal(accuracyM: number | null, ageMs: number): FixRefusal | null {
  if (accuracyM === null || !(accuracyM > 0) || accuracyM > PET_TRIP_RULES.maxAccuracyM) return "weak_fix";
  // A phone clock a moment ahead of its GPS time is normal; a position from the future is not.
  return ageMs >= -1000 && ageMs <= PET_TRIP_RULES.maxAgeMs ? null : "stale_fix";
}

export type PetTripRequest = { key: string; pet: string; latitude: number; longitude: number; accuracyM: number | null; ageMs: number };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FIELDS = "accuracyM,ageMs,key,latitude,longitude,pet";
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
/** The request exactly as described, or null. Extra fields (an owner, cells, a day) are refused, never ignored. */
export function parseTrip(body: unknown): PetTripRequest | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const value = body as Record<string, unknown>;
  if (Object.keys(value).sort().join() !== FIELDS) return null;
  const { key, pet, latitude, longitude, accuracyM, ageMs } = value;
  if (typeof key !== "string" || !UUID.test(key) || typeof pet !== "string" || !/^[a-z][a-z0-9_]{1,23}$/.test(pet)) return null;
  if (!finite(latitude) || Math.abs(latitude) > 85 || !finite(longitude) || Math.abs(longitude) > 180) return null;
  if ((accuracyM !== null && !finite(accuracyM)) || !finite(ageMs)) return null;
  return { key: key.toLowerCase(), pet, latitude, longitude, accuracyM, ageMs };
}
