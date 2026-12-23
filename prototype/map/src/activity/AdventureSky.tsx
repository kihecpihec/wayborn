// The sky over the fire for one of the player's own adventures: the route this phone recorded, or only the captured
// ground when another phone did, or plain stars (design/places activity 01 to 05).
import { useCallback, useEffect, useMemo, useState } from "react";
import { Animated, Platform, StyleSheet, View } from "react-native";
import { useSceneScale } from "../places/PlaceScreen";
import { zoneBlocks } from "../territory/overlay";
import { useReduceMotion } from "../ui";
import { SKY_ROWS, constellation, zoneInStars } from "./constellation";
import { RouteInStars, ZoneInSky } from "./PixelSky";
import { useOwnTrail, type JournalEntry } from "./useJournal";

const FADE_MS = 240;
/** The route's rows start here in the frame. */
const TOP = 132;

/** Each adventure's route draws itself the first time it is opened in this run of the app. */
const drawn = new Set<string>();

/** `lift`: how far the fire moved up, so the route gets a lower sky. */
export function AdventureSky({ entry, lift = 0 }: { entry: JournalEntry; lift?: number }) {
  const [old, setOld] = useState<JournalEntry | null>(null);
  const [now, setNow] = useState(entry);
  if (now.id !== entry.id) {
    setOld(now);
    setNow(entry);
  }
  useEffect(() => {
    if (!old) return;
    const timer = setTimeout(() => setOld(null), FADE_MS);
    return () => clearTimeout(timer);
  }, [old]);
  return (
    <>
      {old && old.id !== entry.id ? <Layer key={old.id} entry={old} lift={lift} leaves /> : null}
      <Layer key={entry.id} entry={entry} lift={lift} />
    </>
  );
}

/** One adventure's sky; it fades out over the next one. */
function Layer({ entry, lift, leaves = false }: { entry: JournalEntry; lift: number; leaves?: boolean }) {
  const reduce = useReduceMotion();
  const [opacity] = useState(() => new Animated.Value(reduce ? 1 : 0));
  useEffect(() => {
    if (reduce) {
      opacity.setValue(leaves ? 0 : 1);
      return;
    }
    const motion = Animated.timing(opacity, { toValue: leaves ? 0 : 1, duration: FADE_MS, useNativeDriver: Platform.OS !== "web" });
    motion.start();
    return () => motion.stop();
  }, [opacity, leaves, reduce]);
  return <Animated.View style={[StyleSheet.absoluteFill, { opacity }]}><Sky entry={entry} lift={lift} /></Animated.View>;
}

function Sky({ entry, lift }: { entry: JournalEntry; lift: number }) {
  const scale = useSceneScale();
  const px = 3 * scale;
  const { id, look, captured } = entry;
  const trail = useOwnTrail(id);
  const rows = SKY_ROWS - Math.round(lift / 3);
  const route = useMemo(() => (trail ? constellation(trail, look, captured, { rows }) : null), [trail, look, captured, rows]);
  const zone = useMemo(
    () => (trail && !route && captured.length ? zoneInStars(zoneBlocks(captured, 18, 11), 58, Math.max(20, 34 - Math.round(lift / 6))) : null),
    [trail, route, captured, lift],
  );
  const [draws] = useState(() => !drawn.has(id));
  const onDrawn = useCallback(() => void drawn.add(id), [id]);
  if (route)
    return (
      <View style={{ position: "absolute", left: 0, top: (TOP + lift) * scale, width: 390 * scale, height: rows * px }}>
        <RouteInStars key={look} route={route} look={look} px={px} draws={draws} onDrawn={onDrawn} />
      </View>
    );
  if (zone)
    return (
      <View style={{ position: "absolute", left: (195 * scale) - (zone.width * px) / 2, top: (231 + lift / 2) * scale - (zone.height * px) / 2 }}>
        <ZoneInSky zone={zone} owner="own" px={px} testID="sky-zone" />
      </View>
    );
  return null;
}
