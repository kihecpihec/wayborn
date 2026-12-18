import assert from "node:assert/strict";
import { test } from "node:test";
import { cellToLatLng, gridDisk, latLngToCell } from "h3-js";
import { attributeCell, attributeForRound, type BoundaryRelease, type Polygon } from "./scoreboard/attribution";

// Artificial geometry built around real H3 centres. It tests the attribution rules (centre, boundary-inclusive, lower
// code on shared edges, foreign cells, pinned release), never real Slovenian boundaries: those need the licensed
// release and independent GIS fixtures.

const edge = latLngToCell(46.5547, 15.6459, 11);
const [lat, lng] = cellToLatLng(edge);
const d = 0.01;
const rect = (west: number, east: number, south = lat - d, north = lat + d): Polygon => [
  [[west, south], [east, south], [east, north], [west, north], [west, south]],
];
// A centre well inside the east half, at least 0.003° from the shared edge.
const interior = gridDisk(edge, 20).find((c) => cellToLatLng(c)[1] > lng + 0.003 && cellToLatLng(c)[1] < lng + d - 0.003
  && Math.abs(cellToLatLng(c)[0] - lat) < d - 0.003)!;
const foreign = latLngToCell(48.2082, 16.3738, 11);
const mask = [rect(lng - d, lng + d)];

// Revision A: 01 west, 02 east, sharing the meridian through the edge cell's centre.
const releaseA: BoundaryRelease = {
  version: "fixture-a", country: "SI", mask,
  municipalities: [{ code: "02", polygons: [rect(lng, lng + d)] }, { code: "01", polygons: [rect(lng - d, lng)] }],
};
// Revision B moves the shared edge east past the interior centre.
const shifted = cellToLatLng(interior)[1] + 0.001;
const releaseB: BoundaryRelease = {
  version: "fixture-b", country: "SI", mask,
  municipalities: [{ code: "02", polygons: [rect(shifted, lng + d)] }, { code: "01", polygons: [rect(lng - d, shifted)] }],
};

test("SCOREBOARD-03 the lower code wins a shared edge, a foreign centre scores nowhere and a replay keeps the pinned revision", () => {
  assert.ok(interior, "fixture needs an interior cell");
  assert.deepEqual(attributeCell(releaseA, edge), { kind: "municipality", code: "01" });
  assert.deepEqual(attributeCell(releaseA, foreign), { kind: "outside" });
  assert.deepEqual(attributeCell(releaseA, interior), { kind: "municipality", code: "02" });
  assert.deepEqual(attributeCell(releaseB, interior), { kind: "municipality", code: "01" }, "revision B reassigns it");
  const roundA = { boundaryVersion: "fixture-a" };
  assert.deepEqual(attributeForRound(roundA, [releaseB, releaseA], interior), { kind: "municipality", code: "02" });
  assert.deepEqual(attributeForRound(roundA, [releaseB, releaseA], edge), { kind: "municipality", code: "01" });
  assert.deepEqual(attributeForRound(roundA, [releaseB, releaseA], foreign), { kind: "outside" });
});

test("attribution refuses gaps and interior overlaps instead of guessing", () => {
  const gap: BoundaryRelease = { ...releaseA, municipalities: [{ code: "01", polygons: [rect(lng - d, lng - d / 2)] }] };
  assert.deepEqual(attributeCell(gap, interior), { kind: "invalid", reason: "uncovered" });
  const overlap: BoundaryRelease = {
    ...releaseA,
    municipalities: [{ code: "01", polygons: [rect(lng - d, lng + d)] }, { code: "02", polygons: [rect(lng, lng + d)] }],
  };
  assert.deepEqual(attributeCell(overlap, interior), { kind: "invalid", reason: "overlap" });
});

test("a centre inside a foreign enclave is outside, and one on the enclave edge belongs to the country", () => {
  const [ilat, ilng] = cellToLatLng(interior);
  const hole = [[ilng - 0.001, ilat - 0.001], [ilng + 0.001, ilat - 0.001], [ilng + 0.001, ilat + 0.001], [ilng - 0.001, ilat + 0.001], [ilng - 0.001, ilat - 0.001]] as const;
  const enclave: BoundaryRelease = { ...releaseA, mask: [[mask[0][0], hole]] };
  assert.deepEqual(attributeCell(enclave, interior), { kind: "outside" });
  const touching = [[ilng, ilat - 0.001], [ilng + 0.002, ilat - 0.001], [ilng + 0.002, ilat + 0.001], [ilng, ilat + 0.001], [ilng, ilat - 0.001]] as const;
  assert.deepEqual(attributeCell({ ...releaseA, mask: [[mask[0][0], touching]] }, interior), { kind: "municipality", code: "02" });
});
