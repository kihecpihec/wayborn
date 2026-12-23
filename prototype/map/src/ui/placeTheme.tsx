// The colours of the place a screen belongs to (design/places). Shared components keep their layout and take the
// place's ground, rules and quiet text from here; without a provider they keep the navy defaults.
import { createContext, useContext, type ReactNode } from "react";
import { color, journeys } from "./tokens";

export type PlaceTheme = {
  background: string;
  separator: string;
  textSecondary: string;
  /** Secondary buttons, notices and progress tracks. */
  surface: string;
  /** Feature icons. */
  icon: string;
};

const navy: PlaceTheme = {
  background: color.background,
  separator: color.separator,
  textSecondary: color.textSecondary,
  surface: journeys.surface,
  icon: color.info,
};

export const placeThemes = {
  navy,
  /** Mastery, at the end of a trail (design/places goals 22). */
  crossroads: { background: "#2a1a1e", separator: "#5c3b35", textSecondary: "#e2cfc4", surface: "#5c3b35", icon: "#e2cfc4" },
  /** Compass Trials (design/places goals 23). */
  cave: { background: "#0e1024", separator: "#2f3563", textSecondary: "#c9d4e8", surface: "#2f3563", icon: "#7fe3dc" },
} as const satisfies Record<string, PlaceTheme>;
export type PlaceName = keyof typeof placeThemes;

const Context = createContext<PlaceTheme | null>(null);

export function PlaceThemeProvider({ place, children }: { place: PlaceName; children: ReactNode }) {
  return <Context.Provider value={placeThemes[place]}>{children}</Context.Provider>;
}

/** The current place's colours, or null on the ordinary navy screens. */
export const usePlaceTheme = () => useContext(Context);
