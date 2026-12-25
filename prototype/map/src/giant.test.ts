import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { FALL_FRAMES, IDLE, PALMS, PASS_MS, PROMOTION, WAKE, duelOf, fallen, gainAt, idleAt, leagueMoment, passAt, promotionAt, wakeAt } from "./scoreboard/giant.ts";
import { SHARDS } from "./scoreboard/giantArt.generated.ts";
import { climbed, firstTime } from "./scoreboard/once.ts";
import { roundCoins, seasonStones } from "./scoreboard/season.ts";

const HELD = { face: "up", left: 0, right: 0, first: 0, crown: 0 };

describe("The giant is never quite still", () => {
  const loop = Array.from({ length: 241 }, (_, i) => i / 240);
  for (const part of ["left", "right", "head"] as const) test(`${part}: goes both ways, never far, and the loop closes`, () => {
    const way = loop.map((t) => idleAt(part, t));
    assert.ok(Math.max(...way) > 1 && Math.min(...way) < -1);
    assert.ok(way.every((at) => Math.abs(at) <= 1.5));
    assert.ok(Math.abs(way[0]) < 1e-9 && Math.abs(way[240]) < 1e-9);
    // Slow: never more than 4 drawn pixels a second.
    assert.ok(way.every((at, i) => i === 0 || Math.abs(at - way[i - 1]) / (IDLE.ms / 240_000) < 4));
  });
  test("the hands don't move together", () => {
    assert.ok(loop.some((t) => idleAt("left", t) * idleAt("right", t) < -1));
  });
});

describe("The giant wakes up (design/places frontier/giant)", () => {
  test("asleep and alone at first, holding everyone at the end", () => {
    assert.deepEqual(wakeAt(0), { face: "asleep", left: null, right: null, first: null, crown: null });
    assert.deepEqual(wakeAt(WAKE.done), HELD);
    assert.deepEqual(wakeAt(1e9), HELD);
  });

  test("third place comes first, then second, then the first player and the crown", () => {
    const seen = (part: "left" | "right" | "first" | "crown") => { let ms = 0; while (wakeAt(ms)[part] === null) ms += 10; return ms; };
    assert.deepEqual([seen("right"), seen("left"), seen("first"), seen("crown")].map((ms, i, all) => i === 0 || ms > all[i - 1]), [true, true, true, true]);
  });

  test("when you gain a place only your own part moves, and it ends where you stand", () => {
    for (const [place, part] of [[1, "first"], [2, "left"], [3, "right"]] as const) {
      const begin = gainAt(place, 0);
      assert.notEqual(begin[part], 0);
      for (const other of ["left", "right", "first"] as const) if (other !== part) assert.equal(begin[other], 0);
      assert.deepEqual(gainAt(place, 5_000), HELD);
    }
  });
});

describe("Leagues: passing and moving up", () => {
  test("his hands swap height once, from the player ahead to you", () => {
    assert.deepEqual(passAt(0), { look: "right", raised: 0, hop: 0 });
    assert.deepEqual(passAt(PASS_MS), { look: "left", raised: PALMS.low - PALMS.high, hop: 0 });
    let last = 0;
    for (let ms = 0; ms <= PASS_MS; ms += 50) { const { raised } = passAt(ms); assert.ok(raised >= last); last = raised; }
  });

  test("the old shell shakes, cracks, breaks and is gone, and the new league looks up", () => {
    assert.deepEqual(promotionAt(0), { shell: true, cracks: null, shakes: 0, face: "awake", hop: 0 });
    assert.equal(promotionAt(PROMOTION.crack).cracks, 1);
    assert.equal(promotionAt(PROMOTION.still).cracks, 4);
    assert.equal(promotionAt(PROMOTION.break).shell, false);
    assert.deepEqual(promotionAt(PROMOTION.done), { shell: false, cracks: null, shakes: 0, face: "up", hop: 0 });
  });

  test("no piece of the shell moves before the break or hangs in the air after the fall", () => {
    for (const shard of SHARDS) {
      assert.deepEqual(fallen(0, shard).map(Math.abs), [0, 0]);
      assert.ok(shard[1] + fallen(FALL_FRAMES, shard)[1] > 0);
      assert.ok(fallen(FALL_FRAMES, shard)[1] > 40, `shard ${shard.join()} is still up`);
    }
  });

  test("only a better place in the same round counts as passing, and only a higher league as moving up", () => {
    const before = { round: 3, tier: 2, place: 4 };
    assert.deepEqual(leagueMoment(null, before), { kind: "none" }, "the first look is no news");
    assert.deepEqual(leagueMoment(before, { round: 3, tier: 2, place: 3 }), { kind: "passed" });
    assert.deepEqual(leagueMoment(before, { round: 3, tier: 2, place: 6 }), { kind: "none" });
    assert.deepEqual(leagueMoment(before, { round: 4, tier: 2, place: 1 }), { kind: "none" }, "a new round starts afresh");
    assert.deepEqual(leagueMoment(before, { round: 4, tier: 3, place: null }), { kind: "promoted", from: 2 });
    assert.deepEqual(leagueMoment(before, { round: 4, tier: 1, place: 1 }), { kind: "none" }, "moving down is never dramatised");
  });
});

describe("Who the giant holds in a league", () => {
  const rows = (points: number[], mine: number) => points.map((n, i) => ({ rank: i + 1, points: n, mine: i === mine }));
  const words = (points: number[], mine: number, overtaken = false) => { const d = duelOf(rows(points, mine), null, overtaken)!; return [d.other?.rank ?? null, d.ahead, `${d.figure} ${d.unit}`]; };

  test("the player just ahead of you, and the points it takes to pass them", () => {
    assert.deepEqual(words([84, 62, 51], 1), [1, false, "23 pts to pass"]);
    assert.deepEqual(words([62, 62], 1), [1, false, "1 pt to pass"], "equal points go to whoever got there first");
  });

  test("the player just behind you when you are first or have just passed them", () => {
    assert.deepEqual(words([62, 58, 51], 0), [2, true, "4 pts ahead"]);
    assert.deepEqual(words([84, 62, 51], 1, true), [3, true, "11 pts ahead"]);
    assert.deepEqual(words([62, 62], 0), [2, true, "1st You got there first"]);
  });

  test("nobody but you without a place, and nothing without you", () => {
    assert.deepEqual(duelOf([{ rank: null, points: 3, mine: true }], 7), { me: { rank: null, points: 3, mine: true }, other: null, ahead: false, figure: "7", unit: "cells to qualify" });
    assert.equal(duelOf([{ rank: null, points: 9, mine: true }], 1)?.unit, "cell to qualify");
    assert.equal(duelOf([{ rank: 1, points: 9 }], null), null);
  });
});

describe("Your season as eight stones", () => {
  const places = (round: number, more = {}) => ({ round, local: null, national: null, league: null, guild: null, coins: 0, ...more });
  test("finished rounds show the place of the board you opened", () => {
    const season = { status: "ok", rounds: 8, current: 3, places: [places(1, { local: 4, league: 1, coins: 40 }), places(2, { local: null, league: 6 })] } as never;
    const stones = seasonStones(season, "local", { round: null, rounds: null });
    assert.deepEqual(stones.map(({ state, place }) => [state, place]), [["done", 4], ["done", null], ["now", null], ...Array(5).fill(["next", null])]);
    assert.equal(seasonStones(season, "league", { round: null, rounds: null })[1].place, 6);
    assert.equal(roundCoins(season, 1), 40);
    assert.equal(roundCoins(season, 2), null);
  });

  test("without the server's answer the stones still say which round it is, and no place is made up", () => {
    const stones = seasonStones(null, "guilds", { round: 2, rounds: 8 });
    assert.deepEqual(stones.slice(0, 3), [{ round: 1, state: "done", place: null, known: false }, { round: 2, state: "now", place: null, known: true }, { round: 3, state: "next", place: null, known: false }]);
    assert.deepEqual(seasonStones(undefined, "local", { round: null, rounds: null }), []);
  });
});

describe("What is celebrated once", () => {
  test("a climb needs a place seen before and a better one now", () => {
    assert.equal(climbed("board 1", 5), false, "the first look is not a climb");
    assert.equal(climbed("board 1", 5), false);
    assert.equal(climbed("board 1", null), false);
    assert.equal(climbed("board 1", 4), true);
    assert.equal(climbed("board 1", 4), false, "shown once");
    assert.equal(climbed("board 1", 6), false, "falling is never celebrated");
    assert.equal(climbed("board 2", 1), false, "another board starts afresh");
  });

  test("a result is news once", () => {
    assert.equal(firstTime("result 1"), true);
    assert.equal(firstTime("result 1"), false);
    assert.equal(firstTime("result 2"), true);
  });
});
