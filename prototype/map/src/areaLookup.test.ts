import { test } from "node:test";
import assert from "node:assert/strict";
import { locate } from "./scoreboard/areaLookup.ts";

test("SI lookup distinguishes both sides of Maribor and foreign countries without GPS uploads", () => {
  assert.equal(locate(46.5547, 15.6459, 10)?.code, "070");
  assert.equal(locate(46.499, 15.65, 10)?.code, "160");
  assert.equal(locate(46.0569, 14.5058, 10)?.code, "061");
  assert.equal(locate(45.815, 15.982, 15)?.country, "HR");
  assert.equal(locate(47.07, 15.44, 15)?.country, "AT");
  assert.equal(locate(46.55, 15.65, 110), null);
  assert.equal(locate(0, 0, 10), null);
  assert.equal(locate(46.55, 15.65, null), null);
});

test("SCOREBOARD-03 exact OSM mask attributes real resolution-11 cells independently of the phone simplification", async () => {
  const { readFileSync } = await import("node:fs");
  const { gunzipSync } = await import("node:zlib");
  const { createHash } = await import("node:crypto");
  const { latLngToCell } = await import("h3-js");
  const { attributeCell } = await import("./scoreboard/attribution.ts");
  const bytes = gunzipSync(readFileSync(new URL("../../../data/si/municipalities.json.gz", import.meta.url)));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), "eec1c8af138b448727c02f0321da101eba12405ffab0470655b01f6ed92604a8");
  const release = JSON.parse(bytes.toString());
  assert.equal(release.municipalities.length, 212);
  for (const [lat, lon, code] of [
    [46.5547, 15.6459, "070"],
    [46.499, 15.65, "160"],
    [45.548, 13.73, "050"],
    [46.0569, 14.5058, "061"],
  ] as const) {
    assert.deepEqual(attributeCell(release, latLngToCell(lat, lon, 11)), { kind: "municipality", code });
  }
  assert.deepEqual(attributeCell(release, latLngToCell(45.815, 15.982, 11)), { kind: "outside" });
});
