// Inside the player's tent (design/places profile 16, 17, 20 and shop 25 to 27): a mirror or a rail with the pieces they
// are not wearing, and the character on the rug.
import { Image, type ImageSourcePropType } from "react-native";
import { hangingCell, isClothes, itemCells, itemHeight } from "../avatar/itemCells";
import { Character } from "../avatar/Character";
import { itemIcon } from "../avatar/sprites";
import { places } from "../ui";
import { Figure, type CampLife } from "./Camp";
import { pixelated } from "./Paper";
import { useSceneScale, type PlaceArt } from "./PlaceScreen";

const scenes = {
  mirror: require("../../assets/places/profile/tent-mirror.png"),
  rail: require("../../assets/places/profile/tent.png"),
} satisfies Record<string, ImageSourcePropType>;

/** Where the two hangers are: the middle of each piece. A single one hangs in the middle of the rail. */
const HANGERS = [51, 107] as const;
/** The lower edge of the hooks, and the lid of the chest with the middle of what lies on it. */
const HOOK = 236;
const LID = { x: 322, y: 304 } as const;

/**
 * `rail`: the items that hang there, two at most; without it the mirror stands in its place and shows what you wear.
 * `chest`: a hat that is set aside for a moment.
 */
export function tentArt({ look, rail, chest = null, entrance = null, anchor = 144 }: {
  look: CampLife["look"]; rail?: readonly string[]; chest?: string | null; entrance?: string | null; anchor?: number;
}): PlaceArt {
  return {
    source: rail ? scenes.rail : scenes.mirror, above: places.tentTop, width: 392, height: 424, anchor, scrolls: true,
    children: () => <Inside look={look} rail={rail} chest={chest} entrance={entrance} />,
  };
}

function Inside({ look, rail, chest, entrance }: { look: CampLife["look"]; rail?: readonly string[]; chest: string | null; entrance: string | null }) {
  const scale = useSceneScale();
  const thing = (id: string, testID: string, x: number, y: number, cell: number) => {
    const size = itemCells(id) * cell;
    return (
      <Image key={id} testID={testID} source={itemIcon(id)} resizeMode="contain" accessibilityIgnoresInvertColors
        style={[{ position: "absolute", left: (x - size / 2) * scale, top: (y - size / 2) * scale, width: size * scale, height: size * scale }, pixelated]} />
    );
  };
  return (
    <>
      {rail ? rail.slice(0, HANGERS.length).map((id, i) => {
        const cell = hangingCell(id);
        return thing(id, `rail-${id}`, rail.length > 1 ? HANGERS[i] : (HANGERS[0] + HANGERS[1]) / 2, isClothes(id) ? HOOK + (itemHeight(id) * cell) / 2 : 260, cell);
      }) : (
        <Character testID="mirror" look={look} cell={3 * scale} left={48 * scale} top={240 * scale} style={{ opacity: 0.55 }} />
      )}
      {chest ? thing(chest, "on-the-chest", LID.x, LID.y - itemHeight(chest) * 2, 4) : null}
      <Figure look={look} x={199} feet={388} entrance={entrance} />
    </>
  );
}
