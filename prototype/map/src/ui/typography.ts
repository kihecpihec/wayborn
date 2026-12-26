// Wayborn type scale. Sizes follow the approved frames. The faces are the ones Ismar chose on 24 December 2026
// (design/places/fonts): Jersey 20 for names and big titles, Signika for everything functional. Both files are cut by
// tools/buildFonts.py, so a size draws letters as tall as the frames' Pixelify Sans and Inter.
// Jersey 20 has no "≈", so estimates must never use a display variant (see `assertDisplaySafe`).
//
// Each weight is its own font family, because Android does not pick faces of a custom
// family from `fontWeight`. Never set `fontWeight` together with these families.
// This module must stay free of react-native imports so Node unit tests can load it.

export const fontFamily = {
  display: "Jersey20-Regular",
  /** Signika Medium, the lightest weight; the key keeps the older 400 slot. */
  body400: "Signika-Medium",
  body600: "Signika-SemiBold",
  body700: "Signika-Bold",
  /** Signika's heaviest weight is Bold: size sets these apart from body700. */
  body800: "Signika-Bold",
  black: "Signika-Bold",
  /** Competition headings ("FRONTIER", "SILVER"). */
  heading: "Signika-Bold",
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
};

const display = (fontSize: number): TypeStyle => ({
  fontFamily: fontFamily.display,
  fontSize,
  lineHeight: Math.round(fontSize * 1.2),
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
  // Display (Jersey 20)
  largeTitle: display(40), // Activity screen title
  totalReward: display(38), // completion sheet "+60 XP"
  title: display(28), // sheet title
  tabTitle: { ...body(800, 29, 1.25), letterSpacing: -0.6 }, // design/journeys 06, Goals: Signika Bold 29 tab root titles
  pushedTitle: display(24), // design/simplicity: pushed-screen titles, mode chooser
  stat: display(26), // Native / Stat value
  figure: display(23), // design/simplicity: three-figure rows, path names
  outingTitle: display(25), // design/places map 27: "Morning walk"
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
  codeDigit: body(800, 24, 1.25), // onboarding 09 code boxes
  entryTitle: display(34), // ENT-02/03/16/17/18 screen titles, ENT-11
  heroTitle: { ...display(33), lineHeight: 38 }, // ENT-01 headline, ENT-07 title
  onboardingTitle: { ...display(32), lineHeight: 37 }, // ENT-06 title
  // Functional (Signika)
  primaryButton: body(800, 16, 1.25), // Journeys: Signika Bold 16
  secondaryButton: body(800, 16, 1.25),
  bannerDetail: body(600, 13, 1.54), // design/journeys 58: "2.10 km | 24:08", in a 20 pt line
  rewardValue: body(800, 17, 1.25),
  placeholderTitle: body(800, 20), // M2-15 "Guilds are on the way"
  estimate: body(800, 29, 1.25), // a pending "≈ 760 XP": Jersey 20 cannot draw "≈"
  statusHeading: body(800, 21, 1.25), // design/simplicity: "Waiting to sync"
  cardTitle: body(800, 16),
  // Journeys pushed-screen title (111 frames): Signika Bold 23, -0.6 tracking
  navTitle: { ...body(800, 23, 1.25), letterSpacing: -0.6 },
  // Journeys player profile (design/journeys M03, T01–T04, 36, J02)
  playerName: display(33), // "Luka"
  reportTitle: display(26), // design/journeys J03: "Report Maja"
  unavailableTitle: display(26), // T03 "Profile unavailable"
  // Places (design/places): notes, signs and the scenes they hang in.
  noteTitle: body(800, 16, 21 / 16), // goals 01 "Walk 3 km"
  noteFigure: { ...display(27), lineHeight: 32 }, // goals/week 5 "15 / 20"
  noteState: body(700, 14, 18 / 14), // goals/week 5 "Finished"
  weekTitle: body(700, 15.5, 20 / 15.5), // goals/week 5 "Explore on 5 days"
  weekFigure: { ...display(22), lineHeight: 26 }, // goals/week 5 "3 / 5" under the view
  railTitle: { ...display(22), lineHeight: 28 }, // goals/week 5 "Today"
  railTime: body(600, 13, 18 / 13), // goals/week 5 "6h 12m"
  campNumber: { ...display(20), lineHeight: 22 }, // goals/week 5 "4" on a sign
  campNumberLong: { ...display(16), lineHeight: 22 }, // goals/week 7 "100" on a sign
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
  hallName: { ...display(30), lineHeight: 34 }, // guild 01 "Heron"
  shelfName: { ...display(26), lineHeight: 32 }, // profile 29 "Loopkeeper"
  campName: { ...display(28), lineHeight: 44 }, // activity 23 "Maja"
  campTotal: body(800, 20, 1.3), // activity 23 "24"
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
  adventureUnit: body(600, 13, 17 / 13), // activity 01 "Distance"
  placeTitle: { ...display(29), lineHeight: 38 }, // activity 07 "No adventures yet"
  placeLine: body(600, 15, 21 / 15), // activity 07 "Start on the map…"
  lossWho: { ...display(27), lineHeight: 35 }, // activity 21 "Luka claimed this area"
  nameTag: body(700, 12, 16 / 12), // activity 11 "Maja" over a character
  skyCaption: body(800, 17, 22 / 17), // activity 11 "Maja’s walk"
  coinBox: { ...display(44), lineHeight: 56 }, // shop 21 "410"
  gateWordmark: { ...display(58), lineHeight: 70 }, // onboarding 01 "WAYBORN"
  boardName: { ...display(27), lineHeight: 34 }, // onboarding 02 "Trailkeeper" on the board
  roadHeading: { ...display(24), lineHeight: 30 }, // onboarding 06 "Lift the fog"
  explanation: body(400, 15, 1.35), // Signika Medium 15 explanations
  introNote: body(400, 14, 1.25), // design/journeys 44: the safety line
  credit: body(600, 11, 16 / 11), // map 01 "© OpenStreetMap"
  talkLine: body(600, 14.5, 20 / 14.5), // map 09: what your character says under a title
  talkNote: body(600, 13.5, 18 / 13.5), // map 05: the same on the way, in one line
  setupStep: { ...body(800, 12, 1.5), letterSpacing: 1 }, // design/journeys 41: "SET UP / 1 OF 4"
  choiceTitle: body(700, 17, 1.3), // design/journeys 42: "Walker"
  rowStatus: body(700, 14, 1.7), // design/journeys 06: "Pending", "+240 XP", "Sync now" in a 24 pt line
  modeName: body(800, 18, 1.3), // design/journeys 09 "Walk"
  dialogTitle: body(800, 22, 1.25), // design/journeys 70 "Finish adventure?"
  recordingRate: body(800, 22, 35 / 22), // design/journeys M15, M16: "Pace | 6:00 / km"
  sheetStatus: body(700, 14, 1.3),
  // design/places frontier 01 to 40: the mountain.
  peakTitle: { ...display(40), lineHeight: 52 }, // 15 "3rd in Maribor", 37 "Dawnwatch"
  campHeading: { ...display(36), lineHeight: 47 }, // 28 "Race as a guild", 32, 38
  stateHeading: body(800, 22, 29 / 22), // 11 "The round starts Monday"
  peakKicker: body(700, 15, 20 / 15), // 15 "Round 3  ·  Final result"
  roundMeta: body(600, 13, 17 / 13), // 01 "Round 3 of 8", 21 "Holding"
  pinnedFigure: { fontFamily: fontFamily.black, fontSize: 26, lineHeight: 34 }, // 01 "4", "62" on your card
  pinnedName: body(800, 16, 21 / 16), // 01 "Trailkeeper"
  pinnedLine: body(600, 14, 18 / 14), // 01 "5 pts to take 3rd"
  pinnedUnit: body(800, 14, 18 / 14), // 01 "pts"
  standingRank: body(800, 17, 22 / 17), // 01 "5"
  standingName: body(700, 16, 21 / 16), // 01 "Nika"
  standingPoints: body(700, 16, 21 / 16), // 01 "58 pts"
  peekTitle: body(800, 27, 35 / 27), // 35 "5 pts to the podium"
  standingCardTitle: body(800, 18, 28 / 18), // S22 "3rd in Maribor"
  standingCardLine: body(600, 14, 22 / 14), // S22 "67 pts | View Frontier"
  outlook: body(700, 14, 18 / 14), // 21 "1st  ·  On track for Gold"
  contributionFigure: { ...display(46), lineHeight: 60 }, // 27 "18 pts"
  contributionValue: body(800, 16, 21 / 16), // 27 "12"
  finalPoints: body(800, 20, 26 / 20), // 15 "67 points"
  hiddenLine: body(600, 14, 18 / 14), // 08 "Hidden from Local"
  agreementTitle: { fontFamily: fontFamily.heading, fontSize: 25, lineHeight: 42, letterSpacing: -0.6, textTransform: "uppercase" }, // S13
  profileLeagueTitle: body(800, 17, 28 / 17), // S16 "Current player league"
  // design/places frontier/giant: the stone giant.
  giantTitle: { ...display(33), lineHeight: 40 }, // 1 "Maribor", "Silver league"
  giantMeta: body(600, 15, 20 / 15), // 1 "Round 3 of 8"
  giantLeft: body(700, 15, 20 / 15), // 1 "6d 4h left"
  crownName: { ...display(34), lineHeight: 40 }, // 1 "Maja" on his forehead
  crownNameLong: { ...display(25), lineHeight: 40 }, // 4 "Mountain_Maja"
  crownPlace: body(700, 16, 21 / 16), // 1 "1st, 84 pts"
  metalNumber: { ...display(34), lineHeight: 40 }, // 1 "2" on the silver
  metalName: body(700, 17, 22 / 17), // 1 "Luka"
  metalNameLong: body(700, 14, 22 / 14), // 4 "Luka_the_Runner"
  metalPoints: body(700, 15, 20 / 15), // 1 "71 pts"
  duelNumber: { ...display(46), lineHeight: 54 }, // 1 "5" over "pts to pass"
  duelPoints: body(600, 15, 20 / 15), // 1 "62 pts" under a hand
  rowRank: { ...display(26), lineHeight: 32 }, // 1 "4"
  rowName: body(700, 17, 22 / 17), // 1 "Nika"
  rowPoints: body(700, 16, 21 / 16), // 1 "58 pts"
  rowLine: body(600, 14, 18 / 14), // 1 "5 pts to take 3rd"
  gapLine: { ...display(26), lineHeight: 32 }, // 4 "6 pts to take 1st"
  stoneLabel: body(700, 14, 18 / 14), // 1 "Slovenia"
  giantHeading: body(700, 21, 29 / 21), // 5 "The round starts Monday"
  giantLine: body(400, 16, 22 / 16), // 5 "It starts at 01:00."
  giantResult: { ...display(36), lineHeight: 42 }, // 5 "3rd in Maribor"
  towerTier: { ...display(24), lineHeight: 30 }, // 6 "Legend"
  seasonHeading: body(700, 19, 25 / 19), // 8 "How it works"
  seasonPlace: { ...display(18), lineHeight: 24 }, // 8 "12th" on a stone
  ruleNumber: { ...display(25), lineHeight: 30 }, // 8 "10"
  ruleHead: body(700, 17, 22 / 17), // 8 "Every cell is one point"
  ruleText: body(400, 14.5, 19 / 14.5), // 8 "Capture or renew it once per round."
  payCoins: { ...display(26), lineHeight: 32 }, // 8 "60"
  paySingle: body(700, 19, 25 / 19), // 8 "15"
  seasonTitle: { ...display(34), lineHeight: 44 }, // 41 "The Frontier is open"
  seasonStep: body(800, 13, 17 / 13), // 41 "Capture ground"
  seasonStepDetail: body(600, 13, 17 / 13), // 41 "Every new cell is a point."
  seasonMark: body(800, 12, 16 / 12), // 42 "Start", "Best"
  frontierLink: body(800, 15, 30 / 15), // S20 "View standings"
  guildHomeName: body(800, 26, 40 / 26), // S20 "Heron"
  guildMotto: body(600, 15, 29 / 15), // S20 "Waders of the river bend"
  roleChip: body(700, 14), // S20 "Officer"
  guildFigure: body(800, 20, 33 / 20), // S20 "33 cells"
  sortLabel: body(700, 14), // S21 "Near you"
  discoverName: body(800, 17, 28 / 17), // S21 "Heron"
  suggested: body(700, 14, 28 / 14), // S17 "Suggested from your location"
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
  googleLabel: { fontFamily: fontFamily.googleBrand, fontSize: 19, lineHeight: 24 }, // as large as Apple's label: layout.signInHeight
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
  aboutLine: { ...display(23), lineHeight: 39 }, // design/journeys U01: a guild's line, "Waders of the river bend"
  seasonCountdown: body(800, 28, 36 / 28), // 37 "2d 6h" until ownership resets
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

/** Characters Jersey 20 cannot draw faithfully. */
const DISPLAY_UNSAFE = /≈/;

/**
 * Throws in development when text is rendered in Jersey 20 that would be drawn
 * wrongly (it has no approximation sign). Estimates belong in Signika.
 */
export function assertDisplaySafe(variant: TypographyVariant, text: string) {
  if (isDisplayVariant(variant) && DISPLAY_UNSAFE.test(text))
    throw new Error(
      `"${text}" uses "≈" in Jersey 20 (${variant}); render estimates in Signika.`,
    );
}

/** Upper bound for Dynamic Type / font scale on fixed-height chrome (chips, banners). */
export const maxFontScale = {
  chrome: 1.4,
  content: 2,
} as const;
