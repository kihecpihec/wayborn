// Wire shapes of the M5 economy RPCs (docs/m5-economy.md). The server owns every value here; the app
// only displays them and sends ids. Pure; no react-native.
import type { Character } from "../avatar/character";

export type CosmeticSlot = "head" | "outfit" | "pants" | "shoes" | "pack";
/** Pants, shoes and a face are missing from a server older than change 0064: normalizeAvatar fills them in. */
export type Appearance = { head: string; outfit: string; pack: string; pants?: string; shoes?: string };
/** The saved look as the server sends it: worn items, the personal character and when it was saved. */
export type SavedAppearance = Appearance & Omit<Character, "face"> & Partial<Pick<Character, "face">> & { updatedAt: number };

export type CatalogItem = {
  id: string;
  slot: CosmeticSlot;
  name: string;
  description: string;
  price: number | null;
  source: "starter" | "shop" | "achievement" | "founder" | "season" | "level" | "mastery" | "set";
  unlockHint: string | null;
  sortOrder: number;
};

export type EconomyState = {
  version: string;
  serverNow: number;
  wallet: { balance: number };
  appearance: SavedAppearance;
  /** The color of the player's captured ground, null until they choose one. Missing from an older server. */
  flag?: string | null;
  catalog: CatalogItem[];
  inventory: { itemId: string; source: string; acquiredAt: number }[];
};

export type PurchaseResult =
  | { status: "ok"; itemId: string; price: number; balance: number; replayed: boolean }
  | { status: "insufficient_funds"; price: number; balance: number; shortfall: number }
  | { status: "price_changed"; price: number; balance: number }
  | { status: "already_owned" | "not_for_sale" | "unknown_item" | "invalid_request" | "key_conflict" };

export type EquipResult =
  | { status: "ok"; appearance: SavedAppearance }
  | { status: "not_owned" | "wrong_slot" | "unknown_item"; itemId: string }
  | { status: "invalid_character"; field?: string };

export type GoalStatus = "in_progress" | "complete" | "claimed";
export type Goal = {
  id: string;
  title: string;
  subtitle: string;
  metric: "distance_m" | "new_cells" | "captures" | "active_days" | "effort_distance" | "effort_places"
    // The goals that take turns (change 0070).
    | "longest_effort" | "outings" | "places_passed" | "best_places" | "loops" | "looped_places";
  target: number;
  modes: string[] | null;
  xp: number;
  coins: number;
  icon: string;
  progress: number;
  status: GoalStatus;
  claimedAt: number | null;
};
export type GoalWindow = {
  cadence: "daily" | "weekly";
  start: number;
  end: number;
  claimUntil: number;
  current: boolean;
  goals: Goal[];
};
export type GoalsView = { version: string; serverNow: number; graceMs: number; windows: GoalWindow[] };

export type ClaimResult =
  | {
      status: "ok";
      goalId: string;
      windowStart: number;
      xp: number;
      coins: number;
      totals: { xp: number; level: number; balance: number };
      replayed: boolean;
    }
  | { status: "not_complete"; progress: number; target: number }
  | { status: "window_closed" | "unknown_goal" | "invalid_window" };

export type HistoryStatus = "claimed" | "complete" | "lapsed" | "late" | "in_progress" | "missed";
export type HistoryEntry = {
  goalId: string;
  cadence: "daily" | "weekly";
  windowStart: number;
  windowEnd: number;
  title: string;
  status: HistoryStatus;
  xp: number;
  coins: number;
  progress: number;
  target: number;
  claimedAt: number | null;
  /** What it counted and its picture: yesterday's goals may not be today's. Missing from a server older than change 0070. */
  metric?: Goal["metric"];
  icon?: string;
};

export type Achievement = {
  id: string;
  title: string;
  description: string;
  metric: string;
  target: number;
  progress: number;
  coins: number;
  unlockItem: string | null;
  icon: string;
  unlockedAt: number | null;
};
export type AchievementsView = { version: string; newlyUnlocked: string[]; achievements: Achievement[] };

export type Records = {
  adventures: number;
  distanceM: number;
  discoveredCells: number;
  territoryCells: number;
  longestM: number;
  byMode: Record<"walk" | "run" | "cycle", { adventures: number; distanceM: number }>;
};

export type WalletEntry = {
  id: number;
  delta: number;
  reason: "goal_reward" | "achievement_reward" | "purchase" | "competition_reward" | "competition_beta_reward" | "level_reward";
  key: string;
  ref: string | null;
  balanceAfter: number;
  createdAt: number;
};
export type WalletPage = { entries: WalletEntry[]; next: number | null };
