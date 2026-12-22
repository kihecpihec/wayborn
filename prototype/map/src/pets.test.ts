import assert from "node:assert/strict";
import { test } from "node:test";
import { knownPet, petSize, petUri } from "./pets/art";
import { captureAnswer, capturesLeft, lapRings, leftLabel, petFix, previewCapture, previewLine, sheetState, steadyFix, usableFix } from "./pets/model";
import { fixRefusal, parseCapture, touchedCells } from "./pets/rules";
import { buildReceipt, petReceipt } from "./progression/model";
import type { Grant } from "./progression/types";

// Independent fixtures: the places met by sampling the rim of a 20 m circle on the sphere and asking H3 for each
// sampled point. They were written once and are never recomputed from touchedCells.
const FIXTURES: [[number, number], string[]][] = [
  [[46.564165, 15.637534], ["8b1e1028b62dfff"]],
  [[46.558269, 15.63274], ["8b1e13924a68fff", "8b1e13924a6dfff"]],
  [[46.555785, 15.636317], ["8b1e13925c34fff", "8b1e13925d1afff", "8b1e13925da9fff"]],
  [[46.56369, 15.649077], ["8b1e13925944fff", "8b1e13925946fff", "8b1e13925971fff", "8b1e13925973fff"]],
];
test("PET_CAPTURE-01 the circle takes exactly the places it touches", () => {
  for (const [[latitude, longitude], cells] of FIXTURES) assert.deepEqual(touchedCells(latitude, longitude), cells);
});

test("PET_CAPTURE-08 the phone refuses the positions the server refuses", () => {
  assert.equal(fixRefusal(10, 10_000), null);
  assert.equal(fixRefusal(11, 0), "weak_fix");
  assert.equal(fixRefusal(null, 0), "weak_fix");
  assert.equal(fixRefusal(0, 0), "weak_fix");
  assert.equal(fixRefusal(5, 11_000), "stale_fix");
  assert.equal(fixRefusal(5, -5_000), "stale_fix");
  const at = 1_000_000;
  const fix = petFix({ latitude: 46.5, longitude: 15.6, accuracy: 5, timestamp: at + 60_000 }, at);
  assert.equal(fix.at, at, "a GPS clock ahead of the phone counts from the arrival");
  assert.equal(usableFix(fix, at + 9_000), true);
  assert.equal(usableFix(fix, at + 11_000), false);
});

test("the request is taken exactly as described", () => {
  const body = { key: "0b8f7a52-3a5e-4f2b-9d55-0f6d1c7a9e11", pet: "unicorn", latitude: 46.5, longitude: 15.6, accuracyM: 5, ageMs: 900 };
  assert.deepEqual(parseCapture(body), body);
  for (const wrong of [{ ...body, cells: ["8b1e1028b62dfff"] }, { ...body, user: "x" }, { ...body, latitude: "46.5" }, { ...body, latitude: 91 }, { ...body, key: "1" }, null, []])
    assert.equal(parseCapture(wrong), null);
});

test("a question on screen keeps its position for a moment and follows a real move", () => {
  const at = 1_000_000;
  const here = { latitude: 46.5, longitude: 15.6, accuracyM: 5, at };
  const drift = { ...here, latitude: 46.50001, at: at + 1_000 };
  const moved = { ...here, latitude: 46.5001, at: at + 1_000 };
  assert.equal(steadyFix(here, drift, at + 1_000), here);
  assert.equal(steadyFix(here, moved, at + 1_000), moved);
  assert.equal(steadyFix(here, { ...drift, accuracyM: 30 }, at + 1_000), here, "a poor reading doesn't replace a good one");
  assert.equal(steadyFix(here, { ...drift, at: at + 5_000 }, at + 5_000).at, at + 5_000);
});

test("the preview names open places, rivals and what isn't known yet", () => {
  const [[latitude, longitude], [a, b, c]] = [FIXTURES[2][0], FIXTURES[2][1]];
  const at = { latitude, longitude };
  const revealed = new Set([a, b, c]);
  const line = (territory: [string, string, boolean][], guild: string[] = [], seen = revealed) =>
    previewCapture(at, territory.map(([cell, owner, mine]): [string, string, boolean, null] => [cell, owner, mine, null]), new Set(guild), seen);
  assert.equal(previewLine(line([])), "3 open places");
  assert.equal(previewLine(line([[a, "Luka", false]])), "2 open places and 1 of Luka’s");
  assert.equal(previewLine(line([[a, "Luka", false], [b, "Me", true], [c, "Me", true]])), "1 place of Luka’s");
  assert.equal(previewLine(line([[a, "Luka", false]], [], new Set([a]))), "3 places, 1 of Luka’s", "ground under fog is never called open");
  const mates = line([[a, "Mate", false], [b, "Me", true], [c, "Me", true]], ["Mate"]);
  assert.deepEqual([mates.targets, mates.allMine], [[], false]);
  const own = line([[a, "Me", true], [b, "Me", true], [c, "Me", true]]);
  assert.deepEqual([own.targets, own.allMine], [[], true]);
});

test("the lap follows the outer edge of the captured ground, one ring for each separate part", () => {
  const [one, two, , four] = FIXTURES.map(([, cells]) => cells);
  assert.deepEqual(lapRings(one).map((ring) => ring.length), [6]);
  // Two neighbours share one side: 12 corners less the 2 they share.
  assert.deepEqual(lapRings(two).map((ring) => ring.length), [10]);
  assert.equal(lapRings(four).length, 1);
  assert.equal(lapRings([...one, ...two]).length, 2);
});

test("captures return at 00:00 UTC without asking", () => {
  const midnight = Date.UTC(2026, 11, 24);
  const state = { left: 0, limit: 3, resetsAt: midnight };
  assert.equal(capturesLeft(state, midnight - 1), 0);
  assert.equal(capturesLeft(state, midnight), 3);
  assert.equal(leftLabel(1), "1 free capture left today");
  assert.equal(leftLabel(0), "0 free captures left today");
});

test("a capture without an answer is settled before anything else", () => {
  const ready = { captured: false, pending: false, failed: false, online: true, left: 3, fix: true, targets: 3 };
  assert.equal(sheetState(ready), "ready");
  assert.equal(sheetState({ ...ready, pending: true, online: false, left: 0, fix: false }), "checking");
  assert.equal(sheetState({ ...ready, online: false, left: 0 }), "offline");
  assert.equal(sheetState({ ...ready, left: 0, fix: false }), "limit");
  assert.equal(sheetState({ ...ready, fix: false, targets: 0 }), "finding");
  assert.equal(sheetState({ ...ready, targets: 0 }), "held");
  assert.equal(sheetState({ ...ready, captured: true, left: 0 }), "captured");
  // Only an answer that rules out a capture may let go of its key.
  assert.deepEqual(captureAnswer(400, null), { status: "failed" });
  for (const status of [0, 200, 500, 502, 504]) assert.deepEqual(captureAnswer(status, null), { status: "lost" });
  assert.equal(captureAnswer(200, { status: "limit" }).status, "limit");
});

test("only a pet this app can draw is shown", () => {
  assert.equal(knownPet("unicorn"), "unicorn");
  assert.equal(knownPet("dragon"), null);
  for (const art of ["big", "mini", "face", "stride", "gather"] as const) {
    const { width, height } = petSize(art);
    assert.ok(width > 8 && height > 8);
    assert.match(petUri(art), /^data:image\/png;base64,/);
    assert.notEqual(petUri(art), petUri(art, { off: true }));
  }
});

test("the level 5 reward is one screen about the unicorn; a longer list stays a list", () => {
  const grant = (seq: number, kind: Grant["kind"], ref: string, key: string, coins = 0): Grant => ({ seq, key, kind, ref, coins, origin: "sync", grantedAt: 1 });
  const level = grant(1, "coins", "5", "level:5:coins", 15);
  const pack = grant(2, "item", "field_satchel", "item:field_satchel");
  const pet = grant(3, "pet", "unicorn", "pet:unicorn");
  assert.equal(petReceipt(buildReceipt([level, pack, pet])!), "unicorn");
  assert.equal(petReceipt(buildReceipt([level, pack])!), null);
  assert.equal(petReceipt(buildReceipt([grant(4, "coins", "4", "level:4:coins", 12), level, pack, pet])!), null);
});
