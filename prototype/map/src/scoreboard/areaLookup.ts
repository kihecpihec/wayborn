// Suggestion only. No H3, network, device identifiers or coordinate persistence.
// SI geometry © OpenStreetMap contributors (ODbL). Neighbours from Natural Earth.
type Ring = [number, number][];
type Region = [string, string | null, string | null, number[], Ring[]];
export type AreaHint = { country: string; code: string | null; label: string | null };

// Reject an uncertainty circle touching any ring, including a hole. Longitude is scaled at the fix.
function contains(ring: Ring, lat: number, lon: number, margin: number): boolean | null {
  const scale = Math.cos((lat * Math.PI) / 180) * 111000;
  let inside = false;
  for (let i = 1; i < ring.length; i++) {
    const [x, y] = ring[i - 1],
      [xx, yy] = ring[i];
    const ax = (x - lon) * scale,
      ay = (y - lat) * 111000;
    const dx = (xx - x) * scale,
      dy = (yy - y) * 111000;
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    if ((ax + t * dx) ** 2 + (ay + t * dy) ** 2 <= margin ** 2) return null;
    if (y > lat !== yy > lat && lon < x + ((lat - y) * (xx - x)) / (yy - y)) inside = !inside;
  }
  return inside;
}

export function locate(lat: number, lon: number, accuracy: number | null): AreaHint | null {
  if (
    accuracy == null ||
    !Number.isFinite(accuracy) ||
    accuracy < 0 ||
    accuracy > 100 ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lon)
  )
    return null;
  const areas: Region[] = require("./areas.json");
  let hit: AreaHint | null = null;
  for (const [country, code, label, [west, south, east, north], rings] of areas) {
    if (lon < west || lon > east || lat < south || lat > north) continue;
    // Allow for simplification (SI 0.00015 degrees) and generalized country lines.
    const margin = accuracy + (country === "SI" ? 25 : 2500);
    if (contains(rings[0], lat, lon, margin) !== true || rings.slice(1).some((r) => contains(r, lat, lon, margin) !== false))
      continue;
    if (hit) return null;
    hit = { country, code, label };
  }
  return hit;
}
