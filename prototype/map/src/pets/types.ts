// Wire shapes of the pet functions (202612290001_pets.sql). The server owns every value. Pure.
import type { Grant } from "../progression/types.ts";

export type CaptureState = {
  rules: string;
  reachM: number;
  maxAccuracyM: number;
  maxAgeMs: number;
  /** Free captures a UTC day, and how many of them remain. */
  limit: number;
  left: number;
  /** Next 00:00 UTC. */
  resetsAt: number;
};
export type PetEntry = { id: string; revision: number; name: string; art: string; unlockLevel: number; owned: boolean };
export type PetView = {
  status: "ok";
  version: string;
  serverNow: number;
  xp: number;
  level: number;
  pets: PetEntry[];
  equipped: string | null;
  revision: number;
  receipts: Grant[];
  /** Null until captures are switched on. */
  capture: CaptureState | null;
};
export type PetSaveResult =
  | { status: "ok" | "conflict" | "not_owned"; equipped: string | null; revision: number }
  | { status: "inactive" | "invalid_request" };

export type CaptureReceipt = {
  id: string;
  rules: string;
  pet: string;
  at: number;
  /** Every place that changed owner. */
  cells: string[];
  fromRivals: { name: string; cells: number }[];
  capture: CaptureState;
};
export type CaptureAnswer =
  | { status: "ok"; receipt: CaptureReceipt; replayed: boolean }
  | { status: "limit" | "nothing"; capture: CaptureState }
  | { status: "weak_fix" | "stale_fix" | "not_equipped" | "no_username" | "inactive" }
  /** Refused before anything could happen: nothing was used. */
  | { status: "failed" }
  /** No answer. The capture may have happened, so only the same key may ask again. */
  | { status: "lost" };
