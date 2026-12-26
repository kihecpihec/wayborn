// Wayborn design tokens.
//
// `palette`, `space` and the raw numbers mirror design/tokens.json, which is exported
// from the Pencil variables in design/wayborn.pen. Do not edit values here by hand:
// change the Pencil variable, re-export tokens.json, then update this file. The unit
// test src/uiTokens.test.ts fails when the two drift apart.
//
// Components use the semantic roles below (`color`, `radius`, `layout`), never raw hex.
// Several roles are translucent component values read from the page 03 components
// (for example the glass fill #12203aB8). They are not Pencil variables yet; see
// docs/ui-foundation.md for the list reported as a design follow-up.
//
// This module must stay free of react-native imports so Node unit tests can load it.

export const palette = {
  ink: "#16243e",
  muted: "#56698a",
  gold: "#ffcc43",
  goldDeep: "#e08a1e",
  green: "#69d7a0",
  greenDeep: "#3f7a58",
  paper: "#f3f4ee",
  sage: "#e8eee1",
  card: "#fffefb",
  line: "#dce3da",
  fog: "#e2e9ef",
  night: "#12203a",
  abyss: "#0a1224",
  star: "#7fa2d6",
  mist: "#c3d4ea",
  frost: "#eaf2fb",
  rival: "#dd5f47",
  rivalSoft: "#ffb4a6",
  territoryMine: "#69d7a0",
  territoryGuild: "#7fa2d6",
  territoryRival: "#dd5f47",
  territoryContested: "#ffcc43",
  inkScrim: "#16243ed9",
  inkScrimSoft: "#16243e8c",
  territoryMineFill: "#69d7a066",
  territoryGuildFill: "#7fa2d673",
  territoryRivalFill: "#dd5f4766",
  territoryMineEdge: "#2f6b4a",
  territoryGuildEdge: "#2f4f86",
  territoryRivalEdge: "#8f2e1c",
  surfaceDefault: "#f3f4ee",
  surfaceOverlay: "#16243e",
  textPrimary: "#16243e",
  textSecondary: "#56698a",
  textOnDark: "#f3f4ee",
  actionPrimary: "#ffcc43",
  statusSuccess: "#3f7a58",
  statusDanger: "#8f2e1c",
  focusRing: "#16243e",
  fogNear: "#e4edf7",
  fogMid: "#c3d4ea",
  fogDeep: "#9db3d0",
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 40,
} as const;

/** Raw numeric variables from tokens.json that are not spacing. */
export const tokenNumbers = {
  borderHud: 3,
  sheetRadius: 0,
  targetMin: 48,
} as const;

/** The export's own fonts. The app uses the ones in typography.ts, chosen later (design/places/fonts). */
export const fontFamilyTokens = {
  display: "Pixelify Sans",
  body: "Nunito",
} as const;

/**
 * The approved Journeys palette (design/journeys/Wayborn.fig), read from the fills and
 * strokes used across its 221 frames. Semantic roles below take their values from it.
 */
export const journeys = {
  background: "#101d34",
  surface: "#1d304d",
  rule: "#324764",
  raised: "#3b5272",
  deep: "#0a1427",
  text: "#f9faff",
  textSecondary: "#b8c9dd",
  gold: "#ffce51",
  onAccent: "#141821",
  mint: "#88edc0",
  danger: "#ff9c98",
  info: "#9bc9ff",
  portraitWell: "#51472b", // map chip portrait (05)
  portraitWellPlayer: "#3c3b64", // other players' round portraits (design/journeys 33, 34, 35)
  silver: "#c6deff", // second place: plinth edge, medal and points (design/journeys S01)
  bronze: "#ffa579", // third place (design/journeys S01)
  mapControl: "#101d34f0", // round map buttons, 94% (05)
  mapPill: "#101d34f2", // season countdown pill, 95% (05)
  scrim: "#0a1427c4", // behind a confirmation, deep at 77% (70, M09)
  dangerFill: "#a63949", // destructive confirm button (M09)
  actionSheet: "#182944", // action sheets (U07, U08)
  actionSheetScrim: "#0a14279e", // behind an action sheet, deep at 62% (U07, U08)
  dragHandle: "#67697e", // an action sheet's handle (U07, U08)
  switchOff: "#51546b", // an off switch's track (62 "Guild news")
} as const;

/**
 * The approved Places (design/places): ink on paper and wood, and the ground colour of each place. A paper's `fill` and
 * `shade` continue its drawn edges (assets/places, tools/buildPlaceArt.py).
 */
export const places = {
  ink: "#33191f",
  gold: "#ffcc43",
  paper: {
    ready: { fill: "#fff4cf", shade: "#ecd79c" },
    distance: { fill: "#fbe9c6", shade: "#e3c896" },
    places: { fill: "#dbe8f7", shade: "#b5cbe6" },
    loop: { fill: "#d9ecdf", shade: "#b4d0bf" },
    days: { fill: "#fbdcc6", shade: "#e6b99c" },
    pinned: { fill: "#e6def5", shade: "#c4b6de" },
    closed: { fill: "#cfc7c4", shade: "#aca29f" },
    plain: { fill: "#f3ead9", shade: "#d9cbb2" },
  },
  /** The pin that holds each paper. */
  pin: { ready: "#ffce51", distance: "#c98a2e", places: "#4d8fd6", loop: "#4aa56c", days: "#e2574c", pinned: "#ffce51", closed: "#8d92a8", plain: "#8d92a8" },
  /** Progress on paper: at least 3:1 on its own fill. */
  bar: { ready: "#b0691f", distance: "#a8621c", places: "#2f6bb0", loop: "#2f7f52", days: "#b2512a", pinned: "#7a56b8", closed: "#5e5350", plain: "#b0691f" },
  paperShadow: "#28121678",
  track: "#33191f2e",
  rule: "#33191f40",
  /** Collecting: the button while the server answers. */
  asking: "#e2ca88",
  /** The notice board's battens over Today and This week, and the carved frame of the week's view (design/places/goals/week). */
  rail: { fill: "#54303a", light: "#7a4a42", dark: "#3a2020", grain: "#4a2932", time: "#e9c9a4" },
  frame: { edge: "#17131f", light: "#dba066", middle: "#b87a48", dark: "#a86c40", inner: "#7a4a30", shade: "#8a5636", sky: "#3f8fc0", veil: "#00000047" },
  /** The caption under the view: running, gold when the week is finished, and torn over the dark back of the frame. */
  caption: {
    running: { fill: "#fbe6d2", light: "#fff4e8", shade: "#dcb79c" },
    ready: { fill: "#fff0c0", light: "#fff9e4", shade: "#e3bf62" },
    torn: { fill: "#f3ead9", light: "#fffaf0", shade: "#54303a" },
  },
  sign: "#e9c58f",
  signTrack: "#33191f38",
  signBar: { loopkeeper: "#2f7f52", pathfinder: "#2f6bb0", wayfarer: "#8a4a12" },
  grass: "#234636",
  hills: "#4f8a55",
  skyTop: "#24638f",
  wood: "#3a2018",
  woodTop: "#452b1b",
  woodButton: "#5c3b35",
  trailTop: "#26336a",
  caveTop: "#0e1024",
  nightTop: "#0b0d1f",
  night: "#1a1422",
  dusk: "#33202e",
  meadow: "#17352f",
  /** The guild hall (design/places guild), and above its scenes on a phone with a taller status bar. */
  hall: "#2a1722",
  hallTop: "#170e12",
  streetTop: "#4a2f5a",
  streetNightTop: "#141a36",
  tableTop: "#221314",
  workshopTop: "#352328",
  /** The mountain (design/places frontier), and above its scenes on a phone with a taller status bar. */
  summit: "#202745",
  summitTop: { sunset: "#1c2440", night: "#0e1630", dawn: "#24386b", dusk: "#141b36", storm: "#2a3350" },
  /**
   * The stone giant of Frontier (design/places frontier/giant), one for your municipality, your country and each league: the
   * screen under him, the plate behind your own row and the lines, quiet numbers, quiet words, the round buttons, the info
   * sheet, and the sky above his picture on a phone with a taller status bar.
   */
  giant: {
    maribor: { ground: "#10282a", line: "#1f4546", dim: "#8fb5ae", words: "#c4dcd6", bar: "#091e22cc", sheet: "#17363a", sky: "#0c2530" },
    slovenia: { ground: "#1d1c3c", line: "#35346a", dim: "#a9a8d8", words: "#cccbec", bar: "#1a183acc", sheet: "#2b2a58", sky: "#1a1a42" },
    bronze: { ground: "#1f1c28", line: "#403844", dim: "#c9a98f", words: "#dccabb", bar: "#0a0c1e99", sheet: "#2f2a3a", sky: "#1d2030" },
    silver: { ground: "#131d40", line: "#26356a", dim: "#93a6d4", words: "#c6d2ec", bar: "#0f1838cc", sheet: "#1c2a58", sky: "#111a40" },
    gold: { ground: "#2a1626", line: "#4a2a3c", dim: "#d3a79c", words: "#e8cfc8", bar: "#2e1428cc", sheet: "#3b1f36", sky: "#2a1430" },
    platinum: { ground: "#0d2230", line: "#1c4452", dim: "#8cc4be", words: "#c4e4de", bar: "#0a0c1e99", sheet: "#143344", sky: "#0b1c33" },
    diamond: { ground: "#17133a", line: "#34306a", dim: "#a8a2e0", words: "#d0ccf2", bar: "#0a0c1e99", sheet: "#25205a", sky: "#120f3a" },
    master: { ground: "#101a38", line: "#28376a", dim: "#a9b4e0", words: "#ccd5f0", bar: "#0a0c1e99", sheet: "#1b2a56", sky: "#0c1430" },
    legend: { ground: "#220f22", line: "#4c2440", dim: "#dda08e", words: "#efcdc0", bar: "#0a0c1e99", sheet: "#381b36", sky: "#160c24" },
  },
  /** Names cut into the gold, the silver and the bronze he holds the first three on, and the light on their lower edge. */
  metalInk: { gold: "#3b1a08", silver: "#1b2333", bronze: "#33150a", light: "#ffffff73" },
  /** All leagues in one tower: the ground under it, and the stones that switch the place (chosen, others). */
  tower: "#456394",
  stoneInk: { chosen: "#17131f", other: "#dce6f2" },
  /** A line under your name, the round's news in a list, and a place that goes down. */
  own: "#bff7dd",
  sinking: "#ffa590",
  /** What stands on the mountain: a snowy ledge, the ground of a row still loading, and the empty part of your progress. */
  ledge: "#eef4ff",
  climbTrack: "#5fbf94",
  /** Your place while it is hidden for now or in review, and a place going down. */
  ice: "#c6deff",
  /** The market stall (design/places shop), and above its scenes on a phone with a taller status bar. */
  market: "#123238",
  marketTop: "#154f5c",
  tillTop: "#39211a",
  /** A price tag: its paper, the one you are trying on, its edge, and the hook above it. */
  priceTag: { paper: "#fff0c2", chosen: "#ffce51", edge: "#17131f", hook: "#e8eefb" },
  /** The Map (design/places map): its navy boxes, the speech bubble, a counter, and the evening behind a question. */
  map: { boxTop: "#3b5272", boxEdge: "#14233b", goldEdge: "#d98a2b", bubble: "#fffaf0", bubbleEdge: "#dcd3e6", words: "#5c3f55", counter: "#c23b3b", pausedTime: "#b2512a", barOff: "#4a6082", veil: "#1d2350a6", creditOnDark: "#b8c9dd", credit: "#2a3b57", creditPlate: "#e4edfbb8", creditPlateOnDark: "#1d2350a6" },
  /**
   * The stepped boxes of Customize, Profile and Collection (design/places/wardrobe): the face, the lit line and the lower edge.
   * Everything that opens or does something else has a colour of its own; white words on it have a contrast of 4.5 or more.
   */
  boxes: {
    plum: { face: "#472d3e", top: "#6a4258", edge: "#2b1a27" },
    lit: { face: "#6a4258", top: "#8a5a76", edge: "#472d3e" },
    shop: { face: "#1f7a80", top: "#5bb8b5", edge: "#12545c" },
    buy: { face: "#3f8040", top: "#86c073", edge: "#28592c" },
    customize: { face: "#c8443a", top: "#f08a72", edge: "#8f2c2a" },
    stats: { face: "#2f74ad", top: "#7db6e0", edge: "#1d4f7c" },
    collection: { face: "#7a4fb0", top: "#b594de", edge: "#523080" },
    /** Around all of them: the plum ones stand on ground as dark as the usual ink. */
    outline: "#17131f",
  },
  /** The rows of Customize: what is still a secret, the tag of what is earned and its progress, and the rack's hooks. */
  wardrobe: { shine: "#fff0b8", secret: "#38222f", shape: "#7d5670", tag: "#2b1a27", tagWords: "#ffe3dc", track: "#1a0f18", hook: "#5b6882", noteTrack: "#33191f26", notePicture: "#eadfcb", noteRule: "#33191f22" },
  /** The road of the onboarding (design/places onboarding): the page under each stop, from night to morning. */
  road: {
    pages: ["#14201f", "#162523", "#182c28", "#1a332c", "#1b3a30", "#1c4034"],
    tile: "#24403a",
    chosen: "#34544b",
    stepAhead: "#ffffff59",
    /** Above the gate, where the scene stands lower because there is no Apple button. */
    nightTop: "#0f0e26",
    townSign: "#17131f",
  },
  /** Above the season morning, on a phone with a taller status bar (design/places frontier 41). */
  morningTop: "#3d93d8",
  /** The colours of each guild emblem: its ground on a map, the edge and the weave. */
  guildCloth: {
    heron: { fill: "#2f5fa8", edge: "#24497f", weave: "#3a70bd" },
    mossgate: { fill: "#2f7a50", edge: "#235c40", weave: "#3f9464" },
    northgate: { fill: "#9a3f3f", edge: "#722e35", weave: "#b5524c" },
    ember: { fill: "#b5642a", edge: "#8a4a22", weave: "#cf7f3a" },
    starfall: { fill: "#5a4a9a", edge: "#43377a", weave: "#7060b5" },
    riverbend: { fill: "#1f7f86", edge: "#18626b", weave: "#2f9aa0" },
  },
  /** Above the scenes of the profile (design/places profile), on a phone with a taller status bar. */
  levelDay: "#1d5480",
  levelNight: "#141a3a",
  roadGround: "#132422",
  roadGrass: "#24423e",
  notebookWood: "#2c1619",
  cabinetTop: "#351e22",
  tentTop: "#1f4259",
  chestTop: "#1f4560",
  shelfTop: "#301b1f",
  meadowSky: "#2c5f78",
  /** Behind a character shown as the map draws them (design/places shop 25). */
  mapGrass: "#5c8f5a",
  /** Quiet words and rules on the notebook's paper (13). */
  inkQuiet: "#694743",
  inkRule: "#33191f33",
  /** The campfire's sky: a route as a constellation and captured ground (design/places activity 01 to 05, 11, 21). */
  sky: {
    star: "#ffffff",
    route: "#ffce51",
    routeShade: "#785338",
    routeFill: "#ffce5126",
    pending: "#8fc2ff",
    refused: "#8a7f9c",
    ahead: "#8d92c4",
    head: "#fff3b8",
    ownZone: { edge: "#ffce51", fill: "#a86f35" },
    friendZone: { edge: "#9bc9ff", fill: "#4d8fd6" },
    lostZone: { edge: "#ffb38a", fill: "#8a4a50" },
  },
  /** The night at the lower edge of the header. */
  headerNight: "#141530",
  /** A name over someone at the fire. */
  nameTag: "#1a1422",
} as const;

export type PaperKind = keyof typeof places.paper;

/**
 * The color of a player's captured ground: their flag (design/places map 41 to 43). `guild` and `rival` are for players
 * without one, `none` for a flag with nothing captured yet. Drawn over the map with `flagFill`.
 */
export const flags = {
  green: { fill: "#69d7a0", edge: "#1f6b48" },
  turquoise: { fill: "#22c7d6", edge: "#0b5f74" },
  gold: { fill: "#ffce51", edge: "#8f5a10" },
  pink: { fill: "#ff8fc7", edge: "#a12a6d" },
  purple: { fill: "#a66bff", edge: "#4d2499" },
  white: { fill: "#fffefb", edge: "#4b5872" },
  guild: { fill: "#7fa2d6", edge: "#2f4f86" },
  rival: { fill: "#dd5f47", edge: "#8f2e1c" },
  none: { fill: "#4a6082", edge: "#3b5272" },
} as const;
export const flagFill = 0.42;

/** The unicorn's mane, in order: the trail, the button's quarters and the sheet's bar (design/pets T02 to T05). */
export const rainbow = ["#f796c4", journeys.gold, "#88edd6", "#a67ce8"] as const;

/**
 * Semantic colour roles for the dark native chrome ("Native experience. Pixelated
 * world."). Values come from the page 03 component boards.
 */
export const color = {
  // Surfaces
  background: journeys.background,
  backgroundGlow: "#22396a",
  backgroundDeep: journeys.deep, // story card backing (ENT-06, ENT-07)
  surfaceRaised: journeys.surface,
  /** The chosen row of a single choice (design/journeys 42 "Walker"). */
  surfaceSelected: journeys.rule,
  /** The selected pill of a segmented control (design/journeys 06 "Journal / Friends"). */
  surfaceSelectedPill: journeys.raised,
  surfaceCard: journeys.surface,
  surfaceGlass: "#101d34b8",
  surfacePanel: "#101d34eb",
  /**
   * The design draws sheets and floating panels at #16243ef7 over a 30 pt backdrop
   * blur. Without a blur view the 3% translucency only lets content ghost through,
   * so the app uses the opaque base until a blur or glass material is adopted.
   */
  surfaceSheet: journeys.background,
  surfaceSecondaryAction: journeys.surface,
  /** Secondary actions and the selected option on a map sheet (design/journeys 09, 10, 45, 46). */
  surfaceSheetAction: journeys.rule,
  // Strokes and separators
  strokeGlass: journeys.raised,
  strokeCard: journeys.rule,
  strokeSheet: journeys.rule,
  strokeField: journeys.raised,
  separator: journeys.rule,
  // Text on dark surfaces
  textPrimary: journeys.text,
  textSecondary: journeys.textSecondary,
  textTertiary: "#8ea3c6",
  textOnGold: journeys.onAccent,
  textOnGreen: journeys.onAccent,
  textAccent: journeys.gold,
  textDanger: journeys.danger,
  textSuccess: journeys.mint,
  textInfo: journeys.info, // privacy and map notices (T01 lock, T04 map)
  // Text on paper, wood signs and the wooden board (design/places)
  textInk: places.ink,
  textInkSoft: "#694743",
  textInkSign: "#5e3d36",
  textInkClosed: "#4f3531",
  textInkDone: "#1f6b45",
  /** Also on a gold price tag. */
  textInkOwned: "#1d5c45",
  textInkFailed: "#a32a22",
  textInkPinned: "#6540a3",
  textInkPlaces: "#24548c",
  textInkDays: "#93401f",
  textInkDistance: "#8a4a12",
  textOnWood: "#fff4cf",
  // Actions and accents
  actionPrimary: journeys.gold,
  accent: journeys.gold,
  accentTint: "#ffce5129",
  accentEstimate: "#ffcc4366",
  dangerTint: "#dd5f4733",
  successTint: "#88edc02e", // ENT-17/18 "Your adventures are safe" tile
  stageRingOuter: "#ffcc4344", // ENT-11 entry glow (dashed)
  stageRingInner: "#ffcc4388",
  locationPulse: "#ffcc4366", // ENT-06 dashed pulse under the avatar
  success: journeys.mint,
  info: journeys.info,
  danger: journeys.danger,
  // Progress
  progressTrack: journeys.rule,
  progressTrackCompact: journeys.rule,
  // Indicators
  indicatorInactive: "#ffffff33",
  dotInactive: "#ffffff40",
  grabber: "#ffffff66",
  // Settings icon tiles
  tileGreen: palette.greenDeep,
  tileBlue: palette.territoryGuildEdge,
  tileRed: "#c0392b",
  tileNeutral: palette.muted,
  // Pixel world
  avatarPortraitFill: "#263b58",
  avatarGroundBase: "#0a1224e6",
  avatarGroundStroke: palette.paper,
  // Shadows
  shadowGlass: "#0a122459",
  shadowSheet: "#0a122466",
  shadowGold: "#ffce5166",
  // Google brand (Google's approved colours; never recolour)
  googleSurface: "#ffffff",
  googleStroke: "#747775",
  googleLabel: "#1f1f1f",
} as const;

export type ColorRole = keyof typeof color;

export const radius = {
  sheet: 34,
  button: 17,
  /** Continue with Apple, with Google and Sign in with email. */
  signIn: 14,
  panel: 28,
  rewardCard: 24,
  card: 22,
  group: 20,
  notice: 20,
  field: 16,
  tile: 12,
  tileSmall: 9,
  bar: 4,
  barCompact: 3,
  pill: 999,
} as const;

export const layout = {
  /** Screen side margin (DESIGN_GUIDELINES §3). */
  screenMargin: 20,
  /** Gap between cards. */
  cardGap: 12,
  /**
   * Minimum touch target. tokens.json says 48; the guidelines say at least 44.
   * Use the stricter token value.
   */
  minTouchTarget: tokenNumbers.targetMin,
  /** Journeys buttons: 54 pt, radius 17 (design/journeys, 100+ instances). */
  buttonHeight: 54,
  /**
   * Continue with Apple, with Google and Sign in with email. Apple draws its own label at 43% of the button's height, and
   * 44 pt is the height it recommends: that gives 19 pt, which `googleLabel` repeats.
   */
  signInHeight: 44,
  chipHeight: 32,
  fieldHeight: 54,
  glassButtonSize: 44,
  listRowHeight: 52,
  bannerHeight: 60,
} as const;

export const shadow = {
  glass: `0px 8px 24px 0px ${color.shadowGlass}`,
  gold: `0px 8px 22px 0px ${color.shadowGold}`,
  sheet: `0px -6px 30px 0px ${color.shadowSheet}`,
} as const;

/** Composite an 8-digit hex colour over an opaque 6-digit hex background. */
export function compositeOver(foreground: string, background: string): string {
  const fg = parseHex(foreground);
  const bg = parseHex(background);
  if (bg.a !== 1) throw new Error(`background must be opaque: ${background}`);
  const mix = (f: number, b: number) => Math.round(f * fg.a + b * (1 - fg.a));
  return toHex(mix(fg.r, bg.r), mix(fg.g, bg.g), mix(fg.b, bg.b));
}

/** WCAG 2.x contrast ratio between two colours; translucent text is composited first. */
export function contrastRatio(text: string, background: string): number {
  const bg = parseHex(background);
  if (bg.a !== 1) throw new Error(`background must be opaque: ${background}`);
  const fg = parseHex(text).a === 1 ? text : compositeOver(text, background);
  const [l1, l2] = [luminance(fg), luminance(background)].sort((a, b) => b - a);
  return (l1 + 0.05) / (l2 + 0.05);
}

function parseHex(hex: string) {
  const m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(hex);
  if (!m) throw new Error(`invalid hex colour: ${hex}`);
  const n = parseInt(m[1], 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
    a: m[2] ? parseInt(m[2], 16) / 255 : 1,
  };
}

function toHex(r: number, g: number, b: number) {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function luminance(hex: string) {
  const { r, g, b } = parseHex(hex);
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}
