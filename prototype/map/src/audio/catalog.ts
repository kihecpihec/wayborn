// What plays where (AUDIO, docs/specifications/audio.md). Pure; no react-native. The files and their authors are in
// assets/audio/manifest.json, already at the right loudness, so nothing here holds a volume.
import manifest from "../../assets/audio/manifest.json" with { type: "json" };

export type TrackId = "map-snes" | "camp-hush" | "shop-welcome" | "frontier-upright" | "guild-hometown" | "tent-friends";
/** Quiet loops without an end: the campfire under its music, and onboarding's night and morning. */
export type LoopId = "amb-campfire" | "road-night" | "road-morning";
export type SoundId =
  | "start" | "gps-found" | "pause" | "resume" | "loop-closed" | "finish" | "fog-lifts"
  | "unicorn-goes" | "unicorn-back" | "voice-unicorn"
  | "shutter-up" | "voice-trader-soft" | "try-on" | "buy" | "wear-it" | "not-now"
  | "tent-opens" | "wear-hat" | "wear-outfit" | "wear-pack" | "new-body" | "new-hair" | "new-color" | "new-backdrop" | "pet-joins"
  | "note-unpinned" | "goal-stamped" | "coins-collected" | "level-up"
  | "road-steps"
  | "giant-wakes" | "giant-lifts" | "giant-first" | "giant-passes" | "giant-breaks" | "league-up" | "league-down";

export type Place = "map" | "camp" | "stall" | "frontier" | "guild" | "tent";
export const MUSIC: Record<Place, TrackId> = {
  map: "map-snes", camp: "camp-hush", stall: "shop-welcome", frontier: "frontier-upright", guild: "guild-hometown", tent: "tent-friends",
};

const lengths = new Map(manifest.map(({ file, seconds }) => [file.replace(/\.mp3$/, ""), seconds * 1000]));
/** How long a file plays, in ms. */
export const lengthOf = (id: TrackId | LoopId | SoundId) => lengths.get(id) ?? 0;

/** Night and morning at each stop of the onboarding road: the gate, then its five steps. */
export const ROAD: readonly (readonly [night: number, morning: number])[] = [[1, 0], [0.85, 0.05], [0.6, 0.25], [0.32, 0.55], [0.12, 0.85], [0, 1]];
export const MORNING = ROAD.length - 1;

const within = (path: string, root: string) => path === root || path.startsWith(root + "/");
/**
 * The place a screen belongs to. Null: a sheet, Settings, the inbox or another page that keeps the music of where it was
 * opened from.
 */
export function placeOf(path: string): Place | null {
  if (path === "/" || within(path, "/goals")) return "map";
  if (within(path, "/activity") || within(path, "/adventure")) return "camp";
  if (path === "/profile/shop" || path === "/profile/wallet") return "stall";
  if (within(path, "/frontier")) return "frontier";
  if (within(path, "/guild")) return "guild";
  if (path === "/profile" || ["/profile/customize", "/profile/collection", "/profile/pet", "/profile/pet-name"].includes(path)) return "tent";
  return null;
}

/** Where a sound belongs. When the player goes to another place it fades out. */
export const HOME: Partial<Record<SoundId, Place>> = {
  "giant-wakes": "frontier", "giant-lifts": "frontier", "giant-first": "frontier", "giant-passes": "frontier", "giant-breaks": "frontier",
  "shutter-up": "stall", "voice-trader-soft": "stall", "try-on": "stall",
  "tent-opens": "tent", "wear-hat": "tent", "wear-outfit": "tent", "wear-pack": "tent", "new-body": "tent", "new-hair": "tent", "new-color": "tent", "new-backdrop": "tent", "pet-joins": "tent",
};

const GIANT = ["giant-wakes", "giant-lifts", "giant-first", "giant-passes", "giant-breaks"] as const satisfies readonly SoundId[];
const TENT = ["tent-opens", "wear-hat", "wear-outfit", "wear-pack", "new-body", "new-hair", "new-color", "new-backdrop", "pet-joins"] as const satisfies readonly SoundId[];
export const WALK = ["start", "gps-found", "pause", "resume", "loop-closed", "finish"] as const satisfies readonly SoundId[];

/** The sounds a screen may need at once, so they are loaded before they are wanted. */
export function kitOf(path: string): readonly SoundId[] {
  if (path === "/") return WALK;
  if (path === "/goals") return ["note-unpinned", "goal-stamped", "coins-collected", "level-up"];
  if (path === "/profile/customize") return [...TENT, "wear-it", "buy"];
  if (path === "/profile/shop" || within(path, "/item")) return ["shutter-up", "voice-trader-soft", "try-on", "buy", "wear-it", "not-now"];
  if (path === "/frontier") return [...GIANT, "league-up", "league-down"];
  if (within(path, "/onboarding")) return ["road-steps"];
  return [];
}

export const isVoice = (id: SoundId) => id.startsWith("voice-");
export const isTent = (id: SoundId) => (TENT as readonly SoundId[]).includes(id);
/** It belongs to a picture that moves, so it is skipped when it isn't ready at once. */
export const isGiant = (id: SoundId) => (GIANT as readonly SoundId[]).includes(id);
/** While one of these sounds outside Frontier, the music dips. */
export const isBig = (id: SoundId) => id === "level-up" || id === "league-up" || id === "league-down";

const REWARDS: readonly (readonly SoundId[])[] = [["unicorn-goes", "unicorn-back"], ["goal-stamped", "coins-collected"], ["fog-lifts"], ["level-up"], ["giant-breaks", "league-up", "league-down"]];
/** One sound at a time: the higher one plays. Voices, the tent's choices, everything else, the giant, then the rewards. */
export function rankOf(id: SoundId): number {
  const reward = REWARDS.findIndex((ids) => ids.includes(id));
  if (reward >= 0) return 4 + reward;
  return isVoice(id) ? 0 : isTent(id) ? 1 : isGiant(id) ? 3 : 2;
}
export const isReward = (id: SoundId) => rankOf(id) >= 4;
