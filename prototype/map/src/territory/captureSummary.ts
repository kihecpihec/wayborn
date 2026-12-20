// What the completion sheet and Activity cards say about an adventure's capture (CAPTURE-04,
// ACTIVITY-01/02). Pure. Pending values are estimates; confirmed values come from the server result.
import type { CaptureResult, TerritoryCell } from "../contracts/expedition.ts";
import { formatActiveTime, formatArea, placesArea } from "../progressDisplay.ts";
import { cellsArea } from "./overlay.ts";

/** Capture XP per newly taken cell before the server confirms (capture-xp-v1 trial, D22). */
export const ESTIMATED_XP_PER_CAPTURED_CELL = 10;

export type CaptureLine = {
  headline: string;
  detail: string;
  /** Capture XP (confirmed, or the estimate while pending). */
  xp: number;
  /** Area newly taken, when there is any: the "Captured" figure (design/journeys 29). */
  areaM2?: number;
};

const mineOf = (territory: readonly TerritoryCell[]) =>
  new Set(territory.filter(([, , mine]) => mine).map(([cell]) => cell));

/** Cells of a stored adventure's loops that the player does not hold yet. */
export function estimatedTaken(cells: readonly string[], territory: readonly TerritoryCell[]): string[] {
  const mine = mineOf(territory);
  return cells.filter((cell) => !mine.has(cell));
}

const TOO_LARGE = "One loop was over 4 km², too large to capture.";
const LIMIT = "This adventure reached its capture limit.";

/** What did not count is always said, also when other ground was captured. */
function refused(rejected: Record<string, number>): string | null {
  if (rejected.too_large) return TOO_LARGE;
  if (rejected.limit_reached) return LIMIT;
  return null;
}

export function pendingCaptureLine(
  capture: { cells: readonly string[]; rejected: Record<string, number> },
  territory: readonly TerritoryCell[],
): CaptureLine {
  const reason = refused(capture.rejected);
  if (!capture.cells.length)
    return { headline: "No ground captured", detail: reason ?? "Close a loop to capture.", xp: 0 };
  const taken = estimatedTaken(capture.cells, territory);
  if (!taken.length) return { headline: "No new ground captured", detail: reason ?? "You already hold it.", xp: 0 };
  const areaM2 = cellsArea(taken);
  return {
    headline: `${formatArea(areaM2)} captured`,
    detail: reason ?? "Capture pending",
    xp: taken.length * ESTIMATED_XP_PER_CAPTURED_CELL,
    areaM2,
  };
}

export function confirmedCaptureLine(capture: CaptureResult, cells: readonly string[] | undefined): CaptureLine {
  if (capture.status === "no_display_name")
    return { headline: "No ground captured", detail: "A username is needed to capture.", xp: 0 };
  const reason = refused(capture.rejected);
  if (capture.status === "none") {
    const small = capture.rejected.too_small
      ? "The loop was too small or narrow."
      : capture.rejected.interrupted
        ? "No loop closed. A gap split your route."
        : "No loop closed. Pass within 25 m of your route.";
    return { headline: "No ground captured", detail: reason ?? small, xp: 0 };
  }
  if(capture.seasonEnded)return {headline:"Season ended",detail:"Discovery stays. This adventure predates the new season.",xp:capture.xp};
  if(!capture.takenCells && capture.guildProtected)return {headline:"Guild ground protected",detail:"Your guildmates keep their ground. Discovery stays.",xp:capture.xp};
  if (!capture.takenCells)
    return { headline: "No new ground captured", detail: reason ?? "You already hold it.", xp: capture.xp };
  // The area of the cells actually listed, scaled to the part that changed hands.
  const areaM2 = cells?.length ? (cellsArea(cells) * capture.takenCells) / cells.length : placesArea(capture.takenCells);
  const rival = capture.fromRivals.length === 1 ? capture.fromRivals[0] : null;
  const from = rival && rival.cells === capture.takenCells ? ` taken from ${rival.name}` : " captured";
  const shared = capture.fromRivals.length && !from.includes("taken")
    ? `Includes ground from ${capture.fromRivals.map((r) => r.name).join(", ")}`
    : "Interior revealed";
  return { headline: `${formatArea(areaM2)}${from}`, detail: reason ?? shared, xp: capture.xp, areaM2 };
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
