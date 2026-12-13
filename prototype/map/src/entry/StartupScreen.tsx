import React from "react";
import { Image, StyleSheet, View } from "react-native";
import { AppText, color } from "../ui";

/**
 * Static launch view while the saved session or onboarding progress is read: no
 * animation to wait for or to reduce, and no network dependency. Not designed
 * (plan: "launch and restore screen"); uses the app icon and the wordmark type.
 */
export function StartupScreen() {
  return (
    <View style={styles.startup} testID="startup-screen">
      <Image
        source={require("../../assets/wayborn-icon.png")}
        style={styles.icon}
        accessible={false}
      />
      <AppText variant="title" align="center">
        Wayborn
      </AppText>
      <AppText variant="entrySubtitle" tone="textSecondary" accessibilityLiveRegion="polite">
        Opening your map…
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  startup: {
    flex: 1,
    backgroundColor: color.background,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  icon: { width: 76, height: 76, borderRadius: 16, marginBottom: 6 },
});
