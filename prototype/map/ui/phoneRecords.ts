// Adventures as recording, syncing and the server's answer leave them in the phone's own database (synthetic routes).
import type { DatabaseSync } from "node:sqlite";
import { polygonToCells } from "h3-js";
import type { ExpeditionResult } from "../src/contracts/expedition";

/** The drawn routes, as steps of one star on the sky. */
export const LOOP = [[20, 42], [27, 31], [38, 27], [47, 18], [60, 15], [72, 19], [82, 13], [95, 17], [104, 27], [109, 39], [101, 48], [90, 51], [80, 59], [67, 63], [54, 59], [43, 56], [31, 52], [20, 42]];
export const LINE = [[14, 55], [22, 46], [33, 49], [42, 38], [41, 27], [52, 20], [63, 25], [72, 34], [84, 33], [93, 22], [104, 18], [113, 27]];

export type Recorded = {
  mode: "walk" | "run" | "cycle"; at: number; minutes: number; meters: number;
  /** Null: another phone recorded it, so this one has no route. */
  route: number[][] | null;
  state: { xp: number } | "waiting" | "refused";
  captured?: true;
};
export type Phone = { sqlite: DatabaseSync; account: string };
const walked = (route: number[][]) => route.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - route[i][0], y - route[i][1]), 0);
export const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
/** One reading about every 10 s, as a phone records. */
const readings = (route: number[][]) => [...route.slice(1).flatMap(([x, y], i) => Array.from({ length: 14 }, (_, k) => [route[i][0] + ((x - route[i][0]) * k) / 14, route[i][1] + ((y - route[i][1]) * k) / 14])), route[route.length - 1]];
/** Puts an adventure on the phone as recording, syncing and the server's answer left it. */
export function record({ sqlite, account }: Phone, n: number, { mode, at, minutes, meters, route, state, captured }: Recorded) {
  const id = uuid(n), end = at + minutes * 60_000, rules = `h3-${mode}-segments-v1`;
  const run = (sql: string, ...values: (string | number | null)[]) => sqlite.prepare(sql).run(...values);
  if (route) {
    run("INSERT INTO walk (account_id, id, started_at) VALUES (?, ?, ?)", account, id, at);
    run("INSERT INTO walk_meta (account_id, walk_id, mode, rules_version) VALUES (?, ?, ?, ?)", account, id, mode, rules);
    // Metres per step, so the summary's distance is the drawn one.
    const step = meters / walked(route) / 111_320;
    const path = readings(route);
    path.forEach(([x, y], i) => run(
      "INSERT INTO walk_sample (account_id, walk_id, sequence, segment, latitude, longitude, accuracy, recorded_at) VALUES (?, ?, ?, 0, ?, ?, 5, ?)",
      account, id, i, 46 - y * step, 14.5 + (x * step) / Math.cos((46 * Math.PI) / 180), Math.round(at + (minutes * 60_000 * i) / (path.length - 1))));
    run("INSERT INTO walk_outbox (account_id, walk_id, finished_at) VALUES (?, ?, ?)", account, id, end);
    if (state === "refused") run("INSERT INTO walk_sync (account_id, walk_id, state, code, updated_at) VALUES (?, ?, 'rejected', 'validation_failed', ?)", account, id, end);
    if (typeof state === "object") run("INSERT INTO walk_sync (account_id, walk_id, state, cursor, updated_at) VALUES (?, ?, 'confirmed', ?, ?)", account, id, n, end);
  }
  if (typeof state !== "object") return;
  const result: ExpeditionResult = {
    id, status: "accepted", schema: "wayborn.expedition.v1", mode, rulesVersion: rules, xpRulesVersion: "test", distanceM: meters, acceptedSamples: 18, rejectedSamples: {},
    newCellCount: 12, revisitedCellCount: 0, xpAwarded: state.xp, totals: { xp: 17_705, level: 19, discoveredCells: 900 }, startedAt: at, finishedAt: end, receivedAt: end, finalizedAt: end, cursor: n,
  };
  // The ground inside the drawn loop.
  const step = (meters / walked(LOOP)) / 111_320;
  const cells = captured ? polygonToCells(LOOP.map(([x, y]) => [46 - y * step, 14.5 + (x * step) / Math.cos((46 * Math.PI) / 180)]), 11) : [];
  if (captured) result.capture = { rules: "capture-rules-v1", status: "captured", loops: 1, cells: cells.length, takenCells: cells.length, fromRivals: [], rejected: {}, xp: 0 };
  run("INSERT INTO confirmed_result (account_id, walk_id, cursor, result_json) VALUES (?, ?, ?, ?)", account, id, n, JSON.stringify(result));
  if (!captured) return;
  run("INSERT INTO confirmed_capture (account_id, walk_id, cells_json) VALUES (?, ?, ?)", account, id, JSON.stringify(cells));
}
/** That many days back, at a time of day. */
export const day = (back: number, hours: number, minutes: number) => {
  const date = new Date();
  date.setDate(date.getDate() - back);
  date.setHours(hours, minutes, 0, 0);
  return date.getTime();
};
