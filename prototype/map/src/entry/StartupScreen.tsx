import { ActivityIndicator, StyleSheet, View } from "react-native";
import { AppText, color } from "../ui";
import { WelcomeHero } from "./EntryArt";

/**
 * design/journeys A00: the launch view while the saved session or onboarding progress is
 * read. No network dependency; the spinner is the platform's.
 */
export function StartupScreen() {
  return (
    <View style={styles.startup} testID="startup-screen">
      <WelcomeHero />
      <ActivityIndicator size="large" color={color.accent} style={styles.spinner} />
      <AppText variant="explanation" tone="textSecondary" align="center" accessibilityLiveRegion="polite" style={styles.label}>
        Opening your world…
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  startup: { flex: 1, backgroundColor: color.background },
  // The spinner at 599, the label at 645.
  spinner: { marginTop: 93, height: 36 },
  label: { marginTop: 13, lineHeight: 40, paddingHorizontal: 22 },
});
