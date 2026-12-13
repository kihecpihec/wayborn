import { SymbolView } from "expo-symbols";
import React from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { icons, type IconName } from "./icons";
import { color as colors } from "./tokens";

export type IconProps = {
  name: IconName;
  size?: number;
  color?: string;
  weight?: "regular" | "medium" | "semibold" | "bold";
  style?: StyleProp<ViewStyle>;
};

/**
 * A native interface icon (SF Symbol on iOS, Material Symbol on Android and web).
 * Icons are decorative: the control that contains one carries the accessible label.
 */
export function Icon({
  name,
  size = 22,
  color = colors.textPrimary,
  weight = "semibold",
  style,
}: IconProps) {
  return (
    <SymbolView
      name={icons[name]}
      size={size}
      tintColor={color}
      weight={weight}
      resizeMode="scaleAspectFit"
      // Keeps layout stable if a symbol is unavailable on an older OS version.
      fallback={<View style={{ width: size, height: size }} />}
      style={[{ width: size, height: size }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    />
  );
}
