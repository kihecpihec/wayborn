// The unicorn's sheet over the Map (design/pets T01, T02, T04, T07 to T10, and 16 to 19). It covers the tab bar, so it is its own window;
// the map above it stays visible and shows the ground.
import { useMemo, useState, type ReactNode } from "react";
import { ActivityIndicator, Modal, PanResponder, ScrollView, StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { countLabel } from "../progression/model";
import { clockTime } from "../scoreboard/model";
import { usePush } from "../social/PushProvider";
import { openSystemSettings } from "../social/push";
import { AppText, Button, Icon, TextAction, color, journeys, layout, rainbow, useReduceMotion, type IconName } from "../ui";
import { leftLabel, previewLine, resultLine } from "./model";
import { petSize } from "./art";
import { PetImage } from "./PetArt";
import type { PetTrip } from "./usePetTrip";

/** The question, the trip, its result and the used-up day share one height, so the sheet never jumps between them. */
const ASKING: ReadonlySet<PetTrip["state"]> = new Set(["ready", "sent", "away", "back", "limit"]);

/** The Map's trail, straight: how much of the time has passed (design/pets T02, T04). */
function TripBar({ share }: { share: number }) {
  const [width, setWidth] = useState(0);
  // Whole art pixels of 3 pt, like the trail.
  const gone = Math.round((width * share) / 3) * 3;
  return (
    <View style={styles.bar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.barLine} onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}>
        {rainbow.map((tint) => <View key={tint} style={{ width: gone, height: 3, backgroundColor: tint }} />)}
        {width ? <PetImage art="stride" cell={42 / petSize("stride").width} style={[styles.runner, { left: gone - 22 }]} /> : null}
      </View>
    </View>
  );
}

export function PetTripSheet({ trip, recording, onHeight }: { trip: PetTrip; recording: boolean; onHeight: (height: number) => void }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const still = useReduceMotion();
  const { close, state, preview, result, away, left, limit } = trip;
  const push = usePush();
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
  /** T02 and T04: the trip under way. Its time is on the Map, on the bar and in words. */
  const underway = (title: string, note: string, actions: ReactNode) => {
    const line = `Back at ${clockTime(away!.dueAt)} with up to ${countLabel(away!.cells.length, "place")}.`;
    return (
      <>
        <View accessible accessibilityRole="header" accessibilityLabel={`${title}. ${line} ${note}`}>
          <AppText variant="setupTitle" align="center" numberOfLines={1} adjustsFontSizeToFit style={styles.title}>{title}</AppText>
          <AppText variant="explanation" tone="textSecondary" align="center" style={styles.line} testID="pet-line">{line}</AppText>
          <TripBar share={away!.share} />
          <AppText variant="mapPill" tone="textSecondary" align="center" style={styles.keepsGoing}>{note}</AppText>
        </View>
        <View style={styles.actions}>{actions}</View>
      </>
    );
  };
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
      case "back": {
        const count = result!.cells.length;
        return question(
          count ? `${countLabel(count, "place")} captured` : "No places this time",
          resultLine(result!),
          result!.returned ? `You get this trip back. ${left} left today.` : leftLabel(left),
          <Button label={count ? "Done" : "OK"} onPress={close} testID="pet-done" />,
        );
      }
      case "sent":
      case "away": {
        const title = state === "sent" ? "On its way" : `${away!.minutes} min to go`;
        const note = recording ? "Carry on. It keeps going." : state === "sent" ? "Walk on or close Wayborn. It keeps going." : "You can close Wayborn. It keeps going.";
        const alerts = state === "sent" && (push.permission === "undetermined" || push.permission === "denied");
        return underway(title, note, alerts ? (
          <>
            <Button label="Tell me when it’s back" icon="bell" testID="pet-alert"
              onPress={() => (push.permission === "denied" ? openSystemSettings() : void push.ask())} />
            {link("Not now")}
          </>
        ) : <Button label="Keep playing" onPress={close} testID="pet-done" />);
      }
      case "ready":
        return question("Send your unicorn?", `${previewLine(preview!)}. It’s back in ${Math.round(trip.lastsMs / 60_000)} min.`, leftLabel(left), (
          <>
            <Button label="Send unicorn" loading={trip.sending} onPress={trip.confirm} testID="pet-confirm" />
            {link("Cancel")}
          </>
        ));
      case "limit":
        // T10. Extra trips for Gems are not built (PET_USES).
        return question("No trips left", `You get ${limit} more at ${clockTime(trip.resetsAt)}.`, `${limit} of ${limit} used today`,
          <Button label="OK" onPress={close} />);
      case "finding":
        return notice("locate", color.info, "Finding your exact spot", "Stand still under open sky. No trip is used yet.",
          <Button variant="secondary" label="Cancel" onPress={close} />);
      case "held":
        return notice("flag", color.success, preview!.allMine ? "You hold this ground" : "Your guild holds this ground",
          "Walk on to find a place to capture. No trip was used.", <Button label="OK" onPress={close} />);
      case "returning":
        return notice(null, color.info, "Almost back", "Checking what your unicorn captured.",
          <Button variant="secondary" label="Keep playing" onPress={close} />);
      case "offline":
        return notice("offline", color.accent, "You’re offline",
          away ? "Your unicorn is back. Connect to see what it captured." : "Your unicorn needs a connection to set off. Walks still record.", (
            <>
              <Button label="Try again" onPress={trip.retry} />
              {link("Close")}
            </>
          ));
      case "failed":
        return notice("alert", color.accent, "Couldn’t send it", "Something went wrong. No trip was used.", (
          <>
            <Button label="Try again" onPress={trip.retry} />
            {link("Close")}
          </>
        ));
      case "checking":
        return notice(null, color.info, "Checking your trip", "The connection dropped. It won’t count twice.",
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
  // T01 to T10 from the sheet's edge (524): the title 24 to 60, the line 62 to 86, the faces 100 to 129, the trips
  // left 136 to 160, the action at 174 and Cancel at 234. The two-line states (16 to 19, edge 570): the title 20 to 50,
  // the text 50 to 94, the action at 128 and Close at 188.
  content: { paddingHorizontal: layout.screenMargin, minHeight: 260 },
  asking: { minHeight: 306 },
  title: { marginTop: 10, lineHeight: 36, height: 36 },
  line: { marginTop: 2, lineHeight: 24 },
  faces: { flexDirection: "row", justifyContent: "center", gap: 14, marginTop: 14 },
  left: { marginTop: 7, lineHeight: 24 },
  // T02, T04: the bar's 330 pt line at 642, 12 tall in a 3 pt casing, the unicorn's hooves 3 pt below it, the note at 664.
  bar: { marginTop: 29, marginHorizontal: 10 - 3, padding: 3, backgroundColor: journeys.deep },
  barLine: { height: 12, backgroundColor: color.surfaceSelected },
  runner: { position: "absolute", top: -27 },
  keepsGoing: { marginTop: 7, marginBottom: -1, lineHeight: 22 },
  actions: { marginTop: 14 },
  link: { minHeight: 44, marginTop: 6, alignItems: "center", justifyContent: "center" },
  notice: { flexDirection: "row", marginTop: 6 },
  noticeIcon: { width: 52, paddingLeft: 8, paddingTop: 14, alignItems: "flex-start" },
  noticeText: { flex: 1 },
  noticeTitle: { lineHeight: 30 },
  noticeBody: { minHeight: 44, lineHeight: 21 },
  noticeActions: { marginTop: 34 },
});
