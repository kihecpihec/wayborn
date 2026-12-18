import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { ordinal, outcomeLine, ownLine, panelState, roundLine, timeLeft, visibilitySummary } from "./scoreboard/model.ts";

const own = (o: Partial<Parameters<typeof ownLine>[0]>) => ({
  name: null, look: null, points: 0, qualified: false, neededCells: 10, published: false, rank: null, place: null, private: false, gap: null, ...o,
});
const DAY = 86_400_000;

describe("Frontier standings wording (SCOREBOARD, design/scoreboard)", () => {
  test("ordinals", () => {
    assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101, 111].map(ordinal),
      ["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "23rd", "101st", "111th"]);
  });

  test("the Settings row says where others can see your score", () => {
    assert.equal(visibilitySummary(null), "Hidden");
    // Switches default to on, but nothing is published before the one-time agreement.
    assert.equal(visibilitySummary({ agreed: false, local: true, national: true }), "Hidden");
    assert.equal(visibilitySummary({ agreed: true, local: true, national: true }), "Local & National");
    assert.equal(visibilitySummary({ agreed: true, local: true, national: false }), "Local only");
    assert.equal(visibilitySummary({ agreed: true, local: false, national: true }), "National only");
    assert.equal(visibilitySummary({ agreed: true, local: false, national: false }), "Hidden");
  });

  test("a failed read never keeps rivals and each server status has its own state", () => {
    assert.equal(panelState(undefined), "loading");
    assert.equal(panelState(null), "offline");
    assert.equal(panelState({ status: "invalid" }), "offline");
    assert.equal(panelState({ status: "stale" }), "loading");
    for (const s of ["no_round", "scheduled", "cancelled", "unavailable"] as const) assert.equal(panelState({ status: s }), s);
    assert.equal(panelState({ status: "ok", phase: "released", suppressed: true }), "released");
    assert.equal(panelState({ status: "ok", phase: "active", suppressed: true }), "suppressed");
    assert.equal(panelState({ status: "ok", phase: "review", suppressed: false }), "board");
  });

  test("the own row: qualify, gap to the next place, private place", () => {
    assert.deepEqual(ownLine(own({ points: 6, neededCells: 4 }), "local", false), { place: "–", detail: "4 cells to qualify", tone: "accent" });
    assert.equal(ownLine(own({ points: 9, neededCells: 1 }), "local", false).detail, "1 cell to qualify");
    // SCOREBOARD-07: 19 points behind 20 needs two.
    assert.deepEqual(ownLine(own({ points: 19, qualified: true, neededCells: 0, published: true, rank: 4, gap: 2 }), "local", false),
      { place: "4", detail: "2 pts to take 3rd", tone: "success" });
    assert.equal(ownLine(own({ points: 30, qualified: true, neededCells: 0, published: true, rank: 1 }), "national", false).detail, "You lead");
    assert.equal(ownLine(own({ points: 62, qualified: true, neededCells: 0, place: 7, private: true, gap: 3 }), "local", false).detail,
      "Private place");
    // SCOREBOARD-08: below five published qualifiers, no place or gap.
    assert.deepEqual(ownLine(own({ points: 14, qualified: true, neededCells: 0 }), "local", true),
      { place: "–", detail: "Qualified  ·  places show at 5 players", tone: "secondary" });
  });

  test("round line follows the server clock", () => {
    const competition = { id: "r", round: 3, rounds: 8, startsAt: 0, endsAt: 14 * DAY } as never;
    assert.equal(roundLine({ status: "ok", phase: "active", serverNow: 8 * DAY, competition }), "Round 3 of 8  ·  6 days left");
    assert.equal(roundLine({ status: "ok", phase: "review", serverNow: 15 * DAY, competition }), "Round 3 of 8  ·  Results in review");
    assert.equal(roundLine({ status: "ok", phase: "released", competition }), "Round 3 of 8  ·  Finished");
    assert.equal(timeLeft(DAY + 1), "1 day");
    assert.equal(timeLeft(3 * 3_600_000 + 5 * 60_000), "3h 05m");
    assert.equal(timeLeft(-5), "<1m");
  });

  test("one confirmed outcome after an adventure, never a guess", () => {
    const placed = (rank: number) => own({ points: 66, qualified: true, neededCells: 0, published: true, rank });
    assert.equal(outcomeLine(placed(5), placed(3), "Maribor"), "Up to 3rd in Maribor");
    assert.equal(outcomeLine(own({ neededCells: 3 }), placed(9), "Maribor"), "Placed 9th in Maribor");
    assert.equal(outcomeLine(placed(3), placed(3), "Maribor"), null);
    assert.equal(outcomeLine(placed(3), placed(4), "Maribor"), null);
    assert.equal(outcomeLine(own({ neededCells: 8 }), own({ points: 6, neededCells: 4 }), "Maribor"), "4 cells to qualify in Maribor");
  });
});
