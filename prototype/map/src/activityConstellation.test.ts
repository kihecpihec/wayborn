import assert from "node:assert/strict";
import { test } from "node:test";
import { latLngToCell, polygonToCells } from "h3-js";
import { SKY_ROWS, SKY_WIDTH, constellation, turns, zoneInStars, type Constellation, type Run } from "./activity/constellation.ts";
import type { Trail } from "./adventure/trail.ts";

const at = (latitude: number, longitude: number) => ({ latitude, longitude });
/** A 300 m square walked back to its start, one reading per 30 m. */
const side = 300 / 111_320;
const corners = [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]];
const square = (latitude = 46, longitude = 14.5): Trail[number] => {
  const wide = side / Math.cos((latitude * Math.PI) / 180);
  return corners.slice(1).flatMap(([x1, y1], i) => Array.from({ length: 11 }, (_, k) => {
    const [x0, y0] = corners[i];
    return at(latitude + (y0 + ((y1 - y0) * k) / 10) * side, longitude + (x0 + ((x1 - x0) * k) / 10) * wide);
  }));
};
const runs = (sky: Constellation) => sky.slices.flatMap((slice) => slice.runs);
const covered = (pieces: readonly Run[]) => new Set(pieces.flatMap(({ x, y, w }) => Array.from({ length: w }, (_, k) => `${x + k},${y}`)));

test("a straight line keeps only its ends, a corner stays", () => {
  assert.deepEqual(turns([[0, 0], [5, 0.2], [10, 0]], 1), [[0, 0], [10, 0]]);
  assert.deepEqual(turns([[0, 0], [5, 6], [10, 0]], 1), [[0, 0], [5, 6], [10, 0]]);
});

test("a route has a star at each turn and stays inside the sky, however low it is", () => {
  for (const rows of [SKY_ROWS, SKY_ROWS - 32]) {
    const sky = constellation([square()], "confirmed", [], { rows })!;
    const stars = new Set(sky.slices.flatMap(({ stars }) => stars.map(({ x, y }) => `${x},${y}`)));
    assert.equal(stars.size, 4);
    for (const { x, y, w } of runs(sky)) {
      assert.ok(x >= 0 && x + w <= SKY_WIDTH, `x ${x}`);
      assert.ok(y >= 0 && y < rows, `y ${y}`);
    }
    assert.deepEqual(sky.fill, []);
  }
});

test("the drawn shape says nothing about where it was walked", () => {
  const here = constellation([square(46, 14.5)], "confirmed")!;
  assert.deepEqual(constellation([square(46, -120)], "confirmed"), here);
  assert.deepEqual(constellation([square(46, 179.9999)], "confirmed"), here);
});

test("a pause stays a gap", () => {
  const [a, b] = [[at(46, 14.5), at(46, 14.501)], [at(46, 14.503), at(46, 14.504)]];
  const xs = [...covered(runs(constellation([a, b], "confirmed")!))].map((key) => Number(key.split(",")[0])).sort((x, y) => x - y);
  const widest = Math.max(...xs.slice(1).map((x, i) => x - xs[i]));
  // Half of the way was not recorded.
  assert.ok(widest > (xs.at(-1)! - xs[0]) * 0.4, String(widest));
});

test("a waiting or refused route is dashed and never filled; a refused one is broken", () => {
  const cells = polygonToCells(square().map(({ latitude, longitude }) => [latitude, longitude]), 11);
  const [confirmed, pending, refused] = (["confirmed", "pending", "refused"] as const).map((look) => constellation([square()], look, cells)!);
  assert.ok(confirmed.fill.length > 0);
  assert.deepEqual([pending.fill, refused.fill], [[], []]);
  const [whole, dashed, broken] = [confirmed, pending, refused].map((sky) => covered(runs(sky)).size);
  assert.ok(dashed < whole * 0.7 && broken < dashed, `${whole} ${dashed} ${broken}`);
});

test("only captured ground inside the loop is filled, also when the loop is smaller than a cell", () => {
  const [low, high] = [46, 46 + side];
  const sky = constellation([square()], "confirmed", [latLngToCell(46 + side / 2, 14.5 + side / 1.4, 11)])!;
  const box = [...covered(runs(sky))].map((key) => key.split(",").map(Number));
  const [xs, ys] = [box.map(([x]) => x), box.map(([, y]) => y)];
  assert.ok(sky.fill.length > 0 && high > low);
  for (const { x, y, w } of sky.fill) assert.ok(x >= Math.min(...xs) && x + w - 1 <= Math.max(...xs) && y >= Math.min(...ys) && y <= Math.max(...ys));
});

test("without a recorded route there is no constellation", () => {
  assert.equal(constellation([], "confirmed", [latLngToCell(46, 14.5, 11)]), null);
  assert.equal(constellation([[]], "pending"), null);
});

test("a single reading is one star", () => {
  const sky = constellation([[at(46, 14.5)]], "confirmed")!;
  assert.equal(sky.slices.flatMap(({ stars }) => stars).length, 1);
});

test("a zone fills its box with whole cells, keeps its outline and is the same every time", () => {
  const rows = [[false, true, true], [true, true, true], [false, false, false]];
  const zone = zoneInStars(rows, 12, 12)!;
  assert.deepEqual([zone.width, zone.height], [12, 8]);
  const [edge, fill] = [covered(zone.edge), covered(zone.fill)];
  assert.equal(edge.size + fill.size, 5 * 4 * 4);
  assert.ok(!edge.has("0,0") && edge.has("4,0"));
  assert.deepEqual(zoneInStars(rows, 12, 12), zone);
  assert.equal(zoneInStars([[false]], 12, 12), null);
});
