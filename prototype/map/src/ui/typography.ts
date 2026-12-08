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
  title: display(28), // Settings title, sheet title
  stat: display(26), // Native / Stat value
  level: display(18), // Player chip "LV 12"
  cardReward: display(20), // confirmed card XP
  // Functional (Nunito)
  primaryButton: body(800, 18, 1.25),
  secondaryButton: body(800, 17, 1.25),
  bannerDetail: body(800, 17, 1.25),
  rewardValue: body(800, 17, 1.25),
  placeholderTitle: body(800, 20), // M2-15 "Guilds are on the way"
  cardTitle: body(800, 16),
  sectionHeader: body(800, 15),
  noticeTitle: body(800, 15),
  rowLabel: body(700, 16),
  fieldValue: body(600, 16),
  googleLabel: body(600, 16),
  rowValue: body(600, 15),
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
