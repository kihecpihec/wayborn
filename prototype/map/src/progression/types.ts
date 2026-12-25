// Wire shapes of the M10.1 RPCs (202612230001_progression_mastery.sql). The server owns every value. Pure.
import type { CatalogItem, SavedAppearance } from "../economy/types";
import type { BackdropId, Path } from "./rules";

export type Grant = {
  seq: number;
  key: string;
  kind: "coins" | "achievement" | "item" | "patch" | "backdrop" | "emblem" | "title" | "palette" | "entrance" | "veteran" | "frame" | "crest" | "pet";
  ref: string;
  coins: number;
  /** history, sync, adventure:<id> or goal:<goal>:<window>. */
  origin: string;
  grantedAt: number;
  /** When and how the paying adventure was recorded; only for adventure origins. */
  finishedAt?: number;
  mode?: Mode;
};
export type Mode = "walk" | "run" | "cycle";
export type StyleChoice = { palette?: string; entrance?: boolean; entranceAt?: number };
export type ProgressionAppearance = SavedAppearance & {
  backdrop: BackdropId;
  styles: Record<string, StyleChoice>;
  title: string | null;
  frame: string | null;
  headAt: number | null;
  outfitAt: number | null;
  packAt: number | null;
};
export type TodayAdventure = { mode: Mode; finishedAt: number; distanceM: number; places: number; loop: boolean; trialMet: boolean };
/** The confirmed adventure behind the earned Triple compass crest. */
export type Crest = {
  mode: Mode; finishedAt: number; distanceM: number; newPlaces: number; revisits: number; takenCells: number; guildProtected: number;
};
export type ProgressionView = {
  status: "ok";
  version: string;
  serverNow: number;
  xp: number;
  level: number;
  items: CatalogItem[];
  inventory: { itemId: string; source: string; acquiredAt: number }[];
  appearance: ProgressionAppearance;
  days: Record<Path, number>;
  today: { day: number; places: number; effortM: number; loop: boolean; paths: Path[]; adventures: TodayAdventure[] };
  honors: string[];
  /** The emblems and the crest on the shelf, for apps that know no other things. Missing from an older server. */
  shelf?: string[];
  /** What stands on the shelf now, one entry per spot, and everything that may stand there. Missing from an older server. */
  shelfSpots?: (string | null)[];
  shelfEarned?: string[];
  pin: { objective: string; pinnedAt: number } | null;
  receipts: Grant[];
  history: Grant[];
  /** Every equipment and patch grant, with how it arrived. */
  unlocks: Grant[];
  crest: Crest | null;
  unknownLoops: boolean;
};
export type AdventureRewards = { status: "ok"; day: number; grants: Grant[]; paths: Path[]; trialMet: boolean };
export type AppearancePatch = Partial<{
  head: string; outfit: string; pants: string; shoes: string; pack: string;
  base: string; skin: string; hair: string; hairColour: string; eyes: string; facialHair: string; detail: string; face: string;
  backdrop: BackdropId;
  styles: Record<string, { palette?: string | null; entrance?: boolean }>;
  title: string | null;
  frame: string | null;
}>;
export type ShelfResult = { status: "ok"; spots: (string | null)[] } | { status: "not_owned" | "invalid" | "inactive" };
export type SaveResult =
  | { status: "ok"; appearance: ProgressionAppearance }
  | { status: "not_owned" | "wrong_slot" | "unknown_item" | "invalid_request" | "invalid_character"; itemId?: string; field?: string };
