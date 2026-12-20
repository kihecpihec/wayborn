// What the M2 Profile shows (plan step 8, PROGRESS-04..06). Confirmed values come only from the
// server-confirmed progress cached for this account; adventures waiting to sync are a separate,
// labelled estimate and never change a confirmed value. Pure; no react-native.
import type { ExpeditionResult } from "../contracts/expedition.ts";
import type { SyncEntry, SyncProgress } from "../storage/syncStorage.ts";
import {
  ESTIMATED_XP_PER_PLACE,
  formatArea,
  formatDistance,
  formatPlaces,
  formatXp,
  levelBounds,
  placesArea,
} from "../progressDisplay";

export type ProfileInput = {
  /** Account walk store status: "unavailable" where there is no durable storage (browser). */
  status: "loading" | "unavailable" | "failed" | "ready";
  progress: SyncProgress;
  results: Record<string, ExpeditionResult>;
  entries: readonly SyncEntry[];
  confirmed: ReadonlySet<string>;
  /** Cells of finished adventures that are not settled yet. */
  waitingCells: ReadonlySet<string>;
  discoveryIncomplete: boolean;
  sync: {
    availability: "unknown" | "available" | "unavailable";
    /** Whether a sync pass finished this run without pausing (its progress download succeeded). */
    downloaded: boolean;
  };
  online: boolean;
};

export type ProfilePending = {
  adventures: number;
  /** Estimated XP of the places they would add, or null when it can't be estimated. */
  estimatedXp: number | null;
  label: string;
};

export type ProfileModel =
  | { kind: "unavailable"; title: string; body: string }
  | { kind: "failed"; title: string; body: string }
  | { kind: "loading"; title: string; body: string; offline: boolean }
  | {
      kind: "ready";
      level: number;
      levelStartXp: number;
      levelEndXp: number;
      confirmedXp: number;
      /** "7,480 / 7,800 XP" */
      xpLabel: string;
      /** "320 XP to level 13" */
      remainingLabel: string;
      /** Lifetime discovered area, "2.1 ha". */
      area: string;
      /** "10 places" */
      places: string;
      /** "10" */
      placeCount: string;
      adventures: number;
      /** Confirmed distance of every confirmed adventure, "4.21 km". */
      distance: string;
      pending: ProfilePending | null;
      accessibilityLabel: string;
    };

const grouped = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const adventuresWord = (n: number) => `${grouped(n)} ${n === 1 ? "adventure" : "adventures"}`;
const WAITING = new Set(["pending", "uploading", "held"]);

/**
 * Whether this device holds the account's confirmed progress: a downloaded progress page, a
 * confirmed result, or a finished progress download this run. Until then a level or total
 * would be a guess (zero), never a confirmed value (PROGRESS-06). Shared by Profile and the
 * Map's player chip.
 */
export function confirmedProgressKnown(input: Pick<ProfileInput, "status" | "progress" | "results" | "sync">) {
  if (input.status !== "ready" || input.sync.availability === "unavailable") return false;
  return input.progress.cursor > 0 || Object.keys(input.results).length > 0 || input.sync.downloaded;
}

export function profileModel(input: ProfileInput): ProfileModel {
  if (input.status === "unavailable" || input.sync.availability === "unavailable")
    return {
      kind: "unavailable",
      title: "Progress isn't available here",
      body: "This build doesn't keep or sync adventures, so your confirmed level and discoveries can't be shown. Open Wayborn on your phone to see them.",
    };
  if (input.status === "failed")
    return {
      kind: "failed",
      title: "Your progress couldn't be read",
      body: "Wayborn couldn't open what's saved on this device. Nothing was deleted. Try again.",
    };
  const results = Object.values(input.results);
  if (!confirmedProgressKnown(input))
    return input.online || input.status === "loading"
      ? { kind: "loading", offline: false, title: "Loading your progress…", body: "Getting your confirmed level and discoveries from Wayborn." }
      : {
          kind: "loading",
          offline: true,
          title: "Waiting for a connection",
          body: "Your confirmed level and discoveries load from Wayborn when you're online.",
        };

  const { xp, level, discoveredCells } = input.progress;
  const bounds = levelBounds(level);
  const waiting = input.entries.filter((e) => WAITING.has(e.state.state)).length;
  let pending: ProfilePending | null = null;
  if (waiting > 0) {
    const places = input.discoveryIncomplete
      ? null
      : [...input.waitingCells].filter((cell) => !input.confirmed.has(cell)).length;
    const estimatedXp = places === null ? null : places * ESTIMATED_XP_PER_PLACE;
    pending = {
      adventures: waiting,
      estimatedXp,
      label: `${adventuresWord(waiting)} waiting to sync${estimatedXp ? ` · ≈ +${grouped(estimatedXp)} XP` : ""}`,
    };
  }
  const distanceM = results.reduce((sum, r) => sum + (Number.isFinite(r.distanceM) ? r.distanceM : 0), 0);
  const xpLabel = `${grouped(xp)} / ${grouped(bounds.end)} XP`;
  return {
    kind: "ready",
    level,
    levelStartXp: bounds.start,
    levelEndXp: bounds.end,
    confirmedXp: xp,
    xpLabel,
    remainingLabel: `${grouped(Math.max(0, bounds.end - xp))} XP to level ${level + 1}`,
    // design/journeys 53: an empty total reads "0", not "0 m²".
    area: discoveredCells > 0 ? formatArea(placesArea(discoveredCells)) : "0",
    places: formatPlaces(discoveredCells),
    placeCount: grouped(discoveredCells),
    adventures: results.length,
    distance: formatDistance(distanceM),
    pending,
    accessibilityLabel: `Level ${level}, ${formatXp(xp)} of ${formatXp(bounds.end)} confirmed${
      pending?.estimatedXp ? `, about ${grouped(pending.estimatedXp)} XP waiting to sync` : ""
    }`,
  };
}
