import React, { type ReactNode } from "react";
import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { AppText } from "./AppText";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import type { NoticeTone } from "./statusAppearance";
import { color, layout, radius, shadow } from "./tokens";

type SurfaceProps = ViewProps & {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Navy screen with the top backdrop glow used by Activity and Settings. */
export function ScreenBackground({ children, style, ...rest }: SurfaceProps) {
  return (
    <View {...rest} style={[styles.screen, style]}>
      <View pointerEvents="none" style={styles.glow} />
      {children}
    </View>
  );
}

/** List card surface (`M2 / Adventure card` body). */
export function Card({ children, style, ...rest }: SurfaceProps) {
  return (
    <View {...rest} style={[styles.card, style]}>
      {children}
    </View>
  );
}

/** Raised translucent surface: grouped lists, reward rows, identity cards. */
export function RaisedSurface({ children, style, ...rest }: SurfaceProps) {
  return (
    <View {...rest} style={[styles.raised, style]}>
      {children}
    </View>
  );
}

/**
 * Non-modal floating panel above the tab bar (paused M2-04, recovery M2-14).
 * The map and tabs stay usable around it.
 */
export function FloatingPanel({ children, style, ...rest }: SurfaceProps) {
  return (
    <View {...rest} style={[styles.panel, style]}>
      {children}
    </View>
  );
}

/**
 * Content of a sheet (34 pt top corners, grabber, display title), as in the M2-06
 * completion sheet. Presentation and detents belong to the native form sheet route
 * (Expo Router `presentation: "formSheet"`), added with native navigation (plan step 3).
 */
export function SheetSurface({
  title,
  children,
  style,
  showGrabber = true,
  ...rest
}: SurfaceProps & { title?: string; showGrabber?: boolean }) {
  return (
    <View {...rest} style={[styles.sheet, style]}>
      {showGrabber && (
        <View style={styles.grabber} accessibilityElementsHidden />
      )}
      {title && (
        <AppText variant="title" accessibilityRole="header">
          {title}
        </AppText>
      )}
      {children}
    </View>
  );
}

export type IconTileProps = {
  icon: IconName;
  /** large: 36 pt tinted (notices, banners, rewards). small: 30 pt solid (settings rows). */
  size?: "large" | "small";
  tone?: NoticeTone;
  /** Solid background for small tiles (Settings colours). */
  fill?: string;
};

const tileTint = {
  accent: color.accentTint,
  danger: color.dangerTint,
  neutral: color.surfaceRaised,
};
const tileIcon = {
  accent: color.accent,
  danger: color.danger,
  neutral: color.textSecondary,
};

export function IconTile({
  icon,
  size = "large",
  tone = "accent",
  fill,
}: IconTileProps) {
  const small = size === "small";
  return (
    <View
      style={[
        small ? styles.tileSmall : styles.tile,
        {
          backgroundColor: fill ?? (small ? color.tileNeutral : tileTint[tone]),
        },
      ]}
    >
      <Icon
        name={icon}
        size={small ? 18 : 20}
        color={small ? color.textPrimary : tileIcon[tone]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  glow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 420,
    backgroundImage: `linear-gradient(180deg, ${color.backgroundGlow} 0%, #16243e00 100%)`,
  },
  card: {
    backgroundColor: color.surfaceCard,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: color.strokeCard,
    padding: 14,
    gap: 8,
  },
  raised: {
    backgroundColor: color.surfaceRaised,
    borderRadius: radius.group,
    overflow: "hidden",
  },
  panel: {
    backgroundColor: color.surfaceSheet,
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: color.strokeSheet,
    boxShadow: shadow.sheet,
    padding: layout.screenMargin,
    gap: 12,
  },
  sheet: {
    backgroundColor: color.surfaceSheet,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: color.strokeSheet,
    boxShadow: shadow.sheet,
    paddingHorizontal: layout.screenMargin,
    paddingTop: 24,
    paddingBottom: layout.screenMargin,
    gap: 12,
  },
  grabber: {
    position: "absolute",
    top: 9,
    alignSelf: "center",
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: color.grabber,
  },
  tile: {
    width: 36,
    height: 36,
    borderRadius: radius.tile,
    alignItems: "center",
    justifyContent: "center",
  },
  tileSmall: {
    width: 30,
    height: 30,
    borderRadius: radius.tileSmall,
    alignItems: "center",
    justifyContent: "center",
  },
});
