import assert from "node:assert/strict";
import { test } from "node:test";
import { ago, decodeSilhouette, encodeSilhouette, inboxSections, inboxText, mergeFeed, minutesToClock, silhouetteUsable, type FeedItem } from "./social/model.ts";
import type { Card, InboxEvent } from "./social/types.ts";

const card = (id: string, sharedAt: number): Card => ({ id, author: "Maja", look: null, mode: "walk", areaM2: 28000, minutes: 38, sharedAt, silhouette: "" });
const event = (over: Partial<InboxEvent>): InboxEvent => ({ id: "e", kind: "territory_loss", at: 0, read: false, actor: "Luka", look: null, ...over });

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
  assert.equal(ago(now - 2 * 3_600_000, now), "2 h ago");
  assert.equal(ago(new Date(2026, 11, 12, 9, 0).getTime(), now), "Yesterday");
});
test("inbox sections follow Today / Earlier this week / Earlier", () => {
  const now = new Date(2026, 11, 13, 15, 0).getTime();
  const day = 86_400_000;
  const sections = inboxSections([event({ id: "a", at: now - 1000 }), event({ id: "b", at: now - 2 * day }), event({ id: "c", at: now - 20 * day })], now);
  assert.deepEqual(sections.map((s) => [s.title, s.events.map((e) => e.id)]), [["Today", ["a"]], ["Earlier this week", ["b"]], ["Earlier", ["c"]]]);
  assert.deepEqual(inboxSections([], now), []);
});
test("a takeover reads as one grouped, named event and never names a blocked taker", () => {
  assert.deepEqual(inboxText(event({ areaM2: 9000 })), { title: "Luka took part of your territory", detail: "9,000 m² changed owner · your discovery stays" });
  assert.equal(inboxText(event({ actor: null })).title, "Another player took part of your territory");
});
test("friend request copy follows the request's state", () => {
  assert.equal(inboxText(event({ kind: "friend_request", state: "pending" })).detail, "Accept or decline");
  assert.equal(inboxText(event({ kind: "friend_request", state: "accepted" })).detail, "You are friends");
});
test("a card that stops coming back becomes a notice, and older unloaded cards are left alone", () => {
  const before: FeedItem[] = [card("a", 300), card("b", 200), card("c", 100)].map((c) => ({ kind: "card", card: c }));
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
