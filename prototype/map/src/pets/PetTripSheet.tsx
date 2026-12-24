// The unicorn's trip on the Map (design/places map 29 to 31; design/pets T01 to T10): it says in its own bubble what it can
// capture, how long it still needs and what it brought home. The map behind it shows the ground.
import { useEffect, useState, type ReactNode } from "react";
import { BackHandler, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { countLabel } from "../progression/model";
import { clockTime } from "../scoreboard/model";
import { usePush } from "../social/PushProvider";
import { openSystemSettings } from "../social/push";
import { AppText, MapSymbol, MapTalk, SymbolRow, places, rainbow, type MapSymbolName } from "../ui";
import { leftLabel, previewLine, resultLine } from "./model";
import { petSize } from "./art";
import { PetImage } from "./PetArt";
import type { PetTrip } from "./usePetTrip";

/** The Map's trail, straight: how much of the time has passed (design/places map 30). */
function TripBar({ share }: { share: number }) {
  const [width, setWidth] = useState(0);
  // Whole art pixels of 3 pt, like the trail.
  const gone = Math.round((width * share) / 3) * 3;
  return (
    <View style={styles.bar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.barLine} onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}>
        {rainbow.map((tint) => <View key={tint} style={{ width: gone, height: 2, backgroundColor: tint }} />)}
        {width ? <PetImage art="stride" cell={34 / petSize("stride").width} style={[styles.runner, { left: Math.max(0, Math.min(gone, width - 14) - 18) }]} /> : null}
      </View>
    </View>
  );
}

type Said = { title: string; line: string; under?: ReactNode; spoken?: string; actions: ReactNode; alert?: boolean };

export function PetTripSheet({ trip, recording }: { trip: PetTrip; recording: boolean }) {
  const { close, state, preview, result, away, left, limit } = trip;
  const push = usePush();
  // Android's back closes the trip, not the app.
  useEffect(() => {
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      close();
      return true;
    });
    return () => back.remove();
  }, [close]);
  // Symbols and no words, like every button of the Map; the label is what a screen reader says.
  const main = (symbol: MapSymbolName, label: string, onPress: () => void, extra?: { loading?: boolean; testID?: string }) => <MapSymbol symbol={symbol} label={label} onPress={onPress} {...extra} />;
  const leave = (label: string) => <MapSymbol symbol="cross" label={label} onPress={close} />;
  const trips = (note: string) => (
    <View style={styles.trips}>
      <View style={styles.faces} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {Array.from({ length: limit }, (_, i) => <PetImage key={i} art="face" cell={26 / petSize("face").width} style={i >= left && styles.used} />)}
      </View>
      <AppText variant="mapPill" tone="textInk" style={styles.note} testID="pet-left">{note}</AppText>
    </View>
  );

  const said = ((): Said => {
    switch (state) {
      case "back": {
        const count = result!.cells.length;
        return {
          title: count ? `${countLabel(count, "cell")} captured!` : "No cells this time",
          line: resultLine(result!),
          under: trips(result!.returned ? `You get this trip back. ${left} left today.` : leftLabel(left)),
          actions: main("check", count ? "Done" : "OK", close, { testID: "pet-done" }),
        };
      }
      case "sent":
      case "away": {
        const note = recording ? "Carry on. It keeps going." : state === "sent" ? "Walk on or close Wayborn. It keeps going." : "You can close Wayborn. It keeps going.";
        const alerts = state === "sent" && (push.permission === "undetermined" || push.permission === "denied");
        return {
          title: state === "sent" ? "On my way!" : `${away!.minutes} min to go`,
          line: `Back at ${clockTime(away!.dueAt)} with up to ${countLabel(away!.cells.length, "cell")}.`,
          under: (
            <>
              <TripBar share={away!.share} />
              {state === "sent" ? <AppText variant="rowDetail" style={styles.keepsGoing}>{note}</AppText> : null}
            </>
          ),
          spoken: note,
          actions: alerts ? (
            <>
              {leave("Not now")}
              {main("bell", "Tell me when it’s back", () => (push.permission === "denied" ? openSystemSettings() : void push.ask()), { testID: "pet-alert" })}
            </>
          ) : main("check", "Keep playing", close, { testID: "pet-done" }),
        };
      }
      case "ready":
        return {
          title: "Send your unicorn?",
          line: `${previewLine(preview!)}. It’s back in ${Math.round(trip.lastsMs / 60_000)} min.`,
          under: trips(leftLabel(left)),
          actions: (
            <>
              {leave("Cancel")}
              {main("check", "Send unicorn", trip.confirm, { loading: trip.sending, testID: "pet-confirm" })}
            </>
          ),
        };
      case "limit":
        // T10. Extra trips for Gems are not built (PET_USES).
        return { title: "No trips left", line: `You get ${limit} more at ${clockTime(trip.resetsAt)}.`, under: trips(`${limit} of ${limit} used today`), actions: main("check", "OK", close) };
      case "finding":
        return { title: "Finding your exact spot…", line: "Stand still under open sky. No trip is used yet.", actions: leave("Cancel") };
      case "held":
        return {
          title: preview!.allMine ? "You hold this ground" : "Your guild holds this ground",
          line: "Walk on to find cells to capture. No trip was used.",
          actions: main("check", "OK", close),
        };
      case "returning":
        return { title: "Almost back", line: "Checking what your unicorn captured.", actions: main("check", "Keep playing", close) };
      case "offline":
        return {
          alert: true,
          title: "You’re offline",
          line: away ? "Your unicorn is back. Connect to see what it captured." : "Your unicorn needs a connection to set off. Walks still record.",
          actions: (
            <>
              {leave("Close")}
              {main("retry", "Try again", trip.retry)}
            </>
          ),
        };
      case "failed":
        return {
          alert: true,
          title: "Couldn’t send it",
          line: "Something went wrong. No trip was used.",
          actions: (
            <>
              {leave("Close")}
              {main("retry", "Try again", trip.retry)}
            </>
          ),
        };
      case "checking":
        return { title: "Checking your trip", line: "The connection dropped. It won’t count twice.", actions: main("check", "Keep playing", close) };
    }
  })();

  return (
    <View testID="pet-sheet" accessibilityViewIsModal>
      <MapTalk big alert={said.alert} face={<PetImage art="face" cell={42 / petSize("face").width} />} title={said.title} body={said.line} spoken={said.spoken} bodyTestID="pet-line">
        {said.under}
      </MapTalk>
      <SymbolRow style={styles.actions}>{said.actions}</SymbolRow>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { height: 80, marginTop: 8 },
  trips: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 5 },
  faces: { flexDirection: "row", gap: 6 },
  used: { opacity: 0.3 },
  note: { flexShrink: 1, lineHeight: 20 },
  // The rainbow in its ink casing, the unicorn running at its end.
  bar: { marginTop: 18, marginBottom: 6, padding: 2, backgroundColor: places.ink },
  barLine: { height: 8, backgroundColor: places.map.bubbleEdge },
  runner: { position: "absolute", top: -18 },
  keepsGoing: { color: places.map.words },
});
