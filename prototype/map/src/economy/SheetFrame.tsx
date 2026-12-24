// A native form sheet's content; the browser has no form sheet, so it draws one (as in SET-08).
import { type ReactNode } from "react";
import { Platform, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { color, layout, radius } from "../ui";

export function SheetFrame({ testID, scroll = false, surface, handle, children }: {
  testID: string;
  scroll?: boolean;
  /** The sheet's fill when a frame draws it lighter than the screen (design/places frontier 35). */
  surface?: string;
  /** The handle's colour on that fill. */
  handle?: string;
  children: ReactNode;
}) {
  const fill = surface ? { backgroundColor: surface } : null;
  const bottom = Math.max(useSafeAreaInsets().bottom, 16);
  const content = (
    <View style={[styles.content, scroll && styles.grow, { paddingBottom: bottom + (scroll ? 18 : 0) }]} testID={testID}>
      {children}
    </View>
  );
  // Content grows to the sheet's height, so a screen can keep its action at the bottom.
  const body = scroll ? <ScrollView bounces={false} contentContainerStyle={styles.grow}>{content}</ScrollView> : content;
  // A scrolling sheet is a native "modal" page sheet (see the item route in the signed-in layout):
  // UIKit gives it a full-height screen, so a plain flex:1 frame and ScrollView are reliable. The
  // short sheets use "formSheet" with fitToContents, whose content must size itself.
  if (Platform.OS !== "web") {
    if (!scroll) return <View style={[styles.native, fill]}>{body}</View>;
    return (
      <View style={[styles.native, styles.fill, fill]}>
        <View style={[styles.grabber, handle ? { backgroundColor: handle } : null]} />
        {body}
      </View>
    );
  }
  return (
    <View style={styles.webScrim}>
      <View style={[styles.webSheet, scroll && styles.webTall, fill]}>
        <View style={[styles.grabber, handle ? { backgroundColor: handle } : null]} />
        {body}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  native: { backgroundColor: color.surfaceSheet },
  fill: { flex: 1 },
  grow: { flexGrow: 1 },
  // As a native page sheet: nearly the full height of the screen.
  webTall: { height: "92%" },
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
