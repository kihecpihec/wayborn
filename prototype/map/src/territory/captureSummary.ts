// What the completion sheet and Activity cards say about an adventure's capture (CAPTURE-04,
// ACTIVITY-01/02). Pure. Pending values are estimates; confirmed values come from the server result.
import type { CaptureResult, TerritoryCell } from "../contracts/expedition.ts";
import { formatCells } from "../progressDisplay.ts";

/** Capture XP per newly taken cell before the server confirms (capture-xp-v1 trial, D22). */
export const ESTIMATED_XP_PER_CAPTURED_CELL = 10;

export type CaptureLine = {
  headline: string;
  detail: string;
  /** Capture XP (confirmed, or the estimate while pending). */
  xp: number;
  /** Cells newly taken, when there are any: the "Captured" figure (design/places map 21). */
  cells?: number;
};

/** What a loop that just closed gave the player, and the whole adventure so far (design/places map 36, 38). */
export type CaptureMoment = { title: string; body: string };
export function captureMoment(input: {
  gained: readonly string[]; captured: readonly string[]; territory: readonly TerritoryCell[]; mates?: ReadonlySet<string>; outing: string;
}): CaptureMoment {
  const { territory, mates } = input;
  const taken = estimatedTaken(input.gained, territory, mates).length;
  const total = estimatedTaken(input.captured, territory, mates).length;
  if (!taken) {
    const protectedGround = estimatedTaken(input.gained, territory).length > 0;
    return protectedGround
      ? { title: "Guild ground protected", body: "Your guildmates keep their ground." }
      : { title: "Already yours!", body: "You hold all the ground in this loop." };
  }
  return taken === total
    ? { title: `Captured! ${formatCells(taken)}`, body: `${taken === 1 ? "It counts" : "They count"} when you finish your ${input.outing}.` }
    : { title: `${taken.toLocaleString("en")} more ${taken === 1 ? "cell" : "cells"}!`, body: `You have ${total.toLocaleString("en")} on this ${input.outing}.` };
}

const mineOf = (territory: readonly TerritoryCell[]) =>
  new Set(territory.filter(([, , mine]) => mine).map(([cell]) => cell));

/** Cells of an adventure's loops that would change hands: not what the player holds already, nor what a guildmate does (CLAIM-07). */
export function estimatedTaken(cells: readonly string[], territory: readonly TerritoryCell[], mates?: ReadonlySet<string>): string[] {
  const kept = new Set(territory.filter(([, name, mine]) => mine || mates?.has(name)).map(([cell]) => cell));
  return cells.filter((cell) => !kept.has(cell));
}

/** Said when nothing about a waiting capture needs explaining. */
export const PENDING_CAPTURE = "Capture pending";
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
  mates?: ReadonlySet<string>,
): CaptureLine {
  const reason = refused(capture.rejected);
  if (!capture.cells.length)
    return { headline: "No ground captured", detail: reason ?? "Close a loop to capture.", xp: 0 };
  const taken = estimatedTaken(capture.cells, territory, mates);
  if (!taken.length && estimatedTaken(capture.cells, territory).length)
    return { headline: "Guild ground protected", detail: reason ?? "Your guildmates keep their ground.", xp: 0 };
  if (!taken.length) return { headline: "No new ground captured", detail: reason ?? "You already hold it.", xp: 0 };
  return {
    headline: `${formatCells(taken.length)} captured`,
    detail: reason ?? PENDING_CAPTURE,
    xp: taken.length * ESTIMATED_XP_PER_CAPTURED_CELL,
    cells: taken.length,
  };
}

export function confirmedCaptureLine(capture: CaptureResult): CaptureLine {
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
  const rival = capture.fromRivals.length === 1 ? capture.fromRivals[0] : null;
  const from = rival && rival.cells === capture.takenCells ? ` taken from ${rival.name}` : " captured";
  const shared = capture.fromRivals.length && !from.includes("taken")
    ? `Includes ground from ${capture.fromRivals.map((r) => r.name).join(", ")}`
    : "Interior revealed";
  return { headline: `${formatCells(capture.takenCells)}${from}`, detail: reason ?? shared, xp: capture.xp, cells: capture.takenCells };
}

/** How much of what an adventure captured the player holds now; history itself never changes. */
export function heldNow(cells: readonly string[], territory: readonly TerritoryCell[]): string {
  const mine = mineOf(territory);
  const held = cells.filter((cell) => mine.has(cell));
  return held.length ? `You hold ${held.length === cells.length ? "all of it" : `${formatCells(held.length)} of it`} now` : "You hold none of it now";
}
