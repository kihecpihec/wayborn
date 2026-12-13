// Glass chrome for floating map controls, chips, notices, the HUD and panels
// (DESIGN_GUIDELINES §2-3: "glass chrome for floating map controls"; foundation L1).
//
//   iOS 26+ with the Liquid Glass API: the system GlassView, tinted navy for contrast.
//   iOS before 26 and web: a dark system blur under the translucent navy fill.
//   Android, and whenever Reduce Transparency is on: the translucent or opaque navy fill only.
//
// Never put a GlassView under an ancestor with opacity below 1 (expo-glass-effect docs);
// pressed states here change a child overlay instead.
import React, { useEffect, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { BlurView } from "expo-blur";
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import { color } from "./tokens";

function liquidGlassSupported() {
  if (Platform.OS !== "ios") return false;
  try {
    return isGlassEffectAPIAvailable() && isLiquidGlassAvailable();
  } catch {
    return false;
  }
}

const liquidGlass = liquidGlassSupported();

/** True while the system asks for less transparency (iOS); glass then becomes opaque navy. */
export function useReduceTransparency() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    if (Platform.OS !== "ios") return;
    let live = true;
    void AccessibilityInfo.isReduceTransparencyEnabled().then((on) => live && setReduce(on));
    const sub = AccessibilityInfo.addEventListener("reduceTransparencyChanged", setReduce);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

/**
 * True while the system asks for reduced motion (iOS, Android and the browser's
 * prefers-reduced-motion). Game motion then becomes an instant change (DESIGN_GUIDELINES,
 * Motion): the map camera jumps instead of gliding, and tiles and zoom do not animate.
 */
export function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((on) => live && setReduce(on), () => undefined);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduce);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

export type GlassSurfaceProps = ViewProps & {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Corner radius; glass is always clipped to it. */
  radius: number;
  /** glass: chips, buttons, HUD (#12203aB8). panel: notices and floating panels (#12203aEB). */
  tone?: "glass" | "panel";
  /** Draw the 1 pt light stroke of the page 03 glass components. */
  stroke?: boolean;
};

export function GlassSurface({
  children,
  style,
  radius,
  tone = "glass",
  stroke = true,
  ...rest
}: GlassSurfaceProps) {
  const reduce = useReduceTransparency();
  const fill = tone === "panel" ? color.surfacePanel : color.surfaceGlass;
  const frame = [
    { borderRadius: radius, overflow: "hidden" as const },
    stroke && { borderWidth: 1, borderColor: color.strokeGlass },
    style,
  ];
  if (reduce)
    return (
      <View {...rest} style={[frame, { backgroundColor: color.surfaceSheet }]}>
        {children}
      </View>
    );
  if (liquidGlass)
    return (
      <GlassView
        {...rest}
        glassEffectStyle="regular"
        colorScheme="dark"
        tintColor={tone === "panel" ? "#12203acc" : "#12203a99"}
        style={frame}
      >
        {children}
      </GlassView>
    );
  return (
    <View {...rest} style={[frame, Platform.OS === "android" && { backgroundColor: fill }]}>
      {Platform.OS !== "android" && (
        <>
          <BlurView
            intensity={Platform.OS === "web" ? 40 : 60}
            tint={Platform.OS === "ios" ? "systemChromeMaterialDark" : "dark"}
            style={StyleSheet.absoluteFill}
          />
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: fill }]} />
        </>
      )}
      {children}
    </View>
  );
}
