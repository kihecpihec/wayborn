import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { climbed, firstTime, ledgeOf, ledgeRows } from "./scoreboard/ledge.ts";
import { leagueTier } from "./scoreboard/leagueTier.ts";

type Row = { name: string; mine?: boolean; look?: object | null };
const list = (names: string, mine: string, hidden = ""): Row[] =>
  [...names].map((name) => ({ name, mine: name === mine, look: hidden.includes(name) ? null : {} }));
const drawn = (row: Row) => !!row.look;
const names = (rows: Row[]) => rows.map(({ name }) => name).join("");

describe("Who stands on your league's ledge (design/places frontier 21 to 25)", () => {
  test("up to four: you and the players nearest to you by place, best first", () => {
    assert.equal(names(ledgeRows(list("abcdefgh", "a"), drawn)), "abcd");
    assert.equal(names(ledgeRows(list("abcdefgh", "h"), drawn)), "efgh");
    assert.equal(names(ledgeRows(list("abcdefgh", "e"), drawn)), "cdef");
    assert.equal(names(ledgeRows(list("ab", "b"), drawn)), "ab");
  });

  test("a private player keeps the place in the list but is never drawn, and the next one steps in", () => {
    assert.equal(names(ledgeRows(list("abcdef", "c", "b"), drawn)), "acde");
    assert.equal(names(ledgeRows(list("abc", "b", "ac"), drawn)), "b");
  });

  test("you are always there, even without an appearance", () => {
    assert.equal(names(ledgeRows(list("abc", "c", "c"), drawn)), "abc");
  });

  test("each league has its own ledge, Legend on top and Bronze at the bottom", () => {
    assert.equal(ledgeOf(leagueTier(7)!), 0);
    assert.equal(ledgeOf(leagueTier(1)!), 6);
  });
});

describe("What the mountain celebrates once", () => {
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
