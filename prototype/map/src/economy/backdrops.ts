// The backdrops of the camp, as they are drawn in small, and which of them are the player's (design/places profile 18).
import type { ImageSourcePropType } from "react-native";
import type { BackdropId } from "../progression/rules";
import type { ProgressionView } from "../progression/types";

export const VIEWS: Record<BackdropId, ImageSourcePropType> = {
  sunward: require("../../assets/places/profile/view-sunward.png"),
  beacon: require("../../assets/places/profile/view-beacon.png"),
  frost: require("../../assets/places/profile/view-frost.png"),
  bloom: require("../../assets/places/profile/view-bloom.png"),
  harvest: require("../../assets/places/profile/view-harvest.png"),
  hollow: require("../../assets/places/profile/view-hollow.png"),
};

export const ownsBackdrop = (progression: ProgressionView | null, id: BackdropId) =>
  id === "sunward" || !!progression?.honors.includes(`backdrop:${id}`);
