// Coin history. Not designed yet: the grouped-list pattern of Settings is reused (docs/m5-economy.md).
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Button, CoinBalance, ListGroup, ListRow } from "../ui";
import { economyApi } from "./api";
import { useEconomy } from "./EconomyProvider";
import { grouped } from "./model";
import type { WalletEntry, WalletPage } from "./types";

export function walletLabel(entry: WalletEntry, itemName: (id: string) => string): string {
  if (entry.reason === "competition_beta_reward") return "Beta Frontier reward";
  if (entry.reason === "competition_reward") return "Frontier reward";
  if (entry.reason === "purchase") return `Bought ${itemName(entry.ref ?? entry.key)}`;
  if (entry.reason === "level_reward") return `Level ${entry.ref} reward`;
  return entry.reason === "goal_reward" ? "Goal reward" : "Achievement reward";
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
  const itemName = (id: string) => economy.state?.catalog.find((item) => item.id === id)?.name ?? "an item";

  return (
    <PushedScreen title="Coins" testID="wallet-screen" onBack={() => router.back()} accessory={<CoinBalance balance={economy.balance} />}>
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
          <ListGroup>
            {page.entries.map((entry) => (
              <ListRow
                key={entry.id}
                testID={`wallet-entry-${entry.id}`}
                label={walletLabel(entry, itemName)}
                value={`${entry.delta > 0 ? "+" : "−"}${grouped(Math.abs(entry.delta))}`}
                valueTone={entry.delta > 0 ? "textSuccess" : "textSecondary"}
                accessibilityLabel={`${walletLabel(entry, itemName)}, ${entry.delta > 0 ? "plus" : "minus"} ${Math.abs(
                  entry.delta,
                )} coins, ${new Date(entry.createdAt).toLocaleDateString()}`}
              />
            ))}
          </ListGroup>
          {page.next ? <Button variant="secondary" label="Show older" onPress={() => void load(page.next!)} /> : null}
        </>
      )}
    </PushedScreen>
  );
}
