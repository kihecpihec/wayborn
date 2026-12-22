// Completed goals (design/journeys 50): this week and last week, with what was actually collected.
import { useEffect, useMemo, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Button, Figures, Segmented, Appear, LoadingText, color } from "../ui";
import { economyApi } from "./api";
import { useEconomy } from "./EconomyProvider";
import { goalIcon } from "./goalIcons";
import { HISTORY_STATUS, grouped, historyTitle, historyWeek } from "./model";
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

  const goals = Object.fromEntries((economy.goals?.windows ?? []).flatMap((w) => w.goals.map((g) => [g.id, g])));
  const serverNow = economy.goals?.serverNow ?? entries?.[0]?.windowStart ?? 0;
  const shown = entries ? historyWeek(entries, serverNow, week === "0" ? 0 : 1) : null;
  const day = (time: number) => new Date(time).toLocaleDateString(undefined, { weekday: "long", timeZone: "UTC" });

  // design/journeys 50: the week's totals, then each goal with its day, its state and the XP it paid.
  return (
    <PushedScreen title="Completed goals" testID="history-screen" onBack={() => (router.canGoBack() ? router.back() : router.navigate("/goals"))}>
      <View style={styles.views}>
        <Segmented
          label="Week"
          value={week}
          onChange={setWeek}
          options={[
            { value: "0", label: "This week" },
            { value: "1", label: "Last week" },
          ]}
        />
      </View>
      {entries === undefined ? (
        <LoadingText />
      ) : !shown ? (
        <>
          <AppText tone="textSecondary">{"Can't reach Wayborn. Your rewards are safe."}</AppText>
          <Button variant="secondary" label="Try again" icon="retry" onPress={() => setAttempt((n) => n + 1)} />
        </>
      ) : (
        <>
          <Appear key={`totals-${week}`} style={styles.totals}>
            <Figures items={[
              { value: `+${grouped(shown.xp)}`, label: "XP collected", testID: "history-xp" },
              { value: `+${grouped(shown.coins)}`, label: "Coins", testID: "history-coins" },
            ]} />
          </Appear>
          {shown.rows.length === 0 ? (
            <AppText tone="textSecondary" style={styles.rows}>Nothing here yet.</AppText>
          ) : (
            <Appear key={`rows-${week}`} style={styles.rows}>
              {shown.rows.map((e) => {
                const claimed = e.status === "claimed";
                const state = claimed ? "Collected"
                  : e.status === "in_progress"
                    ? `${grouped(Math.min(e.progress, e.target))} / ${grouped(e.target)}`
                    : HISTORY_STATUS[e.status];
                const title = historyTitle(e, goals[e.goalId]);
                const when = e.cadence === "weekly" ? "Weekly" : day(e.windowStart);
                return (
                  <View key={`${e.goalId}:${e.windowStart}`} style={styles.entry} testID={`history-${e.goalId}-${e.status}`}
                    accessible accessibilityLabel={`${title}, ${day(e.windowStart)}, ${e.cadence === "daily" ? "daily" : "weekly"}, ${state}${claimed ? `, ${e.xp} XP and ${e.coins} coins` : ""}`}>
                    <Image
                      source={goalIcon(goals[e.goalId]?.icon ?? "xp")}
                      style={[styles.icon, pixelated, (e.status === "late" || e.status === "lapsed") && styles.dim]}
                    />
                    <View style={styles.text}>
                      <View style={styles.line}>
                        <AppText variant="historyTitle" numberOfLines={1} style={styles.grow}>{title}</AppText>
                        {claimed ? <AppText variant="headNote" tone="textSuccess">{`+${grouped(e.xp)} XP`}</AppText> : null}
                      </View>
                      <View style={styles.line}>
                        <AppText variant="rowNote" tone="textSecondary">{when}</AppText>
                        <View style={styles.metaRule} />
                        <AppText variant="rowNote" tone="textSecondary">{state}</AppText>
                      </View>
                    </View>
                  </View>
                );
              })}
            </Appear>
          )}
        </>
      )}
    </PushedScreen>
  );
}

const pixelated = { imageRendering: "pixelated" } as object;

// design/journeys 50: the switch at 113, the totals at 203, rows of 87 from 311 with the rule under the text.
const styles = StyleSheet.create({
  views: { marginHorizontal: -2 },
  totals: { marginTop: 36, marginHorizontal: -4 },
  rows: { marginTop: 41 },
  entry: { flexDirection: "row", alignItems: "flex-start", minHeight: 87 },
  icon: { width: 44, height: 44, marginTop: 21.5 },
  text: { flex: 1, minHeight: 87, marginLeft: 14, paddingTop: 20.5, borderBottomWidth: 1, borderBottomColor: color.separator },
  line: { flexDirection: "row", alignItems: "center", gap: 12 },
  grow: { flex: 1 },
  metaRule: { width: 1, height: 13, marginHorizontal: -1.5, backgroundColor: color.textSecondary, opacity: 0.52 },
  dim: { opacity: 0.5 },
});
