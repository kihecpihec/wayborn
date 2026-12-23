import { Platform, Text, type TextProps } from "react-native";
import { usePlaceTheme } from "./placeTheme";
import { color as colors, type ColorRole } from "./tokens";
import {
  assertDisplaySafe,
  maxFontScale,
  typography,
  type TypographyVariant,
} from "./typography";

export type AppTextProps = TextProps & {
  variant?: TypographyVariant;
  /** A semantic colour role from tokens.ts. */
  tone?: ColorRole;
  /** Fixed-height chrome (chips, banners) caps Dynamic Type growth. */
  chrome?: boolean;
  align?: "left" | "center" | "right";
};

// A single line on the web is "nowrap", which collapses the designs' spaced separators ("PINNED   /   LOOPKEEPER");
// native text keeps every space already.
const keepSpaces = { whiteSpace: "pre" } as object;

/** The only text primitive for design-system UI. */
export function AppText({
  variant = "body",
  tone = "textPrimary",
  chrome = false,
  align,
  style,
  children,
  ...rest
}: AppTextProps) {
  const place = usePlaceTheme();
  if (__DEV__ && typeof children === "string")
    assertDisplaySafe(variant, children);
  return (
    <Text
      maxFontSizeMultiplier={
        chrome ? maxFontScale.chrome : maxFontScale.content
      }
      {...rest}
      style={[
        typography[variant],
        { color: place && tone === "textSecondary" ? place.textSecondary : colors[tone] },
        align && { textAlign: align },
        rest.numberOfLines === 1 && Platform.OS === "web" && keepSpaces,
        style,
      ]}
    >
      {children}
    </Text>
  );
}
