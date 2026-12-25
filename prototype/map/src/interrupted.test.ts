import assert from "node:assert/strict";
import { test } from "node:test";
import { discardWords, interruptedWords, restoreSession, stoppedWhen } from "./adventure/interrupted.ts";
import { foregroundWalk, idleWalk } from "./adventure/foregroundWalk.ts";
import { mapScreen } from "./map/mapScreen.ts";
import { createPreviewScanner } from "./territory/preview.ts";

// Expected words are written by hand from design/places map 32 to 35.
const clock = (at: number) => { const d = new Date(at); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; };
const at = (day: number, hours: number, minutes: number) => new Date(2026, 11, day, hours, minutes).getTime();
const now = at(25, 9, 41);

test("the character names the choices that are there, and says when it stopped", () => {
  const say = (endedAt: number | null, more = {}) => interruptedWords({ outing: "walk", endedAt, now, closed: true, clock, ...more });
  assert.deepEqual(say(at(25, 9, 24)), { goOn: true, body: "Wayborn closed at 9:24. Go on, save it, or throw it away?" });
  assert.deepEqual(say(at(25, 9, 24), { closed: false }), { goOn: true, body: "Recording stopped at 9:24. Go on, save it, or throw it away?" });
  assert.deepEqual(say(at(24, 18, 42)), { goOn: false, body: "Your walk stopped yesterday at 18:42. Save it, or throw it away?" });
  assert.deepEqual(say(null, { outing: "ride" }), { goOn: false, body: "Wayborn closed during your ride. Save it, or throw it away?" });
  // Before midnight and after it: the hours decide, not the date.
  assert.equal(interruptedWords({ outing: "run", endedAt: at(24, 23, 50), now: at(25, 0, 20), closed: true, clock }).goOn, true);
});

test("the day an adventure stopped", () => {
  assert.equal(stoppedWhen(at(25, 5, 0), now, clock), "today at 5:00");
  assert.equal(stoppedWhen(at(24, 23, 59), now, clock), "yesterday at 23:59");
  assert.equal(stoppedWhen(at(22, 18, 42), now, clock), "on Tuesday at 18:42");
  assert.equal(stoppedWhen(at(12, 18, 42), now, clock), "on 12 December at 18:42");
});

test("throwing away says what is lost", () => {
  assert.deepEqual(discardWords("walk", "2.1 km", 8), { title: "Really throw it away?", message: "Your 2.1 km walk and its 8 new places will be gone for good." });
  assert.equal(discardWords("run", "0.35 km", 1).message, "Your 0.35 km run and its new place will be gone for good.");
  assert.equal(discardWords("ride", null, 0).message, "Your ride will be gone for good.");
});

test("a search inside an adventure says that it goes on, and location switched off can be saved from", () => {
  const base = { phase: "waiting", notice: null, saving: false, saveError: "", storage: "ready", online: true, discoveryIncomplete: false, recoveryDraft: false, hasFix: true, outing: "run" } as const;
  assert.deepEqual(mapScreen(base).gps, { state: "acquiring", label: "Your run goes on once GPS is ready." });
  assert.equal(mapScreen({ ...base, signal: "lost", signalAlert: true }).notice?.body, "Move to open sky. Your run goes on once the signal is reliable.");
  assert.equal(mapScreen({ ...base, phase: "interrupted", notice: "permission-blocked" }).notice?.body, "Allow precise location to go on, or save your run.");
  assert.equal(mapScreen({ ...base, phase: "interrupted", online: false }).notice, null);
});

const s = (sequence: number, segment: number, metres: [number, number], seconds: number) =>
  ({ sequence, segment, latitude: 46 + metres[1] / 111_320, longitude: 14 + metres[0] / (111_320 * Math.cos((46 * Math.PI) / 180)), accuracy: 5, timestamp: seconds * 1000 });

test("restoring touches only an idle session, and discarding only a held one", () => {
  const session = restoreSession([s(0, 0, [0, 0], 0), s(1, 0, [0, 11], 10)], "walk")!;
  const held = foregroundWalk(idleWalk, { type: "restore", session });
  assert.equal(held.phase, "interrupted");
  assert.deepEqual(held.track.path, []);
  assert.equal(foregroundWalk(held, { type: "restore", session: idleWalk }), held);
  const searching = foregroundWalk(held, { type: "start" });
  assert.equal(foregroundWalk(searching, { type: "discard" }), searching);
  // Cancelling the search brings the choice back with everything that was recorded.
  const back = foregroundWalk(searching, { type: "cancel" });
  assert.equal(back.phase, "interrupted");
  assert.equal(back.track.meters, held.track.meters);
  assert.deepEqual(foregroundWalk(back, { type: "discard" }), idleWalk);
});

test("a restored capture preview equals the one that watched every reading", () => {
  // Three sides of a 100 m square, then home: the loop closes only on what was restored before.
  const square = Array.from({ length: 37 }, (_, i) => {
    const side = Math.min(3, Math.floor(i / 9)), along = ((i - side * 9) / 9) * 100;
    return s(i, 0, ([[along, 0], [100, along], [100 - along, 100], [0, 100 - along]] as [number, number][])[side], i * 10);
  });
  const live = createPreviewScanner(), restored = createPreviewScanner();
  let watched = live.add(square[0], "walk");
  for (const fix of square.slice(1)) watched = live.add(fix, "walk");
  restored.restore(square.slice(0, 27), "walk");
  let after = restored.add(square[27], "walk");
  for (const fix of square.slice(28)) after = restored.add(fix, "walk");
  assert.ok(watched.cells.size > 0);
  assert.deepEqual(after, watched);
});
