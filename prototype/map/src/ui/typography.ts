// Wayborn type scale, read from the page 03 components and the M2, auth and settings
// frames in design/wayborn.pen.
//
// Pixelify Sans: wordmark, screen titles naming a place or player, level, records,
// prices and reward numbers. Nunito: everything functional. Pixelify Sans draws "≈"
// as "=", so estimates must never use a display variant (see `assertDisplaySafe`).
//
// Each weight is its own font family, because Android does not pick faces of a custom
// family from `fontWeight`. Never set `fontWeight` together with these families.
// This module must stay free of react-native imports so Node unit tests can load it.

export const fontFamily = {
  display: "PixelifySans-SemiBold",
  body400: "Nunito_400Regular",
  body600: "Nunito_600SemiBold",
  body700: "Nunito_700Bold",
  body800: "Nunito_800ExtraBold",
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
  tabTitle: display(34), // design/simplicity: tab root titles
  pushedTitle: display(24), // design/simplicity: pushed-screen titles, mode chooser
  stat: display(26), // Native / Stat value
  figure: display(23), // design/simplicity: three-figure rows, path names
  record: display(36), // design/simplicity: confirmed distance
  sceneName: display(21), // design/simplicity: the shown backdrop, live adventure figures
  balance: display(42), // design/simplicity: coin balance
  rewardTotal: display(27), // design/simplicity: "+60 XP    +18 coins"
  resultTotal: display(32), // design/simplicity: confirmed adventure XP
  hudStat: display(24), // M2-03 live HUD distance and active time
  level: display(18), // Player chip "LV 12"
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
  entryTitle: display(34), // ENT-02/03/16/17/18 screen titles, ENT-11
  heroTitle: { ...display(33), lineHeight: 38 }, // ENT-01 headline, ENT-07 title
  onboardingTitle: { ...display(32), lineHeight: 37 }, // ENT-06 title
  // Functional (Nunito)
  primaryButton: body(800, 18, 1.25),
  secondaryButton: body(800, 17, 1.25),
  bannerDetail: body(800, 17, 1.25),
  rewardValue: body(800, 17, 1.25),
  placeholderTitle: body(800, 20), // M2-15 "Guilds are on the way"
  estimate: body(800, 29, 1.25), // a pending "≈ 760 XP": Pixelify cannot draw "≈"
  statusHeading: body(800, 21, 1.25), // design/simplicity: "Waiting to sync"
  cardTitle: body(800, 16),
  listTitle: body(800, 17, 1.3), // flat rows: "Stats & achievements"
  blockHeading: body(800, 18, 1.25), // "Daily", "Today", "Shared with friends"
  sectionHeader: body(800, 15),
  noticeTitle: body(800, 15),
  rowLabel: body(700, 16),
  fieldValue: body(600, 16),
  // Google's approved label font; never use it for Wayborn's own text.
  googleLabel: { fontFamily: fontFamily.googleBrand, fontSize: 16, lineHeight: 22 },
  rowValue: body(600, 15),
  rowDetail: body(600, 14, 1.3), // design/simplicity: the second line of a row
  rowNumber: body(800, 14, 1.3), // design/simplicity: "70%", "15 / 20"
  pairValue: body(800, 16, 1.25), // design/simplicity: "Google · Connected"
  paragraph: body(600, 16, 1.25), // design/simplicity: explanations on pushed screens
  subheading: body(800, 19, 1.25), // design/simplicity: "Colors", "Guild race"
  footnote: body(600, 12, 1.35), // grouped-list footnotes (SET-02, SET-04, SET-06)
  chip: body(800, 13),
  status: body(700, 13),
  fieldLabel: body(700, 13),
  link: body(800, 15),
  subtitle: body(600, 13),
  cardStat: body(600, 13),
  caption: body(600, 12),
  captionStrong: body(700, 12),
  noticeBody: body(400, 12),
  bannerTitle: body(800, 12),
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
 * wrongly (the approximation sign becomes "="). Estimates belong in Nunito.
 */
export function assertDisplaySafe(variant: TypographyVariant, text: string) {
  if (isDisplayVariant(variant) && DISPLAY_UNSAFE.test(text))
    throw new Error(
      `"${text}" uses "≈" in Pixelify Sans (${variant}); render estimates in Nunito.`,
    );
}

/** Upper bound for Dynamic Type / font scale on fixed-height chrome (chips, banners). */
export const maxFontScale = {
  chrome: 1.4,
  content: 2,
} as const;
