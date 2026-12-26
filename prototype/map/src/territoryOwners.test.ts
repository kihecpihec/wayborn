import assert from "node:assert/strict";
import { test } from "node:test";
import { latLngToCell } from "h3-js";
import type { FlagId } from "./territory/flags.ts";
import { territoryOverlay, type GuildMapLayer } from "./territory/overlay.ts";
import { faceUri } from "./avatar/spriteUris.ts";
import { DEFAULT_CHARACTER } from "./avatar/character.ts";
import type { TerritoryCell } from "./contracts/expedition.ts";

const cell = latLngToCell(46.05, 14.5, 11);
const cells: TerritoryCell[] = [[cell, "Heron", false, null]];
const worn = { head: "gold_cap", outfit: "trail_jacket", pack: "daypack" };

test("a rival's territory tag carries their current portrait, and the crown only when they wear it (D24)", () => {
  const crowned = territoryOverlay(cells, { Heron: { ...worn, ...DEFAULT_CHARACTER, head: "founders_crown", hair: "braids" } });
  assert.equal(crowned.length, 1);
  assert.equal(crowned[0].crown, true);
  assert.equal(crowned[0].portrait, faceUri({ ...worn, ...DEFAULT_CHARACTER, head: "founders_crown", hair: "braids" }, 6));
  const plain = territoryOverlay(cells, { Heron: { ...worn, ...DEFAULT_CHARACTER, hair: "braids" } });
  assert.equal(plain[0].crown, false);
  assert.notEqual(plain[0].portrait, crowned[0].portrait);
  assert.match(plain[0].portrait, /^data:image\/png;base64,/);
});

test("an owner without a known appearance is drawn with the shipped character, and your own tag uses your saved look", () => {
  const unknown = territoryOverlay(cells, {});
  assert.equal(unknown[0].crown, false);
  assert.equal(unknown[0].portrait, faceUri({}, 6));
  const mine = territoryOverlay([[cell, "Me", true, 1]], { Me: { ...worn, ...DEFAULT_CHARACTER, hair: "buzz" } }, { ...worn, ...DEFAULT_CHARACTER, head: "founders_crown" });
  assert.equal(mine[0].crown, true, "your own tag follows your saved look, not what other players are told");
});

test("unexpected appearance values from the server never break the map: they fall back to the shipped character", () => {
  const odd = territoryOverlay(cells, { Heron: { head: "<script>", hair: 7, skin: "lilac", base: null } });
  assert.equal(odd[0].portrait, faceUri({}, 6));
  assert.equal(odd[0].crown, false);
});

test("ground has the flag its owner chose, and the guild's blue is only its edge (change 0071)", () => {
  const cells: [string, string, boolean, number | null][] = [[cell, "Me", true, 1], [latLngToCell(46.2, 14.5, 11), "Heron", false, null]];
  const colours = (flag: FlagId | null, theirs: unknown, guild?: GuildMapLayer) => territoryOverlay(cells, { Heron: { flag: theirs } }, undefined, guild, flag).map(({ colour }) => colour);
  assert.deepEqual(colours(null, null), [{ fill: "#69d7a0", edge: "#1f6b48", tag: "#1f6b48" }, { fill: "#dd5f47", edge: "#8f2e1c", tag: "#8f2e1c" }], "nothing chosen: yours is green, others are red");
  assert.deepEqual(colours("purple", "pink").map(({ fill }) => fill), ["#a66bff", "#ff8fc7"]);
  assert.equal(colours(null, "<script>")[1].fill, "#dd5f47");
  const guild = { names: new Set(["Heron"]), viewerIn: true };
  assert.deepEqual(colours("gold", null, guild).map(({ fill, edge }) => [fill, edge]), [["#ffce51", "#2f4f86"], ["#7fa2d6", "#2f4f86"]]);
  assert.deepEqual(colours("gold", "white", guild)[1], { fill: "#fffefb", edge: "#2f4f86", tag: "#4b5872" });
});
