// The campfire over an adventure's result (design/places map 19 to 26). The player's own route stands in the stars: gold and
// drawing itself while it is sent, dashed while it waits, broken when it was not accepted, whole once Wayborn confirmed it.
// How much is already sent is not known, so the drawing repeats and never stands for a share. Decorative: the words below say it.
import { useEffect, useMemo, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { Campfire, You, nightSky } from "../activity/Campfire";
import { SKY_ROWS, constellation, zoneInStars, type RouteLook } from "../activity/constellation";
import { RouteInStars, ZoneInSky } from "../activity/PixelSky";
import type { Trail } from "./trail";
import { pixelated } from "../places/Paper";
import { useSceneScale } from "../places/PlaceScreen";
import { zoneBlocks } from "../territory/overlay";
import { places } from "../ui";

/** How far the fire moves up in the frame. */
const LIFT = 93;
/** The frame's y of the header's lower edge. */
const HEADER = 100;
const SENDING_MS = 2600;
/** A drawn route rests a moment before it starts again. */
const REST_MS = 700;

export type ResultSky = { trail: Trail | undefined; captured: readonly string[] };

export function ResultFire({ sky, look, sending = false, small = false, headerEnd }: {
  sky: ResultSky;
  look: RouteLook;
  /** On its way to the server: the fire burns and the route keeps drawing itself. */
  sending?: boolean;
  /** Highest up, so the rewards have room. */
  small?: boolean;
  /** Where the header ends on this phone. */
  headerEnd: number;
}) {
  const scale = useSceneScale();
  const lit = sending || look === "confirmed";
  const top = headerEnd - HEADER * scale;
  // design/places map 19: the fire stands higher than in the Journal, under a lower sky.
  const rows = small ? 62 : SKY_ROWS - LIFT / 3;
  const px = (small ? 2 : 3) * scale;
  const shape: RouteLook = sending ? "confirmed" : look;
  const { trail, captured } = sky;
  const route = useMemo(() => (trail ? constellation(trail, shape, look === "confirmed" ? captured : [], { rows }) : null), [trail, shape, look, captured, rows]);
  // Recorded on another phone: only the ground it took is known here.
  const zone = useMemo(() => (trail && !route && captured.length ? zoneInStars(zoneBlocks(captured, 18, 11), 58, 34) : null), [trail, route, captured]);
  const [round, setRound] = useState(0);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    if (!sending || !drawn) return;
    const timer = setTimeout(() => {
      setDrawn(false);
      setRound((n) => n + 1);
    }, REST_MS);
    return () => clearTimeout(timer);
  }, [sending, drawn]);
  return (
    <>
      <View style={[styles.behind, { height: headerEnd + 60 * scale }]} pointerEvents="none">
        {top > 0 ? <View style={{ height: top + 1, backgroundColor: places.nightTop }} /> : null}
        <Image source={nightSky.source} resizeMode="stretch" accessibilityIgnoresInvertColors style={[{ position: "absolute", top, left: 0, width: 390 * scale, height: 156 * scale }, pixelated]} />
      </View>
      <View style={styles.wide} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Campfire fire={lit ? "solo" : "cold"} headerEnd={HEADER} lift={small ? 176 : LIFT}><You cold={!lit} withPet={lit} /></Campfire>
      </View>
      <View style={[styles.sky, { top: top + (small ? 58 : 112) * scale, height: rows * px }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {route ? (
          <View style={{ width: 130 * px, height: rows * px }}>
            <RouteInStars key={`${shape}-${sending ? round : "still"}`} route={route} look={shape} px={px} draws={sending || look === "confirmed"} ms={sending ? SENDING_MS : undefined}
              onDrawn={sending ? () => setDrawn(true) : undefined} />
          </View>
        ) : zone ? (
          <View style={{ marginTop: (rows * px - zone.height * px) / 2 }}><ZoneInSky zone={zone} owner="own" px={px} testID="sky-zone" /></View>
        ) : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  behind: { position: "absolute", top: 0, left: -20, right: -20, overflow: "hidden", zIndex: -1 },
  wide: { marginHorizontal: -20 },
  sky: { position: "absolute", left: -20, right: -20, alignItems: "center" },
});
