import assert from "node:assert/strict";
import test from "node:test";
import { HALL_PLACES, WALK_BEATS, groundPixels, guildRace, hallMembers, mapDrawn, restAt, walkIn } from "./guild/hall.ts";
import type { GuildRole, RosterEntry } from "./guild/types.ts";
import type { League } from "./scoreboard/LeaguePanel";

const look = { hat: "trail_cap" } as unknown as RosterEntry["look"];
const member = (name: string, role: GuildRole = "member", extra: Partial<RosterEntry> = {}): RosterEntry => ({ name, role, look, specialization: "walker", you: false, areaM2: 0, ...extra });
const names = (roster: RosterEntry[]) => hallMembers(roster).map((entry) => entry.name);

test("you stand in front, then the Leader, Officers and the member list's order; six at most", () => {
  const roster = [member("Tine"), member("Luka", "officer"), member("Maja", "leader"), member("Eva"), member("You", "member", { you: true }), member("Jan"), member("Ana"), member("Nika", "officer")];
  assert.deepEqual(names(roster), ["You", "Maja", "Luka", "Nika", "Tine", "Eva"]);
  assert.equal(HALL_PLACES.length, 6);
  assert.deepEqual(names([]), []);
});

test("someone with a block between you, or whose look is withheld, isn't drawn; you always are", () => {
  assert.deepEqual(names([member("Maja", "leader", { blocked: true }), member("Luka", "officer", { look: null }), member("You", "member", { you: true, look: null })]), ["You"]);
});

test("members breathe and blink out of step, and a newcomer reaches their place", () => {
  for (let beat = 0; beat < 240; beat += 1) {
    const starts = HALL_PLACES.filter((_, place) => restAt(place, beat) === "breath" && restAt(place, beat - 1) !== "breath");
    assert.ok(starts.length <= 1, `two breaths start on beat ${beat}`);
  }
  for (const [place, { x }] of HALL_PLACES.entries()) {
    assert.equal(Math.sign(walkIn(place, 0)), x < 195 ? -1 : 1);
    assert.equal(Math.abs(walkIn(place, WALK_BEATS)), 0);
    assert.equal(Math.abs(walkIn(place, WALK_BEATS + 50)), 0);
  }
  assert.equal(mapDrawn(0), 0);
  assert.equal(mapDrawn(6), 1);
  assert.equal(mapDrawn(600), 1);
});

test("ground on the wall has a dark edge around a woven fill, a thin line between members, and holes stay open", () => {
  assert.deepEqual(groundPixels(["AAA", "AAA", "AAA"]), [["Ae", "Ae", "Ae"], ["Ae", "Af", "Ae"], ["Ae", "Ae", "Ae"]]);
  const pair = groundPixels(["AAAABBBB", "AAAABBBB", "AAAABBBB", "AAAABBBB"]);
  assert.deepEqual(pair[1], ["Ae", "Af", "Af", "Aw", "Be", "Bf", "Bf", "Be"], "only one side draws the line between two members");
  // Ground without an inside shows its color.
  assert.deepEqual(groundPixels(["A.B"]).flat().map((square) => square[0]), ["A", ".", "B"]);
  assert.ok(groundPixels(["A.BB"]).flat().every((square) => !square.endsWith("e")));
  assert.deepEqual(groundPixels([]), []);
});

const league = (extra: Partial<League>): League => ({ status: "ok", round: 3, rounds: 8, endsAt: 0, serverNow: 0, phase: "active", tier: 3, rows: [], ...extra });
const row = (rank: number | null, points: number, mine = false) => ({ rank, points, mine, name: "Guild" }) as unknown as NonNullable<League["rows"]>[number];

test("the league card says the guild's place and what the next one takes", () => {
  assert.deepEqual(guildRace(league({ rows: [row(1, 90), row(2, 70, true)] })), { tier: 3, title: "2nd in the Gold league", line: "21 pts to take 1st" });
  assert.equal(guildRace(league({ rows: [row(1, 70), row(2, 70, true)] })).line, "1 pt to take 1st");
  assert.equal(guildRace(league({ rows: [row(null, 0, true)] })).line, "Not placed yet");
  assert.equal(guildRace(league({ phase: "review", rows: [row(1, 90), row(2, 70, true)] })).line, "Results in review");
});

test("without a seat or an answer the card never guesses a place", () => {
  assert.deepEqual(guildRace(null), { tier: null, title: "Guild league", line: "View league" });
  assert.equal(guildRace(league({ status: "unseated" })).line, "No seat this round");
  assert.equal(guildRace(league({ status: "pending" })).line, "Results in review");
  assert.equal(guildRace(league({ status: "disabled" })).line, "View league");
  assert.deepEqual(guildRace(league({ status: "released", settledTier: 3, place: 2 })), { tier: 3, title: "Gold league", line: "Finished 2nd" });
});
