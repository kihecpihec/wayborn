// What the old trader says and what the words under him say (design/places/shop/README.md, frames 01 to 16).
import assert from "node:assert/strict";
import { test } from "node:test";
import { buyTrouble, outOfDate, spoken, stallView, type Trying } from "./economy/stall.ts";
import type { CatalogItem } from "./economy/types.ts";

const beanie: CatalogItem = { id: "star_beanie", slot: "head", name: "Star beanie", description: "A warm knit with a star.", price: 120, source: "shop", unlockHint: null, sortOrder: 30 };
const at = (trying: Partial<Trying> | null, more: { balance?: number; online?: boolean; everythingOwned?: boolean } = {}) =>
  stallView({
    trying: trying && { item: beanie, owned: false, worn: false, bought: false, busy: null, trouble: null, ...trying },
    balance: 410, online: true, everythingOwned: false, ...more,
  });
const line = (says: string) => says.replaceAll("\n", " ");

test("with nothing on he greets, and the ways out are Collection and Coin history", () => {
  const view = at(null);
  assert.equal(line(view.says), "Hello, friend! What’ll it be?");
  assert.deepEqual([view.title, view.note, view.links, view.action, view.takeOff], ["Your look", "Tap something to try it on", "ways", null, false]);
  assert.deepEqual([line(at(null, { everythingOwned: true }).says), at(null, { everythingOwned: true }).note], ["You’ve bought the whole stall!", "Everything here is yours"]);
});

test("something new shows its price and what is left after buying", () => {
  const view = at({});
  assert.deepEqual([view.title, view.note, view.takeOff], ["Star beanie", "You’ll have 290 coins left", true]);
  assert.deepEqual(view.action, { kind: "buy", label: "Buy for 120 coins", enabled: true });
  assert.equal(line(view.says), beanie.description);
  assert.equal(at({}, { balance: 121 }).note, "You’ll have 1 coin left");
  assert.equal(at({}, { balance: 120 }).note, "You’ll have 0 coins left");
});

test("too few coins says how many are missing, never offers to buy, and points to goals", () => {
  const view = at({}, { balance: 45 });
  assert.deepEqual([view.note, view.links], ["You have 45 coins", "goals"]);
  assert.deepEqual(view.action, { kind: "short", label: "75 more coins needed" });
  assert.deepEqual(at({}, { balance: 119 }).action, { kind: "short", label: "1 more coin needed" });
  assert.equal(line(at({ trouble: { kind: "short" } }, { balance: 45 }).says), "No rush, friend. Come back soon.");
});

test("while buying nothing else can be pressed", () => {
  const view = at({ busy: "buying" });
  assert.deepEqual([view.action, view.takeOff, line(view.says)], [{ kind: "buying" }, false, "One moment…"]);
});

test("bought, already owned and worn are told apart", () => {
  assert.equal(at({ owned: true, bought: true }).note, "Bought. Not worn yet.");
  assert.equal(at({ owned: true }).note, "Yours. Not worn yet.");
  assert.deepEqual(at({ owned: true }).action, { kind: "wear", saving: false, enabled: true });
  assert.deepEqual(at({ owned: true, busy: "saving" }).action, { kind: "wear", saving: true, enabled: true });
  const worn = at({ owned: true, worn: true });
  assert.deepEqual([worn.note, worn.action, worn.takeOff, worn.links], ["You’re wearing it", null, false, "ways"]);
});

test("every failed purchase says in words what happened to the coins", () => {
  const says = (trying: Partial<Trying>, balance = 410) => { const { face, message, action } = at(trying, { balance }); return [face, line(message!.text), action?.kind]; };
  assert.deepEqual(says({ trouble: { kind: "unanswered" } }), ["worried", "Couldn’t reach Wayborn. Try again; you won’t be charged twice.", "buy"]);
  assert.deepEqual(says({ trouble: { kind: "unsold" } }), ["worried", "This item can’t be bought right now. Nothing was charged.", "buy"]);
  assert.deepEqual(says({ trouble: { kind: "price", price: 140 } }), ["worried", "The price is now 140 coins. Nothing was charged.", "buy"]);
  // The new price is out of reach: still said, and no longer for sale to this player.
  assert.deepEqual(says({ trouble: { kind: "price", price: 140 } }, 125), ["worried", "The price is now 140 coins. Nothing was charged.", "short"]);
  assert.deepEqual(says({ owned: true, trouble: { kind: "unsaved" } }), ["worried", "Couldn’t save. Your saved look hasn’t changed.", "wear"]);
});

test("after a price change the button and the coins left use the new price", () => {
  const view = at({ trouble: { kind: "price", price: 140 } });
  assert.deepEqual([view.note, view.action], ["You’ll have 270 coins left", { kind: "buy", label: "Buy for 140 coins", enabled: true }]);
});

test("offline neither buying nor wearing can be pressed, and the words say why", () => {
  const buy = at({}, { online: false });
  assert.deepEqual([buy.action, buy.message], [{ kind: "buy", label: "Buy for 120 coins", enabled: false }, { text: "Connect to the internet to buy.", trouble: false }]);
  const wear = at({ owned: true }, { online: false });
  assert.deepEqual([wear.action, wear.message], [{ kind: "wear", saving: false, enabled: false }, { text: "Connect to the internet to wear it.", trouble: false }]);
});

test("the server's answers to buying", () => {
  assert.deepEqual(buyTrouble(null), { kind: "unanswered" });
  assert.equal(buyTrouble({ status: "ok", itemId: "star_beanie", price: 120, balance: 290, replayed: false }), null);
  // A lost answer followed by a second try: it is the player's, so it is no trouble.
  assert.equal(buyTrouble({ status: "already_owned" }), null);
  assert.deepEqual(buyTrouble({ status: "insufficient_funds", price: 120, balance: 20, shortfall: 100 }), { kind: "short" });
  assert.deepEqual(buyTrouble({ status: "price_changed", price: 140, balance: 410 }), { kind: "price", price: 140 });
  assert.deepEqual(buyTrouble({ status: "not_for_sale" }), { kind: "unsold" });
  assert.equal(outOfDate(null), false);
  assert.equal(outOfDate({ status: "not_owned", itemId: "star_beanie" }), true);
});

test("descriptions break into even lines that fit the bubble, without losing a word", () => {
  for (const text of ["A wide brim for sunny paths.", "A warm knit with a star.", "A cap with goggles ready.", "Bright and dry in any weather.", "A roomy layer in warm rust.", "A coat for night walkers.", "Keeps your maps rolled and safe.", "A light that travels with you."]) {
    const lines = spoken(text).split("\n");
    assert.equal(lines.join(" "), text);
    assert.ok(lines.length <= 3 && lines.every((l) => l.length <= 17), text);
  }
  assert.equal(spoken("Warm."), "Warm.");
  // Too long for the bubble: left whole for the text to wrap by itself.
  const long = "A description nobody could ever fit into the small bubble of the old trader.";
  assert.equal(spoken(long), long);
});
