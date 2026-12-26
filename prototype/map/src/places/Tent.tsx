// Inside the player's tent: the tent with its mirror (design/places shop 25 to 27), and for Customize the same tent with the
// open rack (design/places/wardrobe) and the character's face up close in the mirror (design/places/characters 12 to 14).
import type { ReactNode } from "react";
import { Image, View, type ImageSourcePropType } from "react-native";
import { ITEM_BOX } from "../avatar/hanging.generated";
import { itemCells } from "../avatar/itemCells";
import { itemIcon } from "../avatar/sprites";
import { Character } from "../avatar/Character";
import { places } from "../ui";
import { Figure, at, type CampLife } from "./Camp";
import { pixelated } from "./Paper";
import { useSceneScale, type PlaceArt } from "./PlaceScreen";

const scenes = {
  mirror: require("../../assets/places/profile/tent-mirror.png"),
  rack: require("../../assets/places/wardrobe/tent-rack.png"),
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

/** Where they hang on the rack: three on each of its two rods, the first at the top left (design/places/wardrobe). */
const spot = (i: number) => [4 * [10, 21, 32][i % 3] - 1, 4 * 49 + 84 * Math.floor(i / 3)] as const;
/** The pictures of these show shoes too, which don't hang: how many drawn pixels of them do. */
const HANGS: Record<string, number> = { spark_runner: 8 };

/** One of the tent's own pixels is 4 pt, and so is one of everything that hangs in it. */
function Hanging({ id, at: [x, y] }: { id: string; at: readonly [number, number] }) {
  const scale = useSceneScale();
  const size = itemCells(id) * 4;
  const [left, top, right, bottom] = ITEM_BOX[id] ?? [0, 0, 1, 1];
  const width = (right - left) * size;
  const height = Math.min((bottom - top) * size, (HANGS[id] ?? 99) * 4);
  // From the middle of its shoulders, on the tent's pixels.
  const from = x + 4 * Math.round((2 - width / 2) / 4);
  return (
    <>
      <View style={[at(scale, x, y - 8, 4, 8), { backgroundColor: places.wardrobe.hook }]} />
      <View testID={`hangs-${id}`} style={[at(scale, from, y, width, height), { overflow: "hidden" }]}>
        <Image source={itemIcon(id)} resizeMode="stretch" accessibilityIgnoresInvertColors style={[at(scale, -left * size, -top * size, size, size), pixelated]} />
      </View>
    </>
  );
}

/** Customize: the whole tent, with up to six of the player's own shirts and pants on the open rack beside them. */
export const wardrobeArt = ({ look, behind, hanging, flag }: { look: Look; behind: boolean; hanging: readonly string[]; flag?: ReactNode }): PlaceArt => ({
  source: scenes.rack, above: places.tentTop, width: 392, height: 424, scrolls: false,
  children: (scale) => (
    <>
      {hanging.slice(0, 6).map((id, i) => <Hanging key={id} id={id} at={spot(i)} />)}
      {behind ? <Character testID="from-behind" behind look={look} cell={6 * scale} left={151 * scale} top={216 * scale} /> : <Figure look={look} x={214} feet={396} px={6} />}
      {flag ? <View testID="flag-in-tent" style={at(scale, 268, 268, 77, 98)}>{flag}</View> : null}
    </>
  ),
});

/** The mirror goes on 24 pt above the frame, for a phone with a taller status bar, and starts 8 pt above it. */
const MORE = 24;
export const MIRROR_START = 8 + MORE;

/** Hair and face: twelve points a drawn pixel, the head bare, as far as the glass reaches. */
export const mirrorCloseArt = (look: Look): PlaceArt => ({
  source: scenes.mirrorClose, above: places.tentTop, width: 396, height: 432 + MORE, scrolls: false,
  children: (scale) => (
    <View testID="face-in-the-mirror" style={{ position: "absolute", left: 69 * scale, top: (196 + MIRROR_START) * scale, width: 252 * scale, height: 228 * scale, overflow: "hidden" }}>
      <Character bareHead look={look} cell={12 * scale} left={0} top={0} />
    </View>
  ),
});
