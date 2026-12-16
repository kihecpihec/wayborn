import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { BACKDROP_ART, EFFECT_ART } from "./showcase/art.generated.ts";
import { STILL, motionAt, placeScene } from "./showcase/motion.ts";
import { BACKDROPS } from "./progression/rules.ts";

const motion = JSON.parse(readFileSync(new URL("../../../design/m10-1/motion.json", import.meta.url), "utf8"));

test("strips and ambient loops show whole frames at the approved times, and stills when motion is off", () => {
  const playing = { still: false, recording: false, entrance: true, ambientMs: 440 };
  assert.deepEqual(motionAt(0, playing), { entrance: 0, idle: null, ambient: null });
  assert.deepEqual(motionAt(199, playing), { entrance: 1, idle: null, ambient: null });
  assert.deepEqual(motionAt(799, playing), { entrance: 7, idle: null, ambient: null });
  assert.deepEqual(motionAt(800, playing), { entrance: null, idle: 4, ambient: 1 }, "one pass, then the loops");
  assert.deepEqual(motionAt(1600, { ...playing, entrance: false }), { entrance: null, idle: 0, ambient: 3 });
  assert.deepEqual(motionAt(5280, { ...playing, entrance: false }).ambient, 0);
  assert.equal(motionAt(900, { ...playing, recording: true }).ambient, null);
  assert.deepEqual(motionAt(300, { ...playing, still: true }), STILL);
});

test("every approved variant and backdrop ships all its frames and frame times", () => {
  assert.deepEqual(Object.keys(EFFECT_ART).sort(), Object.keys(motion.equipment.variants).map((v) => v.replace(/-/g, "_")).sort());
  for (const [name, effect] of Object.entries(EFFECT_ART)) {
    assert.equal(effect.entrance.frames.length, 8, name);
    assert.equal(effect.idle === null, name === "atlas_mantle", name);
  }
  assert.deepEqual(Object.keys(BACKDROP_ART).sort(), [...BACKDROPS].sort());
  for (const [slug, scene] of Object.entries(BACKDROP_ART)) {
    assert.equal(scene.frameMs, motion.backdrops.variants[slug].frameMs, slug);
    assert.equal(scene.ambient.frames.length, 12, slug);
  }
});

test("a stage keeps the scene's standing point under the character", () => {
  const placed = placeScene(350, 195, 175, 165);
  assert.equal(placed.scale, 350 / 160);
  assert.deepEqual([placed.left + 80 * placed.scale, placed.top + 87 * placed.scale], [175, 165]);
  assert.equal(placeScene(170, 209, 85, 174).scale, 209 / 125);
});
