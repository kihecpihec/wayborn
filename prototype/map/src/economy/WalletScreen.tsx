// Coin history at the trader's coin box (design/places shop 21 to 24): the balance, then signed entries from today and earlier.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { PlaceNavHeader, PlaceScreen, UnderScene, useLargeText } from "../places/PlaceScreen";
import { AppText, Button, TextAction, placeThemes, places } from "../ui";
import { economyApi } from "./api";
import { useEconomy } from "./EconomyProvider";
import { grouped } from "./model";
import { PLAIN_HEADER_END, tillArt } from "./StallScene";
import { coins } from "./stall";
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
  const [missed, setMissed] = useState(false);
  const load = useCallback(
    async (before?: number) => {
      const next = await api.wallet(before);
      // Older entries that didn't come leave the ones already shown.
      setMissed(!next && !!before);
      if (next || !before)
        setPage((current) => (next && before && current ? { entries: [...current.entries, ...next.entries], next: next.next } : next));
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
  const retry = () => {
    setPage(undefined);
    void load();
  };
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
        <AppText variant="gearLine" numberOfLines={1} style={styles.grow}>{name}</AppText>
        <AppText variant="noteTitle" tone={entry.delta > 0 ? "textSuccess" : "textPrimary"}>{`${entry.delta > 0 ? "+" : "−"}${amount}`}</AppText>
      </View>
    );
  };

  const empty = economy.balance === 0;
  const large = useLargeText();
  return (
    <PlaceScreen testID="wallet-screen" place="market" headerPlace="marketHeader" ground={places.market} art={tillArt(empty, empty ? "calm" : "happy")}
      header={<PlaceNavHeader title="Coins" onBack={() => (router.canGoBack() ? router.back() : router.replace("/profile"))} />}>
      {(bottom) => (
        <UnderScene from={322} headerEnd={PLAIN_HEADER_END} bottom={bottom}>
          <View style={styles.balance} testID="coin-balance" accessible accessibilityLabel={economy.balance === null ? "Coins not loaded yet" : coins(economy.balance)}>
            <Image source={COIN} style={[styles.coin, { imageRendering: "pixelated" } as object]} accessibilityIgnoresInvertColors />
            <AppText variant="coinBox" tone="textAccent" chrome>{economy.balance === null ? "–" : grouped(economy.balance)}</AppText>
          </View>
          {page === undefined ? (
            <View testID="wallet-loading" accessible accessibilityLabel="Loading…" accessibilityLiveRegion="polite">
              <AppText variant="sheetRow" tone="textSecondary" align="center" style={styles.loading}>Loading…</AppText>
              <View style={styles.bars}>
                {[0, 1, 2].map((i) => (
                  <View key={i} style={styles.bar}><View style={[styles.unloaded, styles.name]} /><View style={[styles.unloaded, styles.amount]} /></View>
                ))}
              </View>
            </View>
          ) : page === null ? (
            <View style={styles.state}>
              <AppText variant="messageTitle" align="center" accessibilityRole="header">Can’t reach Wayborn</AppText>
              <AppText variant="sheetRow" tone="textSecondary" align="center">Your coins are safe.</AppText>
              <Button variant="secondary" label="Try again" icon="retry" onPress={retry} style={styles.action} />
            </View>
          ) : page.entries.length === 0 ? (
            <View style={styles.state}>
              <AppText variant="messageTitle" align="center" accessibilityRole="header">No coins yet</AppText>
              <AppText variant="sheetRow" tone="textSecondary" align="center">{`Finish goals and achievements${large ? " " : "\n"}to earn them.`}</AppText>
              <Button label="Earn coins with goals" icon="flag" onPress={() => router.push("/goals")} style={styles.action} />
            </View>
          ) : (
            <>
              {groups.map((group, i) => (
                <View key={group.title} style={i ? styles.later : styles.first}>
                  <AppText variant="stripTitle" accessibilityRole="header">{group.title}</AppText>
                  <View style={styles.entries}>{group.entries.map(row)}</View>
                </View>
              ))}
              {missed ? <AppText variant="headNote" tone="textDanger" align="center" accessibilityRole="alert" style={styles.missed}>Couldn’t reach Wayborn.</AppText> : null}
              {page.next ? (
                <View style={styles.more}>
                  <TextAction label="Show older" onPress={() => void load(page.next!)} />
                </View>
              ) : null}
            </>
          )}
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

// design/places shop 21 to 24 (frame y): the balance 322 to 378, "Today" 390, entries from 416 (44 tall, ruled under), the
// next group 18 under the last rule, Show older 20 under the entries; a message 398, its line 432 and its button 476.
const styles = StyleSheet.create({
  balance: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, minHeight: 56 },
  coin: { width: 40, height: 40 },
  first: { marginTop: 12 },
  later: { marginTop: 18 },
  entries: { marginTop: 3 },
  entry: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44, borderBottomWidth: 1, borderBottomColor: placeThemes.market.separator },
  grow: { flex: 1 },
  missed: { marginTop: 16 },
  more: { alignItems: "center", justifyContent: "center", minHeight: 44, marginTop: 9 },
  state: { marginTop: 20, gap: 8 },
  action: { minHeight: 50, marginTop: 16 },
  loading: { marginTop: 14 },
  bars: { marginTop: 18, gap: 34 },
  bar: { flexDirection: "row", justifyContent: "space-between" },
  unloaded: { height: 14, borderRadius: 7, backgroundColor: placeThemes.market.surface },
  name: { width: 150 },
  amount: { width: 40 },
});
