// Inside the player's tent (design/places profile 16, 17, 20 and shop 25 to 27): a mirror or a rail with the pieces they
// are not wearing, and the character on the rug.
import { Image, type ImageSourcePropType } from "react-native";
import { itemCells } from "../avatar/itemCells";
import { itemIcon, largeSprite } from "../avatar/sprites";
import { places } from "../ui";
import { Figure, type CampLife } from "./Camp";
import { pixelated } from "./Paper";
import { useSceneScale, type PlaceArt } from "./PlaceScreen";

const scenes = {
  mirror: require("../../assets/places/profile/tent-mirror.png"),
  rail: require("../../assets/places/profile/tent.png"),
} satisfies Record<string, ImageSourcePropType>;

/** Where the two hangers are: the middle of each piece, and the y its art starts at. */
const HANGERS = [51, 107] as const;

/** `rail`: the items that hang there, two at most; without it the mirror stands in its place and shows what you wear. */
export function tentArt({ look, rail, entrance = null, anchor = 144 }: {
  look: CampLife["look"]; rail?: readonly string[]; entrance?: string | null; anchor?: number;
}): PlaceArt {
  return {
    source: rail ? scenes.rail : scenes.mirror, above: places.tentTop, width: 392, height: 424, anchor, scrolls: true,
    children: () => <Inside look={look} rail={rail} entrance={entrance} />,
  };
}

function Inside({ look, rail, entrance }: { look: CampLife["look"]; rail?: readonly string[]; entrance: string | null }) {
  const scale = useSceneScale();
  return (
    <>
      {rail ? rail.slice(0, HANGERS.length).map((id, i) => {
        const size = itemCells(id) * 4;
        return (
          <Image key={id} testID={`rail-${id}`} source={itemIcon(id)} resizeMode="contain" accessibilityIgnoresInvertColors
            style={[{ position: "absolute", left: (HANGERS[i] - size / 2) * scale, top: (260 - size / 2) * scale, width: size * scale, height: size * scale }, pixelated]} />
        );
      }) : (
        <Image testID="mirror" source={largeSprite(look)} resizeMode="stretch" accessibilityIgnoresInvertColors
          style={[{ position: "absolute", left: 48 * scale, top: 252 * scale, width: 63 * scale, height: 78 * scale, opacity: 0.55 }, pixelated]} />
      )}
      <Figure look={look} x={199} feet={388} entrance={entrance} />
    </>
  );
}
