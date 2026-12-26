import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import type { ExpeditionResult, TerritoryCell } from "./contracts/expedition.ts";
import { resultModel } from "./adventure/adventureResultModel.ts";
import { summarizeSamples } from "./adventure/adventureSummary.ts";
import { fogLayerSource } from "./map/fogLayer.ts";
import { captureMoment } from "./territory/captureSummary.ts";
import { finishWords, mapScreen, PAUSE_NOTE, recordingGuidance, type MapScreenInput } from "./map/mapScreen.ts";
import { fixFromLocation } from "./location/locationFix.ts";
import { worldPresenceSprite } from "./map/mapSprites.ts";
import { adventureBanner } from "./navigation/adventureBannerModel.ts";
import { cellsOf, discoveryHeadline, formatCells, levelBounds } from "./progressDisplay.ts";
import { nextTrail, segmentsFromSamples } from "./adventure/trail.ts";

// Expected values are written by hand from the M2 design package and D07 / D17.

const base: MapScreenInput = {
  phase: "idle", notice: null, saving: false, saveError: "", storage: "ready",
  online: true, discoveryIncomplete: false, recoveryDraft: false, hasFix: true,
};

test("the Map shows the player chip when idle and the HUD while an adventure is under way", () => {
  assert.equal(mapScreen(base).top, "player");
  // A first search has no figures yet; one inside an adventure keeps them (STORE-05).
  assert.equal(mapScreen({ ...base, phase: "waiting", hasFix: false }).top, "player");
  assert.equal(mapScreen({ ...base, phase: "waiting" }).top, "hud");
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
  // design/journeys E03: the map stays a preview and Play starts again.
  assert.equal(model.notice?.body, "This is a map preview. Your position will appear when GPS is ready.");
  assert.deepEqual(model.notice?.action, { label: "Play", id: "play" });
});

test("GPS status lines follow design/journeys 10, 11, M01 and 45; permission is not a fix", () => {
  assert.deepEqual(mapScreen({ ...base, phase: "waiting", hasFix: false }).gps, { state: "acquiring", label: "Recording hasn’t started." });
  assert.deepEqual(mapScreen({ ...base, phase: "active" }).gps, { state: "good", label: "Recording with good GPS" });
  assert.deepEqual(mapScreen({ ...base, phase: "waiting", hasFix: false, signal: "weak" }).gps, { state: "weak", label: "Weak GPS. Recording hasn’t started." });
  assert.deepEqual(mapScreen({ ...base, phase: "waiting", hasFix: false, signal: "lost" }).gps, { state: "lost", label: "No GPS fix yet. Recording hasn’t started." });
  assert.equal(mapScreen(base).gps, null);
});

test("notices: denied location (M2-11b), lost signal (M2-12), offline (M2-13), storage", () => {
  const blocked = mapScreen({ ...base, notice: "permission-blocked" }).notice!;
  assert.equal(blocked.title, "Location is off");
  assert.equal(blocked.action?.id, "settings");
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
  assert.deepEqual(weak.gps, { state: "weak", label: "Weak GPS while recording" });
  assert.deepEqual(weak.notice, {
    kind: "weak-gps",
    title: "Weak GPS. Find open sky.",
    body: "Missing distance won’t count.",
  });
  const lost = mapScreen({ ...base, phase: "active", signal: "lost" });
  assert.equal(lost.mode, "recording");
  assert.deepEqual(lost.gps, { state: "lost", label: "Signal lost while recording" });
  assert.equal(lost.notice?.title, "Signal lost while recording");
  assert.equal(lost.notice?.body, "Distance is paused until GPS returns.");
  const alert = mapScreen({ ...base, phase: "active", signal: "lost", signalAlert: true }).notice!;
  assert.equal(alert.kind, "gps-lost");
  assert.equal(alert.title, "Still no reliable GPS");
  assert.equal(alert.body, "Nothing counts until it returns. You can pause or finish.");
  const search = mapScreen({ ...base, phase: "waiting", hasFix: false, signal: "lost", signalAlert: true }).notice!;
  assert.equal(search.title, "Still searching for GPS");
  // design/journeys E02
  assert.equal(search.body, "Move to open sky. Recording will start once the signal is reliable.");
  assert.deepEqual(search.action, { label: "Cancel GPS search", id: "cancel-search" });
  // Good reception or a paused adventure shows none of these.
  assert.equal(mapScreen({ ...base, phase: "active", signal: "good" }).notice, null);
  assert.equal(mapScreen({ ...base, phase: "paused", signal: "weak" }).notice, null);
  // Reception notices outrank the offline notice: the player needs to know nothing counts.
  assert.equal(mapScreen({ ...base, phase: "active", signal: "weak", online: false }).notice?.kind, "weak-gps");
});

test("D18: the banner keeps recording with the attention variant while GPS is weak or lost", () => {
  const banner = (signal: "good" | "weak" | "lost") =>
    adventureBanner({ phase: "active", elapsed: 75, meters: 960, hasFix: true, signal });
  assert.deepEqual(banner("good"), { state: "recording", title: "Recording · Walk", detail: "0.96 km · 1:15" });
  assert.deepEqual(banner("weak"), { state: "attention", title: "Recording · weak GPS", detail: "0.96 km · 1:15" });
  assert.deepEqual(banner("lost"), { state: "attention", icon: "gpsLost", title: "Recording · GPS lost", detail: "0.96 km · 1:15" });
});

const result = (newCellCount: number, xpAwarded: number) =>
  ({ newCellCount, xpAwarded, finalizedAt: 5, distanceM: 2310 }) as ExpeditionResult;
const input = { available: true, online: true, formatTime: (ms: number) => `T${ms}` };

test("M2-06: a pending adventure shows its estimate separately from confirmed XP", () => {
  const m = resultModel({ ...input, entry: { state: { state: "pending" } }, estimatedPlaces: 6, progress: { xp: 7480, level: 12 } });
  assert.equal(m.kind, "pending");
  if (m.kind !== "pending") return;
  assert.equal(m.headline, "6 new places");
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
  assert.equal(m.headline, "5 new places");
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

test("ground is counted in cells, and level bounds follow the D07 trial schedule", () => {
  assert.deepEqual([0, 1, 14, 1204].map(formatCells), ["0 cells", "1 cell", "14 cells", "1,204 cells"]);
  // The server sends 2,150 m² for each cell, so the count comes back exactly.
  assert.deepEqual([0, 2150, 7 * 2150, 1204 * 2150].map(cellsOf), [0, 1, 7, 1204]);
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
  assert.equal(banner?.detail, "Save or discard it on the Map");
  assert.equal(adventureBanner({ phase: "idle", elapsed: 0, meters: 0, hasFix: false, recovery: true, canContinue: true })?.detail, "Continue it on the Map");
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

test("the pause note says how to keep a loop joined (D22 amendment 2, design/places map 09)", () => {
  // The numbers match the capture rules.
  assert.equal(PAUSE_NOTE, "Go on within 15 m of here and your loop stays connected.");
  assert.ok(PAUSE_NOTE.length <= 100, "stays a short note");
});

test("the recording sheet guides with the loop, then new places (design/journeys 10, M10; design/places map 37)", () => {
  const none = { openLoop: null, places: 0 };
  assert.deepEqual(recordingGuidance({ ...none, openLoop: { distanceM: 32.6, cells: 4 } }), {
    kind: "close-loop",
    headline: "33 m to close your loop!",
    detail: "About 4 cells to capture",
  });
  // The next loop still guides while there are places to report; what is captured stands at the top.
  assert.equal(recordingGuidance({ openLoop: { distanceM: 12, cells: 11 }, places: 5 })?.detail, "About 11 cells to capture");
  // design/journeys M10: places stay an estimate until the walk is confirmed.
  assert.deepEqual(recordingGuidance({ ...none, places: 12 }), {
    kind: "places",
    headline: "12 new places so far",
    detail: "Estimated until your walk is confirmed.",
  });
  assert.equal(recordingGuidance({ ...none, places: 1, outing: "ride" })?.detail, "Estimated until your ride is confirmed.");
  assert.equal(recordingGuidance({ ...none, places: 1 })?.headline, "1 new place so far");
  assert.equal(recordingGuidance(none), null);
});

test("finishing says what was captured, and that a loop could still be closed (design/places map 39, 40)", () => {
  const summary = "2.74 km walk in 31 min", outing = "walk";
  assert.deepEqual(finishWords({ summary, outing, captured: 20, openLoop: null }), {
    title: "Finish adventure?", message: "You captured 20 cells. You can’t resume after this.",
  });
  assert.equal(finishWords({ summary, outing, captured: 0, openLoop: null }).message, "2.74 km walk in 31 min. You can’t resume after this.");
  const openLoop = { distanceM: 85.6, cells: 12 };
  assert.deepEqual(finishWords({ summary, outing, captured: 0, openLoop }), {
    title: "Your loop is still open", message: "Walk 86 m more for about 12 cells, or finish now without them?",
  });
  assert.equal(finishWords({ summary, outing: "ride", captured: 1, openLoop, keeps: "It stays in this browser session only." }).message,
    "You captured 1 cell. It stays in this browser session only. Ride 86 m more for about 12 cells, or finish now without them?");
});

test("a closed loop says what it gave: new ground, more ground, your own, or a guildmate's (design/places map 36, 38)", () => {
  const territory: TerritoryCell[] = [["own", "Me", true, 1], ["mate", "Maja", false, null], ["rival", "Luka", false, null]];
  const say = (gained: string[], captured = gained, mates?: ReadonlySet<string>) => captureMoment({ gained, captured, territory, mates, outing: "walk" });
  assert.deepEqual(say(["a", "b", "rival"]), { title: "Captured! 3 cells", body: "They count when you finish your walk." });
  assert.deepEqual(say(["a"]), { title: "Captured! 1 cell", body: "It counts when you finish your walk." });
  assert.deepEqual(say(["b", "c"], ["a", "b", "c", "own"]), { title: "2 more cells!", body: "You have 3 on this walk." });
  assert.equal(say(["a", "own"]).title, "Captured! 1 cell", "ground you hold already isn't counted again");
  assert.deepEqual(say(["own"]), { title: "Already yours!", body: "You hold all the ground in this loop." });
  const guild = new Set(["Maja"]);
  assert.equal(say(["mate"]).title, "Captured! 1 cell", "outside your guild it changes hands");
  assert.deepEqual(say(["mate", "own"], ["mate", "own"], guild), { title: "Guild ground protected", body: "Your guildmates keep their ground." });
  assert.equal(say(["mate", "a"], ["mate", "a"], guild).title, "Captured! 1 cell");
});

test("decision sheets carry the copy and actions of design/journeys M04, M08, E01 and E04", () => {
  const blocked = mapScreen({ ...base, notice: "permission-blocked" }).notice!;
  assert.deepEqual(
    { title: blocked.title, body: blocked.body, action: blocked.action },
    {
      title: "Location is off",
      body: "You can browse the map. Allow precise location to start an adventure.",
      action: { label: "Open Settings", id: "settings" },
    },
  );
  // Asking again is still possible after a plain denial, so Play stays the way forward.
  assert.deepEqual(mapScreen({ ...base, notice: "permission-denied" }).notice?.action, { label: "Play", id: "play" });
  assert.equal(mapScreen({ ...base, notice: "permission-denied" }).notice?.title, "Location is off");
  const save = mapScreen({ ...base, phase: "paused", saveError: "x", outing: "run" }).notice!;
  assert.deepEqual(
    { title: save.title, body: save.body, action: save.action },
    {
      title: "Couldn’t save your run",
      body: "Your recorded data is kept. Try again before you leave.",
      action: { label: "Try again", id: "retry-save" },
    },
  );
  assert.equal(mapScreen({ ...base, saveError: "x" }).notice?.title, "Couldn’t save your walk");
  const storage = mapScreen({ ...base, storage: "failed" }).notice!;
  assert.deepEqual(
    { title: storage.title, body: storage.body, action: storage.action },
    {
      title: "Storage unavailable",
      body: "We couldn’t open your saved adventures. Try again before starting another.",
      action: { label: "Try again", id: "retry-storage" },
    },
  );
  const discovery = mapScreen({ ...base, discoveryIncomplete: true }).notice!;
  assert.deepEqual(
    { title: discovery.title, body: discovery.body, action: discovery.action },
    {
      title: "Discovery incomplete",
      body: "We couldn’t load your whole explored area. Your discoveries are saved.",
      action: { label: "Try again", id: "retry-discovery" },
    },
  );
});

test("the map document reports its basemap state so the Map can say it is unavailable (design/journeys M05)", async () => {
  const { tilesState } = await import("./map/mapMessages.ts");
  assert.equal(tilesState(JSON.stringify({ type: "wayborn-tiles", state: "unavailable" })), "unavailable");
  assert.equal(tilesState({ type: "wayborn-tiles", state: "ready" }), "ready");
  assert.equal(tilesState({ type: "wayborn-tiles", state: "broken" }), null);
  assert.equal(tilesState({ type: "wayborn-territory", name: "Luka" }), null);
  assert.equal(tilesState("wayborn-ready"), null);
});

test("design/journeys 29: a confirmed capture states its cells for the Captured figure", async () => {
  const { confirmedCaptureLine, pendingCaptureLine } = await import("./territory/captureSummary.ts");
  const base = { rules: "capture-rules-v2" as const, loops: 1, cells: 10, fromRivals: [], rejected: {}, xp: 70 };
  const taken = confirmedCaptureLine({ ...base, status: "captured", takenCells: 10 });
  // The figure is the ground, never the XP.
  assert.equal(taken.cells, 10);
  assert.equal(taken.headline, "10 cells captured");
  const none = confirmedCaptureLine({ ...base, status: "none", takenCells: 0, xp: 0 });
  assert.equal(none.cells, undefined);
  const held = confirmedCaptureLine({ ...base, status: "captured", takenCells: 0, xp: 0 });
  assert.equal(held.cells, undefined);
  assert.equal(pendingCaptureLine({ cells: [], rejected: {} }, []).cells, undefined);
});
