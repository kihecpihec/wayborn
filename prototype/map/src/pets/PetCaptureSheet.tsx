// The capture sheet over the Map (design/pets 07, 08, 10, 11, 16 to 19). It covers the tab bar, so it is its own window;
// the map above it stays visible and shows the places in question.
import { useMemo, type ReactNode } from "react";
import { ActivityIndicator, Modal, PanResponder, ScrollView, StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { countLabel } from "../progression/model";
import { clockTime } from "../scoreboard/model";
import { AppText, Button, Icon, TextAction, color, layout, useReduceMotion, type IconName } from "../ui";
import { leftLabel, previewLine } from "./model";
import { PetImage } from "./PetArt";
import type { PetCapture } from "./usePetCapture";

/** The question, its answer and the used-up day share one height, so the sheet never jumps between them. */
const ASKING: ReadonlySet<PetCapture["state"]> = new Set(["ready", "captured", "limit"]);

export function PetCaptureSheet({ capture, onHeight }: { capture: PetCapture; onHeight: (height: number) => void }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const still = useReduceMotion();
  const { close, state, preview, receipt, left, limit } = capture;
  const drag = useMemo(
    () => PanResponder.create({ onStartShouldSetPanResponder: () => true, onPanResponderRelease: (_, gesture) => { if (gesture.dy > 30) close(); } }),
    [close],
  );
  const link = (label: string) => (
    <View style={styles.link}>
      <TextAction label={label} tone="textPrimary" onPress={close} />
    </View>
  );
  const question = (title: string, line: string, note: string, actions: ReactNode) => (
    <>
      <View accessible accessibilityRole="header" accessibilityLabel={`${title}. ${line}. ${note}`} accessibilityLiveRegion="polite">
        <AppText variant="setupTitle" align="center" numberOfLines={1} adjustsFontSizeToFit style={styles.title}>{title}</AppText>
        <AppText variant="explanation" tone="textSecondary" align="center" style={styles.line} testID="pet-line">{line}</AppText>
        <View style={styles.faces}>
          {Array.from({ length: limit }, (_, i) => <PetImage key={i} art="face" cell={1.7} off={i >= left} />)}
        </View>
        <AppText variant="mapPill" align="center" style={styles.left} testID="pet-left">{note}</AppText>
      </View>
      <View style={styles.actions}>{actions}</View>
    </>
  );
  const notice = (icon: IconName | null, tint: string, title: string, body: string, actions: ReactNode) => (
    <>
      <View style={styles.notice} accessible accessibilityRole="alert" accessibilityLabel={`${title}. ${body}`} accessibilityLiveRegion="polite">
        <View style={styles.noticeIcon}>{icon ? <Icon name={icon} size={26} color={tint} /> : <ActivityIndicator color={tint} animating={!still} hidesWhenStopped={false} />}</View>
        <View style={styles.noticeText}>
          <AppText variant="pathName" style={styles.noticeTitle}>{title}</AppText>
          <AppText variant="explanation" tone="textSecondary" style={styles.noticeBody}>{body}</AppText>
        </View>
      </View>
      <View style={styles.noticeActions}>{actions}</View>
    </>
  );

  const content = (() => {
    switch (state) {
      case "captured": {
        const count = receipt!.cells.length;
        return question(`${countLabel(count, "place")} captured`, count === 1 ? "It’s yours until someone takes it." : "They’re yours until someone takes them.", leftLabel(left),
          <Button label="Done" onPress={close} testID="pet-done" />);
      }
      case "ready":
        return question("Capture here?", previewLine(preview!), leftLabel(left), (
          <>
            <Button label={`Capture ${countLabel(preview!.targets.length, "place")}`} loading={capture.sending} onPress={capture.confirm} testID="pet-confirm" />
            {link("Cancel")}
          </>
        ));
      case "limit":
        // Frame 11 without its Gem button until PET_USES exists.
        return question("No free captures left", `You get ${limit} more at ${clockTime(capture.resetsAt)}.`, `${limit} of ${limit} used today`,
          <Button variant="secondary" label="Close" onPress={close} />);
      case "finding":
        return notice("locate", color.info, "Finding your exact spot", "Stand still under open sky. No capture is used yet.",
          <Button variant="secondary" label="Cancel" onPress={close} />);
      case "held":
        return notice("flag", color.success, preview!.allMine ? "You hold this ground" : "Your guild holds this ground",
          "Walk on to find a place to capture. No capture was used.", <Button label="OK" onPress={close} />);
      case "offline":
        return notice("offline", color.accent, "You’re offline", "Your unicorn needs a connection to capture. Walks still record.", (
          <>
            <Button label="Try again" onPress={capture.retry} />
            {link("Close")}
          </>
        ));
      case "failed":
        return notice("alert", color.accent, "Couldn’t capture", "Something went wrong. No capture was used.", (
          <>
            <Button label="Try again" onPress={capture.retry} />
            {link("Close")}
          </>
        ));
      case "checking":
        return notice(null, color.info, "Checking your capture", "The connection dropped. You won’t be charged twice.",
          <Button variant="secondary" label="Keep playing" onPress={close} />);
    }
  })();

  return (
    <Modal transparent visible animationType={still ? "none" : "slide"} onRequestClose={close}>
      <View style={styles.window} pointerEvents="box-none">
        <View
          testID="pet-sheet"
          accessibilityViewIsModal
          style={styles.sheet}
          onLayout={(event: LayoutChangeEvent) => onHeight(event.nativeEvent.layout.height)}
        >
          <View {...drag.panHandlers} style={styles.handle} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View style={styles.grabber} />
          </View>
          {/* Large text scrolls instead of pushing the actions off the screen. */}
          <ScrollView bounces={false} style={{ maxHeight: height * 0.7 }}
            contentContainerStyle={[styles.content, ASKING.has(state) && styles.asking, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
            {content}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  window: { flex: 1, justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: color.background },
  handle: { height: 14, paddingTop: 10, alignItems: "center" },
  grabber: { width: 40, height: 4, borderRadius: 3, backgroundColor: color.separator },
  // 07, 08, 11 from the sheet's edge (524): the title 24 to 60, the line 62 to 86, the faces 100 to 129, the captures
  // left 136 to 160, the action at 174 and Cancel at 234. The two-line states (16 to 19, edge 570): the title 20 to 50,
  // the text 50 to 94, the action at 128 and Close at 188.
  content: { paddingHorizontal: layout.screenMargin, minHeight: 260 },
  asking: { minHeight: 306 },
  title: { marginTop: 10, lineHeight: 36, height: 36 },
  line: { marginTop: 2, lineHeight: 24 },
  faces: { flexDirection: "row", justifyContent: "center", gap: 14, marginTop: 14 },
  left: { marginTop: 7, lineHeight: 24 },
  actions: { marginTop: 14 },
  link: { minHeight: 44, marginTop: 6, alignItems: "center", justifyContent: "center" },
  notice: { flexDirection: "row", marginTop: 6 },
  noticeIcon: { width: 52, paddingLeft: 8, paddingTop: 14, alignItems: "flex-start" },
  noticeText: { flex: 1 },
  noticeTitle: { lineHeight: 30 },
  noticeBody: { minHeight: 44, lineHeight: 21 },
  noticeActions: { marginTop: 34 },
});
