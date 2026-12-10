// What the completion sheet and Activity cards say about an adventure's capture (CAPTURE-04,
// ACTIVITY-01/02). Pure. Pending values are estimates; confirmed values come from the server result.
import type { CaptureResult, TerritoryCell } from "../contracts/expedition.ts";
import { formatActiveTime, formatArea, placesArea } from "../progressDisplay.ts";
import { cellsArea } from "./overlay.ts";

/** Capture XP per newly taken cell before the server confirms (capture-xp-v1 trial, D22). */
export const ESTIMATED_XP_PER_CAPTURED_CELL = 5;

export type CaptureLine = {
  headline: string;
  detail: string;
  /** Capture XP (confirmed, or the estimate while pending). */
  xp: number;
};

const mineOf = (territory: readonly TerritoryCell[]) =>
  new Set(territory.filter(([, , mine]) => mine).map(([cell]) => cell));

/** Cells of a stored adventure's loops that the player does not hold yet. */
export function estimatedTaken(cells: readonly string[], territory: readonly TerritoryCell[]): string[] {
  const mine = mineOf(territory);
  return cells.filter((cell) => !mine.has(cell));
}

export function pendingCaptureLine(cells: readonly string[], territory: readonly TerritoryCell[]): CaptureLine {
  if (!cells.length) return { headline: "No ground captured", detail: "Close a loop to capture.", xp: 0 };
  const taken = estimatedTaken(cells, territory);
  if (!taken.length) return { headline: "No new ground captured", detail: "You already hold it.", xp: 0 };
  return {
    headline: `${formatArea(cellsArea(taken))} captured`,
    detail: "Interior revealed · pending · estimate",
    xp: taken.length * ESTIMATED_XP_PER_CAPTURED_CELL,
  };
}

const REFUSED: [string, string][] = [
  ["too_large", "The loop was too large to capture."],
  ["limit_reached", "This adventure reached its capture limit."],
  ["self_crossing", "The loop crossed itself."],
  ["too_small", "The loop was too small or narrow."],
];

export function confirmedCaptureLine(capture: CaptureResult, cells: readonly string[] | undefined): CaptureLine {
  if (capture.status === "no_display_name")
    return { headline: "No ground captured", detail: "A username is needed to capture.", xp: 0 };
  if (capture.status === "none") {
    const reason = REFUSED.find(([code]) => capture.rejected[code])?.[1];
    return { headline: "No ground captured", detail: reason ?? "No loop was closed.", xp: 0 };
  }
  if (!capture.takenCells)
    return { headline: "No new ground captured", detail: "You already hold it.", xp: capture.xp };
  // The area of the cells actually listed, scaled to the part that changed hands.
  const areaM2 = cells?.length ? (cellsArea(cells) * capture.takenCells) / cells.length : placesArea(capture.takenCells);
  const rival = capture.fromRivals.length === 1 ? capture.fromRivals[0] : null;
  const from = rival && rival.cells === capture.takenCells
    ? ` taken from ${rival.name}`
    : " captured";
  return {
    headline: `${formatArea(areaM2)}${from}`,
    detail: capture.fromRivals.length && !from.includes("taken")
      ? `Includes ground from ${capture.fromRivals.map((r) => r.name).join(", ")}`
      : "Interior revealed · confirmed",
    xp: capture.xp,
  };
}

/** Active time excludes pauses and gaps; elapsed is start to finish. Both are labelled (ACTIVITY-01). */
export const durationLabel = (activeSeconds: number, elapsedMs: number) =>
  `${formatActiveTime(activeSeconds)} active · ${formatActiveTime(elapsedMs / 1000)} elapsed`;

/** How much of what an adventure captured the player holds now; history itself never changes. */
export function heldNow(cells: readonly string[], territory: readonly TerritoryCell[]): string {
  const mine = mineOf(territory);
  const held = cells.filter((cell) => mine.has(cell));
  return held.length ? `You hold ${formatArea(cellsArea(held))} of it now` : "You hold none of it now";
}
