// The adventure as a line from its start to its flag, with a tent where it rested (design/places map 19 to 28).
import { StyleSheet, View } from "react-native";
import { AppText, MapImage, color, places } from "../ui";
import { timingWords, type Timing } from "./timing";

export const dayTime = (at: number) => new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/** Room for the tent and the dashes beside it. */
const REST = 56;

export function Timeline({ timing }: { timing: Timing }) {
  const { value, note } = timingWords(timing);
  const { startedAt, endedAt, pauseAt } = timing;
  const from = dayTime(startedAt);
  const to = dayTime(endedAt);
  const words = note.endsWith("paused") ? `${value} active, ${note}` : `${note}: ${value}`;
  // The tent keeps a piece of the line on both sides.
  const rest = pauseAt === null ? null : Math.min(0.9, Math.max(0.1, pauseAt));
  return (
    <View testID="adventure-timeline" accessible accessibilityLabel={`Start ${from}, end ${to}. ${words}`}>
      <View style={styles.track}>
        <View style={styles.start} />
        <View style={[styles.line, { flex: rest ?? 1 }]} />
        {rest === null ? null : (
          <>
            <View style={styles.rest}>
              <View style={styles.dash} />
              <MapImage source={require("../../assets/places/map/tent-mini.png")} width={32} height={28} style={styles.tent} />
              <View style={styles.dash} />
            </View>
            <View style={[styles.line, { flex: 1 - rest }]} />
          </>
        )}
        <MapImage source={require("../../assets/places/map/flag-mini.png")} width={20} height={24} style={styles.flag} />
      </View>
      <View style={styles.words}>
        <View style={styles.side}>
          <AppText variant="sceneName" numberOfLines={1} adjustsFontSizeToFit>{from}</AppText>
          <AppText variant="figureLabel" tone="textSecondary">Start</AppText>
        </View>
        <View style={styles.middle}>
          <AppText variant="pushedTitle" align="center" numberOfLines={1} adjustsFontSizeToFit>{value}</AppText>
          <AppText variant="figureLabel" tone="textSecondary" align="center">{note}</AppText>
        </View>
        <View style={[styles.side, styles.end]}>
          <AppText variant="sceneName" align="right" numberOfLines={1} adjustsFontSizeToFit>{to}</AppText>
          <AppText variant="figureLabel" tone="textSecondary" align="right">End</AppText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: "row", alignItems: "center", height: 30 },
  start: { width: 14, height: 14, marginLeft: 2, marginRight: 1, borderWidth: 2, borderColor: places.ink, backgroundColor: "#fffefb" },
  line: { height: 6, backgroundColor: color.accent },
  rest: { width: REST, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 4 },
  tent: { marginTop: -6 },
  dash: { width: 4, height: 2, backgroundColor: color.textSecondary },
  flag: { marginLeft: 2, marginTop: -14 },
  words: { flexDirection: "row", alignItems: "flex-start" },
  side: { flex: 1 },
  end: { alignItems: "flex-end" },
  middle: { flex: 1.6, marginTop: -1 },
});
