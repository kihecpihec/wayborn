// How the unicorn reads on screen. A preview only: the server decides which places change owner. Pure; no react-native.
import type { TerritoryCell } from "../contracts/expedition.ts";
import { countLabel } from "../progression/model.ts";
import { fixRefusal, touchedCells } from "./rules.ts";
import type { Growth, PetView, TripAnswer, TripReceipt, TripState } from "./types.ts";

/** What an HTTP response means for the trip. Only an answer that rules out a commit is "failed". */
export function tripAnswer(status: number, body: unknown): TripAnswer {
  const value = body as { status?: unknown } | null;
  if (status === 200 && typeof value?.status === "string") return value as TripAnswer;
  return status >= 400 && status < 500 ? { status: "failed" } : { status: "lost" };
}

export type PetFix = {
  latitude: number;
  longitude: number;
  accuracyM: number | null;
  /** When the reading was made on this phone's clock, never later than when it arrived. */
  at: number;
};
/** A GPS time ahead of the phone's clock is a clock difference: the reading counts from its arrival. */
export const petFix = (reading: { latitude: number; longitude: number; accuracy: number | null; timestamp: number }, now: number): PetFix =>
  ({ latitude: reading.latitude, longitude: reading.longitude, accuracyM: reading.accuracy, at: Math.min(reading.timestamp, now) });
export const usableFix = (fix: PetFix | null, now: number): fix is PetFix => !!fix && fixRefusal(fix.accuracyM, now - fix.at) === null;

/** The same position is kept for a few seconds, so the places in the question don't flicker while it is read. */
const STEADY_MS = 4_000;
const STEADY_M = 4;
export function steadyFix(shown: PetFix | null, next: PetFix, now: number): PetFix {
  if (!usableFix(shown, now)) return next;
  if (!usableFix(next, now)) return shown;
  const north = (next.latitude - shown.latitude) * 111_195;
  const east = (next.longitude - shown.longitude) * 111_195 * Math.cos((next.latitude * Math.PI) / 180);
  return now - shown.at < STEADY_MS && Math.hypot(north, east) < STEADY_M ? shown : next;
}

export type CapturePreview = {
  /** Every place the circle touches. */
  touched: string[];
  /** The places a trip would be for. */
  targets: string[];
  open: number;
  rivals: { name: string; cells: number }[];
  /** Some target is still under fog, so nothing is known about its owner. */
  hidden: boolean;
  /** Nothing to take, and every touched place is the player's own. */
  allMine: boolean;
};
export function previewCapture(
  fix: Pick<PetFix, "latitude" | "longitude">,
  territory: readonly TerritoryCell[],
  guildNames: ReadonlySet<string>,
  revealed: ReadonlySet<string>,
  reachM: number,
): CapturePreview {
  const touched = touchedCells(fix.latitude, fix.longitude, reachM);
  const held = new Map(territory.map(([cell, name, mine]) => [cell, { name, mine }]));
  const rivals = new Map<string, number>();
  const targets: string[] = [];
  let open = 0;
  let hidden = false;
  let mine = 0;
  for (const cell of touched) {
    const owner = held.get(cell);
    if (owner?.mine) {
      mine += 1;
      continue;
    }
    if (owner && guildNames.has(owner.name)) continue;
    targets.push(cell);
    // Territory reaches the phone only inside the revealed map, so "open" can be said of revealed ground alone.
    if (!owner && !revealed.has(cell)) hidden = true;
    else if (owner) rivals.set(owner.name, (rivals.get(owner.name) ?? 0) + 1);
    else open += 1;
  }
  return {
    touched, targets, open, hidden, allMine: mine === touched.length,
    rivals: [...rivals].map(([name, cells]) => ({ name, cells })).sort((a, b) => b.cells - a.cells || a.name.localeCompare(b.name)),
  };
}

const listed = (parts: string[]) => (parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : (parts[0] ?? ""));
/** "3 open places", "2 open places and 1 of Luka’s", "1 place of Luka’s"; "3 places" while any of them is under fog. */
export function previewLine({ targets, open, rivals, hidden }: CapturePreview): string {
  if (hidden) {
    const known = listed(rivals.map((r) => `${r.cells} of ${r.name}’s`));
    return `${countLabel(targets.length, "place")}${known ? `, ${known}` : ""}`;
  }
  if (!open && rivals.length === 1) return `${countLabel(rivals[0].cells, "place")} of ${rivals[0].name}’s`;
  return listed([...(open ? [countLabel(open, "open place")] : []), ...rivals.map((r) => `${r.cells} of ${r.name}’s`)]);
}

/** Today's trips on the server's clock: after 00:00 UTC the full number is back without asking. */
export const tripsLeft = (trip: Pick<TripState, "left" | "limit" | "resetsAt">, serverNow: number) =>
  serverNow >= trip.resetsAt ? trip.limit : trip.left;
export const leftLabel = (left: number) => `${countLabel(left, "trip")} left today`;

type Times = { sentAt: number; dueAt: number };
/** The share of the trip's time that has passed. The trail, the button's ring and the sheet's bar all show this. */
export const tripShare = ({ sentAt, dueAt }: Times, serverNow: number) => Math.max(0, Math.min(1, (serverNow - sentAt) / (dueAt - sentAt)));
/** Whole minutes still to go, never less than one before it is back, and never more than the trip takes: the phone's idea
    of the server's clock can be a little behind. */
export const minutesLeft = ({ sentAt, dueAt }: Times, serverNow: number) => Math.max(1, Math.ceil((dueAt - Math.max(serverNow, sentAt)) / 60_000));
/** How much of each quarter of the ring is filled. */
export const quarters = (share: number) => [0, 1, 2, 3].map((i) => Math.max(0, Math.min(1, share * 4 - i)));

/** What the result says under its title: whose the places are now. */
export function resultLine({ cells, faster }: Pick<TripReceipt, "cells" | "faster">): string {
  const missed = faster.reduce((sum, entry) => sum + entry.cells, 0);
  if (!missed) return cells.length === 1 ? "It’s yours until someone takes it." : "They’re yours until someone takes them.";
  const them = cells.length ? (missed === 1 ? "the other one" : `the other ${missed}`) : missed === 1 ? "it" : "them";
  if (faster.length > 1) return `Others were faster at ${them}.`;
  const [{ by, name }] = faster;
  if (by === "you") return `You walked around ${them} yourself.`;
  if (by === "guild") return `Your guild holds ${them} now.`;
  return `${name ?? "Someone"} ${by === "pet" ? "got to" : "walked around"} ${them} first.`;
}

/** The growth of the pet that is with the player, when its reach is wider than the player has been shown. */
export function grownPet(view: Pick<PetView, "pets" | "equipped"> | null): Growth | null {
  const growth = view?.pets.find((entry) => entry.id === view.equipped)?.growth;
  return growth && growth.reachM > growth.seenReachM ? growth : null;
}
/** Kilometres walked together count when they are complete; those still to go are rounded up. */
export const kmTogether = ({ metres }: Pick<Growth, "metres">) => `${Math.floor(metres / 1000)} km`;
export const kmToGrow = ({ metres, nextMetres }: Pick<Growth, "metres" | "nextMetres">) =>
  nextMetres === null ? null : `${Math.max(1, Math.ceil((nextMetres - metres) / 1000))} km`;

export type SheetState = "back" | "checking" | "sent" | "away" | "returning" | "failed" | "offline" | "limit" | "finding" | "held" | "ready";
/** The one thing the unicorn's sheet says. A send whose answer is missing is settled before anything new is offered. */
export function sheetState(given: {
  back: boolean; pending: boolean; away: boolean; due: boolean; sent: boolean; failed: boolean; online: boolean; left: number; fix: boolean; targets: number;
}): SheetState {
  if (given.back) return "back";
  if (given.pending) return "checking";
  if (given.away && !given.due) return given.sent ? "sent" : "away";
  if (!given.online) return "offline";
  if (given.away) return "returning";
  if (given.failed) return "failed";
  if (given.left < 1) return "limit";
  if (!given.fix) return "finding";
  return given.targets ? "ready" : "held";
}
