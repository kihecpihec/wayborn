// The Walk, Run and Cycle pixel figures (design/assets/activity-icons), without a tile.
import { Image } from "react-native";
import type { ActivityMode } from "../activityMode";

export const modeArt: Record<ActivityMode, number> = {
  walk: require("../../assets/ui/mode-walk-plain.png"),
  run: require("../../assets/ui/mode-run-plain.png"),
  cycle: require("../../assets/ui/mode-cycle-plain.png"),
};

export function ModeArt({ mode, size = 40 }: { mode: ActivityMode; size?: number }) {
  return <Image source={modeArt[mode]} style={{ width: size, height: size }} resizeMode="contain" accessibilityIgnoresInvertColors />;
}
