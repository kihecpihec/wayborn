// The words under a fire with nothing to tell yet (design/places activity 07, 12 to 14, 18, 20, 22), and the card for
// something the player has to finish first (08).
import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { AppText, Appear, Button, Icon, color, layout, usePlaceTheme } from "../ui";

/** `pixel`: a place of its own, in Jersey 20; otherwise something that can change any moment. */
export function FireMessage({ title, line, pixel = false, action, children, testID, style }: {
  title: string; line: string; pixel?: boolean; action?: ReactNode; children?: ReactNode; testID?: string; style?: StyleProp<ViewStyle>;
}) {
  return (
    <Appear style={[styles.message, style]} testID={testID}>
      <AppText variant={pixel ? "placeTitle" : "adventureTitle"} align="center" accessibilityRole="header">{title}</AppText>
      <View style={styles.lineBox}>
        <AppText variant="placeLine" tone="textSecondary" align="center" style={styles.line}>{line}</AppText>
      </View>
      {action ? <View style={styles.action}>{action}</View> : null}
      {children}
    </Appear>
  );
}

export function FireNotice({ title, body, action, testID }: { title: string; body: string; action: { label: string; onPress: () => void }; testID?: string }) {
  const place = usePlaceTheme();
  return (
    <View style={[styles.notice, { backgroundColor: place?.surface }]} testID={testID} accessibilityRole="alert">
      <View style={styles.noticeHead}>
        <Icon name="warning" size={21} color={color.accent} />
        <AppText variant="rowLabel" style={styles.grow}>{title}</AppText>
      </View>
      <View style={styles.noticeBody}>
        <AppText variant="rowDetail" tone="textSecondary" style={styles.grow}>{body}</AppText>
        <Button compact label={action.label} onPress={action.onPress} style={styles.noticeAction} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  message: { paddingTop: 16, paddingHorizontal: layout.screenMargin },
  lineBox: { marginTop: 11, alignItems: "center" },
  line: { maxWidth: 270 },
  action: { marginTop: 25 },
  grow: { flex: 1 },
  notice: { borderRadius: 16, paddingLeft: 16, paddingRight: 12, paddingTop: 14, paddingBottom: 14 },
  noticeHead: { flexDirection: "row", alignItems: "center", gap: 11 },
  noticeBody: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 32, marginTop: 6 },
  noticeAction: { alignSelf: "center", minHeight: 44, minWidth: 88, borderRadius: 12, paddingHorizontal: 14 },
});
