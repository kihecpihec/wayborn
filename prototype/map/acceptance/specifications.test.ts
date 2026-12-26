import { scenariosOfPart } from "./parts.ts";
import { exerciseSubmission } from "./exerciseSubmission.ts";
import * as capture from "./exerciseCapture.ts";
import { economyScenarios, exerciseEconomy } from "./exerciseEconomy.ts";
import { socialScenarios, exerciseSocial } from "./exerciseSocial.ts";
import { guildScenarios, exerciseGuild } from "./exerciseGuild.ts";
import { competitionScenarios, exerciseCompetition } from "./exerciseCompetition.ts";
import { exerciseScoreboard, scoreboardScenarios } from "./exerciseScoreboard.ts";
import { exercisePets, petScenarios } from "./exercisePets.ts";
import { audioScenarios } from "./exerciseAudio.ts";
import { exerciseRetention, retentionScenarios } from "./exerciseRetention.ts";
import { exerciseProgression, progressionScenarios } from "./exerciseProgression.ts";
import * as continuity from "./exerciseContinuity.ts";
import { exerciseIdlePositionGating } from "./exercisePosition.ts";
import {
  exerciseM2Upgrade,
  exerciseModeLimits, exerciseModePersistence, exerciseModeSession, exerciseModeStats,
  exerciseModeSubmission, exerciseSpecializationAccount,
} from "./exerciseModes.ts";
import { exerciseSegmentCoverage } from "./exerciseSegmentCoverage";
import { exerciseChunkEvaluation } from "./exerciseChunkEvaluation.ts";
import { exerciseGeographyBoundary, exerciseGeographyParity } from "./exerciseGeographyParity";
import { exerciseH3Trial, exerciseVersionedGeography } from "./exerciseH3Trial";
import { exerciseAccountIsolation, exerciseDraftRecovery, exerciseInterruptedFinish } from "./exerciseAccountIsolation";
import { exerciseWalkStorage } from "./exerciseWalkStorage";
import { exerciseSchemaUpgrade } from "./exerciseSchemaUpgrade";
import { requireDeviceEvidence } from "./deviceEvidence";
import { exerciseFogRejection } from "./exerciseFogRejection";
import { exerciseAutomaticRecovery, exercisePauseDuringWeakSignal, exerciseProlongedSignalLoss, exerciseRepeatedInaccurateSamples } from "./exerciseGpsRecovery";
import { exerciseContinuedAdventure, exerciseContinueLimit } from "./exerciseContinue";
import { exerciseAccessLifecycle, exerciseDeliveryOnlyWhileRecording, exerciseStaleTaskAndRapidResume } from "./exerciseTracking";
import { exerciseProfileProgress, exerciseProfileStates, exerciseSignOutDuringAdventure, exerciseSignOutWithUnsynced } from "./exerciseProfile";
import { cellsOf, discoveryHeadline, formatCells } from "../src/progressDisplay";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { runInNewContext } from "node:vm";
import { foregroundWalk, idleWalk } from "../src/adventure/foregroundWalk";

type Step = {
  action: "sample" | "pause" | "resume" | "finish" | "elapsed" | "interrupt";
  latitude?: number;
  longitude?: number;
  timeMs?: number;
  accuracyM?: number | null;
  seconds?: number;
};
type Scenario = {
  id: string;
  given: string;
  when: string;
  then: string;
  steps?: Step[];
  expect?: Record<string, number | boolean | [number, number]>;
};
type Feature = { id: string; status: string; scenarios: Scenario[] };
const catalog = JSON.parse(
  readFileSync(
    new URL("../../../docs/specifications/features.json", import.meta.url),
    "utf8",
  ),
) as { features: Feature[] };

// Adapter only translates specification actions and observable results. Expected
// values come from the reviewed product scenarios, never from production helpers.
function exerciseWalk(scenario: Scenario) {
  assert.ok(
    scenario.steps?.length,
    `${scenario.id}: missing executable actions`,
  );
  assert.ok(
    scenario.expect && Object.keys(scenario.expect).length,
    `${scenario.id}: missing expected result`,
  );
  let session = foregroundWalk(idleWalk, { type: "start" });
  // GPS-11 begins with an active walk. A timer alone never supplies a GPS fix.
  if (scenario.id === "GPS-11") session = foregroundWalk(session, sample(0, 1000));
  for (const step of scenario.steps) {
    switch (step.action) {
      case "sample":
        session = foregroundWalk(session, {
          type: "fix",
          fix: {
            latitude: step.latitude!,
            longitude: step.longitude!,
            timestamp: step.timeMs!,
            accuracy: step.accuracyM!,
          },
        });
        break;
      case "pause":
      case "finish":
        session = foregroundWalk(session, { type: step.action });
        break;
      case "interrupt":
        session = foregroundWalk(session, { type: "interrupt" });
        // The next sample in GPS-15 arrives after location service recovers.
        session = foregroundWalk(session, { type: "start" });
        break;
      case "resume":
        if (session.phase === "paused" || session.phase === "interrupted")
          session = foregroundWalk(session, { type: "start" });
        break;
      case "elapsed":
        session = foregroundWalk(session, { type: "tick", seconds: step.seconds! });
        break;
      default:
        assert.fail(`Unknown specification action: ${step.action}`);
    }
  }
  const walk = session.track;
  const observed: Record<string, number | boolean> = {
    distanceM: walk.meters,
    discoveryCount: session.discovery.cells.size,
    elapsedSeconds: walk.elapsed,
    finished: session.phase === "finished",
    running: session.phase === "active",
    latitude: walk.position?.latitude ?? NaN,
    longitude: walk.position?.longitude ?? NaN,
  };
  for (const [key, expected] of Object.entries(scenario.expect!)) {
    assert.ok(key in observed, `Unknown observation: ${key}`);
    if (Array.isArray(expected)) {
      const value = observed[key];
      assert.ok(
        typeof value === "number" &&
          value >= expected[0] &&
          value <= expected[1],
        `${scenario.id}: ${key} expected ${expected[0]}..${expected[1]}, received ${value}`,
      );
    } else assert.equal(observed[key], expected, `${scenario.id}: ${key}`);
  }
}

// Execute the same JavaScript used by the iframe and WebView with a controlled clock.
async function exerciseMapLoading(scenario: Scenario) {
  const { mapLoadingSource } = await import("../src/map/mapLoading");
  const states: string[] = [];
  let expire: (() => void) | undefined;
  const create = runInNewContext(mapLoadingSource, {
    setTimeout(callback: () => void, delay: number) {
      assert.equal(delay, 3000);
      expire = callback;
      return 1;
    },
    clearTimeout() {
      expire = undefined;
    },
  }) as (show: (state: string) => void) => { begin(): void; tileDrawn(): void };
  const loading = create((state) => states.push(state));
  loading.begin();
  if (scenario.id === "MAP-04") {
    assert.ok(expire);
    expire();
    loading.begin();
  }
  loading.tileDrawn();
  expire?.();
  assert.deepEqual(
    states,
    scenario.id === "MAP-04"
      ? ["loading", "unavailable", "loading", "ready"]
      : ["loading", "ready"],
  );
}

// Explicit per-scenario registration prevents a new implemented case from being
// accidentally counted as covered. Future integration/UI adapters belong here or
// in their real service test suite; never use a mock as proof of the real feature.
const executable: Record<string, (scenario: Scenario) => void | Promise<void>> =
  Object.fromEntries(
    [
      "GPS-01",
      "GPS-02",
      "GPS-03",
      "GPS-04",
      "GPS-05",
      "GPS-06",
      "GPS-07",
      "GPS-08",
      "GPS-09",
      "GPS-10",
      "GPS-11",
      "GPS-12",
      "GPS-13",
      "GPS-14",
      "GPS-15",
      "GPS-16",
      "GPS-17",
    ].map((id) => [id, exerciseWalk]),
  );

executable["MAP-04"] = exerciseMapLoading;
executable["MAP-05"] = exerciseMapLoading;

const sample = (latitude: number, timestamp: number, accuracy = 5) =>
  ({ type: "fix", fix: { latitude, longitude: 0, timestamp, accuracy } }) as const;

executable["LIFE-04"] = () => {
  assert.deepEqual(foregroundWalk(idleWalk, sample(0, 1000)), idleWalk);
  const waiting = foregroundWalk(idleWalk, { type: "start" });
  assert.equal(waiting.phase, "waiting");
  assert.equal(foregroundWalk(waiting, sample(0, 1000, 60)).phase, "waiting");
  assert.equal(foregroundWalk(waiting, sample(0, 2000)).phase, "active");
};

executable["LIFE-05"] = () => {
  let walk = foregroundWalk(idleWalk, { type: "start" });
  walk = foregroundWalk(walk, sample(0, 1000));
  walk = foregroundWalk(walk, sample(0.0001, 11000));
  assert.ok(walk.track.meters > 11 && walk.track.meters < 12);
  walk = foregroundWalk(walk, { type: "interrupt" });
  assert.equal(walk.phase, "interrupted");
  assert.equal(walk.track.path.length, 0);
  assert.deepEqual(foregroundWalk(walk, { type: "tick", seconds: 60 }), walk);
  walk = foregroundWalk(walk, { type: "start" });
  walk = foregroundWalk(walk, sample(0.01, 71000));
  assert.ok(walk.track.meters > 11 && walk.track.meters < 12);
  assert.equal(walk.track.path.length, 1);
  // Only the two original H3 cells and the resumed fix, never the gap.
  assert.deepEqual(walk.discovery.cells, new Set(["8b754e649929fff", "8b754e64992dfff", "8b754e64d09cfff"]));
};

// D18 automatic GPS recovery through the production lifecycle reducer.
executable["LIFE-06"] = exerciseAutomaticRecovery;
executable["LIFE-07"] = exerciseProlongedSignalLoss;
executable["LIFE-08"] = exerciseRepeatedInaccurateSamples;
executable["LIFE-09"] = exercisePauseDuringWeakSignal;
// D19 background adventure tracking: delivery gating, access lifecycle, stale task cleanup.
executable["LIFE-11"] = exerciseDeliveryOnlyWhileRecording;
executable["LIFE-12"] = exerciseAccessLifecycle;
executable["LIFE-13"] = exerciseStaleTaskAndRapidResume;

executable["STORE-01"] = exerciseDraftRecovery;
executable["STORE-02"] = exerciseInterruptedFinish;
executable["STORE-03"] = exerciseSchemaUpgrade;
executable["STORE-04"] = exerciseWalkStorage;
executable["STORE-05"] = exerciseContinuedAdventure;
executable["STORE-06"] = exerciseContinueLimit;
executable["ISOLATION-01"] = exerciseAccountIsolation;
executable["ISOLATION-02"] = exerciseAccountIsolation;
executable["GEO-01"] = async (scenario) => {
  exerciseGeographyParity();
  await exerciseSubmission(scenario);
};
executable["GEO-02"] = exerciseGeographyBoundary;
executable["GEO-03"] = exerciseH3Trial;
executable["GEO-04"] = exerciseVersionedGeography;
executable["GEO-05"] = exerciseSegmentCoverage;
executable["GEO-07"] = exerciseChunkEvaluation;
executable["API-01"] = exerciseSubmission;
executable["API-02"] = exerciseSubmission;
executable["API-03"] = exerciseSubmission;
executable["API-04"] = exerciseSubmission;
executable["API-05"] = exerciseSubmission;
executable["API-06"] = exerciseSubmission;
executable["SYNC-01"] = exerciseSubmission;
executable["SYNC-02"] = exerciseSubmission;
executable["SYNC-03"] = exerciseSubmission;
executable["SYNC-05"] = exerciseSubmission;
executable["RECONCILE-01"] = exerciseSubmission;
executable["FOG-05"] = exerciseFogRejection;
// M3 (D13, D20): Walk, Run and Cycle, and the saved specialization.
for (const id of ["MODE-01", "MODE-02", "MODE-04", "MODE-06", "CYCLING-01"]) executable[id] = exerciseModeSubmission;
for (const id of ["MODE-03", "MODE-05", "SPECIALIZATION-02", "SPECIALIZATION-03"]) executable[id] = exerciseModeSession;
executable["MODE-07"] = exerciseModeLimits;
executable["MODE-08"] = exerciseModePersistence;
executable["MODE-09"] = exerciseModeStats;
executable["MODE-10"] = exerciseM2Upgrade;
executable["MAP-09"] = exerciseIdlePositionGating;
const browserIds = new Set<string>();
for (const id of ["MAP-07", "MAP-08", "MAP-10", "SPECIALIZATION-05"]) executable[id] = browserCase(id);
executable["SPECIALIZATION-04"] = browserCase("SPECIALIZATION-04");
executable["SPECIALIZATION-01"] = exerciseSpecializationAccount;
// M5: wallet, cosmetics, goals and achievements.
for (const id of economyScenarios) executable[id] = exerciseEconomy;
for (const id of socialScenarios) executable[id] = exerciseSocial;
for (const id of guildScenarios) executable[id] = exerciseGuild;
// M8: competitions, seasons, resets (database cases in competition.suite.ts, EVENT-06 in competitionModel.test.ts).
for (const id of competitionScenarios) executable[id] = exerciseCompetition;
for (const id of scoreboardScenarios) executable[id] = exerciseScoreboard;
// M9: raw GPS retention (account erasure stays planned until the client side exists).
for (const id of retentionScenarios) executable[id] = exerciseRetention;
// M10.1: level rewards, mastery and showcases (progression.suite.ts switches progression on and off itself).
for (const id of progressionScenarios) executable[id] = exerciseProgression;
// PETS, PET_CAPTURE and PET_GROWTH: pets.suite.ts switches them on and off itself. PETS-03 and PET_CAPTURE-10 await phones.
for (const id of petScenarios) executable[id] = exercisePets;
for (const id of ["PET_CAPTURE-09", "PET_CAPTURE-17"]) executable[id] = browserCase(id);
// AUDIO: the rules of who is heard, and what the running app plays. The phone scenarios (04 to 06, 12, 15, 16) await phones.
for (const [id, run] of Object.entries(audioScenarios)) executable[id] = run;
for (const id of ["AUDIO-01", "AUDIO-03", "AUDIO-07", "AUDIO-10", "AUDIO-14", "AUDIO-17", "AUDIO-19", "AUDIO-20", "AUDIO-21"]) executable[id] = browserCase(id);
for (const id of ["COSMETIC-03", "COSMETIC-04", "COSMETIC-08", "COSMETIC-13", "COSMETIC-14", "COSMETIC-15", "COSMETIC-27", "COSMETIC-28", "COSMETIC-29", "COSMETIC-31", "COSMETIC-32", "COSMETIC-33", "COSMETIC-34", "GOALS-05", "GOALS-09", "GOALS-14"]) executable[id] = browserCase(id);
// PROGRESS-03: expected strings are the scenario's own (D17 item 7 as amended on 24 December 2026).
executable["PROGRESS-03"] = () => {
  assert.deepEqual(
    [0, 2150, 8600, 12_900, 2_588_600].map((areaM2) => formatCells(cellsOf(areaM2))),
    ["0 cells", "1 cell", "4 cells", "6 cells", "1,204 cells"],
  );
  assert.equal(discoveryHeadline(6), "6 new places");
  assert.equal(discoveryHeadline(0), "No new ground this time");
};

// M2 Profile and sign-out (plan steps 8 and 9): real storage and the screens' models.
// M4 capture: real backend cases, the shared card model and the browser views.
executable["CAPTURE-01"] = capture.exerciseLoopCapture;
executable["CAPTURE-02"] = capture.exerciseOpenAndLargeRoutes;
executable["CAPTURE-03"] = capture.exerciseCrossedAndInterrupted;
executable["CAPTURE-05"] = capture.exerciseRecapture;
for (const id of ["CAPTURE-04", "CAPTURE-06", "CAPTURE-07", "CAPTURE-21", "TERRITORY-05"]) executable[id] = browserCase(id);
executable["CAPTURE-08"] = capture.exerciseOldClientsAndUnnamed;
executable["CAPTURE-09"] = capture.exerciseDisplayNames;
executable["CAPTURE-10"] = capture.exerciseManyLoops;
executable["CAPTURE-11"] = capture.exerciseRetriedCapture;
executable["CAPTURE-12"] = capture.exerciseLargestCapture;
executable["CAPTURE-14"] = capture.exerciseResumedTrack;
executable["CAPTURE-15"] = capture.exerciseCaptureRecovery;
executable["CAPTURE-16"] = continuity.exerciseManualPause;
executable["CAPTURE-18"] = continuity.exerciseWarmupResume;
executable["CAPTURE-19"] = capture.exerciseRulesBump;
executable["CAPTURE-20"] = continuity.exerciseMovingDropout;
executable["CAPTURE-22"] = capture.exerciseKeptCapture;
executable["GPS-18"] = continuity.exerciseLongStops;
executable["GPS-19"] = continuity.exerciseNoisyReadings;
executable["GPS-20"] = continuity.exerciseSignalLoss;
executable["CLAIM-01"] = capture.exercisePartialTakeover;
executable["CLAIM-02"] = capture.exerciseConcurrentClaims;
executable["CLAIM-03"] = capture.exerciseCaptureRollback;
executable["CLAIM-04"] = capture.exerciseLateUpload;
executable["CLAIM-05"] = capture.exerciseTiedClaims;
executable["CLAIM-06"] = capture.exerciseRewardCooldown;
executable["CAPTURE-13"] = browserCase("CAPTURE-13");
executable["TERRITORY-01"] = capture.exerciseRevealedTerritory;
executable["TERRITORY-02"] = capture.exerciseStaleTerritory;
executable["PRIVACY-01"] = capture.exerciseRevealedTerritory;
executable["PRIVACY-02"] = capture.exerciseForbiddenWrites;
executable["ACTIVITY-01"] = capture.exerciseHistoricalCard;
executable["ACTIVITY-02"] = capture.exerciseHistoricalCard;
executable["ACTIVITY-03"] = capture.exercisePrivateCapture;

executable["PROGRESS-04"] = exerciseProfileProgress;
executable["PROGRESS-05"] = exerciseProfileProgress;
executable["ISOLATION-03"] = exerciseSignOutWithUnsynced;

// Register before execution so all UI scenarios share one Metro start. The
// runner validates each ID against executed test titles, not only the exit code.
type BrowserCase = { title: string; failure?: string };
let browserRun: Promise<BrowserCase[]> | undefined;
function browserCase(id: string) {
  browserIds.add(id);
  return async () => {
    const cases = await (browserRun ??= runBrowser());
    const matching = cases.filter(({title}) => new RegExp(`\\b${id}\\b`).test(title));
    assert.ok(matching.length, `${id}: no matching browser case`);
    for (const {title, failure} of matching) {
      if (failure) assert.fail(title + "\n" + failure);
    }
  };
}
async function runBrowser() {
  const args = ["node_modules/@playwright/test/cli.js", "test", "--grep", [...browserIds].filter((id) => inThisPart.has(id)).join("|"), "--reporter=json"];
  let exitedWithError = false;
  const { stdout } = await promisify(execFile)(process.execPath, args, {
    cwd: new URL("..", import.meta.url), timeout: 900000, maxBuffer: 16 * 1024 * 1024,
  }).catch((error: {stdout?:string;stderr?:string}) => {
    if (!error.stdout?.trim().startsWith("{")) throw new Error(error.stderr?.slice(-2000) || "Playwright failed to start");
    exitedWithError = true;
    return {stdout: error.stdout};
  });
  type Suite = { suites?:Suite[]; specs?:{title:string;tests:{status:string;results:{status:string;error?:{message?:string}}[]}[]}[] };
  const report: Suite & {errors:{message:string}[]} = JSON.parse(stdout);
  const cases: BrowserCase[] = [];
  function visit(s: Suite) {
    for (const spec of s.specs ?? []) for (const t of spec.tests) {
      const result = t.results.at(-1);
      const passed = result?.status === "passed" && (t.status === "expected" || t.status === "flaky");
      cases.push({title: spec.title, failure: passed ? undefined : result?.error?.message || t.status});
    }
    s.suites?.forEach(visit);
  }
  assert.deepEqual(report.errors, []);
  visit(report);
  if (exitedWithError && !cases.some(c => c.failure)) assert.fail("Playwright exited unsuccessfully");
  return cases;
}

for (const id of [
  "AUTH-01", "AUTH-02", "AUTH-03", "AUTH-04", "AUTH-06", "AUTH-08", "AUTH-09", "AUTH-10", "AUTH-11", "NAV-01", "NAV-03", "NAV-04", "NAV-05", "NAV-06", "NAV-07",
  "ACCESS-04", "MAP-01", "MAP-02", "MAP-03", "MAP-06", "MAP-11", "SCOREBOARD-33", "TEAM-20", "TEAM-21", "TEAM-22", "NAV-08", "PROGRESS-06", "ISOLATION-04", "FOG-04", "LIFE-01", "LIFE-03", "LIFE-10", "STORE-07", "ACCESS-03", "STARTUP-01", "NOTIFY-03", "NOTIFY-10", "FEED-11", "FRIENDS-07",
]) {
  executable[id] = browserCase(id);
}

// These scenarios need both the model or backend and the rendered behavior.
for (const id of ["MODE-03", "MODE-05", "SPECIALIZATION-02", "SPECIALIZATION-03", "FRIENDS-02", "TEAM-17", "TEAM-19", "TEAM-23", "AUDIO-18"]) {
  const browser = browserCase(id);
  const model = executable[id];
  executable[id] = async (scenario) => {
    await model(scenario);
    await browser();
  };
}

// Device-level scenarios: LIFE-02 has no automated equivalent; LIFE-01 runs its
// browser case above and also needs the recorded phone result.
executable["LIFE-02"] = () => requireDeviceEvidence("LIFE-02");
executable["AUTH-05"] = () => requireDeviceEvidence("AUTH-05");
executable["AUTH-07"] = () => requireDeviceEvidence("AUTH-07");
executable["ACCESS-01"] = () => requireDeviceEvidence("ACCESS-01");
executable["ACCESS-02"] = () => requireDeviceEvidence("ACCESS-02");
const lifeBrowser = executable["LIFE-01"];
executable["LIFE-01"] = async (scenario) => {
  await lifeBrowser(scenario);
  requireDeviceEvidence("LIFE-01");
};

// The models cover every state; the browser cases check the screens that render them.
for (const [id, model] of [["PROGRESS-06", exerciseProfileStates], ["ISOLATION-04", exerciseSignOutDuringAdventure]] as const) {
  const browser = executable[id];
  executable[id] = async (scenario) => {
    await model();
    await browser(scenario);
  };
}

const authBrowser = executable["AUTH-06"];
executable["AUTH-06"] = async (scenario) => {
  await authBrowser(scenario);
  requireDeviceEvidence("AUTH-06");
};

const inThisPart = scenariosOfPart(
  process.env.ACCEPTANCE_PART,
  catalog.features.flatMap((feature) => feature.scenarios.filter(({ id }) => executable[id]).map(({ id }) => ({ id, feature: feature.id }))),
  browserIds,
);

test("specification baseline has complete implemented coverage and no orphan tests", () => {
  const ids = new Set<string>();
  for (const feature of catalog.features) {
    assert.ok(["planned", "implemented"].includes(feature.status));
    assert.ok(feature.scenarios.length);
    for (const scenario of feature.scenarios) {
      assert.ok(!ids.has(scenario.id), `Duplicate scenario: ${scenario.id}`);
      ids.add(scenario.id);
      if (feature.status === "implemented")
        assert.ok(
          executable[scenario.id],
          `Missing acceptance adapter: ${scenario.id}`,
        );
    }
  }
  for (const id of Object.keys(executable))
    assert.ok(ids.has(id), `Orphan acceptance test: ${id}`);
  const baseline = JSON.parse(
    readFileSync(
      new URL("../../../docs/specifications/baseline.json", import.meta.url),
      "utf8",
    ),
  ) as { features: Record<string, { status: string; scenarios: string[] }> };
  for (const [id, contract] of Object.entries(baseline.features)) {
    const feature = catalog.features.find((f) => f.id === id);
    assert.ok(feature, `Baseline feature removed: ${id}`);
    assert.equal(
      feature.status,
      contract.status,
      `Baseline status changed: ${id}`,
    );
    assert.deepEqual(
      feature.scenarios.map((s) => s.id),
      contract.scenarios,
      `Baseline scenarios changed: ${id}`,
    );
  }
});

for (const feature of catalog.features) {
  for (const scenario of feature.scenarios) {
    const title = `${scenario.id}: Given ${scenario.given}; when ${scenario.when}; then ${scenario.then}`;
    const execute = executable[scenario.id];
    if (scenario.id in executable && !inThisPart.has(scenario.id)) continue; // another CI job runs it
    if (execute) test(title, () => execute(scenario));
    else if (feature.status === "planned") test.todo(title);
    else
      test(title, () =>
        assert.fail(
          `Implemented feature lacks acceptance test: ${scenario.id}`,
        ),
      );
  }
}
