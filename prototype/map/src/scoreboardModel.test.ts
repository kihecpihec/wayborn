import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { compactLeft, dayWord, finalLine, nearbyStandings, scheduledCopy, ordinal, outcomeLine, ownLine, panelState, qualifyProgress, roundLine, roundParts, timeLeft, visibilitySummary } from "./scoreboard/model.ts";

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

  test("the own row fills toward ten cells until it qualifies, even while too few players publish", () => {
    assert.equal(qualifyProgress(own({ points: 0, neededCells: 10 })), 0);
    assert.equal(qualifyProgress(own({ points: 6, neededCells: 4 })), 0.6);
    assert.equal(qualifyProgress(own({ points: 9, neededCells: 1 })), 0.9);
    // Qualified rows show their place or "Qualified" instead; no qualifying bar.
    assert.equal(qualifyProgress(own({ points: 10, qualified: true, neededCells: 0 })), null);
    assert.equal(qualifyProgress(own({ points: 14, qualified: true, neededCells: 0 })), null);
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

  test("design S01 splits the round from its gold deadline", () => {
    const competition = { id: "r", round: 3, rounds: 8, startsAt: 0, endsAt: 14 * DAY } as never;
    const hour = 3_600_000;
    assert.deepEqual(roundParts({ status: "ok", phase: "active", serverNow: 14 * DAY - (6 * DAY + 4 * hour), competition }),
      { round: "Round 3 of 8", left: "6d 4h left" });
    // S10, S11, S12, S28: the gold slot names the phase.
    assert.deepEqual(roundParts({ status: "ok", phase: "review", serverNow: 15 * DAY, competition }), { round: "Round 3 of 8", left: "In review" });
    assert.deepEqual(roundParts({ status: "ok", phase: "released", competition }), { round: "Round 3 of 8", left: "Finished" });
    assert.deepEqual(roundParts({ status: "cancelled", competition }), { round: "Round 3 of 8", left: "Cancelled" });
    assert.deepEqual(roundParts({ status: "scheduled", serverNow: -2 * hour, competition }), { round: "Round 3 of 8", left: "Scheduled" });
    assert.deepEqual(roundParts({ status: "ok", phase: "active" }), { round: "", left: null });
    assert.equal(compactLeft(5 * hour + 12 * 60_000), "5h 12m");
    assert.equal(compactLeft(9 * 60_000 + 59_000), "9m");
    assert.equal(compactLeft(-1), "<1m");
  });

  test("design S10 and S12 name the server's release and start times", () => {
    const now = new Date(2026, 11, 14, 12, 0).getTime();
    const tomorrow = new Date(2026, 11, 15, 1, 0).getTime();
    assert.equal(finalLine(tomorrow, now), "Final tomorrow at 01:00");
    assert.equal(finalLine(null, now), "Final after review");
    assert.equal(dayWord(new Date(2026, 11, 14, 23, 59).getTime(), now), "today");
    assert.equal(dayWord(new Date(2026, 11, 21, 1, 0).getTime(), now), "Monday");
    assert.deepEqual(scheduledCopy({ round: 1, rounds: 8, startsAt: new Date(2026, 11, 21, 1, 0).getTime() }, now),
      { title: "The round starts Monday", line: "The first round starts at 01:00. Each season has eight rounds of 14 days." });
    assert.deepEqual(scheduledCopy({ round: 4, rounds: null, startsAt: tomorrow }, now),
      { title: "The round starts tomorrow", line: "Round 4 starts at 01:00. Rounds last 14 days." });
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

describe("Map standing peek: the players just above and below you", () => {
  const row = (rank: number, points: number, mine = false) => ({ rank, name: `P${rank}`, look: null, points, mine, profile: !mine });
  const board = [row(1, 84), row(2, 71), row(3, 66), row(4, 62, true), row(5, 58), row(6, 54)];

  test("a published place shows the rival to pass with the server's gap and the lead over the next one", () => {
    const near = nearbyStandings(own({ points: 62, qualified: true, published: true, rank: 4, gap: 5 }), board);
    assert.deepEqual(near, { reference: 4, above: { row: board[2], points: 5 }, below: { row: board[4], points: 4 }, complete: true });
  });

  test("the leader has nobody above, the last published player nobody below", () => {
    assert.equal(nearbyStandings(own({ points: 84, qualified: true, published: true, rank: 1, gap: null }), [row(1, 84, true), row(2, 71)]).above, null);
    const last = nearbyStandings(own({ points: 54, qualified: true, published: true, rank: 6, gap: 5 }), board.map((r) => ({ ...r, mine: r.rank === 6 })));
    assert.deepEqual([last.above?.row.rank, last.above?.points, last.below, last.complete], [5, 5, null, false]);
  });

  test("a private place compares with the published rows around it; passing a tie needs one more point", () => {
    const near = nearbyStandings(own({ points: 66, qualified: true, published: false, place: 3, private: true }), [row(1, 84), row(2, 66), row(4, 58)]);
    assert.deepEqual([near.above?.row.rank, near.above?.points, near.below?.row.rank, near.below?.points], [2, 1, 4, 8]);
  });

  test("without a place yet there is nothing to compare, and a cut-off page is not complete", () => {
    assert.deepEqual(nearbyStandings(own({ points: 3 }), board), { reference: null, above: null, below: null, complete: true });
    assert.equal(nearbyStandings(own({ points: 62, qualified: true, published: true, rank: 4, gap: 5 }), board.slice(0, 4)).complete, false);
  });
});
