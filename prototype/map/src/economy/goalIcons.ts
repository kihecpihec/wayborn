// The five original pixel goal icons (design/assets/goals), keyed by the server's icon names.
import type { ImageSourcePropType } from "react-native";

const icons: Record<string, ImageSourcePropType> = {
  compass: require("../../assets/ui/goals/icon-compass.png"),
  boot: require("../../assets/ui/goals/icon-boot.png"),
  loop: require("../../assets/ui/goals/icon-loop.png"),
  calendar: require("../../assets/ui/goals/icon-calendar.png"),
  xp: require("../../assets/ui/goals/icon-xp.png"),
};

export const goalIcon = (name: string): ImageSourcePropType => icons[name] ?? icons.xp;
