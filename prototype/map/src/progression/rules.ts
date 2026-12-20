// The published progression-v1 schedules (D30, docs/m10-marks-of-mastery.md). Display only: the server grants every
// reward; these tables only say what is ahead. Pure; no react-native.

export const PATHS = ["loopkeeper", "pathfinder", "wayfarer"] as const;
export type Path = (typeof PATHS)[number];
export type BackdropId = "sunward" | "beacon" | "frost" | "bloom" | "harvest" | "hollow";
export const BACKDROPS: readonly BackdropId[] = ["sunward", "beacon", "frost", "bloom", "harvest", "hollow"];

/** Total confirmed XP needed to reach a level. */
export const levelXp = (level: number) => 50 * level * (level - 1);

/** Coins paid for reaching a level. Levels 5 and 10 pay through their achievements instead. */
export const levelCoins = (level: number) =>
  level < 2 ? 0 : level === 5 ? 15 : level === 10 ? 50 : level <= 24 ? 5 : level <= 49 ? 8 : 10;

export type SlotName = "Head" | "Outfit" | "Pack";
export type LevelItem = { level: number; id: string; name: string; slot: SlotName };
export const LEVEL_ITEMS: readonly LevelItem[] = [
  { level: 5, id: "field_satchel", name: "Field satchel", slot: "Pack" },
  { level: 10, id: "ranger_coat", name: "Ranger coat", slot: "Outfit" },
  { level: 15, id: "ridgeline_hat", name: "Ridgeline hat", slot: "Head" },
  { level: 20, id: "ridgeline_jacket", name: "Ridgeline jacket", slot: "Outfit" },
  { level: 25, id: "ridgeline_pack", name: "Ridgeline pack", slot: "Pack" },
  { level: 30, id: "surveyor_visor", name: "Surveyor visor", slot: "Head" },
  { level: 40, id: "surveyor_vest", name: "Surveyor vest", slot: "Outfit" },
  { level: 50, id: "surveyor_frame_pack", name: "Surveyor frame pack", slot: "Pack" },
  { level: 60, id: "nightfall_hood", name: "Nightfall hood", slot: "Head" },
  { level: 75, id: "nightfall_cloak", name: "Nightfall cloak", slot: "Outfit" },
  { level: 90, id: "nightfall_pack", name: "Nightfall pack", slot: "Pack" },
  { level: 100, id: "atlas_mantle", name: "Atlas mantle", slot: "Outfit" },
];

export const SIGNATURES: Record<Path, { item: string; name: string; slot: SlotName; palette: string; paletteName: string; entranceName: string }> = {
  loopkeeper: { item: "meridian_mantle", name: "Meridian mantle", slot: "Outfit", palette: "solstice", paletteName: "Solstice", entranceName: "Compass entrance" },
  pathfinder: { item: "northlight_pack", name: "Northlight pack", slot: "Pack", palette: "aurora", paletteName: "Aurora", entranceName: "Star entrance" },
  wayfarer: { item: "windrunner_hood", name: "Windrunner hood", slot: "Head", palette: "jetstream", paletteName: "Jetstream", entranceName: "Ribbon entrance" },
};
export const signaturePath = (item: string): Path | null => PATHS.find((path) => SIGNATURES[path].item === item) ?? null;

export const PATH_NAMES: Record<Path, string> = { loopkeeper: "Loopkeeper", pathfinder: "Pathfinder", wayfarer: "Wayfarer" };

export const BACKDROP_NAMES: Record<BackdropId, string> = {
  sunward: "Sunward Vale", beacon: "Beacon Bay", frost: "Frostveil",
  bloom: "Petal Crossing", harvest: "Honeywind Hill", hollow: "Prism Hollow",
};
export type Unlock = { kind: "starter" } | { kind: "level"; level: number } | { kind: "path"; path: Path; days: number };
export const BACKDROP_UNLOCKS: Record<BackdropId, Unlock> = {
  sunward: { kind: "starter" },
  beacon: { kind: "level", level: 10 },
  frost: { kind: "level", level: 50 },
  bloom: { kind: "path", path: "pathfinder", days: 20 },
  harvest: { kind: "path", path: "wayfarer", days: 20 },
  hollow: { kind: "path", path: "loopkeeper", days: 20 },
};
export const unlockLabel = (id: BackdropId) => {
  const unlock = BACKDROP_UNLOCKS[id];
  return unlock.kind === "starter" ? "Included" : unlock.kind === "level"
    ? `Reach level ${unlock.level}` : `${unlock.days} ${PATH_NAMES[unlock.path]} days`;
};

export type StepKind = "emblem" | "title" | "item" | "palette" | "entrance" | "veteran" | "frame";
export const LADDER: readonly { days: number; kind: StepKind }[] = [
  { days: 1, kind: "emblem" }, { days: 5, kind: "title" }, { days: 20, kind: "item" }, { days: 50, kind: "palette" },
  { days: 100, kind: "entrance" }, { days: 200, kind: "veteran" }, { days: 365, kind: "frame" },
];
export const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
export function stepName(path: Path, days: number): string {
  const signature = SIGNATURES[path];
  if (days === 1) return `${PATH_NAMES[path]} emblem`;
  if (days === 5) return `${PATH_NAMES[path]} title`;
  if (days === 20) return signature.name;
  if (days === 50) return `${signature.paletteName} palette`;
  if (days === 100) return signature.entranceName;
  if (days === 200) return `Veteran ${PATH_NAMES[path]}`;
  const tier = Math.round(days / 365);
  return `${PATH_NAMES[path]} frame ${ROMAN[tier] ?? tier}`;
}

export const PATH_RULES: Record<Path, { today: string; short: string; unit: string; target: number; action: string; rule: string }> = {
  loopkeeper: { today: "Close one confirmed loop", short: "Close a loop", unit: "loop", target: 1, action: "Close a valid loop", rule: "Close a valid loop. Already held or protected ground counts." },
  pathfinder: { today: "Reach 20 places", short: "Explore 20 places", unit: "places", target: 20, action: "Explore 20 places", rule: "Earn 20 credits. One new place or five revisits on the same day earn one credit." },
  wayfarer: { today: "Cover 3 km of walking effort", short: "Cover 3 km", unit: "m", target: 3000, action: "Walk 3 km or equivalent", rule: "Walk 3 km, run 4 km or cycle 10 km. Mixed activities add up proportionally." },
};
export const TRIAL_DISTANCE: Record<"walk" | "run" | "cycle", number> = { walk: 3000, run: 4000, cycle: 10000 };
