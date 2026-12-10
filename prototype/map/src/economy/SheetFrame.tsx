// A native form sheet's content; the browser has no form sheet, so it draws one (as in SET-08).
import React, { type ReactNode } from "react";
import { Platform, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { color, layout, radius } from "../ui";

export function SheetFrame({ testID, scroll = false, children }: { testID: string; scroll?: boolean; children: ReactNode }) {
  const bottom = Math.max(useSafeAreaInsets().bottom, 16);
  const content = (
    <View style={[styles.content, { paddingBottom: bottom }]} testID={testID}>
      {children}
    </View>
  );
  const body = scroll ? <ScrollView bounces={false}>{content}</ScrollView> : content;
  if (Platform.OS !== "web") return <View style={[styles.native, scroll && styles.fill]}>{body}</View>;
  return (
    <View style={styles.webScrim}>
      <View style={styles.webSheet}>
        <View style={styles.grabber} />
        {body}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  native: { backgroundColor: color.surfaceSheet },
  fill: { flex: 1 },
  content: { paddingHorizontal: layout.screenMargin, paddingTop: 22, gap: 12 },
  webScrim: { flex: 1, justifyContent: "flex-end", backgroundColor: "#0a122466" },
  webSheet: {
    maxHeight: "92%",
    backgroundColor: color.surfaceSheet,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: color.strokeSheet,
  },
  grabber: { alignSelf: "center", marginTop: 9, width: 36, height: 5, borderRadius: 3, backgroundColor: color.grabber },
});
