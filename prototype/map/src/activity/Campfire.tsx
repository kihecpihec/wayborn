// The camp at night (design/places activity): the fire, who sits at it and the sky above. It is the top of the scrolling
// content, so Journal and Friends each bring their own fire while the header stays the same.
import { useEffect, useState, type ReactNode } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { useIsFocused } from "expo-router";
import { Character } from "../avatar/Character";
import { BODY } from "../avatar/person";
import type { Wearing } from "../avatar/sprites";
import { LivingPet } from "../pets/PetArt";
import { pixelated } from "../places/Paper";
import { useSceneScale, type PlaceArt } from "../places/PlaceScreen";
import { useEconomy } from "../economy/EconomyProvider";
import { AppText, Tap, color, places, useReduceMotion } from "../ui";

/** Behind the header; the fire's own picture continues it. */
export const nightSky: PlaceArt = { source: require("../../assets/places/activity/sky.png"), width: 390, height: 156, anchor: 152, above: places.nightTop, scrolls: true };

const art = {
  solo: require("../../assets/places/activity/fire.png"),
  friends: require("../../assets/places/activity/fire-friends.png"),
  cold: require("../../assets/places/activity/fire-cold.png"),
} satisfies Record<string, ImageSourcePropType>;
/** The sky over the friends' fire: the upper 132 pt of its picture, 390 pt wide. */
export const friendsSky = art.friends;
const shadows = { lit: require("../../assets/places/activity/shadow-lit.png"), cold: require("../../assets/places/activity/shadow-cold.png") };
const flames = [require("../../assets/places/activity/flame-2.png"), require("../../assets/places/activity/flame-3.png")];
const FLICKER_MS = 200;

/** Frame coordinates: the scene is 390 x 516 and its header ends at 152. */
export const HEADER_END = 152;
const SCENE_END = 516;

/** Seats by the x of their shadow, in drawn pixels. */
const seats = { farLeft: { x: 10, shadow: 14 }, left: { x: 79, shadow: 37 }, right: { x: 259, shadow: 97 }, farRight: { x: 325, shadow: 119 } } as const;
export type Seat = keyof typeof seats;

/** `lift` moves the fire up under the header on a short phone and with large text; the sky gets lower. */
export function Campfire({ fire, lift = 0, headerEnd = HEADER_END, children }: {
  fire: keyof typeof art; lift?: number;
  /** The frame's y of the header's lower edge: 100 without a switch. */
  headerEnd?: number; children?: ReactNode;
}) {
  const scale = useSceneScale();
  return (
    <View style={[styles.scene, { height: (SCENE_END - headerEnd - lift) * scale }]} testID={`campfire-${fire}`}>
      <View style={{ position: "absolute", left: 0, top: -(headerEnd + lift) * scale, width: 390 * scale, height: SCENE_END * scale }}>
        <Image source={art[fire]} resizeMode="stretch" style={[{ position: "absolute", left: 0, top: 156 * scale, width: 390 * scale, height: 360 * scale }, pixelated]} accessibilityIgnoresInvertColors />
        {fire === "cold" ? null : <Flame scale={scale} />}
        {lift ? <View style={[styles.underHeader, { top: (headerEnd + lift) * scale }]} /> : null}
        {children}
      </View>
    </View>
  );
}

/** Flickers in three frames while the tab is on screen; still with Reduce Motion. */
function Flame({ scale }: { scale: number }) {
  const focused = useIsFocused();
  const moving = !useReduceMotion() && focused;
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (!moving) return;
    const timer = setInterval(() => setFrame((n) => (n + 1) % 3), FLICKER_MS);
    return () => clearInterval(timer);
  }, [moving]);
  return flames.map((source, i) => (
    <Image key={i} source={source} resizeMode="stretch" accessibilityIgnoresInvertColors
      style={[{ position: "absolute", left: 162 * scale, top: 351 * scale, width: 78 * scale, height: 129 * scale, opacity: moving && frame === i + 1 ? 1 : 0 }, pixelated]} />
  ));
}

function Shadow({ at, cold }: { at: number; cold?: boolean }) {
  const scale = useSceneScale();
  return <Image source={cold ? shadows.cold : shadows.lit} resizeMode="stretch" accessibilityIgnoresInvertColors
    style={[{ position: "absolute", left: (at - 10) * 3 * scale, top: 480 * scale, width: 63 * scale, height: 18 * scale }, pixelated]} />;
}

/** Someone at the fire, with a name over them when others sit there too. `marked`: the zone in the sky is theirs. */
export function Sitting({ seat, look, name, marked = false, cold, onPress }: {
  seat: Seat; look: Wearing; name?: string; marked?: boolean; cold?: boolean;
  /** Opens their profile. */
  onPress?: () => void;
}) {
  const scale = useSceneScale();
  const { x, shadow } = seats[seat];
  return (
    <>
      <Shadow at={shadow} cold={cold} />
      <Character look={look} cell={3 * scale} left={x * scale} top={(489 - BODY.height * 3) * scale} />
      {name ? (
        <View style={[styles.tagRow, { left: (x - 2) * scale, top: 372 * scale, width: 67 * scale }]} pointerEvents="none">
          <View style={[styles.tag, marked && styles.tagMarked]}>
            <AppText variant="nameTag" tone={marked ? "textOnGold" : "textPrimary"} chrome numberOfLines={1}>{name}</AppText>
          </View>
        </View>
      ) : null}
      {/* Over the character and the name, as wide as the seat. The scene itself stays still. */}
      {onPress ? (
        <Tap dim={false} accessibilityRole="link" accessibilityLabel={`${name}’s profile`} onPress={onPress}
          style={{ position: "absolute", left: (x - 2) * scale, top: 368 * scale, width: 67 * scale, height: 134 * scale }} />
      ) : null}
    </>
  );
}

/** The player, and the unicorn unless it is away on a trip. */
export function You({ cold, withPet = true, name }: { cold?: boolean; withPet?: boolean; name?: string }) {
  const scale = useSceneScale();
  const { look, pet, petTrip } = useEconomy();
  const beside = withPet && pet && !petTrip?.state.away;
  return (
    <>
      <Sitting seat="left" look={look} cold={cold} name={name} />
      {beside ? (
        <>
          <Shadow at={seats.right.shadow} cold={cold} />
          <LivingPet art="mini" cell={3 * scale} style={{ position: "absolute", left: 263 * scale, top: 438 * scale }} />
        </>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  scene: { overflow: "hidden" },
  underHeader: { position: "absolute", left: 0, right: 0, height: 48, backgroundImage: `linear-gradient(180deg, ${places.headerNight}, ${places.headerNight}00)` },
  tagRow: { position: "absolute", height: 22, alignItems: "center" },
  tag: { maxWidth: "100%", height: 22, paddingHorizontal: 9, borderRadius: 7, justifyContent: "center", backgroundColor: places.nameTag },
  tagMarked: { backgroundColor: color.info },
});
