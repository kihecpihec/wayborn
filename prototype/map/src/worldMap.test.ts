import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import type { ExpeditionResult } from "./contracts/expedition.ts";
import { resultModel } from "./adventure/adventureResultModel.ts";
import { summarizeSamples } from "./adventure/adventureSummary.ts";
import { fogLayerSource } from "./map/fogLayer.ts";
import { mapScreen, PAUSE_NOTE, type MapScreenInput } from "./map/mapScreen.ts";
import { fixFromLocation } from "./location/locationFix.ts";
import { worldPresenceSprite } from "./map/mapSprites.ts";
import { adventureBanner } from "./navigation/adventureBannerModel.ts";
import { discoveryHeadline, formatArea, levelBounds, placesArea } from "./progressDisplay.ts";
import { nextTrail, segmentsFromSamples } from "./adventure/trail.ts";

// Expected values are written by hand from the M2 design package and D07 / D17.

const base: MapScreenInput = {
  phase: "idle", notice: null, saving: false, saveError: "", storage: "ready",
  online: true, discoveryIncomplete: false, recoveryDraft: false, hasFix: true,
};

test("the Map shows the player chip when idle and the HUD while an adventure is under way", () => {
  assert.equal(mapScreen(base).top, "player");
  assert.equal(mapScreen({ ...base, phase: "waiting" }).top, "player");
  for (const phase of ["active", "paused", "interrupted"] as const) assert.equal(mapScreen({ ...base, phase }).top, "hud");
  assert.equal(mapScreen({ ...base, recoveryDraft: true }).mode, "recovery");
  assert.equal(mapScreen({ ...base, recoveryDraft: true }).hudStatus, "stopped");
  assert.equal(mapScreen({ ...base, phase: "paused" }).hudStatus, "paused");
  assert.equal(mapScreen({ ...base, phase: "active" }).hudStatus, "walk");
});

test("a search interrupted before any fix offers a new start, not Resume or Finish", () => {
  const model = mapScreen({ ...base, phase: "interrupted", notice: "background", hasFix: false });
  assert.equal(model.mode, "idle");
  assert.equal(model.top, "player");
  assert.equal(model.notice?.title, "No GPS fix yet");
  assert.equal(model.notice?.body, "Nothing was recorded. Start the adventure again when you're ready.");
});

test("GPS chips follow M2-03 and M2-11; permission is not a fix", () => {
  assert.deepEqual(mapScreen({ ...base, phase: "waiting" }).gps, { state: "acquiring", label: "Recording hasn’t started." });
  assert.deepEqual(mapScreen({ ...base, phase: "active" }).gps, { state: "good", label: "GPS good · Recording" });
  assert.deepEqual(mapScreen({ ...base, phase: "waiting", signal: "weak" }).gps, { state: "weak", label: "Weak GPS. Recording hasn’t started." });
  assert.deepEqual(mapScreen({ ...base, phase: "waiting", signal: "lost" }).gps, { state: "lost", label: "No GPS fix yet. Recording hasn’t started." });
  assert.equal(mapScreen(base).gps, null);
});

test("notices: denied location (M2-11b), lost signal (M2-12), offline (M2-13), storage", () => {
  const blocked = mapScreen({ ...base, notice: "permission-blocked" }).notice!;
  assert.equal(blocked.title, "Location is off for Wayborn");
  assert.equal(blocked.action?.id, "settings");
  assert.equal(mapScreen({ ...base, notice: "permission-denied" }).notice?.action, undefined);
  // Backgrounding shows the interrupted panel, not a notice.
  assert.equal(mapScreen({ ...base, phase: "interrupted", notice: "background" }).notice, null);
  const offline = mapScreen({ ...base, phase: "active", online: false }).notice!;
  assert.equal(offline.title, "You're offline");
  assert.equal(offline.body, "Recording continues on this device. Map areas you haven't loaded may be blank.");
  assert.equal(mapScreen({ ...base, storage: "failed" }).notice?.kind, "storage");
  assert.equal(mapScreen({ ...base, saveError: "x", storage: "failed" }).notice?.action?.id, "retry-save");
});

test("D18: weak or lost GPS keeps recording with the M2-12 notice; 60 s adds the alert", () => {
  const weak = mapScreen({ ...base, phase: "active", signal: "weak" });
  assert.equal(weak.mode, "recording");
  assert.equal(weak.hudStatus, "walk");
  assert.deepEqual(weak.gps, { state: "weak", label: "Weak GPS · not counting" });
  assert.deepEqual(weak.notice, {
    kind: "weak-gps",
    title: "Weak GPS · Recording",
    body: "Missing distance won’t count. Move to open sky to recover your signal.",
  });
  const lost = mapScreen({ ...base, phase: "active", signal: "lost" });
  assert.equal(lost.mode, "recording");
  assert.deepEqual(lost.gps, { state: "lost", label: "GPS signal lost · searching…" });
  assert.equal(lost.notice?.title, "GPS signal lost");
  assert.equal(lost.notice?.body, "Nothing counts until it returns.");
  const alert = mapScreen({ ...base, phase: "active", signal: "lost", signalAlert: true }).notice!;
  assert.equal(alert.kind, "gps-lost");
  assert.equal(alert.title, "Still no reliable GPS");
  assert.equal(alert.body, "Nothing counts until it returns. You can pause or finish.");
  const search = mapScreen({ ...base, phase: "waiting", signal: "lost", signalAlert: true }).notice!;
  assert.equal(search.title, "Still searching for GPS");
  // Good reception or a paused adventure shows none of these.
  assert.equal(mapScreen({ ...base, phase: "active", signal: "good" }).notice, null);
  assert.equal(mapScreen({ ...base, phase: "paused", signal: "weak" }).notice, null);
  // Reception notices outrank the offline notice: the player needs to know nothing counts.
  assert.equal(mapScreen({ ...base, phase: "active", signal: "weak", online: false }).notice?.kind, "weak-gps");
});

test("D18: the banner keeps recording with the attention variant while GPS is weak or lost", () => {
  const banner = (signal: "good" | "weak" | "lost") =>
    adventureBanner({ phase: "active", elapsed: 75, meters: 960, hasFix: true, signal });
  assert.deepEqual(banner("good"), { state: "recording", title: "Recording · Walk", detail: "1:15 · 0.96 km" });
  assert.deepEqual(banner("weak"), { state: "attention", title: "Recording · weak GPS", detail: "1:15 · 0.96 km" });
  assert.deepEqual(banner("lost"), { state: "attention", icon: "gpsLost", title: "Recording · GPS lost", detail: "1:15 · 0.96 km" });
});

const result = (newCellCount: number, xpAwarded: number) =>
  ({ newCellCount, xpAwarded, finalizedAt: 5, distanceM: 2310 }) as ExpeditionResult;
const input = { available: true, online: true, formatTime: (ms: number) => `T${ms}` };

test("M2-06: a pending adventure shows its estimate separately from confirmed XP", () => {
  const m = resultModel({ ...input, entry: { state: { state: "pending" } }, estimatedPlaces: 6, progress: { xp: 7480, level: 12 } });
  assert.equal(m.kind, "pending");
  if (m.kind !== "pending") return;
  assert.equal(m.headline, "1.3 ha newly discovered");
  assert.equal(m.detail, "6 places");
  assert.equal(m.xpLabel, "≈ +60 XP");
  assert.deepEqual(m.sync, { state: "waiting", label: "Saved on this device · waiting to sync" });
  // PROGRESS-04: level 12 runs 6,600 to 7,800; the bar uses confirmed XP only.
  assert.deepEqual(m.level, { level: 12, start: 6600, end: 7800, confirmedXp: 7480, estimatedXp: 60 });
});

test("M2-07: the confirmed result replaces the estimate and explains a smaller count", () => {
  const m = resultModel({
    ...input, entry: { state: { state: "confirmed", cursor: 1 } }, result: result(5, 50),
    estimatedPlaces: 6, progress: { xp: 7530, level: 12 },
  });
  assert.equal(m.kind, "confirmed");
  if (m.kind !== "confirmed") return;
  assert.equal(m.headline, "1.1 ha newly discovered");
  assert.equal(m.detail, "5 places");
  assert.equal(m.xp, 50);
  assert.equal(m.level.estimatedXp, 0);
  assert.match(m.note ?? "", /^Estimated 6 places\. Wayborn confirmed 5;/);
});

test("M2-08 and M2-10: rejection keeps its reason; clock_ahead shows the clock check", () => {
  const rejected = resultModel({ ...input, entry: { state: { state: "rejected", code: "unsupported_region" } }, estimatedPlaces: 6, progress: { xp: 0, level: 1 } });
  assert.deepEqual(rejected, { kind: "rejected", title: "Adventure not accepted", reason: "It is outside the supported area.", code: "unsupported_region" });
  const clock = resultModel({ ...input, entry: { state: { state: "held", code: "clock_ahead", nextAttemptAt: 9 } }, estimatedPlaces: 1, progress: { xp: 0, level: 1 } });
  assert.deepEqual(clock, { kind: "clock", title: "Check your phone’s time", retryAt: "T9" });
  const none = resultModel({ ...input, entry: null, estimatedPlaces: 0, progress: { xp: 0, level: 1 } });
  assert.equal(none.kind === "pending" && none.headline, "No new ground this time");
  const unknown = resultModel({ ...input, entry: { state: { state: "pending" } }, estimatedPlaces: null, progress: { xp: 0, level: 1 } });
  assert.equal(unknown.kind === "pending" && unknown.headline, "New ground pending");
});

test("area and level display (decision 15, D07 trial schedule)", () => {
  assert.equal(formatArea(placesArea(4)), "8,600 m²");
  assert.equal(formatArea(placesArea(6)), "1.3 ha");
  assert.equal(discoveryHeadline(0), "No new ground this time");
  assert.deepEqual(levelBounds(1), { start: 0, end: 100 });
  assert.deepEqual(levelBounds(13), { start: 7800, end: 9100 });
});

test("the trail keeps segments apart and archives a segment when the path restarts", () => {
  const a = { latitude: 0, longitude: 0 }, b = { latitude: 1, longitude: 0 }, c = { latitude: 5, longitude: 0 };
  const first = [a], extended = [a, b];
  assert.deepEqual(nextTrail([], first, extended), []);
  assert.deepEqual(nextTrail([], extended, []), [[a, b]]);
  assert.deepEqual(nextTrail([], extended, [c]), [[a, b]]);
  assert.deepEqual(
    segmentsFromSamples([{ segment: 0, ...a }, { segment: 0, ...b }, { segment: 1, ...c }]),
    [[a, b], [c]],
  );
});

test("a stored adventure's totals never count a gap between segments", () => {
  const s = (sequence: number, segment: number, latitude: number, timestamp: number) =>
    ({ sequence, segment, latitude, longitude: 0, accuracy: 5, timestamp });
  // About 11 m in 10 s, a 5-minute pause, then another 11 m in 10 s far away.
  const summary = summarizeSamples([s(0, 0, 0, 0), s(1, 0, 0.0001, 10_000), s(2, 1, 0.01, 310_000), s(3, 1, 0.0101, 320_000)])!;
  assert.equal(summary.activeSeconds, 20);
  assert.ok(summary.meters > 22 && summary.meters < 23, `distance ${summary.meters}`);
  assert.equal(summary.startedAt, 0);
  assert.equal(summarizeSamples([]), null);
});

test("the fog bands step out from revealed ground and pending ground gets an outline", () => {
  const fog = runInNewContext(fogLayerSource);
  const cols = 30, rows = 3;
  const confirmed = new Uint8Array(cols * rows), pending = new Uint8Array(cols * rows);
  confirmed[cols + 0] = 1;
  pending[cols + 1] = 1;
  const grid = fog.classify(confirmed, pending, cols, rows);
  assert.equal(grid.kind[cols], fog.CONFIRMED);
  assert.equal(grid.kind[cols + 1], fog.PENDING);
  assert.equal(grid.band[cols + 3], fog.NEAR); // 2 squares from pending
  assert.equal(grid.band[cols + 8], fog.MID); // 7 squares
  assert.equal(grid.band[cols + 20], fog.DEEP); // 19 squares
  const edges = fog.pendingEdges(grid.kind, cols, rows);
  // Top, bottom and right sides of the pending square; none toward the confirmed square.
  assert.deepEqual([...edges.map((e: number[]) => e.join(","))].sort(), ["1,1,2,1", "1,2,2,2", "2,1,2,2"]);
});

test("the active-adventure banner points to an interrupted adventure awaiting recovery", () => {
  const banner = adventureBanner({ phase: "idle", elapsed: 0, meters: 0, hasFix: false, recovery: true });
  assert.equal(banner?.title, "Interrupted · Walk");
  assert.equal(adventureBanner({ phase: "idle", elapsed: 0, meters: 0, hasFix: false }), null);
});

test("the map avatar is the canonical World presence sprite, byte for byte", () => {
  const asset = readFileSync(new URL("../assets/ui/mini-default.png", import.meta.url)).toString("base64");
  assert.equal(worldPresenceSprite, `data:image/png;base64,${asset}`);
});

test("an iPhone reading's fractional millisecond time becomes a whole millisecond", () => {
  // expo-location on iOS reports timeIntervalSince1970 * 1000.
  const fix = fixFromLocation({ latitude: 46.05, longitude: 14.5, accuracy: 5 }, 1765201234567.891);
  assert.equal(fix.timestamp, 1765201234567);
  assert.ok(Number.isInteger(fix.timestamp));
  assert.equal(fixFromLocation({ latitude: 0, longitude: 0, accuracy: 5 }, 2000).timestamp, 2000);
});

test("MAP-02: the map document carries Leaflet itself and loads no script or style from the network", async () => {
  const { mapDocument } = await import("./map/mapDocument.ts");
  const { leafletCss, leafletJs, leafletVersion } = await import("./vendor/leafletSource.ts");
  // The inlined copy is exactly the pinned package (regenerate with scripts/vendor-leaflet.mjs).
  const pkg = JSON.parse(readFileSync(new URL("../node_modules/leaflet/package.json", import.meta.url), "utf8"));
  assert.equal(leafletVersion, "1.9.4");
  assert.equal(pkg.version, leafletVersion);
  assert.equal(leafletJs, readFileSync(new URL("../node_modules/leaflet/dist/leaflet.js", import.meta.url), "utf8"));
  assert.equal(leafletCss, readFileSync(new URL("../node_modules/leaflet/dist/leaflet.css", import.meta.url), "utf8"));
  assert.ok(mapDocument.includes(leafletJs));
  assert.doesNotMatch(mapDocument, /unpkg\.com|<script[^>]+\bsrc=|<link[^>]+stylesheet/);
});

test("Reduce Motion reaches the map document, which then stops camera and tile animation", async () => {
  const { locationMessage } = await import("./map/mapMessages.ts");
  const { mapDocument } = await import("./map/mapDocument.ts");
  const base = { point: null, path: [], recenter: 0, pixel: true };
  assert.equal(locationMessage(base).reduceMotion, false);
  assert.equal(locationMessage({ ...base, reduceMotion: true }).reduceMotion, true);
  assert.match(mapDocument, /if\(still!==!!data\.reduceMotion\)\{still=!still;L\.DomUtil\[still\?'addClass':'removeClass'\]\(map\.getContainer\(\),'wb-still'\)\}/);
  assert.match(mapDocument, /panTo\(target,\{animate:animate&&!still\}\)/);
  assert.match(mapDocument, /\.wb-still [^{]*\{transition:none!important\}/);
});

test("confirmed discovery and capture components sum to the authoritative total", () => {
  for (const [discovery, capture] of [
    [40, 70],
    [0, 70],
    [40, 0],
    [0, 0],
  ]) {
    const confirmed = { ...result(discovery / 10, discovery + capture), capture: { xp: capture } } as ExpeditionResult;
    const m = resultModel({
      ...input,
      entry: { state: { state: "confirmed", cursor: 1 } },
      result: confirmed,
      capture: { headline: "Capture", detail: "", xp: capture },
      estimatedPlaces: null,
      progress: { xp: 110, level: 2 },
    });
    assert.equal(m.kind, "confirmed");
    assert.equal(m.discoveryXp, discovery);
    assert.equal(m.discoveryXp + m.capture!.xp, m.xp);
  }
});

test("Confirmed loop splits the server total without counting capture twice", () => {
  const m = resultModel({
    ...input, entry: { state: { state: "confirmed", cursor: 1 } },
    result: { ...result(6, 80), capture: { xp: 20 } } as ExpeditionResult,
    estimatedPlaces: null, progress: { xp: 80, level: 1 },
  });
  assert.equal(m.kind, "confirmed");
  if (m.kind === "confirmed") {
    assert.equal(m.discoveryXp, 60);
    assert.equal(m.xp, 80);
  }
});

test("the pause note says what a pause costs and how to keep a loop joined (D22 amendment 2)", () => {
  // Astra's UX audit: state the consequence in one short sentence; the numbers match the capture rules.
  assert.equal(PAUSE_NOTE, "Movement won’t count. Resume within 15 m of this spot to keep your loop joined.");
  assert.ok(PAUSE_NOTE.length <= 100, "stays a short note");
});
