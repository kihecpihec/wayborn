import { type ReactNode } from "react";
import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { AppText } from "./AppText";
import { GlassSurface } from "./Glass";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { Appear } from "./motion";
import type { NoticeTone } from "./statusAppearance";
import { color, layout, radius, shadow } from "./tokens";
import { usePlaceTheme } from "./placeTheme";

type SurfaceProps = ViewProps & {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Flat navy screen. */
export function ScreenBackground({ children, style, ...rest }: SurfaceProps) {
  const place = usePlaceTheme();
  return (
    <View {...rest} style={[styles.screen, place && { backgroundColor: place.background }, style]}>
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

/** "Loading…" for a read that takes a moment. A quick one is over before the line would show, so it never flickers. */
export function LoadingText({ children = "Loading…" }: { children?: ReactNode }) {
  return (
    <Appear delay={180} rise={0}>
      <AppText tone="textSecondary" accessibilityLiveRegion="polite">
        {children}
      </AppText>
    </Appear>
  );
}

/** Raised translucent surface: grouped lists, reward rows, identity cards. */
export function RaisedSurface({ children, style, ...rest }: SurfaceProps) {
  const place = usePlaceTheme();
  return (
    <View {...rest} style={[styles.raised, place && { backgroundColor: place.surface }, style]}>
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
    <GlassSurface {...rest} radius={radius.panel} tone="panel" style={[styles.panel, style]}>
      {children}
    </GlassSurface>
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
