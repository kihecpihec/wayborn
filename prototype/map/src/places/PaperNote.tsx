// The paper note over the tab bar (design/places/wardrobe): what the chosen thing costs or takes, and beside the words the
// symbols for what can be done about it. Without anything to do there are only the words.
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, PixelBox, places } from "../ui";
import { useLargeText } from "./PlaceScreen";

export function PaperNote({ testID, title, line, done = null, alert = false, picture, ground, children }: {
  testID?: string; title: string; line?: string | null;
  /** 0 to 1: a bar between the title and the line. */
  done?: number | null;
  alert?: boolean;
  picture?: ReactNode;
  /** The place's own colour, so nothing shows between the note and the tab bar. */
  ground: string;
  children?: ReactNode;
}) {
  const large = useLargeText();
  return (
    <View testID={testID} style={styles.over}>
      <View style={[styles.ground, { backgroundColor: ground }]} />
      <PixelBox kind="paper" outline={places.boxes.outline} style={[styles.note, large && styles.noteLarge]}>
        <View style={styles.said}>
          {picture ? <View style={styles.picture}>{picture}</View> : null}
          <View style={styles.words} accessible accessibilityRole={alert ? "alert" : undefined} accessibilityLiveRegion="polite" accessibilityLabel={[title, line].filter(Boolean).join(". ").replace("..", ".")}>
            <AppText variant="stripTitle" tone="textInk">{title}</AppText>
            {done === null ? null : <View style={styles.track}><View style={[styles.done, { width: `${Math.round(done * 100)}%` }]} /></View>}
            {line ? <AppText variant="stripLine" style={styles.line}>{line}</AppText> : null}
          </View>
        </View>
        {children ? <View style={styles.actions}>{children}</View> : null}
      </PixelBox>
    </View>
  );
}

/** A few words that come and go by themselves: "Saved". */
export function PaperToast({ words, testID }: { words: string; testID?: string }) {
  return (
    <View style={styles.toast} pointerEvents="none">
      <PixelBox kind="paper" outline={places.boxes.outline} style={styles.toastBox}>
        <AppText testID={testID} accessibilityLiveRegion="polite" variant="stripLine" tone="textInk" chrome numberOfLines={1}>{words}</AppText>
      </PixelBox>
    </View>
  );
}

const styles = StyleSheet.create({
  over: { paddingHorizontal: 12, paddingBottom: 8 },
  ground: { position: "absolute", left: 0, right: 0, top: "50%", bottom: -200, pointerEvents: "none" },
  note: { minHeight: 92, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12, paddingTop: 12, paddingBottom: 16 },
  noteLarge: { flexDirection: "column", alignItems: "stretch" },
  said: { flexGrow: 1, flexShrink: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  words: { flex: 1 },
  line: { color: places.map.words },
  track: { height: 10, borderRadius: 2, marginTop: 6, marginBottom: 5, overflow: "hidden", backgroundColor: places.wardrobe.noteTrack },
  done: { height: 10, backgroundColor: places.bar.ready },
  picture: { width: 66, height: 66, borderRadius: 6, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: places.wardrobe.notePicture },
  actions: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 8 },
  toast: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  toastBox: { minHeight: 36, justifyContent: "center", paddingHorizontal: 16, paddingBottom: 2 },
});
