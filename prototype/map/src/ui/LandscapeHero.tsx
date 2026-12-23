// A full-width pixel landscape that fades into the screen, with a round state mark at its foot
// (design/journeys T03, 47, 48, M12). The art is existing backdrop artwork, drawn pixelated.
import type { ReactNode } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";
import { AppText } from "./AppText";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { usePlaceTheme } from "./placeTheme";
import { color } from "./tokens";

export function LandscapeHero({
  source, height, fadeTop, fadeBottom, icon, mark = 72, markTop = 0, iconSize = 34, iconColor = color.info, markContent, children, style,
}: {
  source: ImageSourcePropType;
  height: number;
  /** Heights of the fades from and into the screen background. */
  fadeTop: number;
  fadeBottom: number;
  /** The round state mark; none on the sign-in bands (design/journeys A02, A03). */
  icon?: IconName;
  /** Diameter of the round mark and its top inside the landscape. */
  mark?: number;
  markTop?: number;
  iconSize?: number;
  iconColor?: string;
  /** Drawn in the mark instead of an icon, e.g. a spinner (A07). */
  markContent?: ReactNode;
  /** Drawn over the art, e.g. the explorer standing in it (design/journeys 42). */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  // The art fades into the ground of the place the screen belongs to.
  const ground = usePlaceTheme()?.background ?? color.background;
  return (
    <View style={[styles.landscape, { height }, style]}>
      <Image
        source={source}
        resizeMode="cover"
        style={[styles.art, { imageRendering: "pixelated" } as object]}
        accessibilityIgnoresInvertColors
      />
      <View style={[styles.fadeTop, { height: fadeTop, backgroundImage: `linear-gradient(180deg, ${ground}, ${ground}00)` }]} />
      <View style={[styles.fadeBottom, { height: fadeBottom, backgroundImage: `linear-gradient(180deg, ${ground}00, ${ground})` }]} />
      {icon || markContent ? (
        <View style={[styles.mark, { top: markTop, width: mark, height: mark, borderRadius: mark / 2, backgroundColor: ground }]}>
          {markContent ?? <Icon name={icon!} size={iconSize} color={iconColor} />}
        </View>
      ) : null}
      {children}
    </View>
  );
}

/**
 * An empty or ended state under a pushed or tab header (design/journeys 57, J06, E06, E07): the landscape with
 * its round mark, a pixel title, one centred explanation and an optional way forward 28 pt lower.
 */
export function LandscapeState({
  source, icon, title, line, action, lineBox = 67, style, testID,
}: {
  source: ImageSourcePropType;
  icon: IconName;
  title: string;
  line: string;
  action?: ReactNode;
  /** Height of the frame's explanation box; the text is centred in it. */
  lineBox?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  return (
    <View style={style} testID={testID}>
      <LandscapeHero source={source} height={218} fadeTop={82.8} fadeBottom={109} icon={icon} mark={72} markTop={132} />
      <AppText variant="promptTitle" align="center" accessibilityRole="header" style={styles.stateTitle}>
        {title}
      </AppText>
      <View style={[styles.stateLine, { minHeight: lineBox }]}>
        <AppText variant="explanation" tone="textSecondary" align="center" style={styles.stateText}>
          {line}
        </AppText>
      </View>
      {action ? <View style={styles.stateAction}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  landscape: { marginHorizontal: -20 },
  art: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" },
  fadeTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  fadeBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
  stateTitle: { marginTop: 2, lineHeight: 40 },
  stateLine: { marginTop: 4, justifyContent: "center", paddingHorizontal: 2 },
  stateText: { lineHeight: 18 },
  stateAction: { marginTop: 28 },
  mark: { position: "absolute", alignSelf: "center", alignItems: "center", justifyContent: "center" },
});
