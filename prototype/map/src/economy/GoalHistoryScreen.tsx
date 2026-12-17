// Completed goals (design/simplicity 50): this week and last week, with what was actually collected.
import { useEffect, useMemo, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Button, Coin, Figures, Rule, Segmented } from "../ui";
import { economyApi } from "./api";
import { useEconomy } from "./EconomyProvider";
import { goalIcon } from "./goalIcons";
import { HISTORY_STATUS, grouped, historyWeek } from "./model";
import type { HistoryEntry } from "./types";

export function GoalHistoryScreen() {
  const router = useRouter();
  const accountId = useAccountId();
  const api = useMemo(() => economyApi(accountId), [accountId]);
  const economy = useEconomy();
  const [week, setWeek] = useState<"0" | "1">("0");
  const [entries, setEntries] = useState<HistoryEntry[] | null | undefined>(undefined);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    void api.history().then((result) => live && setEntries(result?.entries ?? null));
    return () => {
      live = false;
    };
  }, [api, attempt, economy.goalsAt]);

  const icons = Object.fromEntries((economy.goals?.windows ?? []).flatMap((w) => w.goals.map((g) => [g.id, g.icon])));
  const serverNow = economy.goals?.serverNow ?? entries?.[0]?.windowStart ?? 0;
  const shown = entries ? historyWeek(entries, serverNow, week === "0" ? 0 : 1) : null;
  const day = (time: number) => new Date(time).toLocaleDateString(undefined, { weekday: "long", timeZone: "UTC" });

  return (
    <PushedScreen title="Completed goals" testID="history-screen" onBack={() => (router.canGoBack() ? router.back() : router.navigate("/goals"))}>
      <Segmented
        label="Week"
        value={week}
        onChange={setWeek}
        options={[
          { value: "0", label: "This week" },
          { value: "1", label: "Last week" },
        ]}
      />
      {entries === undefined ? (
        <AppText tone="textSecondary">Loading…</AppText>
      ) : !shown ? (
        <>
          <AppText tone="textSecondary">{"Can't reach Wayborn. Your rewards are safe."}</AppText>
          <Button variant="secondary" label="Try again" icon="retry" onPress={() => setAttempt((n) => n + 1)} />
        </>
      ) : (
        <>
          <View style={styles.totals}>
            <Figures items={[
              { value: `+${grouped(shown.xp)}`, label: "XP collected", testID: "history-xp" },
              { value: `+${grouped(shown.coins)}`, label: "Coins", testID: "history-coins" },
            ]} />
          </View>
          <Rule />
          {shown.rows.length === 0 ? (
            <AppText tone="textSecondary">Nothing here yet.</AppText>
          ) : (
            <View style={styles.rows}>
              {shown.rows.map((e) => {
                const claimed = e.status === "claimed";
                const state = claimed ? "Collected"
                  : e.status === "in_progress"
                    ? `${grouped(Math.min(e.progress, e.target))} / ${grouped(e.target)}`
                    : HISTORY_STATUS[e.status];
                return (
                  <View key={`${e.goalId}:${e.windowStart}`} style={styles.entry} testID={`history-${e.goalId}-${e.status}`}
                    accessible accessibilityLabel={`${e.title}, ${day(e.windowStart)}, ${e.cadence === "daily" ? "daily" : "weekly"}, ${state}${claimed ? `, ${e.xp} XP and ${e.coins} coins` : ""}`}>
                    <Image
                      source={goalIcon(icons[e.goalId] ?? "xp")}
                      style={[styles.icon, (e.status === "late" || e.status === "lapsed") && styles.dim]}
                    />
                    <View style={styles.grow}>
                      <AppText variant="listTitle">{e.title}</AppText>
                      <AppText variant="rowDetail" tone="textSecondary">
                        {`${e.cadence === "weekly" ? "Weekly" : day(e.windowStart)} · ${state}`}
                      </AppText>
                    </View>
                    {claimed ? (
                      <>
                        <View style={styles.reward}>
                          <Image source={goalIcon("xp")} style={styles.rewardArt} />
                          <AppText variant="link" tone="textAccent">{grouped(e.xp)}</AppText>
                        </View>
                        <View style={[styles.reward, styles.coins]}>
                          <Coin size={19} />
                          <AppText variant="link" tone="textAccent">{grouped(e.coins)}</AppText>
                        </View>
                      </>
                    ) : null}
                  </View>
                );
              })}
            </View>
          )}
        </>
      )}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  // Spacing from the approved frame 50.
  totals: { paddingTop: 41, paddingBottom: 31 },
  rows: { marginTop: 19 },
  grow: { flex: 1, gap: 3 },
  entry: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 104 },
  icon: { width: 50, height: 50, marginHorizontal: -3 },
  reward: { flexDirection: "row", alignItems: "center", gap: 4, minWidth: 58 },
  coins: { minWidth: 51 },
  rewardArt: { width: 19, height: 19 },
  dim: { opacity: 0.5 },
});
