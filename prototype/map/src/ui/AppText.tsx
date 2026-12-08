import React from "react";
import { Text, type TextProps } from "react-native";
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
        { color: colors[tone] },
        align && { textAlign: align },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
