// The wardrobe (design/places/wardrobe): the three groups of Customize, where a thing the player doesn't have comes from, the
// order things stand in, what hangs on the rack and what the paper note says. Prices, ownership and progress are the server's;
// this only puts them into words. Pure; no react-native.
import { isOnePiece, wears } from "../avatar/appearance.ts";
import { FOUNDERS_CROWN, PIECES, type Wearing } from "../avatar/character.ts";
import {
  BACKDROP_UNLOCKS, LEVEL_ITEMS, PATH_NAMES, levelXp, signaturePath, type BackdropId, type Path,
} from "../progression/rules.ts";
import { achievementLine, grouped, shortfall } from "./model.ts";
import { coins, priceNow, type Trouble } from "./stall.ts";
import type { Achievement, CatalogItem, CosmeticSlot, EconomyState } from "./types";

export type Tab = "body" | "hair" | "face" | CosmeticSlot | "backdrop" | "pet" | "flag";
export type Group = "you" | "clothes" | "camp";
export const GROUPS: Record<Group, { label: string; tabs: readonly { id: Tab; label: string }[] }> = {
  you: { label: "You", tabs: [{ id: "body", label: "Body" }, { id: "hair", label: "Hair" }, { id: "face", label: "Face" }] },
  clothes: {
    label: "Clothes",
    tabs: [{ id: "head", label: "Head" }, { id: "outfit", label: "Shirt" }, { id: "pants", label: "Pants" }, { id: "shoes", label: "Shoes" }, { id: "pack", label: "Pack" }],
  },
  camp: { label: "Camp", tabs: [{ id: "backdrop", label: "Backdrop" }, { id: "pet", label: "Pet" }, { id: "flag", label: "Flag" }] },
};
export const groupOf = (tab: Tab): Group => (Object.keys(GROUPS) as Group[]).find((group) => GROUPS[group].tabs.some(({ id }) => id === tab))!;
export const isSlot = (tab: Tab): tab is CosmeticSlot => groupOf(tab) === "clothes";

/** The top alone, where the outfit is named after all of it. */
const SHIRT_NAMES: Record<string, string> = { climber: "Climbing top", breeze_set: "Breeze shirt", spark_runner: "Spark shirt" };
export const pieceName = (item: Pick<CatalogItem, "id" | "slot" | "name">) => (item.slot === "outfit" && SHIRT_NAMES[item.id]) || item.name;

export type Way =
  | { kind: "owned" }
  /** `sells`: what is bought for this price. A piece of an outfit comes with the outfit. */
  | { kind: "shop"; price: number; sells: CatalogItem }
  | { kind: "goal"; achievement: Achievement }
  | { kind: "level"; level: number }
  | { kind: "path"; path: Path; days: number }
  /** A piece of a running season: nothing says what it is or where it is from. */
  | { kind: "secret"; hint: string }
  /** Earned in a way this app can't measure: only the server's own words. */
  | { kind: "told"; words: string };

export type Progress = { xp: number; level: number; days: Record<Path, number> };
export type Known = {
  catalog: readonly CatalogItem[];
  owned: ReadonlySet<string>;
  achievements: readonly Achievement[];
  /** null: the server has no levels and paths, or hasn't said. */
  progress: Progress | null;
};

const SEASON = /^s([1-9]\d*)_(.+)$/;
const HINTS: Record<string, string> = {
  cap: "Soft felt, and a small gold pin.",
  laurel: "Golden leaves, tied in a ring.",
  pennant: "A little cloth on a thin pole.",
};
const isSeason = (item: CatalogItem) => item.source === "season" || SEASON.test(item.id);
const bringsWith = (outfit: string) => Object.values(PIECES.own[outfit] ?? {}) as string[];

/** What isn't the player's yet and which way leads to it. */
export function wayOf(item: CatalogItem, known: Known): Way {
  const { catalog, owned, achievements, progress } = known;
  if (owned.has(item.id)) return { kind: "owned" };
  if (isSeason(item)) return { kind: "secret", hint: HINTS[SEASON.exec(item.id)?.[2] ?? ""] ?? "Nobody has told what this is." };
  if (item.price !== null) return { kind: "shop", price: item.price, sells: item };
  if (item.source === "set") {
    // It comes with every outfit it was made for; the cheapest one is the shortest way.
    const ways = catalog.filter((outfit) => outfit.slot === "outfit" && !owned.has(outfit.id) && bringsWith(outfit.id).includes(item.id)).map((outfit) => wayOf(outfit, known));
    const sold = ways.filter((way) => way.kind === "shop").sort((a, b) => a.price - b.price)[0];
    const way = sold ?? ways.find((other) => other.kind !== "secret" && other.kind !== "told");
    if (way) return way;
  }
  const achievement = achievements.find((entry) => entry.unlockItem === item.id && entry.unlockedAt === null);
  if (achievement) return { kind: "goal", achievement };
  const level = LEVEL_ITEMS.find((entry) => entry.id === item.id)?.level;
  if (progress && level) return { kind: "level", level };
  const path = signaturePath(item.id);
  if (progress && path) return { kind: "path", path, days: 20 };
  return { kind: "told", words: item.unlockHint ?? item.description };
}

export function backdropWay(id: BackdropId, owned: boolean): Way {
  const unlock = BACKDROP_UNLOCKS[id];
  return owned || unlock.kind === "starter" ? { kind: "owned" } : unlock;
}

/** How far along the player is, from 0 to 1, or null when there is nothing to measure. */
export function wayDone(way: Way, progress: Progress | null): number | null {
  const part = (now: number, max: number) => (max > 0 ? Math.max(0, Math.min(1, now / max)) : 0);
  if (way.kind === "goal") return part(way.achievement.progress, way.achievement.target);
  if (way.kind === "level") return part(progress?.xp ?? 0, levelXp(way.level));
  return way.kind === "path" ? part(progress?.days[way.path] ?? 0, way.days) : null;
}

export type Thing = { item: CatalogItem; way: Way };
/**
 * Everything of one kind: the player's own things as the server sorts them, then what isn't theirs yet: what the Shop sells by
 * price, what is earned with the nearest first, and the secrets of the newest season at the end. The Founder's Crown is only
 * ever there for its owners.
 */
export function shelves(slot: CosmeticSlot, known: Known): { mine: Thing[]; others: Thing[] } {
  const all = known.catalog.filter((item) => item.slot === slot && (known.owned.has(item.id) || (item.source !== "founder" && item.id !== FOUNDERS_CROWN)));
  const season = Math.max(0, ...known.catalog.map((item) => Number(SEASON.exec(item.id)?.[1] ?? 0)));
  const things = all.map((item) => ({ item, way: wayOf(item, known) }))
    .filter(({ item, way }) => way.kind !== "secret" || Number(SEASON.exec(item.id)?.[1] ?? season) === season);
  const rank = ({ way }: Thing) => (way.kind === "shop" ? 0 : way.kind === "secret" ? 2 : 1);
  const nearest = ({ way }: Thing) => wayDone(way, known.progress) ?? -1;
  return {
    mine: things.filter(({ way }) => way.kind === "owned"),
    others: things.filter(({ way }) => way.kind !== "owned").sort((a, b) => rank(a) - rank(b)
      || (a.way.kind === "shop" && b.way.kind === "shop" ? a.way.price - b.way.price : nearest(b) - nearest(a))),
  };
}

export const RACK = 6;
/** The rack in the tent: the player's own shirts and pants without what they are wearing, the newest first, up to six. */
export function hung(look: Wearing, catalog: readonly CatalogItem[], owned: ReadonlySet<string>, inventory: EconomyState["inventory"]): string[] {
  const since = new Map(inventory.map((entry) => [entry.itemId, entry.acquiredAt]));
  return catalog
    .filter((item) => (item.slot === "outfit" || item.slot === "pants") && owned.has(item.id) && !wears(look, { slot: item.slot, itemId: item.id }))
    // Bought a moment ago, before the server's list came again: the newest of all.
    .map((item, i) => ({ id: item.id, slot: item.slot, i, at: since.get(item.id) ?? Infinity }))
    .sort((a, b) => (a.at === b.at ? 0 : b.at > a.at ? 1 : -1) || Number(a.slot === "pants") - Number(b.slot === "pants") || a.i - b.i)
    .slice(0, RACK).map(({ id }) => id);
}

/** What else the player gets with it: the other pieces of its outfit that aren't theirs yet. */
function partners(item: CatalogItem, bringer: CatalogItem | undefined, known: Known): string[] {
  if (!bringer) return [];
  const own = known.catalog.filter((other) => other.source === "set" && bringsWith(bringer.id).includes(other.id));
  return [bringer, ...own].filter((other) => other.id !== item.id && !known.owned.has(other.id)).map((other) => pieceName(other).toLowerCase());
}
export const and = (words: readonly string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);
/** "48 of 50", "64 of 100 km" */
export const doneOf = (a: Achievement) =>
  a.metric === "distance_m" ? achievementLine({ ...a, unlockedAt: null }).replace(" / ", " of ") : `${grouped(Math.min(a.progress, a.target))} of ${grouped(a.target)}`;
export const untilDone = (achievement: Achievement) => achievement.description.replace(/\.$/, "");

export type NoteView = {
  title: string;
  line: string | null;
  /** 0 to 1, for a bar under the title. */
  done: number | null;
  /** Bad news is read aloud at once. */
  alert: boolean;
  /** Buying is offered here, and the Shop with it already on. Never when the coins don't reach. */
  buy: { price: number; sells: string; enabled: boolean } | null;
  /** The symbol that opens where it is earned. */
  opens: { symbol: "cup" | "signpost" | Path; label: string } | null;
};

/** The paper note of the thing being tried on: what it costs or takes, how far the player is and what they can do about it. */
export function noteOf(item: CatalogItem | null, way: Way, known: Known, now: { balance: number; online: boolean; trouble: Trouble | null }): NoteView | null {
  const note = { line: null, done: wayDone(way, known.progress), alert: false, buy: null, opens: null } as const;
  if (way.kind === "owned") return null;
  if (way.kind === "secret") return { ...note, title: way.hint };
  if (way.kind === "told") return { ...note, title: way.words.replace(/\.$/, "") };
  if (way.kind === "goal") {
    const { achievement } = way;
    const bringer = known.catalog.find((other) => other.id === achievement.unlockItem);
    const also = [...(item ? partners(item, bringer, known).map((name) => `the ${name}`) : []), ...(achievement.coins > 0 ? [coins(achievement.coins)] : [])];
    return { ...note, title: untilDone(achievement), line: `${doneOf(achievement)}.${also.length ? ` Also brings ${and(also)}.` : ""}`, opens: { symbol: "cup", label: "See achievement" } };
  }
  if (way.kind === "level") {
    const { xp, level } = known.progress ?? { xp: 0, level: 1 };
    return { ...note, title: `Reach level ${way.level}`, line: `You’re level ${level}. ${grouped(Math.max(0, levelXp(way.level) - xp))} XP to go.`, opens: { symbol: "signpost", label: "See level rewards" } };
  }
  if (way.kind === "path") {
    const name = PATH_NAMES[way.path];
    return { ...note, title: `Collect ${way.days} ${name} days`, line: `${Math.min(way.days, known.progress?.days[way.path] ?? 0)} of ${way.days} days.`, opens: { symbol: way.path, label: `See ${name}` } };
  }
  const { balance, online, trouble } = now;
  const price = priceNow(way.sells, trouble);
  const with_ = item ? partners(item, way.sells, known) : [];
  const set = with_.length ? ` Comes with the ${and(with_)}.` : "";
  const changed = trouble?.kind === "price" ? "The price changed. Nothing was charged. " : "";
  const missing = shortfall(price, balance);
  if (missing) return { ...note, title: `${grouped(missing)} more ${missing === 1 ? "coin" : "coins"} needed`, line: `${changed}You have ${grouped(balance)} of ${grouped(price)}.${set}`, done: balance / price, alert: !!changed };
  const buy = { price, sells: way.sells.id, enabled: online };
  if (!online) return { ...note, title: coins(price), line: "Connect to the internet to buy.", buy };
  if (trouble?.kind === "unanswered") return { ...note, title: "Couldn’t reach Wayborn", line: "Try again. You won’t be charged twice.", alert: true, buy };
  if (trouble && !changed) return { ...note, title: "Not for sale right now", line: "Nothing was charged.", alert: true, buy: null };
  return { ...note, title: coins(price), line: `${changed}You’ll have ${grouped(balance - price)} left.${set}`, alert: !!changed, buy };
}

/** What it is called while it hides something else. */
const COVERS: Record<string, string> = { meadow_dress: "dress", starlight_gown: "gown", overalls: "overalls", galaxy_coat: "coat" };
/** What a long outfit does to the pants or shoes under it, over the rows of that kind. */
export function coveredNote(outfit: string, tab: Tab): readonly [what: string, then: string] | null {
  const name = COVERS[outfit];
  if (!name) return null;
  if (tab === "pants" && isOnePiece(outfit)) return [`The ${name} ${name === "overalls" ? "are" : "is"} worn without pants.`, "Pick pants to put your shirt back on."];
  return (tab === "pants" && PIECES.coversPants.includes(outfit)) || (tab === "shoes" && PIECES.coversShoes.includes(outfit))
    ? [`The ${name} covers your ${tab}.`, "You’ll see them with another shirt."] : null;
}
