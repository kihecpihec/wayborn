import { ActivityIndicator, StyleSheet } from "react-native";
import { AppText, color } from "../ui";
import { GateScreen } from "./EntryScaffold";
import { Wordmark } from "./Wordmark";

/**
 * The launch view while the saved session or onboarding progress is read: the gate of Welcome, so that Welcome comes up
 * in place (no frame draws it). No network dependency; the spinner is the platform's.
 */
export function StartupScreen() {
  return (
    <GateScreen testID="startup-screen" look="moon" end={480} over={(shorter) => <Wordmark shorter={shorter} />}>
      <ActivityIndicator size="large" color={color.accent} style={styles.spinner} />
      <AppText variant="rowValue" tone="textSecondary" align="center" accessibilityLiveRegion="polite" style={styles.label}>
        Opening your world…
      </AppText>
    </GateScreen>
  );
}

const styles = StyleSheet.create({
  spinner: { marginTop: 88, height: 40 },
  label: { marginTop: 16, marginBottom: 146 },
});
