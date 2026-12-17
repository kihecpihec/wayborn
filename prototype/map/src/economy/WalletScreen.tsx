// Coin history (design/simplicity 28): the balance, then signed entries from today and earlier.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, BlockHead, Button, Rule } from "../ui";
import { economyApi } from "./api";
import { useEconomy } from "./EconomyProvider";
import { grouped } from "./model";
import type { WalletEntry, WalletPage } from "./types";

const COIN = require("../../assets/ui/coin.png");

export function walletLabel(entry: WalletEntry, itemName: (id: string) => string, titleOf: (id: string) => string | undefined): string {
  if (entry.reason === "competition_beta_reward") return "Beta Frontier reward";
  if (entry.reason === "competition_reward") return "Frontier reward";
  if (entry.reason === "purchase") return itemName(entry.ref ?? entry.key);
  if (entry.reason === "level_reward") return `Level ${entry.ref}`;
  return titleOf(entry.ref ?? "") ?? (entry.reason === "goal_reward" ? "Goal reward" : "Achievement reward");
}

export function WalletScreen() {
  const router = useRouter();
  const accountId = useAccountId();
  const api = useMemo(() => economyApi(accountId), [accountId]);
  const economy = useEconomy();
  const [page, setPage] = useState<WalletPage | null | undefined>(undefined);
  const load = useCallback(
    async (before?: number) => {
      const next = await api.wallet(before);
      setPage((current) =>
        next && before && current ? { entries: [...current.entries, ...next.entries], next: next.next } : next,
      );
    },
    [api],
  );
  useEffect(() => {
    let live = true;
    void api.wallet().then((next) => live && setPage(next));
    return () => {
      live = false;
    };
  }, [api, economy.balance]);
  const itemName = (id: string) => economy.state?.catalog.find((item) => item.id === id)?.name ?? "An item";
  const titleOf = (id: string) =>
    economy.goals?.windows.flatMap((window) => window.goals).find((goal) => goal.id === id)?.title ??
    economy.achievements?.achievements.find((achievement) => achievement.id === id)?.title;

  const [today] = useState(() => new Date().toDateString());
  const entries = page?.entries ?? [];
  const groups = [
    { title: "Today", entries: entries.filter((entry) => new Date(entry.createdAt).toDateString() === today) },
    { title: "Earlier", entries: entries.filter((entry) => new Date(entry.createdAt).toDateString() !== today) },
  ].filter((group) => group.entries.length);

  const row = (entry: WalletEntry) => {
    const name = walletLabel(entry, itemName, titleOf);
    const amount = grouped(Math.abs(entry.delta));
    return (
      <View
        key={entry.id}
        testID={`wallet-entry-${entry.id}`}
        style={styles.entry}
        accessible
        accessibilityLabel={`${entry.reason === "purchase" ? "Bought " : ""}${name}, ${entry.delta > 0 ? "plus" : "minus"} ${amount} coins, ${new Date(entry.createdAt).toLocaleDateString()}`}
      >
        <AppText variant="fieldValue" tone="textSecondary" style={styles.grow}>{name}</AppText>
        <AppText variant="pairValue" tone={entry.delta > 0 ? "textSuccess" : "textPrimary"}>{`${entry.delta > 0 ? "+" : "−"}${amount}`}</AppText>
      </View>
    );
  };

  return (
    <PushedScreen title="Coins" testID="wallet-screen" onBack={() => router.back()}>
      <View style={styles.balance} testID="coin-balance" accessible accessibilityLabel={economy.balance === null ? "Coins not loaded yet" : `${grouped(economy.balance)} coins`}>
        <Image source={COIN} style={styles.coin} accessibilityIgnoresInvertColors />
        <AppText variant="balance" tone="textAccent">{economy.balance === null ? "–" : grouped(economy.balance)}</AppText>
      </View>
      {page === undefined ? (
        <AppText tone="textSecondary">Loading…</AppText>
      ) : page === null ? (
        <>
          <AppText tone="textSecondary">{"Can't reach Wayborn. Your coins are safe."}</AppText>
          <Button variant="secondary" label="Try again" icon="retry" onPress={() => void load()} />
        </>
      ) : page.entries.length === 0 ? (
        <AppText tone="textSecondary">No coins yet. Finish goals and achievements to earn them.</AppText>
      ) : (
        <>
          {groups.map((group, i) => (
            <View key={group.title} style={styles.group}>
              {i > 0 ? <Rule style={styles.rule} /> : null}
              <View style={styles.head}>
                <BlockHead title={group.title} />
              </View>
              {group.entries.map(row)}
            </View>
          ))}
          {page.next ? (
            <View style={styles.more}>
              <Button variant="secondary" label="Show older" onPress={() => void load(page.next!)} />
            </View>
          ) : null}
        </>
      )}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  balance: { flexDirection: "row", alignItems: "center", gap: 17, marginTop: 22, marginBottom: 36 },
  coin: { width: 69, height: 69 },
  group: { gap: 8 },
  head: { marginBottom: 7 },
  rule: { marginTop: 23, marginBottom: 14 },
  entry: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 47 },
  grow: { flex: 1 },
  more: { marginTop: "auto", paddingTop: 16 },
});
