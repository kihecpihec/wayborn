// Wire shapes of the pet functions (202612290001_pets.sql, 202612310001_pet_trips.sql). The server owns every value. Pure.
import type { Grant } from "../progression/types.ts";

/** What a trip brought home. */
export type TripReceipt = {
  id: string;
  rules: string;
  pet: string;
  sentAt: number;
  at: number;
  /** Every place that became the player's. */
  cells: string[];
  /** Every place it was sent for. */
  asked: string[];
  fromRivals: { name: string; cells: number }[];
  /** Who has the others now. A name only on ground the player has revealed. */
  faster: { by: "you" | "guild" | "player" | "pet"; name: string | null; cells: number }[];
  /** It found nothing, and today's trip was given back. */
  returned: boolean;
};
export type TripState = {
  rules: string;
  lastsMs: number;
  /** How far the pet that is with the player reaches. */
  reachM: number;
  maxAccuracyM: number;
  maxAgeMs: number;
  /** Trips a UTC day, and how many of them remain. */
  limit: number;
  left: number;
  /** Next 00:00 UTC. */
  resetsAt: number;
  /** The trip that is under way, on the server's clock. */
  away: { id: string; pet: string; sentAt: number; dueAt: number; reachM: number; cells: string[] } | null;
  /** The last trip's result until the player has seen it. */
  back: TripReceipt | null;
};
export type Growth = {
  metres: number;
  reachM: number;
  /** Where this metre of reach began, and where the next one comes. Null when fully grown. */
  fromMetres: number;
  nextMetres: number | null;
  maxReachM: number;
  seenReachM: number;
};
export type PetEntry = {
  id: string; revision: number; name: string; art: string; unlockLevel: number; owned: boolean;
  /** Given to beta players instead of earned at `unlockLevel`. Missing from an older server. */
  gift?: boolean;
  /** What the player called it. Null until they do; missing from a server that has no names yet. */
  givenName?: string | null;
  /** Null for a locked pet and until trips are switched on. */
  growth?: Growth | null;
};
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
  /** Null until trips are switched on. */
  trip?: TripState | null;
};
export type PetSaveResult =
  | { status: "ok" | "conflict" | "not_owned"; equipped: string | null; revision: number }
  | { status: "inactive" | "invalid_request" };

export type TripAnswer =
  /** `away`: another phone sent it first. */
  | { status: "ok" | "away" | "limit" | "nothing"; trip: TripState }
  | { status: "weak_fix" | "stale_fix" | "not_equipped" | "no_username" | "inactive" }
  /** Refused before anything could happen: nothing was used. */
  | { status: "failed" }
  /** No answer. The trip may have started, so only the same key may ask again. */
  | { status: "lost" };

export type PetRenameResult = { status: "ok"; name: string } | { status: "invalid" | "not_allowed" | "not_owned" | "inactive" };
