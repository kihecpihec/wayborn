// How progression reads on screen. Display only: grants, days and ownership are the server's. Pure; no react-native.
import { PALETTES } from "../avatar/character.ts";
import type { EconomyState } from "../economy/types.ts";
import {
  BACKDROP_NAMES, LADDER, LEVEL_ITEMS, PATHS, PATH_NAMES, PATH_RULES, SIGNATURES, levelXp, stepName,
  type BackdropId, type Path, type StepKind,
} from "./rules.ts";
import type { Grant, ProgressionAppearance, ProgressionView } from "./types.ts";

type Inactive = { status: "inactive" };

/**
 * The economy state with progression's pieces folded in. A server without M10.1, or one that is not activated,
 * leaves the released economy state exactly as it was.
 */
export function mergeProgression(state: EconomyState, progression: ProgressionView | Inactive | null): EconomyState {
  if (progression?.status !== "ok") return state;
  const known = new Set(state.catalog.map((item) => item.id));
  const owned = new Set(state.inventory.map((entry) => entry.itemId));
  return {
    ...state,
    appearance: progression.appearance,
    catalog: [...state.catalog, ...progression.items.filter((item) => !known.has(item.id))],
    inventory: [...state.inventory, ...progression.inventory.filter((entry) => !owned.has(entry.itemId))],
  };
}

export type SavedStyles = ProgressionAppearance["styles"];

/** The alternate colours chosen for signature items, as the composer takes them. */
export function palettesOf(styles: SavedStyles | undefined): Record<string, string> {
  return Object.fromEntries(
    Object.entries(styles ?? {}).flatMap(([item, style]) => (style.palette && PALETTES[item] === style.palette ? [[item, style.palette]] : [])),
  );
}

type Worn = { head: string; outfit: string; pack: string };
const SIGNATURE_ITEMS = PATHS.map((path) => SIGNATURES[path].item);
/** Art key of a worn item's animation, or null when the item has none. */
export const effectVariant = (item: string, palettes: Record<string, string> = {}) =>
  SIGNATURE_ITEMS.includes(item) ? (palettes[item] ?? item) : item === "atlas_mantle" ? item : null;

/** Idle loops: every worn signature item. The Atlas mantle only has an entrance. */
export const idleEffects = (look: Worn & { palettes?: Record<string, string> }): string[] =>
  [look.outfit, look.head, look.pack].filter((id) => SIGNATURE_ITEMS.includes(id)).map((id) => look.palettes?.[id] ?? id);

/**
 * The one entrance a showcase plays. A preview names its item; otherwise the most recently equipped or enabled
 * eligible item, with outfit, head, pack breaking a tie. Entrances never stack.
 */
export function entranceLead(
  look: Worn & { palettes?: Record<string, string> },
  saved: Partial<Pick<ProgressionAppearance, "styles" | "headAt" | "outfitAt" | "packAt">> = {},
  preview?: string | null,
): string | null {
  if (preview) return effectVariant(preview, look.palettes);
  let lead: { variant: string; at: number } | null = null;
  for (const slot of ["outfit", "head", "pack"] as const) {
    const item = look[slot];
    const style = saved.styles?.[item];
    if (item !== "atlas_mantle" && !style?.entrance) continue;
    const variant = effectVariant(item, look.palettes);
    if (!variant) continue;
    const at = Math.max(saved[`${slot}At`] ?? 0, style?.entranceAt ?? 0);
    if (!lead || at > lead.at) lead = { variant, at };
  }
  return lead?.variant ?? null;
}

export type Receipt = {
  /** Acknowledge up to here once shown. */
  through: number;
  keys: string[];
  coins: number;
  /** The part of the coins paid by the level 5 and 10 achievements, not by level rewards. */
  achievementCoins: number;
  levels: number[];
  items: string[];
  backdrops: BackdropId[];
  honors: Grant[];
  patches: number[];
  past: boolean;
  /** Level coins only: shown as a line, never as a full receipt. */
  compact: boolean;
};

const levelOf = (grant: Grant) => Number(/^(?:level:(\d+):coins|achievement:level_(\d+))$/.exec(grant.key)?.slice(1).find(Boolean) ?? 0);

/** Everything granted and not yet seen, as one receipt. Nothing new (a replay or a repeat sync) gives no receipt. */
export function buildReceipt(grants: readonly Grant[]): Receipt | null {
  if (!grants.length) return null;
  const of = (kind: Grant["kind"]) => grants.filter((g) => g.kind === kind);
  // Level equipment in level order, then signature pieces: the first and last names then describe the range.
  const rank = (id: string) => LEVEL_ITEMS.find((item) => item.id === id)?.level ?? Number.MAX_SAFE_INTEGER;
  const items = [...new Set(of("item").map((g) => g.ref))].sort((a, b) => rank(a) - rank(b));
  const backdrops = [...new Set(of("backdrop").map((g) => g.ref))] as BackdropId[];
  const patches = of("patch").map((g) => Number(g.ref)).sort((a, b) => a - b);
  const honors = grants.filter((g) => !["coins", "achievement", "item", "backdrop", "patch"].includes(g.kind));
  return {
    through: Math.max(...grants.map((g) => g.seq)),
    keys: grants.map((g) => g.key),
    coins: grants.reduce((sum, g) => sum + g.coins, 0),
    achievementCoins: grants.reduce((sum, g) => sum + (g.key.startsWith("achievement:") ? g.coins : 0), 0),
    levels: [...new Set(grants.map(levelOf).filter(Boolean))].sort((a, b) => a - b),
    items,
    backdrops,
    honors,
    patches,
    past: grants.every((g) => g.origin === "history"),
    compact: !items.length && !backdrops.length && !honors.length && !patches.length,
  };
}

/** [6, 7, 8, 9, 11] reads "6–9 and 11". */
export function numberRanges(numbers: readonly number[]): string {
  const runs: number[][] = [];
  for (const n of [...numbers].sort((a, b) => a - b)) {
    const run = runs.at(-1);
    if (run && n === run[1] + 1) run[1] = n;
    else runs.push([n, n]);
  }
  const text = runs.map(([a, b]) => (a === b ? String(a) : `${a}–${b}`));
  return text.length > 1 ? `${text.slice(0, -1).join(", ")} and ${text.at(-1)}` : (text[0] ?? "");
}

export const countLabel = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "11 new items", "2 backdrops": equipment and backdrops are counted apart. */
export function receiptCounts(receipt: Receipt): string[] {
  return [
    ...(receipt.items.length ? [countLabel(receipt.items.length, "new item")] : []),
    ...(receipt.backdrops.length ? [countLabel(receipt.backdrops.length, "backdrop")] : []),
    ...(receipt.honors.length ? [countLabel(receipt.honors.length, "honor")] : []),
    ...(receipt.patches.length ? [countLabel(receipt.patches.length, "patch", "patches")] : []),
  ];
}

export function receiptTitle(receipt: Receipt): string {
  const { levels } = receipt;
  if (receipt.past && levels.length) return `Your first ${levels[levels.length - 1]} levels`;
  if (receipt.past) return "Your past adventures";
  if (levels.length > 1) return `Level ${levels[0] - 1} to ${levels[levels.length - 1]}`;
  if (levels.length === 1) return "Level up!";
  const day = receipt.honors.map((g) => Number(g.key.split(":")[1])).filter(Boolean);
  if (day.length) return `Day ${Math.max(...day)}`;
  if (receipt.honors.some((g) => g.kind === "crest")) return "Triple compass";
  return "New rewards";
}

/** The plain name of one granted honor. */
export function honorName(key: string): string {
  if (key === "trial:triple_compass") return "Triple compass crest";
  if (key.startsWith("patch:")) return `Expedition ${key.slice(6)} patch`;
  if (key.startsWith("backdrop:")) return BACKDROP_NAMES[key.slice(9) as BackdropId] ?? key;
  const [path, days] = key.split(":") as [Path, string];
  return PATHS.includes(path) ? stepName(path, Number(days)) : key;
}

/** The next new equipment or patch after a level. */
export function nextLevelReward(level: number): { level: number; id: string | null; name: string; slot: string } {
  const item = LEVEL_ITEMS.find((entry) => entry.level > level);
  if (item) return item;
  const patch = Math.max(125, (Math.floor(level / 25) + 1) * 25);
  return { level: patch, id: null, name: `Expedition ${patch}`, slot: "Patch" };
}

export function levelProgress(xp: number, level: number) {
  const start = levelXp(level);
  const end = levelXp(level + 1);
  return { start, end, remaining: Math.max(0, end - xp), next: level + 1 };
}

export type LadderRow = { days: number; kind: StepKind; name: string; state: "earned" | "next" | "locked" };
/** The fixed steps, the first two yearly frames, and always the next one. */
export function ladder(path: Path, days: number): LadderRow[] {
  const frames = Math.floor(days / 365);
  const steps = [
    ...LADDER.slice(0, -1),
    ...Array.from({ length: Math.max(2, frames + 1) }, (_, i) => ({ days: 365 * (i + 1), kind: "frame" as const })),
  ];
  const next = steps.find((step) => step.days > days)?.days;
  return steps.map((step) => ({
    ...step,
    name: stepName(path, step.days),
    state: step.days <= days ? "earned" : step.days === next ? "next" : "locked",
  }));
}
export const nextStep = (path: Path, days: number) => ladder(path, days).find((row) => row.state === "next")!;

export const pathProgress = (path: Path, today: ProgressionView["today"]) => {
  const { target } = PATH_RULES[path];
  const value = path === "loopkeeper" ? (today.loop ? 1 : 0) : path === "pathfinder" ? today.places : today.effortM;
  return { value: Math.min(value, target), target, done: value >= target };
};
export const effortLabel = (metres: number) => `${(Math.floor(metres / 100) / 10).toFixed(1)} km`;
export function todayLabel(path: Path, today: ProgressionView["today"]): string {
  const { value, target, done } = pathProgress(path, today);
  if (done) return "Done for today";
  if (path === "loopkeeper") return "No confirmed loop yet";
  if (path === "pathfinder") return `${value} of ${target} places`;
  return `${effortLabel(value)} of ${effortLabel(target)}`;
}

export type Objective = {
  id: string;
  title: string;
  detail: string;
  value: number;
  max: number;
  done: boolean;
  path: Path | null;
};
export function objective(id: string, view: Pick<ProgressionView, "days" | "honors">): Objective | null {
  if (id === "trial:triple_compass") {
    const done = view.honors.includes(id);
    return { id, title: "Triple compass", detail: done ? "Earned" : "One adventure, three requirements", value: done ? 1 : 0, max: 1, done, path: null };
  }
  const [path, days] = id.split(":") as [Path, string];
  const max = Number(days);
  if (!PATHS.includes(path) || !max) return null;
  const value = Math.min(view.days[path], max);
  return {
    id,
    title: stepName(path, max),
    detail: `${PATH_NAMES[path]} · ${value} of ${max} days`,
    value,
    max,
    done: value >= max,
    path,
  };
}
