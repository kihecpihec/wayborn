import { View } from "react-native";
import { useSceneScale } from "../places/PlaceScreen";
import { AppText } from "../ui";

/** WAYBORN in the night sky (design/places onboarding 01 at y 92; 22 at y 26 on a small phone, whose scene is shorter). */
export function Wordmark({ shorter }: { shorter: number }) {
  const scale = useSceneScale();
  return (
    <View accessible accessibilityRole="header" accessibilityLabel="Wayborn" style={{ marginTop: Math.max(6, 44 - shorter * 0.27) }}>
      <AppText variant="gateWordmark" align="center" numberOfLines={1} chrome style={shorter > 60 ? { fontSize: 52 * scale, lineHeight: 63 * scale } : { fontSize: 58 * scale, lineHeight: 70 * scale }}>WAYBORN</AppText>
    </View>
  );
}
