// The colours of the place a screen belongs to (design/places). Shared components keep their layout and take the
// place's ground, rules and quiet text from here; without a provider they keep the navy defaults.
import { createContext, useContext, type ReactNode } from "react";
import { color, journeys, places } from "./tokens";

export type PlaceTheme = {
  background: string;
  separator: string;
  textSecondary: string;
  /** Notices, header controls and progress tracks. */
  surface: string;
  /** Secondary buttons and the chosen part of a switch. */
  button: string;
  /** Behind a player's face; null keeps the usual portrait. */
  well: string | null;
  /** The empty part of a progress track; null keeps the usual one. */
  track: string | null;
  /** Feature icons. */
  icon: string;
  /** Fields without a rule, 48 pt tall and in the place's own quiet text (design/places guild 15, 26 and 27). */
  plainFields?: boolean;
  /** Icons that start a row; without it they take the quiet text's colour. */
  rowIcon?: string;
  /** Labels over fields in full white (design/places onboarding). */
  strongLabels?: boolean;
  /** A sheet that opens over the place; without it sheets stay navy. */
  sheet?: { background: string; handle: string; scrim: string };
};

const navy: PlaceTheme = {
  background: color.background,
  separator: color.separator,
  textSecondary: color.textSecondary,
  surface: journeys.surface,
  button: journeys.surface,
  well: null,
  track: null,
  icon: color.info,
};

/** The onboarding's road: the same greens, lighter at every stop (design/places onboarding). */
const road = { separator: "#3a5e50", textSecondary: "#c3d6ce", button: places.road.chosen, track: null, icon: "#ffe6a0", rowIcon: "#ffe6a0", strongLabels: true } as const;

export const placeThemes = {
  navy,
  /** The controls of Goals: the wood of the notice board, also over the signpost and the trail. */
  boardHeader: { background: places.wood, separator: places.woodButton, textSecondary: "#e9c9a4", surface: places.wood, button: "#6b4534", well: null, track: null, icon: "#e9c9a4" },
  /** The controls over the Trials cave: its own dark ground. */
  caveHeader: { background: places.caveTop, separator: "#2f3563", textSecondary: "#c9d4e8", surface: places.caveTop, button: "#2f3563", well: null, track: null, icon: "#7fe3dc" },
  /** Mastery, at the end of a trail (design/places goals 22). */
  crossroads: { background: "#2a1a1e", separator: "#5c3b35", textSecondary: "#e2cfc4", surface: "#5c3b35", button: "#5c3b35", well: null, track: null, icon: "#e2cfc4" },
  /** Compass Trials (design/places goals 23). */
  cave: { background: "#0e1024", separator: "#2f3563", textSecondary: "#c9d4e8", surface: "#2f3563", button: "#2f3563", well: null, track: null, icon: "#7fe3dc" },
  /** Activity by the fire (design/places activity). */
  campfire: { background: places.night, separator: "#40344e", textSecondary: "#c9bcd6", surface: "#2e2438", button: "#5a4a6a", well: "#40344e", track: "#40344e", icon: "#ffc98a" },
  /** The player's camp and everything behind it (design/places profile), and a visit to another (activity 23 to 26). */
  camp: { background: places.dusk, separator: "#5a3a4a", textSecondary: "#e3c4c0", surface: "#472d3e", button: "#6a4258", well: "#5a3a4a", track: "#5a3a4a", icon: "#ffd9b0", rowIcon: "#ffd9b0" },
  /** A switch over a camp scene: the ground's own colour (design/places profile 10, 13 to 22). */
  campHeader: { background: places.dusk, separator: "#5a3a4a", textSecondary: "#e3c4c0", surface: places.dusk, button: "#6a4258", well: "#5a3a4a", track: "#5a3a4a", icon: "#ffd9b0" },
  /** The unicorn's meadow (design/places profile 23, 26, 27). */
  meadow: { background: places.meadow, separator: "#2d5a4c", textSecondary: "#cfe8d8", surface: "#1f4a40", button: "#2d5a4c", well: "#2d5a4c", track: "#2d5a4c", icon: "#ffd9b0", rowIcon: "#ffd9b0" },
  /** The guild hall, the street outside and the workshop (design/places guild). */
  hall: {
    background: places.hall, separator: "#54303f", textSecondary: "#ddc2cc", surface: "#432a38", button: "#6b4055", well: "#5a3d4c", track: "#54303f",
    icon: "#ffd9b0", rowIcon: "#ffd9b0", plainFields: true, sheet: { background: "#38202d", handle: "#8f6c7c", scrim: "#120a10b8" },
  },
  /** The mountain: standings, leagues and seasons (design/places frontier). */
  summit: {
    background: places.summit, separator: "#46548a", textSecondary: "#c6d3ee", surface: "#2e3963", button: "#4a5c92", well: "#4a5c92", track: "#4a5c92",
    icon: "#c6deff", rowIcon: "#c6deff", plainFields: true, sheet: { background: "#2a3358", handle: "#7c8cbd", scrim: "#0d122699" },
  },
  /** The trader's stall and his coin box (design/places shop). */
  market: { background: places.market, separator: "#2e5d62", textSecondary: "#c6e0de", surface: "#1f4a50", button: "#3a6e72", well: "#2e5d62", track: "#2e5d62", icon: "#ffd9a0", rowIcon: "#ffd9a0" },
  /** The switch and the coins over the stall. */
  marketHeader: { background: places.market, separator: "#2e5d62", textSecondary: "#c6e0de", surface: places.market, button: "#3a6e72", well: "#2e5d62", track: "#2e5d62", icon: "#ffd9a0" },
  /** The gate at night: signing in. */
  gate: { ...road, background: places.road.pages[0], surface: "#2a3836", button: "#2c3d3a", well: "#2a3836" },
  /** The name board, the fence and the trail map. */
  road: { ...road, background: places.road.pages[1], surface: "#2a3d3a", well: "#2a3d3a" },
  trail: { ...road, background: places.road.pages[3], surface: "#28463d", well: "#28463d" },
  /** Your town, and the list of municipalities. */
  town: { ...road, background: places.road.pages[4], surface: "#2c5044", well: "#2c5044", plainFields: true },
  /** The first morning of a season (design/places frontier 41, 42). */
  morning: { background: places.road.pages[5], separator: "#3a5e50", textSecondary: "#cde8d8", surface: places.road.pages[5], button: "#2d5a4c", well: null, track: null, icon: "#ffe6a0" },
  /** Under the stone giant, whose ground is another one in every place (design/places frontier/giant). */
  giant: { background: places.summit, separator: "#ffffff21", textSecondary: "#c6d3ee", surface: "#ffffff21", button: "#ffffff21", well: null, track: null, icon: "#c6deff" },
  giantHeader: { background: places.summit, separator: "#ffffff21", textSecondary: "#c6d3ee", surface: "#0a0c1e80", button: "#ffffff21", well: null, track: null, icon: "#c6deff" },
  /** The round button over the tower of all leagues (design/places frontier/giant 6). */
  tower: { background: places.tower, separator: "#46548a", textSecondary: "#c6d3ee", surface: "#0f1838cc", button: "#4a5c92", well: "#4a5c92", track: "#4a5c92", icon: "#c6deff" },
  /** The switch and the filter over the mountain. */
  summitHeader: { background: places.summit, separator: "#46548a", textSecondary: "#c6d3ee", surface: "#1a2036e6", button: "#4a5c92", well: "#4a5c92", track: "#4a5c92", icon: "#c6deff" },
} as const satisfies Record<string, PlaceTheme>;
export type PlaceName = keyof typeof placeThemes;

const Context = createContext<PlaceTheme | null>(null);

export function PlaceThemeProvider({ place, children }: { place: PlaceName; children: ReactNode }) {
  return <Context.Provider value={placeThemes[place]}>{children}</Context.Provider>;
}

/** The current place's colours, or null on the ordinary navy screens. */
export const usePlaceTheme = () => useContext(Context);
