// The pixel goal icons (design/assets/goals), keyed by the server's icon names. The server's
// "boot" shows the red high-top.
import type { ImageSourcePropType } from "react-native";

const icons: Record<string, ImageSourcePropType> = {
  compass: require("../../assets/ui/goals/icon-compass.png"),
  boot: require("../../assets/ui/goals/icon-shoe.png"),
  loop: require("../../assets/ui/goals/icon-loop.png"),
  steps: require("../../assets/ui/goals/icon-steps.png"),
  signpost: require("../../assets/ui/goals/icon-signpost.png"),
  map: require("../../assets/ui/goals/icon-map.png"),
  binoculars: require("../../assets/ui/goals/icon-binoculars.png"),
  loops: require("../../assets/ui/goals/icon-loops.png"),
  land: require("../../assets/ui/goals/icon-land.png"),
  calendar: require("../../assets/ui/goals/icon-calendar.png"),
  xp: require("../../assets/ui/goals/icon-xp.png"),
  firefly: require("../../assets/clothes/items/firefly_lantern.png"),
};

/** The same pictures torn along the edge of a collected note: what stays on the board and what falls with the button. */
const torn: Record<string, readonly [ImageSourcePropType, ImageSourcePropType]> = {
  compass: [require("../../assets/places/goals/week/torn-compass.png"), require("../../assets/places/goals/week/fallen-compass.png")],
  boot: [require("../../assets/places/goals/week/torn-shoe.png"), require("../../assets/places/goals/week/fallen-shoe.png")],
  loop: [require("../../assets/places/goals/week/torn-loop.png"), require("../../assets/places/goals/week/fallen-loop.png")],
  steps: [require("../../assets/places/goals/week/torn-steps.png"), require("../../assets/places/goals/week/fallen-steps.png")],
  signpost: [require("../../assets/places/goals/week/torn-signpost.png"), require("../../assets/places/goals/week/fallen-signpost.png")],
  map: [require("../../assets/places/goals/week/torn-map.png"), require("../../assets/places/goals/week/fallen-map.png")],
  binoculars: [require("../../assets/places/goals/week/torn-binoculars.png"), require("../../assets/places/goals/week/fallen-binoculars.png")],
  loops: [require("../../assets/places/goals/week/torn-loops.png"), require("../../assets/places/goals/week/fallen-loops.png")],
  land: [require("../../assets/places/goals/week/torn-land.png"), require("../../assets/places/goals/week/fallen-land.png")],
};

/** Null for a picture this app has no torn halves of: the note is then torn without one. */
export const tornIcon = (name: string) => torn[name] ?? null;

export const goalIcon = (name: string): ImageSourcePropType => icons[name] ?? icons.xp;
