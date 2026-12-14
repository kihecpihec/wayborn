// What the completion sheet says (M2-06 pending, M2-07 confirmed, M2-08 rejected, M2-10 clock
// check). Pure: Node unit tests load it. Confirmed values come only from the server result
// and progress; the estimate is shown separately and never added to them (PROGRESS, XP-03).
import type { ErrorCode, ExpeditionResult } from "./contracts/expedition.ts";
import type { SyncEntry } from "./syncStorage.ts";
import type { CaptureLine } from "./territory/captureSummary";
import { rejectionReason, syncChip, type SyncChip } from "./syncCopy";
import {
  ESTIMATED_XP_PER_PLACE,
  discoveryHeadline,
  formatPlaces,
  levelBounds,
} from "./progressDisplay";

export type ResultInput = {
  /** Sync entry of a stored adventure; null where nothing is stored (browser session). */
  entry: Pick<SyncEntry, "state"> | null;
  result?: ExpeditionResult;
  /** Places the adventure adds beyond confirmed discovery, per the walking evaluator; null if unknown. */
  estimatedPlaces: number | null;
  progress: { xp: number; level: number };
  /** Capture wording for this adventure (confirmed or estimated); absent without capture. */
  capture?: CaptureLine | null;
  available: boolean;
  online: boolean;
  formatTime: (ms: number) => string;
};

type Level = { level: number; start: number; end: number; confirmedXp: number; estimatedXp: number };

export type ResultModel =
  | {
      kind: "pending";
      title: "Adventure complete";
      sync: SyncChip;
      headline: string;
      detail: string;
      xpLabel: string;
      totalXp: number;
      level: Level;
      note: string;
      capture?: CaptureLine;
    }
  | {
      kind: "clock";
      title: "Check your clock";
      retryAt: string;
    }
  | {
      kind: "confirmed";
      title: "Adventure accepted";
      confirmedAt: string;
      headline: string;
      detail: string;
      discoveryXp: number;
      xp: number;
      level: Level;
      note: string | null;
      capture?: CaptureLine;
    }
  | { kind: "rejected"; title: "Adventure not accepted"; reason: string; code: ErrorCode };

function level(progress: ResultInput["progress"], estimatedXp: number): Level {
  const n = Math.max(1, progress.level);
  const { start, end } = levelBounds(n);
  return { level: n, start, end, confirmedXp: progress.xp, estimatedXp };
}

export function resultModel(input: ResultInput): ResultModel {
  const state = input.entry?.state ?? { state: "pending" as const };
  if (state.state === "rejected")
    return { kind: "rejected", title: "Adventure not accepted", reason: rejectionReason(state.code), code: state.code };
  if (state.state === "held" && state.code === "clock_ahead")
    return { kind: "clock", title: "Check your clock", retryAt: input.formatTime(state.nextAttemptAt) };
  if (state.state === "confirmed" && input.result) {
    const { result } = input;
    const places = result.newCellCount;
    const estimate = input.estimatedPlaces;
    return {
      kind: "confirmed",
      title: "Adventure accepted",
      confirmedAt: input.formatTime(result.finalizedAt),
      headline: discoveryHeadline(places),
      detail: `${formatPlaces(places)} · confirmed · permanent`,
      discoveryXp: result.xpAwarded - (result.capture?.xp ?? 0),
      xp: result.xpAwarded,
      ...(input.capture && { capture: input.capture }),
      level: level(input.progress, 0),
      note:
        estimate !== null && estimate > places
          ? `Estimated ${formatPlaces(estimate)}. Wayborn confirmed ${places}; ground you had already discovered earns no new XP.`
          : result.revisitedCellCount > 0
            ? `${formatPlaces(result.revisitedCellCount)} on this route ${result.revisitedCellCount === 1 ? "was" : "were"} already discovered, so ${result.revisitedCellCount === 1 ? "it earns" : "they earn"} no new XP.`
            : null,
    };
  }
  const known = input.estimatedPlaces !== null;
  const places = input.estimatedPlaces ?? 0;
  const xp = places * ESTIMATED_XP_PER_PLACE;
  return {
    kind: "pending",
    title: "Adventure complete",
    sync: input.entry
      ? syncChip(input.entry, { available: input.available, online: input.online, formatTime: input.formatTime })
      : { state: "waiting", label: "Kept in this browser session · not synced" },
    // Unknown while the stored samples load, or for an older adventure of a browser session.
    headline: known ? discoveryHeadline(places) : "New ground pending",
    detail: known ? `${formatPlaces(places)} · pending · estimate` : "Wayborn confirms the places",
    xpLabel: known ? `≈ +${xp} XP` : "≈ … XP",
    totalXp: xp + (input.capture?.xp ?? 0),
    ...(input.capture && { capture: input.capture }),
    level: level(input.progress, xp + (input.capture?.xp ?? 0)),
    note: input.entry
      ? "Wayborn's server confirms the final places and XP. Your adventure is stored on this phone until then."
      : "This browser keeps the adventure for this session only. Use the app on your phone to save and sync it.",
  };
}
