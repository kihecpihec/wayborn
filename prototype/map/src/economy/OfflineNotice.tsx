// What the cosmetics and goal screens show before the server has answered. Nothing is invented.
import React from "react";
import { ActivityIndicator, StyleSheet } from "react-native";
import { AppText, Button, RaisedSurface, color } from "../ui";
import { useEconomy } from "./EconomyProvider";

export function OfflineNotice({ what = "your collection" }: { what?: string }) {
  const { status, refresh } = useEconomy();
  return (
    <RaisedSurface style={styles.state} testID="economy-state">
      {status === "loading" && <ActivityIndicator color={color.accent} />}
      <AppText variant="noticeTitle" accessibilityRole="header">
        {status === "loading" ? "Loading…" : "Can't reach Wayborn"}
      </AppText>
      <AppText variant="body" tone="textSecondary">
        {status === "loading"
          ? `Getting ${what} from Wayborn.`
          : `Connect to the internet to load ${what}. Your adventures stay saved.`}
      </AppText>
      {status === "offline" && <Button variant="secondary" label="Try again" icon="retry" onPress={() => void refresh()} />}
    </RaisedSurface>
  );
}

const styles = StyleSheet.create({ state: { padding: 16, gap: 8 } });
