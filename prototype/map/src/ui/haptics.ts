// Haptic vocabulary from DESIGN_GUIDELINES §2: selection on tab and segment changes,
// light impact on primary actions, success only after server confirmation, error on
// failure. Never fire reward haptics on local estimates.
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

// Haptics are a courtesy: a device without a Taptic Engine, Low Power Mode or a
// failed native call must never break the action that triggered them.
function fire(effect: () => Promise<void>) {
  if (Platform.OS === "web") return;
  effect().catch(() => {});
}

export const haptics = {
  selection: () => fire(() => Haptics.selectionAsync()),
  primaryAction: () =>
    fire(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** A loop just captured ground (design/places map 36): three buzzes, to be felt in a pocket. Not the confirmed success. */
  captured: () => {
    for (const wait of [0, 170, 340])
      setTimeout(() => fire(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)), wait);
  },
  /** Only after the server confirms a result. */
  confirmed: () =>
    fire(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    ),
  /** GPS still unreliable after 60 s (D18): the search continues. */
  attention: () =>
    fire(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
    ),
  failure: () =>
    fire(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
    ),
};
