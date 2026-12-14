import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { countdownText, previewPoints, roundPhase, territoryForSeason, territoryStale } from "./competition/model.ts";

const HOUR = 3_600_000;
const territory = { asOf: 1, cells: [["8b0000000000001", "Ana", false, null]] as never, season: 1, seasonEndsAt: 1_000 * HOUR };

describe("seasons on the phone (M8, D27)", () => {
  test("a cached territory from an ended season is stale", () => {
    // Before the end, or inside the two hours the scheduler needs, the cache is trusted.
    assert.equal(territoryStale(territory, 999 * HOUR), false);
    assert.equal(territoryStale(territory, 1_001 * HOUR), false);
    // Two hours after the end, or as soon as the server names another season, it is hidden until a new projection arrives.
    assert.equal(territoryStale(territory, 1_002 * HOUR), true);
    assert.equal(territoryStale(territory, 10 * HOUR, 2), true);
    assert.equal(territoryStale(territory, 10 * HOUR, 1), false);
    // The hidden territory keeps its season and as-of; the discovery layers are not part of it.
    const shown = territoryForSeason(territory, 1_002 * HOUR);
    assert.deepEqual(shown.cells, []);
    assert.equal(shown.stale, true);
    assert.equal(shown.season, 1);
    assert.equal(territoryForSeason(territory, 10 * HOUR), territory);
    // A projection from an older server has no season and is never judged stale.
    assert.equal(territoryStale({ asOf: 5, cells: [] } as never, 9_999 * HOUR, 7), false);
  });

  test("round countdowns follow the server's clock and never go negative", () => {
    const round = { status: "active" as const, startsAt: 0, endsAt: 3 * 24 * HOUR + 4 * HOUR };
    assert.deepEqual(roundPhase(round, 0), { phase: "running", msLeft: 76 * HOUR });
    assert.equal(roundPhase(round, 100 * HOUR).msLeft, 0);
    assert.equal(roundPhase({ status: "scheduled", startsAt: 5 * HOUR, endsAt: 9 * HOUR }, 2 * HOUR).phase, "upcoming");
    assert.deepEqual(roundPhase({ status: "final", startsAt: 0, endsAt: 1, releaseAt: 24 * HOUR }, 20 * HOUR), { phase: "in_review", msLeft: 4 * HOUR });
    assert.equal(countdownText(76 * HOUR), "3d 04h");
    assert.equal(countdownText(4 * HOUR + 12 * 60_000), "4h 12m");
    assert.equal(countdownText(-5), "0m");
  });

  test("the points preview follows the published curve", () => {
    assert.deepEqual([0, 199, 200, 203, 204, 250, 400].map(previewPoints), [0, 199, 200, 200, 201, 212, 250]);
  });
});

test("Race gaps require visible adjacent ranks and unique places", async () => {
  const { raceGap } = await import("./competition/model.ts");
  const leader = { rank: 1, name: "Hill", score: 126, mine: false };
  const us = { rank: 2, name: "Vale", score: 86, mine: true };
  assert.equal(raceGap([leader, us]), "40 points behind Hill");
  assert.equal(raceGap([leader, { ...us, rank: 3 }]), null);
  assert.equal(raceGap([leader, { ...us, rank: 1 }]), null);
  assert.equal(raceGap([leader]), null);
});
