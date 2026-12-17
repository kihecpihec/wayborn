// The approved illustrated states (S01 to S05): a saved scene, one status mark, a pixel title and a plain sentence.
import type { ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { goalIcon } from "../economy/goalIcons";
import { useEconomy } from "../economy/EconomyProvider";
import { CharacterShowcase } from "../showcase/CharacterShowcase";
import { AppText, Button, Icon, color, type IconName } from "../ui";
import { Actions, ItemStage } from "./parts";

export function ProgressState({
  stage = "compass", mark, title, body, action, testID, children,
}: {
  /** The compass for account-wide states, the character for states about their own collection. */
  stage?: "compass" | "character";
  mark: IconName | "loading";
  title: string;
  body: string;
  action?: { label: string; icon: IconName; onPress: () => void };
  testID?: string;
  children?: ReactNode;
}) {
  const economy = useEconomy();
  return (
    <View style={styles.state} testID={testID}>
      {stage === "compass" ? (
        <ItemStage images={[goalIcon("compass")]} backdrop={economy.backdrop} height={188} label="Compass" />
      ) : (
        <CharacterShowcase look={economy.look} backdrop={economy.backdrop} height={188} footInset={26} cell={5} still />
      )}
      <View style={styles.mark}>
        {mark === "loading" ? <ActivityIndicator color={color.accent} accessibilityLabel="Loading" />
          : <Icon name={mark} size={30} color={mark === "alert" ? color.textDanger : color.accent} />}
      </View>
      <AppText variant="windowHeading" align="center" accessibilityRole="header">{title}</AppText>
      <AppText variant="cardTitle" tone="textSecondary" align="center">{body}</AppText>
      {children}
      {action ? <Actions><Button label={action.label} icon={action.icon} onPress={action.onPress} /></Actions> : null}
    </View>
  );
}

/** S01 and S02: progression has not been read on this device yet. Nothing is invented while it is missing. */
export function ProgressUnavailable({ what, plain = false }: { what: string; /** The level screen's own offline state. */ plain?: boolean }) {
  const { status, refresh } = useEconomy();
  if (plain)
    return (
      <View style={styles.plain} testID={status === "loading" ? "progress-loading" : "progress-offline"}>
        <View style={styles.plainMark}>
          {status === "loading" ? <ActivityIndicator size="large" color={color.accent} accessibilityLabel="Loading" />
            : <Icon name="cloudOff" size={60} color={color.accent} />}
        </View>
        <AppText variant="sheetTitle" align="center" accessibilityRole="header">{status === "loading" ? "Checking your progress" : "No saved progress"}</AppText>
        <AppText variant="cardTitle" tone="textSecondary" align="center">
          {status === "loading" ? "Loading your confirmed XP and rewards." : `Connect to check ${what}.`}
        </AppText>
        {status === "loading" ? null : (
          <View style={styles.retry}><Button variant="secondary" label="Try again" onPress={() => void refresh()} /></View>
        )}
      </View>
    );
  return status === "loading" ? (
    <ProgressState testID="progress-loading" mark="loading" title="Checking your progress" body="Loading your confirmed XP and rewards." />
  ) : (
    <ProgressState testID="progress-offline" mark="cloudOff" title="No saved progress yet"
      body={`Connect to load ${what} on this device. Your earlier adventures are safe.`}
      action={{ label: "Retry", icon: "retry", onPress: () => void refresh() }} />
  );
}

/** S04: the server no longer agrees that this piece can be worn. */
export function CollectionStale({ onRefreshed }: { onRefreshed: () => void }) {
  const economy = useEconomy();
  return (
    <ProgressState testID="collection-stale" stage="character" mark="uploading" title="Collection out of date"
      body="Your saved look is unchanged. Refresh before trying to equip this item again."
      action={{ label: "Refresh collection", icon: "uploading", onPress: () => void economy.refresh().then(onRefreshed) }} />
  );
}

const styles = StyleSheet.create({
  plain: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 24, paddingBottom: 118 },
  plainMark: { marginBottom: 32 },
  retry: { alignSelf: "stretch", marginTop: 86 },
  state: { flexGrow: 1, gap: 14 },
  mark: { alignItems: "center", justifyContent: "center", height: 44, marginTop: 8 },
});
