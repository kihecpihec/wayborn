// What stands on a player's shelf (design/places profile 29 to 34, change 0056). The server decides what is earned and
// shown; this names it and arranges an unsaved choice. Pure, so Node unit tests can load it.
import { leagueTier } from "../scoreboard/leagueTier.ts";
import { PATHS, PATH_NAMES, type Path } from "./rules.ts";

export const SHELF_SPOTS = 4;
/** One key per spot, null for an empty one. */
export type Shelf = readonly (string | null)[];
export const EMPTY_SHELF: Shelf = Array.from({ length: SHELF_SPOTS }, () => null);

/** The achievements with a trophy of their own (profile 14). */
export const ACHIEVEMENT_NAMES = {
  first_steps: "First steps", regular: "Regular", first_loop: "First loop", ten_km: "Ten kilometres", first_run: "First run", first_ride: "First ride",
  level_5: "Level 5", level_10: "Level 10", veteran: "Veteran", trailblazer: "Trailblazer", cartographer: "Cartographer", hundred_km: "Hundred kilometres",
} as const;
export type AchievementId = keyof typeof ACHIEVEMENT_NAMES;

export type ShelfThing = { name: string; detail: string } & (
  | { kind: "symbol"; symbol: Path | "triple_compass" | "expedition" }
  | { kind: "trophy"; achievement: AchievementId }
  | { kind: "badge"; tier: number });

/** What a key stands for, or null for one this app doesn't know: its spot then looks empty. */
export function shelfThing(key: string | null | undefined): ShelfThing | null {
  const [kind, ref, more] = (key ?? "").split(":");
  if (key === "trial:triple_compass") return { kind: "symbol", symbol: "triple_compass", name: "Triple compass", detail: "Crest" };
  if (kind === "patch" && ref) return { kind: "symbol", symbol: "expedition", name: `Expedition ${ref}`, detail: "Patch" };
  if (kind === "achievement") return Object.hasOwn(ACHIEVEMENT_NAMES, ref)
    ? { kind: "trophy", achievement: ref as AchievementId, name: ACHIEVEMENT_NAMES[ref as AchievementId], detail: "Achievement" } : null;
  if (kind === "league") {
    const tier = leagueTier(Number(more));
    return tier && Number(ref) > 0 ? { kind: "badge", tier: tier.rank, name: tier.name, detail: `League badge, Season ${Number(ref)}` } : null;
  }
  return PATHS.includes(kind as Path) && ref === "1" ? { kind: "symbol", symbol: kind as Path, name: PATH_NAMES[kind as Path], detail: "Emblem" } : null;
}

/** The four spots from a server answer. An older server sends only the honors, in the order they were earned. */
export function shelfOf(answer: { shelfSpots?: unknown; shelf?: unknown } | null | undefined): Shelf {
  const from = Array.isArray(answer?.shelfSpots) ? answer.shelfSpots : Array.isArray(answer?.shelf) ? answer.shelf : [];
  return EMPTY_SHELF.map((_, i) => (typeof from[i] === "string" ? from[i] : null));
}

/**
 * Puts one thing, or nothing, in a spot. Each thing exists once: picking one that already stands somewhere else swaps
 * the two spots.
 */
export function putOnShelf(shelf: Shelf, spot: number, key: string | null): Shelf {
  const from = key === null ? -1 : shelf.indexOf(key);
  return shelf.map((held, i) => (i === spot ? key : i === from ? shelf[spot] : held));
}

export const sameShelf = (a: Shelf, b: Shelf) => a.length === b.length && a.every((key, i) => key === b[i]);

/** The shelf in words, for a screen reader. */
export function shelfWords(shelf: Shelf): string {
  const names = shelf.map((key) => shelfThing(key)).filter((thing) => thing !== null).map(({ kind, name, detail }) => (kind === "badge" ? `${name} ${detail}` : name));
  return names.length ? `On the shelf: ${names.join(", ")}` : "Shelf, empty";
}
