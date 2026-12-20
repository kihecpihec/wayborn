import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { isSeasonIntro, seasonLeft, seasonStartCopy, type SeasonShow } from "./scoreboard/seasonStart.ts";

const DAY = 86_400_000;
const now = Date.UTC(2026, 11, 21, 8);
const intro = (o: Partial<SeasonShow> = {}): SeasonShow => ({
  status: "show", season: 3, number: 1, rounds: 8, round: 1, roundEndsAt: now + 14 * DAY - 8 * 3_600_000, startTier: null, bestTier: null, ...o,
});

describe("Season start screen wording (design/journeys FS01, FS02)", () => {
  test("FS01: a first season, on its first day", () => {
    assert.deepEqual(seasonStartCopy(intro(), now), {
      kicker: "SEASON 1   /   ROUND 1 OF 8",
      left: "14d left",
      title: "The Frontier is open",
      hook: "A new season starts today. Beat your rivals and climb from Bronze to Legend.",
      climb: "Climb your league",
      start: null,
      best: null,
    });
  });

  test("FS01 a seat without an earlier season is still a first season", () => {
    const copy = seasonStartCopy(intro({ startTier: 1 }), now);
    assert.equal(copy.title, "The Frontier is open");
    assert.equal(copy.start, null);
  });

  test("FS01 opened after the first day never says it starts today", () => {
    assert.equal(seasonStartCopy(intro({ roundEndsAt: now + 9 * DAY }), now).hook,
      "A new season has started. Beat your rivals and climb from Bronze to Legend.");
    assert.equal(seasonStartCopy(intro({ round: 2, roundEndsAt: now + 14 * DAY - 1 }), now).hook,
      "A new season has started. Beat your rivals and climb from Bronze to Legend.");
  });

  test("FS02: a returning player below their best", () => {
    assert.deepEqual(seasonStartCopy(intro({ number: 2, startTier: 2, bestTier: 4 }), now), {
      kicker: "SEASON 2   /   ROUND 1 OF 8",
      left: "14d left",
      title: "Season 2 is open",
      hook: "You start this season in Silver. Platinum, your best, stays on your record.",
      climb: "Climb back up",
      start: 2,
      best: 4,
    });
  });

  test("a returning player at their best has no BEST label", () => {
    const copy = seasonStartCopy(intro({ number: 2, startTier: 4, bestTier: 4 }), now);
    assert.equal(copy.hook, "You start this season in Platinum. Beat your rivals and climb to Legend.");
    assert.equal(copy.climb, "Climb your league");
    assert.deepEqual([copy.start, copy.best], [4, null]);
  });

  test("time left", () => {
    assert.equal(seasonLeft(14 * DAY), "14d left");
    assert.equal(seasonLeft(DAY + 1), "2d left");
    assert.equal(seasonLeft(5 * 3_600_000 + 60_000), "5h 1m left");
    assert.equal(seasonLeft(-1), "<1m left");
  });

  test("only well-formed answers are accepted", () => {
    assert.equal(isSeasonIntro({ status: "none" }), true);
    assert.equal(isSeasonIntro(intro()), true);
    assert.equal(isSeasonIntro({ ...intro(), roundEndsAt: "soon" } as never), false);
    assert.equal(isSeasonIntro({ status: "other" } as never), false);
  });
});
