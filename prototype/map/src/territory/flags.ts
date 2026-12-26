// The player's flag: the color of the ground they hold, for everyone who sees it (change 0071, design/places map 41 to 43).
// Pure; no react-native.
import { flags } from "../ui/tokens.ts";

export const FLAGS = ["green", "turquoise", "gold", "pink", "purple", "white"] as const;
export type FlagId = (typeof FLAGS)[number];
export const FLAG_NAMES: Record<FlagId, string> = {
  green: "Green", turquoise: "Turquoise", gold: "Gold", pink: "Pink", purple: "Purple", white: "White",
};
export type GroundColour = { fill: string; edge: string };

export const knownFlag = (value: unknown): FlagId | null =>
  typeof value === "string" && (FLAGS as readonly string[]).includes(value) ? (value as FlagId) : null;

/** The flag someone chose. Without one, the player's own ground is green, their guild's blue and everyone else's red. */
export function groundColour(flag: unknown, who: "mine" | "guild" | "rival"): GroundColour {
  const chosen = knownFlag(flag);
  return chosen ? flags[chosen] : who === "mine" ? flags.green : who === "guild" ? flags.guild : flags.rival;
}
