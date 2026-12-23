// Wayborn type scale. Families follow the approved Journeys file
// (design/journeys/Wayborn.fig): Pixelify Sans SemiBold for display, Inter for
// everything functional (Medium, SemiBold, Bold, ExtraBold, Black, Black Italic).
// Journeys supersedes the Nunito body face in design/tokens.json; see
// docs/journeys-implementation.md. Pixelify Sans draws "≈" as "=", so estimates must
// never use a display variant (see `assertDisplaySafe`).
//
// Each weight is its own font family, because Android does not pick faces of a custom
// family from `fontWeight`. Never set `fontWeight` together with these families.
// This module must stay free of react-native imports so Node unit tests can load it.

export const fontFamily = {
  display: "PixelifySans-SemiBold",
  /** Inter Medium: Journeys' lightest weight; the key keeps the older 400 slot. */
  body400: "Inter_500Medium",
  body600: "Inter_600SemiBold",
  body700: "Inter_700Bold",
  body800: "Inter_800ExtraBold",
  black: "Inter_900Black",
  /** Inter Black Italic: competition headings ("FRONTIER", "SILVER"). */
  heading: "Inter_900Black_Italic",
  /** Google's sign-in button label only (Google branding guidelines: Roboto Medium). */
  googleBrand: "Roboto_500Medium",
} as const;

export type FontFamily = (typeof fontFamily)[keyof typeof fontFamily];

export type TypeStyle = {
  fontFamily: FontFamily;
  fontSize: number;
  lineHeight: number;
  letterSpacing?: number;
  textTransform?: "uppercase";
  fontVariant?: "no-common-ligatures"[];
};

const display = (fontSize: number): TypeStyle => ({
  fontFamily: fontFamily.display,
  fontSize,
  lineHeight: Math.round(fontSize * 1.2),
  // Pixelify Sans draws "fi" as one wide glyph ("Proﬁle"); M2-DESIGN-PACKAGE.md.
  fontVariant: ["no-common-ligatures"],
});

const body = (
  weight: 400 | 600 | 700 | 800,
  fontSize: number,
  lineHeightRatio = 1.35,
): TypeStyle => ({
  fontFamily: fontFamily[`body${weight}`],
  fontSize,
  lineHeight: Math.round(fontSize * lineHeightRatio),
});

export const typography = {
  // Display (Pixelify Sans 600)
  largeTitle: display(40), // Activity screen title
  totalReward: display(38), // completion sheet "+60 XP"
  title: display(28), // sheet title
  tabTitle: { ...body(800, 29, 1.25), letterSpacing: -0.6 }, // design/journeys 06, Goals: Inter ExtraBold 29 tab root titles
  pushedTitle: display(24), // design/simplicity: pushed-screen titles, mode chooser
  stat: display(26), // Native / Stat value
  figure: display(23), // design/simplicity: three-figure rows, path names
  record: display(36), // design/simplicity: confirmed distance
  sceneName: display(21), // design/simplicity: the shown backdrop, live adventure figures
  balance: display(42), // design/simplicity: coin balance
  rewardTotal: display(27), // design/simplicity: "+60 XP    +18 coins"
  resultTotal: display(33), // design/journeys 29: confirmed adventure XP
  resultTitle: display(29), // design/journeys 29, 30: "Walk", the unlocked item's name
  setupTitle: display(29), // design/journeys 41: "Choose a name"
  choiceHeading: display(28), // design/journeys 42: "How do you travel?"
  promptTitle: display(24), // design/journeys 43: "Find yourself on the map"
  introTitle: display(32), // design/journeys 61, 44: "Lift the fog"
  stateTitle: display(27), // design/journeys 47, 48, M12: "Saved offline"
  hudStat: display(24), // M2-03 live HUD distance and active time
  level: display(18), // "LV 12" (earlier chip; kept for other uses)
  chipLevel: body(800, 14), // design/journeys 05 map chip "Lv. 19"
  mapPill: body(700, 13), // design/journeys 05 "Reset in 2d 6h"
  profileLevel: display(24), // PRF-01 "LV 12"
  sheetTitle: display(25), // SET-08 "Sign out of …?"
  cardReward: display(20), // confirmed card XP
  coinValue: display(19), // coin chip and prices (PRF-01, COS-03)
  coinSmall: display(17), // GOL-01 hero coin chip
  goalsTitle: display(38), // GOL-01
  profileName: display(29), // design/simplicity: player name, XP total, item name
  goalLevel: display(22), // GOL-01 "Level 12"
  windowHeading: display(20), // GOL-01 "Daily", COS-03 stall name
  wordmark: { ...display(62), letterSpacing: 3 }, // ENT-01 "WAYBORN"
  brandTitle: display(48), // design/journeys A00, A01 "WAYBORN"
  authTitle: display(26), // design/journeys A07 "Signing you in…"
  codeDigit: display(25), // design/journeys A04 code boxes
  entryTitle: display(34), // ENT-02/03/16/17/18 screen titles, ENT-11
  heroTitle: { ...display(33), lineHeight: 38 }, // ENT-01 headline, ENT-07 title
  onboardingTitle: { ...display(32), lineHeight: 37 }, // ENT-06 title
  // Functional (Inter)
  primaryButton: body(800, 16, 1.25), // Journeys: Inter ExtraBold 16
  secondaryButton: body(800, 16, 1.25),
  bannerDetail: body(600, 13, 1.54), // design/journeys 58: "2.10 km | 24:08", in a 20 pt line
  rewardValue: body(800, 17, 1.25),
  placeholderTitle: body(800, 20), // M2-15 "Guilds are on the way"
  estimate: body(800, 29, 1.25), // a pending "≈ 760 XP": Pixelify cannot draw "≈"
  statusHeading: body(800, 21, 1.25), // design/simplicity: "Waiting to sync"
  cardTitle: body(800, 16),
  // Journeys pushed-screen title (111 frames): Inter ExtraBold 23, -0.6 tracking
  navTitle: { ...body(800, 23, 1.25), letterSpacing: -0.6 },
  // Journeys player profile (design/journeys M03, T01–T04, 36, J02)
  playerName: display(33), // "Luka"
  reportTitle: display(26), // design/journeys J03: "Report Maja"
  unavailableTitle: display(26), // T03 "Profile unavailable"
  // Places (design/places): notes, signs and the scenes they hang in.
  noteTitle: body(800, 16, 21 / 16), // goals 01 "Walk 3 km"
  noteLine: body(600, 13, 17 / 13), // goals 01 "6h 12m left"
  noteExtra: body(700, 13, 17 / 13), // goals 06 "+3 to sync"
  noteValue: body(800, 14, 18 / 14), // goals 01 "70%"
  noteKicker: body(800, 13, 17 / 13), // goals 03 "Finished"
  stripTitle: body(800, 18, 23 / 18), // goals 03 "Explore 20 places"
  stripLine: body(600, 14, 18 / 14), // goals 01 "19 of 20 days"
  stripReward: body(700, 14, 18 / 14), // goals 03 "60 XP · 18 coins"
  stubTitle: body(700, 15, 20 / 15), // goals 05 "Walk 3 km"
  boardLine: body(700, 16, 21 / 16), // goals 05 "New daily goals in 6h 12m"
  messageTitle: body(800, 20, 26 / 20), // goals 08 "Can’t reach Wayborn"
  sheetGoal: body(800, 25, 33 / 25), // goals 12 "Explore 20 places"
  sheetValue: body(800, 30, 39 / 30), // goals 12 "15 / 20"
  sheetFigure: body(800, 23, 30 / 23), // goals 12 "+60"
  sheetRow: body(600, 15, 20 / 15), // goals 12 "Finish by"
  sheetRowStrong: body(800, 15, 20 / 15), // goals 12 "Thu 01:00"
  sheetReward: body(800, 20, 26 / 20), // goals 15 "+60 XP · +18 coins"
  prizeTitle: body(800, 19, 25 / 19), // goals 22 "Meridian mantle"
  trialTitle: { ...display(30), lineHeight: 39 }, // goals 23 "Triple compass"
  signTitle: body(800, 20, 26 / 20), // goals 20 "Loopkeeper"
  campName: { ...display(28), lineHeight: 44 }, // activity 23 "Maja"
  campTotal: body(800, 20, 1.3), // activity 23 "24"
  campPrivate: body(800, 18, 23 / 18), // activity 24 "Only friends see shared adventures"
  petTag: body(700, 13, 17 / 13), // profile 01 "Comet" over the unicorn
  campLevelLarge: body(800, 26, 34 / 26), // profile 08 "Level 19" at large text sizes
  postNumber: body(800, 22, 29 / 22), // profile 09 "19" on a signpost
  levelTotal: body(800, 30, 39 / 30), // profile 09 "18,360 XP"
  notebookTotal: body(800, 36, 47 / 36), // profile 13 "84.6 km"
  gearTitle: body(800, 19, 25 / 19), // profile 18 "Beacon Bay"
  petNameValue: body(700, 18, 23 / 18), // profile 26 "Comet"
  gearLine: body(600, 16, 21 / 16), // shop 25 "Pine green shell with…"
  adventureTitle: body(800, 21, 27 / 21), // activity 01 "Morning walk"
  adventureWhen: body(600, 14, 18 / 14), // activity 01 "Today, 8:12"
  adventureTotal: body(800, 19, 25 / 19), // activity 01 "3.2 km"
  adventureUnit: body(600, 13, 17 / 13), // activity 01 "Distance"
  placeTitle: { ...display(29), lineHeight: 38 }, // activity 07 "No adventures yet"
  placeLine: body(600, 15, 21 / 15), // activity 07 "Start on the map…"
  lossWho: { ...display(27), lineHeight: 35 }, // activity 21 "Luka claimed this area"
  nameTag: body(700, 12, 16 / 12), // activity 11 "Maja" over a character
  skyCaption: body(800, 17, 22 / 17), // activity 11 "Maja’s walk"
  explanation: body(400, 15, 1.35), // Inter Medium 15 explanations
  introLine: body(400, 17, 1.3), // design/journeys 61, 44: the intro sentence
  introNote: body(400, 14, 1.25), // design/journeys 44: the safety line
  setupStep: { ...body(800, 12, 1.5), letterSpacing: 1 }, // design/journeys 41: "SET UP / 1 OF 4"
  choiceTitle: body(700, 17, 1.3), // design/journeys 42: "Walker"
  rowStatus: body(700, 14, 1.7), // design/journeys 06: "Pending", "+240 XP", "Sync now" in a 24 pt line
  modeName: body(800, 18, 1.3), // design/journeys 09 "Walk"
  dialogTitle: body(800, 22, 1.25), // design/journeys 70 "Finish adventure?"
  recordingRate: body(800, 22, 35 / 22), // design/journeys M15, M16: "Pace | 6:00 / km"
  sheetStatus: body(700, 14, 1.3),
  // design/journeys S01 to S36: the Frontier standings.
  frontierWordmark: { fontFamily: fontFamily.heading, fontSize: 25, lineHeight: 46, letterSpacing: -0.6, textTransform: "uppercase" },
  sectionTab: body(800, 15, 38 / 15),
  areaTitle: body(800, 23, 32 / 23),
  roundMeta: body(600, 13, 21 / 13),
  roundLeft: body(700, 13, 21 / 13),
  filterLabel: body(700, 12),
  podiumName: body(800, 16, 22 / 16),
  podiumPoints: body(700, 14, 20 / 14),
  medal: { fontFamily: fontFamily.heading, fontSize: 17, lineHeight: 26, letterSpacing: -0.41 },
  pinnedFigure: { fontFamily: fontFamily.heading, fontSize: 24, lineHeight: 32, letterSpacing: -0.58 },
  pinnedName: body(800, 16, 23 / 16),
  pinnedLine: body(700, 13, 21 / 13),
  youBadge: { fontFamily: fontFamily.black, fontSize: 12, lineHeight: 20 },
  pinnedUnit: { ...body(800, 12, 18 / 12), letterSpacing: 1 },
  standingRank: body(800, 16),
  standingName: body(700, 16),
  standingPoints: body(800, 15),
  peekTitle: { fontFamily: fontFamily.heading, fontSize: 30, lineHeight: 46, letterSpacing: -0.72, textTransform: "uppercase" }, // S30
  standingCardTitle: body(800, 18, 28 / 18), // S22 "3rd in Maribor"
  standingCardLine: body(600, 14, 22 / 14), // S22 "67 pts | View Frontier"
  pinnedGuild: body(800, 15, 23 / 15), // S03 "Heron | Your guild"
  linkValue: body(700, 14), // S03 "18 pts"
  leagueTitle: body(800, 22, 34 / 22), // S23 "Silver league"
  leagueMeta: body(600, 14, 23 / 14), // S23 "Round 3 of 8"
  leagueLeft: body(700, 14, 23 / 14), // S23 "6d 4h left"
  outlook: body(800, 14), // S23 "1st | On track for Gold"
  stateWordmark: { fontFamily: fontFamily.heading, fontSize: 31, lineHeight: 50, letterSpacing: -0.74, textTransform: "uppercase" }, // S26 "RACE AS A GUILD"
  resultWordmark: { fontFamily: fontFamily.heading, fontSize: 30, lineHeight: 52, letterSpacing: -0.72, textTransform: "uppercase" }, // S25
  resultLine: body(800, 17, 29 / 17), // S25 "126 pts | Promoted to Platinum"
  contributionFigure: { fontFamily: fontFamily.heading, fontSize: 54, lineHeight: 68, letterSpacing: -1.3, textTransform: "uppercase" }, // S29 "18 PTS"
  contributionMeta: body(800, 15, 30 / 15), // S29 "Heron | Gold | Round 3 of 8"
  contributionValue: body(800, 17), // S29 "12"
  ladderTierName: { fontFamily: fontFamily.heading, fontSize: 31, lineHeight: 41, letterSpacing: -0.74, textTransform: "uppercase" }, // F15 "SILVER"
  ladderRound: body(700, 14, 23 / 14), // F15 "Round 3 of 8"
  ladderTier: body(800, 18, 62 / 18), // F15 "Legend"
  ladderMark: body(700, 14), // F15 "Move up"
  standingsStateTitle: body(800, 23, 52 / 23), // S06 "Waiting for more players"
  finalTitle: { fontFamily: fontFamily.heading, fontSize: 36, lineHeight: 56, letterSpacing: -0.86, textTransform: "uppercase" }, // S11 "3RD IN MARIBOR"
  finalPoints: body(800, 21, 38 / 21), // S11 "67 points"
  peekWordmark: { fontFamily: fontFamily.heading, fontSize: 28, lineHeight: 44, letterSpacing: -0.67, textTransform: "uppercase" }, // S32 "YOUR STANDING"
  hiddenLine: body(600, 14, 40 / 14), // S07 "Hidden from Local"
  agreementTitle: { fontFamily: fontFamily.heading, fontSize: 25, lineHeight: 42, letterSpacing: -0.6, textTransform: "uppercase" }, // S13
  profileLeagueTitle: body(800, 17, 28 / 17), // S16 "Current player league"
  seasonTitle: { fontFamily: fontFamily.heading, fontSize: 30, lineHeight: 46, letterSpacing: -0.72, textTransform: "uppercase" }, // FS01 "THE FRONTIER IS OPEN"
  seasonHook: body(400, 15, 22 / 15), // FS01 the hook under the title
  seasonStep: body(700, 15, 22 / 15), // FS01 "Capture ground"
  seasonStepDetail: body(400, 13, 18 / 13), // FS01 "Every new cell is a point."
  seasonMark: { ...body(800, 10, 12 / 10), letterSpacing: 0.8 }, // FS02 "START", "BEST"
  nearArea: body(800, 17, 48 / 17), // S14 "Maribor" from your location
  frontierCard: { fontFamily: fontFamily.heading, fontSize: 27, lineHeight: 42, letterSpacing: -0.65, textTransform: "uppercase" }, // S20
  frontierLink: body(800, 15, 30 / 15), // S20 "View standings"
  guildHomeName: body(800, 26, 40 / 26), // S20 "Heron"
  guildMotto: body(600, 15, 29 / 15), // S20 "Waders of the river bend"
  roleChip: body(700, 14), // S20 "Officer"
  guildFigure: body(800, 20, 33 / 20), // S20 "7.1 ha"
  sortLabel: body(700, 14), // S21 "Near you"
  discoverName: body(800, 17, 28 / 17), // S21 "Heron"
  suggested: body(700, 14, 28 / 14), // S17 "Suggested from your location"
  travelTitle: body(800, 17, 28 / 17), // S19 "You’re in Croatia now"
  travelLine: body(400, 14, 26 / 14), // S19 "Maribor stays saved for Slovenia."
  travelWordmark: { fontFamily: fontFamily.heading, fontSize: 33, lineHeight: 54, letterSpacing: -0.79, textTransform: "uppercase" }, // S19
  standingsNote: body(400, 14, 20 / 14), // S35 "Tine reached 66 points first."
  firstMapTitle: body(800, 18, 26 / 18), // design/journeys M17: "Move to lift the fog"
  firstMapLine: body(400, 14, 20 / 14), // design/journeys M17: "Places you discover stay visible." // design/journeys 10 "Recording with good GPS"
  sheetMessage: body(700, 16, 1.25), // design/journeys 11 "Move to open sky. …"
  noticeText: body(600, 14, 1.35), // T04 "You hold this ground…"
  // Journeys Profile (design/journeys 01)
  balanceValue: body(800, 15, 1.25), // wallet "410"
  pairLabel: body(600, 14, 1.25), // "Guild", "Specialty", "640 XP to level 20"
  levelTitle: body(800, 18, 1.3), // "Level 19"
  figureLabel: body(600, 13, 1.3), // "Adventures"
  rowTitle: body(700, 15, 1.3), // flat link rows: "Stats & achievements"
  tabLabel: body(700, 12, 1.3), // tab bar
  listTitle: body(800, 17, 1.3), // flat rows: "Stats & achievements"
  blockHeading: body(800, 18, 1.25), // "Daily", "Today", "Shared with friends"
  sectionHeader: body(800, 15),
  noticeTitle: body(800, 15),
  rowLabel: body(700, 16),
  fieldValue: body(600, 16),
  // Google's approved label font; never use it for Wayborn's own text.
  googleLabel: { fontFamily: fontFamily.googleBrand, fontSize: 16, lineHeight: 22 },
  rowValue: body(600, 15),
  rowDetail: body(600, 14, 1.3),
  rewardTitle: body(700, 16, 1.5), // design/journeys 29: reward and share rows, in a 24 pt line
  rowNote: body(600, 13, 1.6), // design/journeys 29: "Level 20 | Outfit unlocked", in a 21 pt line // design/simplicity: the second line of a row
  rowNumber: body(800, 14, 1.3), // design/simplicity: "70%", "15 / 20"
  pairValue: body(800, 16, 1.25), // design/simplicity: "Google · Connected"
  paragraph: body(600, 16, 1.25), // design/simplicity: explanations on pushed screens
  subheading: body(800, 19, 1.25), // design/simplicity: "Colors", "Guild race"
  footnote: body(600, 12, 1.35), // grouped-list footnotes (SET-02, SET-04, SET-06)
  chip: body(800, 13),
  status: body(700, 13),
  fieldLabel: body(700, 13),
  fieldTitle: body(700, 14, 1.57), // design/journeys A02: "Email", in a 22 pt line
  fieldHelper: body(600, 14, 2), // design/journeys A03: "Use at least 8 characters.", in a 28 pt line
  link: body(800, 15),
  segmentLabel: body(700, 14, 1.25), // design/journeys 06: segmented control labels, both states
  subtitle: body(600, 13),
  cardStat: body(600, 13),
  caption: body(600, 12),
  captionStrong: body(700, 12),
  noticeBody: body(400, 12),
  bannerTitle: body(700, 16, 1.56), // design/journeys 58: "Recording | Walk", in a 25 pt line
  sectionLabel: {
    ...body(800, 12),
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  overline: {
    ...body(800, 12),
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  body: body(600, 15, 1.4),
  entrySubtitle: body(600, 15), // auth screen subtitle, prompts
  introBody: body(600, 16, 1.4), // ENT-07 and ENT-11 body
  featureTitle: body(800, 15), // ENT-06 reasons, "Your adventures are safe"
  featureDetail: body(600, 13, 1.4),
  promise: body(700, 14, 1.35), // ENT-11 safety lines
  linkSmall: body(800, 14), // "Forgot password?"
  textAction: body(700, 15), // design/journeys: gold text actions ("Find players", "Show older", "Back to map")
  headNote: body(700, 14, 1.25),
  goalDetailTitle: { ...display(28), lineHeight: 44 }, // design/journeys 13: "Explore 20 places"
  goalStateTitle: { ...display(26), lineHeight: 42 }, // design/journeys G01 to G03: "Explore on 5 days"
  pathName: body(800, 20, 1.35), // design/journeys 03: "Loopkeeper" on its card
  ruleTitle: body(800, 17, 1.7), // design/journeys 14: today's task
  howRule: body(400, 14, 1.3), // design/journeys 49: a path's rule
  historyTitle: body(700, 16, 1.5), // design/journeys 50: "Explore places", in a 24 pt line
  cutoffLabel: body(600, 15), // design/journeys 13: "Finish by"
  cutoffValue: body(800, 15), // design/journeys 13: "Tue 01:00"
  claimTitle: { ...display(27), lineHeight: 43 }, // design/journeys 31: the goal's name
  collectedTitle: { ...display(33), lineHeight: 49 }, // design/journeys 69: "Goal collected"
  rewardName: { ...display(26), lineHeight: 42 }, // design/journeys P01: "Ridgeline jacket"
  recordDistance: { ...display(38), lineHeight: 54 }, // design/journeys 19: "84.6 km"
  honorTitle: { ...display(21), lineHeight: 37 }, // design/journeys 24: "Veteran Loopkeeper" under the scene
  honorName: { ...display(24), lineHeight: 40 }, // design/journeys P04 to P06: the chosen title, frame or crest
  coinTotal: { ...display(40), lineHeight: 56 }, // design/journeys 28: the balance under the coin
  aboutLine: { ...display(23), lineHeight: 39 }, // design/journeys U01: a guild's line, "Waders of the river bend"
  seasonCountdown: { ...display(41), lineHeight: 57 }, // design/journeys F01: "2d 6h" until ownership resets
  guildTotal: body(600, 26, 1.6), // design/journeys F08: "Heron | 80 pts"
  roundRewards: { ...display(30), lineHeight: 46 }, // design/journeys F09: "Round rewards"
  leaveTitle: { ...display(25), lineHeight: 41 }, // design/journeys K07: "Finish your walk first"
  quietLink: body(700, 14), // ENT-06 "Not now"
  tagline: {
    ...body(800, 12),
    letterSpacing: 2.2,
    textTransform: "uppercase",
  }, // ENT-01 brand promise
  placeholderBody: body(400, 16, 1.45), // M2-15 placeholder explanation
} as const satisfies Record<string, TypeStyle>;

export type TypographyVariant = keyof typeof typography;

export function isDisplayVariant(variant: TypographyVariant) {
  return typography[variant].fontFamily === fontFamily.display;
}

/** Characters Pixelify Sans cannot draw faithfully. */
const DISPLAY_UNSAFE = /≈/;

/**
 * Throws in development when text is rendered in Pixelify Sans that would be drawn
 * wrongly (the approximation sign becomes "="). Estimates belong in Inter.
 */
export function assertDisplaySafe(variant: TypographyVariant, text: string) {
  if (isDisplayVariant(variant) && DISPLAY_UNSAFE.test(text))
    throw new Error(
      `"${text}" uses "≈" in Pixelify Sans (${variant}); render estimates in Inter.`,
    );
}

/** Upper bound for Dynamic Type / font scale on fixed-height chrome (chips, banners). */
export const maxFontScale = {
  chrome: 1.4,
  content: 2,
} as const;
