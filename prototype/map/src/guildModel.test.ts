import { loadGuildGround } from "./guild/territory.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { cellToLatLng, gridDisk, gridRingUnsafe, latLngToCell } from "h3-js";
import { contributionShares, createMessage, guildEventText, joinMessage, nameProblem, waitText, zoneCount, zonesText } from "./guild/model.ts";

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

test("zones count patches of cells that share an edge", () => {
  const start = latLngToCell(46.05, 14.5, 11);
  const ring = gridRingUnsafe(start, 1);
  // Three edge-adjacent cells form one zone.
  assert.equal(zoneCount([start, ring[0], ring[1]]), 1);
  // A cell five rings away is a second zone.
  const far = gridRingUnsafe(start, 5)[0];
  assert.equal(zoneCount([start, ring[0], far]), 2);
  assert.equal(zoneCount([]), 0);
  assert.equal(zoneCount([start, start]), 1, "duplicates do not make zones");
  assert.equal(zonesText(1), "1 zone held now");
  assert.equal(zonesText(3), "3 zones held now");
  assert.ok(gridDisk(start, 1).length === 7 && cellToLatLng(start).length === 2);
});

test("inbox copy names the guild, never a place, and follows the state of the invitation", () => {
  assert.deepEqual(guildEventText("guild_invite", "Heron", "Maja", "pending"), { title: "Maja invited you to Heron", detail: "Open Guild to accept or decline" });
  assert.equal(guildEventText("guild_invite", "Heron", "Maja", "gone").detail, "No longer available");
  assert.equal(guildEventText("guild_request", "Heron", "Tine", "accepted").detail, "Accepted");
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
