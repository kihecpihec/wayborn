import assert from "node:assert/strict";
import { test } from "node:test";
import { latLngToCell } from "h3-js";
import { territoryOverlay } from "./territory/overlay.ts";
import { portraitUri } from "./avatar/spriteUris.ts";
import { DEFAULT_CHARACTER } from "./avatar/character.ts";
import type { TerritoryCell } from "./contracts/expedition.ts";

const cell = latLngToCell(46.05, 14.5, 11);
const cells: TerritoryCell[] = [[cell, "Heron", false, null]];
const worn = { head: "gold_cap", outfit: "trail_jacket", pack: "daypack" };

test("a rival's territory tag carries their current portrait, and the crown only when they wear it (D24)", () => {
  const crowned = territoryOverlay(cells, { Heron: { ...worn, ...DEFAULT_CHARACTER, head: "founders_crown", hair: "braids" } });
  assert.equal(crowned.length, 1);
  assert.equal(crowned[0].crown, true);
  assert.equal(crowned[0].portrait, portraitUri({ ...worn, ...DEFAULT_CHARACTER, head: "founders_crown", hair: "braids" }, 3));
  const plain = territoryOverlay(cells, { Heron: { ...worn, ...DEFAULT_CHARACTER, hair: "braids" } });
  assert.equal(plain[0].crown, false);
  assert.notEqual(plain[0].portrait, crowned[0].portrait);
  assert.match(plain[0].portrait, /^data:image\/png;base64,/);
});

test("an owner without a known appearance is drawn with the shipped character, and your own tag uses your saved look", () => {
  const unknown = territoryOverlay(cells, {});
  assert.equal(unknown[0].crown, false);
  assert.equal(unknown[0].portrait, portraitUri({}, 3));
  const mine = territoryOverlay([[cell, "Me", true, 1]], { Me: { ...worn, ...DEFAULT_CHARACTER, hair: "buzz" } }, { ...worn, ...DEFAULT_CHARACTER, head: "founders_crown" });
  assert.equal(mine[0].crown, true, "your own tag follows your saved look, not what other players are told");
});

test("unexpected appearance values from the server never break the map: they fall back to the shipped character", () => {
  const odd = territoryOverlay(cells, { Heron: { head: "<script>", hair: 7, skin: "lilac", base: null } });
  assert.equal(odd[0].portrait, portraitUri({}, 3));
  assert.equal(odd[0].crown, false);
});
