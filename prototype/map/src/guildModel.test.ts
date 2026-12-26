import { loadGuildGround } from "./guild/territory.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { gridRingUnsafe, latLngToCell } from "h3-js";
import { contributionShares, createMessage, groundLabel, guildEventText, joinMessage, nameProblem, waitText } from "./guild/model.ts";
import { guildPictures } from "./guild/mapPicture.ts";

// Expected values are written out from D26, not computed with the functions under test.

test("names follow D26: 3 to 24 characters, letters, digits, spaces, apostrophes and hyphens", () => {
  assert.equal(nameProblem(""), null, "an empty field has no complaint yet");
  for (const ok of ["Heron", "Ember Watch", "O'Neil-3", "abc", "a".repeat(24)]) assert.equal(nameProblem(ok), null, ok);
  for (const bad of ["ab", "a".repeat(25), "-Heron", "Heron ", "He  ron", "Her<on>", "Héron"]) assert.notEqual(nameProblem(bad), null, bad);
});

test("every answer the server can give has a plain sentence", () => {
  assert.equal(joinMessage("full"), "This guild is full (30 members).");
  assert.equal(joinMessage("wait", 23 * 3_600_000), "You can join a guild in 23 h.");
  assert.equal(createMessage("taken"), "That name is taken. Try another.");
  assert.equal(createMessage("wait", 30 * 60_000), "You can start a guild in 30 min.");
  for (const status of ["joined", "requested", "not_found", "in_guild", "wait", "full", "no_display_name", "request_limit", "guild_busy"] as const) {
    assert.ok(joinMessage(status).length > 0, status);
  }
});

test("the wait rounds up and never reads 0", () => {
  assert.equal(waitText(1), "1 min");
  assert.equal(waitText(59 * 60_000), "59 min");
  assert.equal(waitText(60 * 60_000 + 1), "2 h");
  assert.equal(waitText(24 * 3_600_000), "24 h");
});

test("contribution bars are relative to the largest member and empty when nobody holds ground", () => {
  assert.deepEqual(contributionShares([{ areaM2: 6000 }, { areaM2: 3000 }, { areaM2: 0 }]), [1, 0.5, 0]);
  assert.deepEqual(contributionShares([{ areaM2: 0 }, { areaM2: 0 }]), [0, 0]);
  assert.deepEqual(contributionShares([]), []);
});

test("the guild's map in words names every member who holds ground", () => {
  const picture = { wall: [], table: [], members: [{ name: "Trailkeeper", you: true, areaM2: 4300, flag: null }, { name: "Maja", you: false, areaM2: 2150, flag: "pink" }] };
  assert.equal(groundLabel("Heron", picture), "Map of Heron’s ground. You: 2 cells, Maja: 1 cell");
});

test("the guild's map gives every owner their squares, keeps far ground in the picture and never repeats a place", () => {
  const near = latLngToCell(46.05, 14.5, 11), far = latLngToCell(46.55, 15.64, 11);
  const mine = [near, ...gridRingUnsafe(near, 1)], mates = gridRingUnsafe(near, 2), abroad = [far, ...gridRingUnsafe(far, 1)];
  const { wall, table } = guildPictures([mine, mates, abroad]);
  assert.deepEqual([wall.length, wall[0].length, table.length, table[0].length], [30, 48, 60, 96]);
  for (const picture of [wall, table]) {
    const squares = (key: string) => picture.join("").split(key).length - 1;
    // Twelve places against seven, and seven of the same size 100 km away: one scale for all.
    assert.ok(Math.abs(squares("B") / squares("A") - 12 / 7) < 0.35, `${squares("B")} to ${squares("A")}`);
    assert.ok(Math.abs(squares("C") / squares("A") - 1) < 0.25, `${squares("C")} to ${squares("A")}`);
    assert.ok(picture.every((row) => row.startsWith(".") && row.endsWith(".")), "a free border");
    // The owner of the middle is surrounded by the ring.
    const middle = picture.find((row) => row.includes("A") && row.includes("B"))!;
    assert.match(middle, /B+A+B+/);
  }
  assert.deepEqual(guildPictures([[...mine].reverse(), mates, abroad]), { wall, table }, "the same ground gives the same picture");
  assert.deepEqual(guildPictures([]), { wall: [], table: [] });
  // One place alone, and hundreds of places all over a country.
  assert.match(guildPictures([[near]]).wall.join(""), /A/);
  const scattered = Array.from({ length: 900 }, (_, i) => latLngToCell(45 + (i % 30) * 0.1, 13 + Math.floor(i / 30) * 0.1, 11));
  assert.ok(guildPictures([scattered]).wall.join("").replaceAll(".", "").length > 20);
});

test("inbox copy names the guild, never a place, and follows the state of the invitation", () => {
  assert.deepEqual(guildEventText("guild_invite", "Heron", "Maja", "pending"), { title: "Guild invitation", detail: "Heron" });
  assert.equal(guildEventText("guild_invite", "Heron", "Maja", "gone").detail, "Heron  ·  No longer available");
  assert.equal(guildEventText("guild_request", "Heron", "Tine", "accepted").detail, "Heron  ·  Accepted");
  assert.equal(guildEventText("guild_removed", "Heron", null).title, "You are no longer in Heron");
  assert.equal(guildEventText("guild_accepted", "Heron", "Maja").title, "You joined Heron");
});

test("the guild map layer colours guild ground only, keeping owners, names and portraits (M7)", async () => {
  const { territoryOverlay } = await import("./territory/overlay.ts");
  const a = latLngToCell(46.05, 14.5, 11);
  const b = gridRingUnsafe(a, 3)[0];
  const c = gridRingUnsafe(a, 6)[0];
  const cells: [string, string, boolean, number | null][] = [[a, "Me", true, 5], [b, "Mate", false, null], [c, "Rival", false, null]];
  const layer = { names: new Set(["Mate"]), viewerIn: true };
  const on = territoryOverlay(cells, {}, undefined, layer);
  assert.deepEqual(on.map((o) => [o.name, o.mine, o.guild]), [["Me", true, true], ["Mate", false, true], ["Rival", false, false]]);
  // Ownership is untouched by the layer: the same owners, shapes and portraits with it off.
  const off = territoryOverlay(cells, {});
  assert.deepEqual(off.map((o) => [o.name, o.mine, o.guild]), [["Me", true, false], ["Mate", false, false], ["Rival", false, false]]);
  assert.deepEqual(on.map((o) => [o.name, o.polygons, o.portrait]), off.map((o) => [o.name, o.polygons, o.portrait]));
  // A player outside a guild never has their own ground marked.
  assert.equal(territoryOverlay(cells, {}, undefined, { names: new Set(), viewerIn: false })[0].guild, false);
});

test("guild ground requires a complete response even beyond ten pages", async () => {
  let page = 0;
  const snapshot = await loadGuildGround({
    territory: async () => ({
      status: "ok",
      cells: [],
      totalM2: 12,
      next: ++page < 12 ? String(page).padStart(2, "0") : null,
    }),
  });
  assert.equal(page, 12);
  assert.deepEqual(snapshot, { cells: [], totalM2: 12 });
  assert.equal(
    await loadGuildGround({ territory: async () => ({ status: "ok", cells: [], totalM2: 12, next: "same" }) }),
    null,
  );
});
