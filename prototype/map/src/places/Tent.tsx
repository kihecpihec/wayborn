// Inside the player's tent: the whole tent with its mirror (design/places shop 25 to 27), and for Customize two scenes up close
// (design/places/characters 07 to 14): the character on the rug, from the front or from behind, and their face in the mirror.
import { View, type ImageSourcePropType } from "react-native";
import { Character } from "../avatar/Character";
import { places } from "../ui";
import { Figure, type CampLife } from "./Camp";
import { useSceneScale, type PlaceArt } from "./PlaceScreen";

const scenes = {
  mirror: require("../../assets/places/profile/tent-mirror.png"),
  tentClose: require("../../assets/places/profile/tent-close.png"),
  mirrorClose: require("../../assets/places/profile/mirror-close.png"),
} satisfies Record<string, ImageSourcePropType>;
type Look = CampLife["look"];

/** The mirror shows what you wear. */
export function tentArt({ look, entrance = null, anchor = 144 }: { look: Look; entrance?: string | null; anchor?: number }): PlaceArt {
  return { source: scenes.mirror, above: places.tentTop, width: 392, height: 424, anchor, scrolls: true, children: () => <Inside look={look} entrance={entrance} /> };
}

function Inside({ look, entrance }: { look: Look; entrance: string | null }) {
  const scale = useSceneScale();
  return (
    <>
      <Character testID="mirror" look={look} cell={3 * scale} left={48 * scale} top={240 * scale} style={{ opacity: 0.55 }} />
      <Figure look={look} x={199} feet={388} entrance={entrance} />
    </>
  );
}

/** Both pictures go on 24 pt above the frame, for a phone with a taller status bar. */
const MORE = 24;

/** 07 to 11: eight points a drawn pixel. */
export const tentCloseArt = (look: Look, behind: boolean, anchor: number): PlaceArt => ({
  source: scenes.tentClose, above: places.tentTop, width: 392, height: 424 + MORE, anchor: anchor + MORE, scrolls: true,
  children: (scale) => behind
    ? <Character testID="from-behind" behind look={look} cell={8 * scale} left={111 * scale} top={(168 + MORE) * scale} />
    : <Figure look={look} x={195} feet={408 + MORE} px={8} />,
});

/** 12 to 14: twelve points a drawn pixel, the head bare, as far as the glass reaches. */
export const mirrorCloseArt = (look: Look, anchor: number): PlaceArt => ({
  source: scenes.mirrorClose, above: places.tentTop, width: 396, height: 432 + MORE, anchor: anchor + 8 + MORE, scrolls: true,
  children: (scale) => (
    <View testID="face-in-the-mirror" style={{ position: "absolute", left: 69 * scale, top: (196 + 8 + MORE) * scale, width: 252 * scale, height: 228 * scale, overflow: "hidden" }}>
      <Character bareHead look={look} cell={12 * scale} left={0} top={0} />
    </View>
  ),
});
