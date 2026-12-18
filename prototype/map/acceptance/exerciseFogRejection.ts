import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { cellToLatLng, latLngToCell } from "h3-js";
import { createAccountWalkStore } from "../src/storage/accountWalkStore";
import { discoveryOverlay } from "../src/discovery";
import { fogLayerSource } from "../src/map/fogLayer";
import { syncStorage } from "../src/storage/syncStorage";
import { migrateWalkStorage, walkStorage } from "../src/storage/walkStorage";
import { openSqlite } from "./sqliteFixture";

type Fog = {
  FOG: number; PENDING: number; CONFIRMED: number;
  rasterize(rings: number[][][], gx0: number, gy0: number, cols: number, rows: number, step: number): Uint8Array;
  classify(c: Uint8Array, p: Uint8Array, cols: number, rows: number): { kind: Uint8Array; band: Uint8Array };
  pendingEdges(kind: Uint8Array, cols: number, rows: number): number[][];
};
const fog = runInNewContext(fogLayerSource) as Fog;

// A flat projection at about 1 m per pixel around Ljubljana is enough to put several 12 px fog
// squares inside each resolution-11 cell, as at street zoom on the phone.
const K = 111_000;
const px = (lat: number, lng: number) => [lng * K * Math.cos((46.05 * Math.PI) / 180), -lat * K];

/** What the map's fog shows at each place, using the same renderer source as the WebView. */
function render(view: ReturnType<typeof discoveryOverlay>, places: [number, number][]) {
  const project = (rings: [number, number][][]) => rings.map((ring) => ring.map(([lat, lng]) => px(lat, lng)));
  const confirmed = project(view.confirmed as [number, number][][]);
  const pending = project(view.provisional as [number, number][][]);
  const all = [...confirmed, ...pending].flat().concat(places.map(([a, b]) => px(a, b)));
  const step = 12;
  const gx0 = Math.floor(Math.min(...all.map((p) => p[0])) / step) - 4;
  const gy0 = Math.floor(Math.min(...all.map((p) => p[1])) / step) - 4;
  const cols = Math.ceil(Math.max(...all.map((p) => p[0])) / step) - gx0 + 5;
  const rows = Math.ceil(Math.max(...all.map((p) => p[1])) / step) - gy0 + 5;
  const grid = fog.classify(
    fog.rasterize(confirmed, gx0, gy0, cols, rows, step),
    fog.rasterize(pending, gx0, gy0, cols, rows, step),
    cols, rows,
  );
  const at = ([lat, lng]: [number, number]) => {
    const [x, y] = px(lat, lng);
    const kind = grid.kind[(Math.floor(y / step) - gy0) * cols + Math.floor(x / step) - gx0];
    return kind === fog.CONFIRMED ? "confirmed" : kind === fog.PENDING ? "pending" : "fog";
  };
  return { at, edges: fog.pendingEdges(grid.kind, cols, rows).length };
}

// FOG-05: a pending expedition partly overlapping confirmed discovery is rejected by the server.
export async function exerciseFogRejection() {
  const dir = mkdtempSync(join(tmpdir(), "wayborn-fog05-"));
  const { sqlite, db } = openSqlite(join(dir, "walks.sqlite"));
  try {
    await migrateWalkStorage(db);
    const store = walkStorage(db, "account-a");
    const sync = syncStorage(db, "account-a");
    // Walk north about 11 m every 10 s (accepted walking) for about 300 m.
    const samples = Array.from({ length: 28 }, (_, i) => ({
      sequence: i, segment: 0, latitude: 46.05 + i * 0.0001, longitude: 14.5, accuracy: 5, timestamp: 1_000_000 + i * 10_000,
    }));
    await store.start("walk-1", samples[0].timestamp);
    for (const s of samples) assert.equal(await store.append("walk-1", s), true);
    assert.equal(await store.finish("walk-1", samples.at(-1)!.timestamp), true);

    // The first part of the route was already confirmed (for example from another device).
    const startCell = latLngToCell(samples[0].latitude, samples[0].longitude, 11);
    const endCell = latLngToCell(samples.at(-1)!.latitude, samples.at(-1)!.longitude, 11);
    assert.notEqual(startCell, endCell);
    await sync.applyChanges({
      changes: [{ cursor: 1, type: "discovery", cell: startCell, expeditionId: "walk-0" }],
      nextCursor: 1, hasMore: false, totals: { xp: 10, level: 1, discoveredCells: 1 },
    });

    const account = createAccountWalkStore("account-a", async () => db);
    await account.load();
    let snapshot = account.getSnapshot();
    assert.equal(snapshot.status, "ready");
    assert.ok(snapshot.provisional.has(endCell), "the walked route is pending before the server answers");
    const start = cellToLatLng(startCell) as [number, number];
    const end = cellToLatLng(endCell) as [number, number];
    const far: [number, number] = [46.05 + 0.006, 14.5 + 0.006];
    let map = render(discoveryOverlay(snapshot), [start, end, far]);
    assert.equal(map.at(end), "pending");
    assert.equal(map.at(start), "confirmed");
    assert.equal(map.at(far), "fog");
    assert.ok(map.edges > 0, "pending ground has its dashed edge before the rejection");

    await sync.reject("walk-1", "unsupported_region", 2_000_000);
    await account.refresh();
    snapshot = account.getSnapshot();
    map = render(discoveryOverlay(snapshot), [start, end, far]);
    // Pending-only ground returns to fog; the overlapping confirmed ground stays revealed, no outline.
    assert.equal(map.at(end), "fog");
    assert.equal(map.at(start), "confirmed");
    assert.equal(map.edges, 0, "no pending outline remains");
    assert.ok(snapshot.confirmed.has(startCell));
    assert.equal(snapshot.provisional.size, 0);
    // The expedition's samples remain stored, with its reason, until the player discards it (D16).
    assert.equal((await store.samples("walk-1")).length, samples.length);
    assert.deepEqual(snapshot.entries.map((e) => e.state), [{ state: "rejected", code: "unsupported_region" }]);
  } finally {
    sqlite.close();
    rmSync(dir, { recursive: true, force: true });
  }
}
