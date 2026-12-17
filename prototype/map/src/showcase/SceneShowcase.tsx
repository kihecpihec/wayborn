// The whole 160 × 100 scene with the feet at (80, 87), as the simplified screens draw it
// (design/simplicity/HANDOFF.md): 390 × 244 pt full width on Profile, 350 × 219 pt inset.
// It measures its width so the scene and the wearer keep those proportions on every device.
import { useState } from "react";
import { StyleSheet, View, useWindowDimensions, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import { layout, radius } from "../ui/tokens";
import { CharacterShowcase, type ShowcaseProps } from "./CharacterShowcase";

export type SceneShowcaseProps = Omit<ShowcaseProps, "height" | "footInset" | "footX" | "fade" | "cell"> & {
  /** Edge to edge, cancelling the screen margin. */
  bleed?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
};

export function SceneShowcase({ bleed = false, style, containerStyle, ...props }: SceneShowcaseProps) {
  const screen = useWindowDimensions().width;
  const [measured, setMeasured] = useState(0);
  const width = measured || screen - (bleed ? 0 : layout.screenMargin * 2);
  const height = Math.round(width * 0.625);
  return (
    <View
      style={[bleed ? styles.bleed : styles.inset, containerStyle]}
      onLayout={(event: LayoutChangeEvent) => setMeasured(event.nativeEvent.layout.width)}
    >
      <CharacterShowcase
        {...props}
        height={height}
        footInset={Math.round(height * 0.13)}
        // Whole points per sprite pixel: 7 on a full-width 390 pt scene, 6 on a 350 pt one.
        cell={Math.max(3, Math.floor(width * 0.018))}
        style={[styles.plain, bleed ? styles.square : styles.rounded, style]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -layout.screenMargin },
  inset: { alignSelf: "stretch" },
  plain: { borderWidth: 0 },
  square: { borderRadius: 0 },
  rounded: { borderRadius: radius.card },
});
