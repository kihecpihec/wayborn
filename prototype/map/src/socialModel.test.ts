import assert from "node:assert/strict";
import { test } from "node:test";
import { gridDisk, latLngToCell } from "h3-js";
import { focusBounds } from "./map/mapFocus.ts";
import { pushPath } from "./social/pushRoute.ts";
import { ago, cardStats, decodeSilhouette, encodeSilhouette, inboxSections, inboxText, mergeFeed, minutesToClock, relationTo, silhouetteUsable } from "./social/model.ts";
import type { Card, InboxEvent } from "./social/types.ts";

const card = (id: string, sharedAt: number): Card => ({ id, author: "Maja", look: null, mode: "walk", areaM2: 28000, minutes: 38, distanceM: 3200, newCells: 0, sharedAt, silhouette: "" });
const event = (over: Partial<InboxEvent>): InboxEvent => ({ id: "e", kind: "territory_loss", at: 0, read: false, actor: "Luka", look: null, ...over });

test("a shared adventure reads as its rounded distance or area and its duration (journeys M03, 36)", () => {
  // The server rounds a shared distance to 100 m, so one decimal is exact: "6.4 km", never "6.40 km".
  assert.deepEqual(
    { distance: cardStats({ ...card("a", 0), areaM2: null, distanceM: 6400 }).distance, duration: cardStats(card("a", 0)).duration },
    { distance: "6.4 km", duration: "38 min" },
  );
  assert.equal(cardStats({ ...card("a", 0), distanceM: 12_500 }).distance, "12.5 km");
  assert.equal(cardStats({ ...card("a", 0), distanceM: 0 }).distance, "0.0 km");
});

test("a silhouette survives the round trip and keeps its 32 x 12 shape", () => {
  const rows = Array.from({ length: 12 }, (_, y) => Array.from({ length: 32 }, (_, x) => (x + y) % 5 === 0));
  const text = encodeSilhouette(rows);
  assert.equal(text.length, 384);
  assert.deepEqual(decodeSilhouette(text), rows);
  assert.equal(decodeSilhouette("junk").flat().some(Boolean), false);
});
test("empty and solid shapes are not shareable", () => {
  assert.equal(silhouetteUsable("0".repeat(384)), false);
  assert.equal(silhouetteUsable("1".repeat(384)), false);
  assert.equal(silhouetteUsable(("1".repeat(8) + "0".repeat(24)).repeat(12)), true);
});
test("relative times", () => {
  const now = new Date(2026, 11, 13, 15, 0).getTime();
  assert.equal(ago(now - 20_000, now), "just now");
  assert.equal(ago(now - 38 * 60_000, now), "38 min ago");
  // design/journeys 35: "12 min ago", "1 hour ago", "Yesterday", "Tuesday", then the date.
  assert.equal(ago(now - 60 * 60_000, now), "1 hour ago");
  assert.equal(ago(now - 2 * 3_600_000, now), "2 hours ago");
  assert.equal(ago(new Date(2026, 11, 12, 9, 0).getTime(), now), "Yesterday");
  assert.equal(ago(new Date(2026, 11, 8, 9, 0).getTime(), now), "Tuesday");
  assert.equal(ago(new Date(2026, 11, 6, 9, 0).getTime(), now), "6 Dec");
});
test("inbox sections follow Today / Earlier (design/journeys 35)", () => {
  const now = new Date(2026, 11, 13, 15, 0).getTime();
  const day = 86_400_000;
  const sections = inboxSections([event({ id: "a", at: now - 1000 }), event({ id: "b", at: now - 2 * day }), event({ id: "c", at: now - 20 * day })], now);
  assert.deepEqual(sections.map((s) => [s.title, s.events.map((e) => e.id)]), [["Today", ["a"]], ["Earlier", ["b", "c"]]]);
  assert.deepEqual(inboxSections([], now), []);
});
test("a takeover reads as one grouped, named event and never names a blocked taker", () => {
  assert.deepEqual(inboxText(event({ areaM2: 4 * 2150 })), { title: "Territory changed", detail: "4 cells" });
  // design/journeys 35: "Friend request accepted", the friend's name as the detail.
  assert.deepEqual(inboxText(event({ kind: "pet_back", actor: null, count: 3 })), { title: "Your unicorn is back", detail: "3 cells captured" });
  assert.deepEqual(inboxText(event({ kind: "pet_back", actor: null, count: 0 })), { title: "Your unicorn is back", detail: "No cells this time" });
  assert.deepEqual(inboxText(event({ actor: null, kind: "friend_accepted" })), { title: "Friend request accepted", detail: "Another player" });
  assert.deepEqual(inboxText(event({ kind: "friend_accepted" })), { title: "Friend request accepted", detail: "Luka" });
});
test("friend request copy follows the request's state", () => {
  assert.deepEqual(inboxText(event({ kind: "friend_request", state: "pending" })), { title: "Luka sent a request", detail: "" });
  assert.equal(inboxText(event({ kind: "friend_request", state: "accepted" })).detail, "You are friends");
});
test("a card that stops coming back becomes a notice, and older unloaded cards are left alone", () => {
  const before = [card("a", 300), card("b", 200), card("c", 100)];
  const after = mergeFeed(before, [card("a", 300), card("c", 100)], true);
  assert.deepEqual(after.map((i) => (i.kind === "card" ? i.card.id : `gone:${i.id}`)), ["a", "c", "gone:b"]);
  // A refresh that returned only the newest page cannot tell that the older cards are gone.
  const partial = mergeFeed(before, [card("a", 300)], false);
  assert.deepEqual(partial.map((i) => (i.kind === "card" ? i.card.id : `gone:${i.id}`)), ["a"]);
});
test("quiet-hour times", () => {
  assert.equal(minutesToClock(1320), "22:00");
  assert.equal(minutesToClock(450), "07:30");
});

test("Show on map frames only revealed ground", () => {
  const [a, b, c] = gridDisk(latLngToCell(46.05, 14.5, 11), 1);
  assert.equal(focusBounds([a, b, c], new Set()), null);
  const one = focusBounds([a, b, c], new Set([a]))!;
  const all = focusBounds([a, b, c], new Set([a, b, c]))!;
  assert.ok(one.north > one.south && one.east > one.west);
  assert.ok(all.north >= one.north && all.south <= one.south && all.east >= one.east && all.west <= one.west);
  // A cell that is not revealed never widens the frame.
  assert.deepEqual(focusBounds([a, b], new Set([a])), one);
});

test("a tapped notification opens only inbox paths and a pet's result", () => {
  const id = "0b9f3a52-1c1e-4f2a-9a55-3a8f2f0c7d11";
  assert.equal(pushPath({ path: "/inbox" }), "/inbox");
  assert.equal(pushPath({ path: "/pet-trip" }), "/pet-trip");
  assert.equal(pushPath({ path: `/inbox/${id}` }), `/inbox/${id}`);
  for (const bad of ["/profile", "/inbox/..", "/inbox/x", `//evil.example/inbox/${id}`, `wayborn://inbox/${id}`, `/inbox/${id}/extra`, 5, null])
    assert.equal(pushPath({ path: bad }), null);
  assert.equal(pushPath(null), null);
  assert.equal(pushPath({}), null);
});

test("equal-time pagination does not revoke older IDs and an authorized card replaces a notice", () => {
  const page = mergeFeed([card("a",100)], [card("b",100)], false);
  assert.deepEqual(page, [{kind:"card",card:card("b",100)}]);
  assert.deepEqual(mergeFeed([{id:"a",sharedAt:100}], [card("a",100)], true), [{kind:"card",card:card("a",100)}]);
});

test("NOTIFY-14 automatic alerts wait for an idle foreground and an undecided phone", async () => {
  const { automaticPrompt, idleForAlerts } = await import("./social/automaticPrompt.ts");
  for (const phase of ["waiting", "active", "paused", "interrupted"] as const) {
    assert.equal(idleForAlerts("/", phase, true, 0), false);
  }
  assert.equal(idleForAlerts("/", "idle", true, 1), false);
  assert.equal(idleForAlerts("/", "idle", false, 0), false);
  assert.equal(idleForAlerts("/season-start", "idle", true, 0), false);
  assert.equal(idleForAlerts("/profile/notifications", "idle", true, 0), false);
  assert.equal(idleForAlerts("/guild", "finished", true, 0), true);
  assert.equal(idleForAlerts("/", "idle", true, 0), true);
  const check = automaticPrompt();
  let requests = 0;
  const ask = async () => { requests++; };
  const enabled = async () => ({ push: true });
  for (const permission of ["denied", "granted", "unsupported"] as const) {
    await check(permission, enabled, () => true, ask);
  }
  await check("undetermined", enabled, () => false, ask);
  await check("undetermined", async () => null, () => true, ask);
  await check("undetermined", async () => ({ push: false }), () => true, ask);
  let live = true;
  await check("undetermined", async () => { live = false; return { push: true }; }, () => live, ask);
  assert.equal(requests, 0);
  await Promise.all([1, 2].map(() => check("undetermined", enabled, () => true, ask)));
  await check("undetermined", enabled, () => true, ask);
  assert.equal(requests, 1);
});

test("TEAM-19 a guild member is a friend, waits for an answer, has asked or can be added", () => {
  const person = (name: string) => ({ friendshipId: name, name, look: null, at: 0, lastShared: null });
  const friends = { friends: [person("Maja")], incoming: [person("Luka")], outgoing: [person("Tine")] };
  const relations = (asked: string[]) => ["Maja", "Luka", "Tine", "Eva"].map((name) => relationTo(name, friends, new Set(asked)));
  assert.deepEqual(relations([]), ["friend", "incoming", "requested", "none"]);
  // A request the server no longer lists stays sent, and an answer that came meanwhile wins over it.
  assert.deepEqual(relations(["Maja", "Luka", "Eva"]), ["friend", "incoming", "requested", "requested"]);
});
