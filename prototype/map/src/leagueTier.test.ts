import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, test } from "node:test";
import { LEAGUE_TIER_IDS, confirmedTier, ladderMark, ladderTiers, leagueQualifying, leagueTier, leagueTitle, movement, outlook } from "./scoreboard/leagueTier.ts";

describe("League tiers and badges (LEAGUES, design/journeys)", () => {
  test("only an integer 1..7 from the server is a tier; missing data never becomes Bronze", () => {
    for (const value of [undefined, null, 0, -1, 8, 2.5, "2", NaN, Infinity, {}, true])
      assert.equal(leagueTier(value), null, String(value));
    assert.deepEqual(
      [1, 2, 3, 4, 5, 6, 7].map((n) => leagueTier(n)!.name),
      ["Bronze", "Silver", "Gold", "Platinum", "Diamond", "Master", "Legend"],
    );
  });

  test("the ladder lists every tier from Legend down", () => {
    assert.deepEqual(ladderTiers().map((t) => t.rank), [7, 6, 5, 4, 3, 2, 1]);
  });

  test("player and guild titles stay distinct", () => {
    assert.equal(leagueTitle(leagueTier(2)!, "player"), "Silver league");
    assert.equal(leagueTitle(leagueTier(3)!, "guild"), "Gold guild league");
  });

  test("ladder marks the tier above, the current tier and the tier below", () => {
    const silver = leagueTier(2);
    assert.deepEqual(
      ladderTiers().map((t) => ladderMark(t, silver)),
      [null, null, null, null, "up", "current", "down"],
    );
    assert.deepEqual(ladderTiers().map((t) => ladderMark(t, null)), [null, null, null, null, null, null, null]);
    assert.deepEqual(ladderTiers().map((t) => ladderMark(t, leagueTier(7))).slice(0, 2), ["current", "down"]);
  });

  test("every tier has a player and a guild badge", () => {
    for (const ladder of ["player", "guild"])
      for (const id of LEAGUE_TIER_IDS)
        assert.ok(existsSync(new URL(`../assets/leagues/${ladder}-${id}.png`, import.meta.url)), `${ladder}-${id}`);
  });

  test("an unplaced player sees how many of ten national cells are still needed while the round runs", () => {
    assert.deepEqual(leagueQualifying(0, null, "active"), { detail: "10 cells to qualify", progress: 0 });
    assert.deepEqual(leagueQualifying(6, null, "active"), { detail: "4 cells to qualify", progress: 0.6 });
    assert.deepEqual(leagueQualifying(9, null, "active"), { detail: "1 cell to qualify", progress: 0.9 });
    // A placed row, ten or more cells, a round in review, or hidden points never show it.
    assert.equal(leagueQualifying(62, 1, "active"), null);
    assert.equal(leagueQualifying(10, null, "active"), null);
    assert.equal(leagueQualifying(6, null, "final"), null);
    assert.equal(leagueQualifying(null, null, "active"), null);
  });

  test("projected movement is worded only from the server's projection", () => {
    assert.equal(movement(null, 3, 2).label, "Not placed");
    assert.equal(movement(1, null, 2).label, "In review");
    assert.equal(movement(1, 3, null).label, "In review");
    assert.equal(movement(1, 3, 2).label, "Moving up");
    assert.equal(movement(4, 1, 2).label, "Moving down");
    assert.equal(movement(2, 2, 2).label, "Holding");
    assert.equal(outlook(1, 3, 2).label, "On track for Gold");
    assert.equal(outlook(2, 3, 3).label, "Holding Gold");
    assert.equal(outlook(4, 1, 2).label, "Moving down to Bronze");
    assert.equal(outlook(undefined, 3, 2).label, "Not placed yet");
  });

  test("only a running seat or a released result confirms a tier", () => {
    assert.equal(confirmedTier({ status: "ok", tier: 2 })?.name, "Silver");
    assert.equal(confirmedTier({ status: "released", tier: 2, settledTier: 3 })?.name, "Gold");
    for (const status of ["pending", "unseated", "no_guild", "disabled"])
      assert.equal(confirmedTier({ status, tier: 2, settledTier: 2 }), null, status);
    assert.equal(confirmedTier({ status: "ok" }), null);
    assert.equal(confirmedTier(null), null);
    assert.equal(confirmedTier(undefined), null);
  });
});
