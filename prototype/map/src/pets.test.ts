import assert from "node:assert/strict";
import { test } from "node:test";
import { knownPet, petSize, petUri } from "./pets/art";
import { UNICORN } from "./pets/art.generated";
import { REST_ART, idleRound, restBeats } from "./pets/idle";
import { cellToBoundary } from "h3-js";
import { locationMessage } from "./map/mapMessages";
import { tripTrailSource } from "./map/tripTrail";
import {
  grownPet, kmToGrow, kmTogether, leftLabel, minutesLeft, petFix, previewCapture, previewLine, quarters, resultLine, sheetState, steadyFix,
  tripAnswer, tripShare, tripsLeft, usableFix,
} from "./pets/model";
import { fixRefusal, parseTrip, touchedCells } from "./pets/rules";
import type { Growth, TripReceipt } from "./pets/types";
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
  for (const [[latitude, longitude], cells] of FIXTURES) assert.deepEqual(touchedCells(latitude, longitude, 20), cells);
});

/** The same sampling for circles of 23 m and 30 m. */
const GROWN: [number, number, string[]][] = [
  [0, 23, ["8b1e1028b62dfff", "8b1e1028b75efff"]],
  [0, 30, ["8b1e1028b628fff", "8b1e1028b629fff", "8b1e1028b62cfff", "8b1e1028b62dfff", "8b1e1028b753fff", "8b1e1028b75afff", "8b1e1028b75efff"]],
  [1, 23, ["8b1e13924a68fff", "8b1e13924a69fff", "8b1e13924a6cfff", "8b1e13924a6dfff"]],
  [1, 30, ["8b1e13924a68fff", "8b1e13924a69fff", "8b1e13924a6bfff", "8b1e13924a6cfff", "8b1e13924a6dfff", "8b1e13924a6efff"]],
  [2, 23, ["8b1e13925c34fff", "8b1e13925d1afff", "8b1e13925d1bfff", "8b1e13925da9fff"]],
  [2, 30, ["8b1e13925c34fff", "8b1e13925c36fff", "8b1e13925d1afff", "8b1e13925d1bfff", "8b1e13925da9fff"]],
];
test("PET_GROWTH-03 a grown unicorn takes exactly the places its wider circle touches", () => {
  for (const [spot, reach, cells] of GROWN) assert.deepEqual(touchedCells(...FIXTURES[spot][0], reach), cells);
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
  assert.deepEqual(parseTrip(body), body);
  for (const wrong of [{ ...body, cells: ["8b1e1028b62dfff"] }, { ...body, user: "x" }, { ...body, latitude: "46.5" }, { ...body, latitude: 91 }, { ...body, key: "1" }, null, []])
    assert.equal(parseTrip(wrong), null);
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
    previewCapture(at, territory.map(([cell, owner, mine]): [string, string, boolean, null] => [cell, owner, mine, null]), new Set(guild), seen, 20);
  assert.equal(previewLine(line([])), "3 open places");
  assert.equal(previewLine(line([[a, "Luka", false]])), "2 open places and 1 of Luka’s");
  assert.equal(previewLine(line([[a, "Luka", false], [b, "Me", true], [c, "Me", true]])), "1 place of Luka’s");
  assert.equal(previewLine(line([[a, "Luka", false]], [], new Set([a]))), "3 places, 1 of Luka’s", "ground under fog is never called open");
  const mates = line([[a, "Mate", false], [b, "Me", true], [c, "Me", true]], ["Mate"]);
  assert.deepEqual([mates.targets, mates.allMine], [[], false]);
  const own = line([[a, "Me", true], [b, "Me", true], [c, "Me", true]]);
  assert.deepEqual([own.targets, own.allMine], [[], true]);
});

type Point = [number, number];
type Trail = { stops: { x: number; y: number; at: number }[]; length: number; left: number; top: number; px: number; pixels: { x: number; y: number; at: number; band: number }[] };
const trails = new Function(`return ${tripTrailSource}`)() as {
  path(rings: Point[][]): Point[][]; build(loops: Point[][], scale: number, px: number, width: number): Trail; point(trail: Trail, share: number): Point;
};
/** Places as map pixels at the fog's zoom, as the map document projects them. */
const onMap = (cells: string[]) => cells.map((cell) => cellToBoundary(cell).map(([lat, lng]): Point => {
  const size = 256 * 2 ** 18;
  const sin = Math.sin((lat * Math.PI) / 180);
  return [((lng + 180) / 360) * size, (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size];
}));

test("the trail goes once around the ground, one closed line for each separate part, the same on every phone", () => {
  const [one, two, , four] = FIXTURES.map(([, cells]) => cells);
  for (const [cells, parts] of [[one, 1], [two, 1], [four, 1], [[...one, ...two], 2]] as [string[], number][]) {
    const loops = trails.path(onMap(cells));
    assert.equal(loops.length, parts);
    for (const loop of loops) {
      assert.deepEqual(loop[0], loop.at(-1));
      const corners = loop.map(([x, y]) => `${x},${y}`);
      assert.equal(new Set(corners).size, corners.length - 1, "no part is walked twice");
    }
    assert.deepEqual(trails.path(onMap([...cells].reverse())), loops, "the order of the places changes nothing");
  }
  assert.deepEqual(trails.path([]), []);
});

test("the rainbow part of the trail is the share of the time that has passed", () => {
  const trail = trails.build(trails.path(onMap(FIXTURES[2][1])), 1, 3, 2);
  assert.ok(trail.length > 300);
  const walked = (share: number) => trail.pixels.filter((pixel) => pixel.at <= share * trail.length).length / trail.pixels.length;
  for (const share of [0.25, 0.5, 0.75]) assert.ok(Math.abs(walked(share) - share) < 0.05, `${share}: ${walked(share)}`);
  assert.equal(walked(1), 1);
  // The unicorn stands at the end of that part, and a finished lap ends where it began.
  const [start, end] = [trails.point(trail, 0), trails.point(trail, 1)];
  assert.ok(Math.hypot(start[0] - end[0], start[1] - end[1]) < 1e-6);
  assert.notDeepEqual(trails.point(trail, 0.5), start);
});

test("the trail, the ring and the minutes tell the same time", () => {
  const trip = { sentAt: 1_000_000, dueAt: 1_000_000 + 30 * 60_000 };
  const at = (minutes: number) => trip.sentAt + minutes * 60_000;
  assert.deepEqual([-1, 0, 15, 30, 45].map((m) => tripShare(trip, at(m))), [0, 0, 0.5, 1, 1]);
  assert.deepEqual([-0.1, 0, 0.5, 18, 29.5, 30].map((m) => minutesLeft(trip, at(m))), [30, 30, 30, 12, 1, 1]);
  assert.deepEqual(quarters(0.4).map((q) => Math.round(q * 100)), [100, 60, 0, 0]);
  assert.deepEqual(quarters(1), [1, 1, 1, 1]);
});

test("trips return at 00:00 UTC without asking", () => {
  const midnight = Date.UTC(2026, 11, 24);
  const state = { left: 0, limit: 3, resetsAt: midnight };
  assert.equal(tripsLeft(state, midnight - 1), 0);
  assert.equal(tripsLeft(state, midnight), 3);
  assert.equal(leftLabel(1), "1 trip left today");
  assert.equal(leftLabel(0), "0 trips left today");
});

test("a send without an answer is settled before anything else, and a result before that", () => {
  const ready = { back: false, pending: false, away: false, due: false, sent: false, failed: false, online: true, left: 3, fix: true, targets: 3 };
  assert.equal(sheetState(ready), "ready");
  assert.equal(sheetState({ ...ready, pending: true, online: false, left: 0, fix: false }), "checking");
  assert.equal(sheetState({ ...ready, online: false, left: 0 }), "offline");
  assert.equal(sheetState({ ...ready, left: 0, fix: false }), "limit");
  assert.equal(sheetState({ ...ready, fix: false, targets: 0 }), "finding");
  assert.equal(sheetState({ ...ready, targets: 0 }), "held");
  // One pet out at a time: nothing is asked for until it is home. Its time is known without a connection, its result isn't.
  const away = { ...ready, away: true, left: 2, fix: false, targets: 0 };
  assert.equal(sheetState({ ...away, sent: true }), "sent");
  assert.equal(sheetState({ ...away, online: false }), "away");
  assert.equal(sheetState({ ...away, due: true }), "returning");
  assert.equal(sheetState({ ...away, due: true, online: false }), "offline");
  assert.equal(sheetState({ ...ready, back: true, left: 0 }), "back");
  // Only an answer that rules out a trip may let go of its key.
  assert.deepEqual(tripAnswer(400, null), { status: "failed" });
  for (const status of [0, 200, 500, 502, 504]) assert.deepEqual(tripAnswer(status, null), { status: "lost" });
  assert.equal(tripAnswer(200, { status: "limit" }).status, "limit");
});

test("a result says whose the places are now", () => {
  const line = (count: number, ...faster: TripReceipt["faster"]) => resultLine({ cells: Array.from({ length: count }, (_, i) => String(i)), faster });
  assert.equal(line(3), "They’re yours until someone takes them.");
  assert.equal(line(1), "It’s yours until someone takes it.");
  assert.equal(line(2, { by: "player", name: "Luka", cells: 1 }), "Luka walked around the other one first.");
  assert.equal(line(1, { by: "pet", name: "Luka", cells: 2 }), "Luka got to the other 2 first.");
  assert.equal(line(1, { by: "player", name: "Luka", cells: 1 }, { by: "guild", name: null, cells: 1 }), "Others were faster at the other 2.");
  assert.equal(line(0, { by: "player", name: "Luka", cells: 3 }), "Luka walked around them first.");
  assert.equal(line(0, { by: "you", name: null, cells: 1 }), "You walked around it yourself.");
  assert.equal(line(2, { by: "guild", name: null, cells: 1 }), "Your guild holds the other one now.");
  assert.equal(line(0, { by: "player", name: null, cells: 1 }), "Someone walked around it first.");
});

test("PET_GROWTH-04 only the pet that is with the player, and only a reach not seen yet, opens the growth screen", () => {
  const growth: Growth = { reachM: 23, maxReachM: 30, seenReachM: 22, metres: 35_400, fromMetres: 35_000, nextMetres: 65_000 };
  const entry = { id: "unicorn", growth } as never;
  assert.equal(grownPet(null), null);
  assert.equal(grownPet({ pets: [entry], equipped: "unicorn" }), growth);
  assert.equal(grownPet({ pets: [entry], equipped: null }), null);
  assert.equal(grownPet({ pets: [{ id: "unicorn", growth: { ...growth, seenReachM: 23 } } as never], equipped: "unicorn" }), null);
  assert.equal(kmTogether(growth), "35 km");
  assert.equal(kmToGrow(growth), "30 km", "29.6 km still to go are never promised as 29");
  assert.equal(kmToGrow({ metres: 64_990, nextMetres: 65_000 }), "1 km");
  assert.equal(kmToGrow({ metres: 500_000, nextMetres: null }), null);
});

test("only a pet this app can draw is shown", () => {
  assert.equal(knownPet("unicorn"), "unicorn");
  assert.equal(knownPet("dragon"), null);
  for (const art of ["big", "mini", "face", "stride", "gather", "bigBlink", "bigEar", "bigNod", "bigLow", "bigTail", "bigSwish", "miniBlink", "miniTail"] as const) {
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

test("PETS-08 at rest the unicorn moves in whole poses, hops only where it may, and its small art only blinks and swishes", () => {
  const total = (poses: readonly { ms: number }[]) => poses.reduce((sum, { ms }) => sum + ms, 0);
  const open = idleRound("big", true), camp = idleRound("big"), small = idleRound("mini");
  assert.equal(total(open), total(camp));
  assert.equal(total(camp), total(small));
  assert.ok(open.some(({ lift }) => lift > 0));
  assert.ok([...camp, ...small].every(({ lift }) => lift === 0));
  assert.deepEqual([...new Set(small.map(({ art }) => art))].sort(), ["mini", "miniBlink", "miniTail"]);
  for (const poses of [open, camp, small]) {
    assert.equal(poses[0].lift, 0);
    assert.ok(poses.every(({ ms }) => ms >= 80), "slow enough to read");
    // Mostly at rest: a companion, not a distraction.
    assert.ok(total(poses.filter(({ art, lift }) => (art === "big" || art === "mini") && !lift)) > total(poses) / 2);
  }
  // On the map it rests only while nothing records and motion is allowed.
  const onMap = (more: object) => locationMessage({ point: null, path: [], recenter: 0, pixel: true, pet: "unicorn", ...more } as never).rest;
  assert.equal(onMap({ phase: "idle" })?.art.length, REST_ART.length);
  for (const more of [{ phase: "recording" }, { phase: "paused" }, { phase: "idle", reduceMotion: true }, { phase: "idle", pet: null }]) assert.equal(onMap(more), null);
  assert.ok(restBeats.every(([art, ms]) => art >= 0 && art < REST_ART.length && ms > 0));
});

test("PETS-08 every idle pose keeps the approved colours and stands where the still stands", () => {
  const colours = (art: "big" | "mini" | "bigSwish" | "bigLow" | "miniTail") => new Set(Object.values(UNICORN[art].palette).map((rgb) => rgb.join()));
  for (const [pose, still] of [["bigSwish", "big"], ["bigLow", "big"], ["miniTail", "mini"]] as const) {
    for (const rgb of colours(pose)) assert.ok(colours(still).has(rgb), `${pose}: ${rgb}`);
    assert.equal(petSize(pose).height, petSize(still).height);
  }
});
