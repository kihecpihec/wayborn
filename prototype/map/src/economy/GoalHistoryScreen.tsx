// GOL-05 Completed goals: this week and last week, with what was actually collected.
import React, { useEffect, useMemo, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Button, Coin, Icon, Segmented, color, radius } from "../ui";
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
  const day = (time: number) => new Date(time).toLocaleDateString(undefined, { weekday: "short", timeZone: "UTC" });
  const date = (time: number) =>
    new Date(time).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

  return (
    <PushedScreen title="Completed" testID="history-screen" onBack={() => (router.canGoBack() ? router.back() : router.navigate("/goals"))}>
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
          <View style={styles.panel}>
            <View style={styles.days}>
              {shown.days.map((d) => (
                <View
                  key={d.start}
                  style={styles.day}
                  accessible
                  accessibilityLabel={`${day(d.start)}: ${d.done} daily goals collected${d.waiting ? `, ${d.waiting} not claimed` : ""}`}
                >
                  <AppText variant="captionStrong" tone={d.today ? "textAccent" : "textSecondary"}>
                    {day(d.start)}
                  </AppText>
                  {Array.from({ length: d.total }, (_, i) => {
                    const fromBottom = d.total - 1 - i;
                    return (
                      <View
                        key={i}
                        style={[
                          styles.mark,
                          fromBottom < d.done ? styles.markDone : fromBottom < d.done + d.waiting ? styles.markWaiting : null,
                          d.future && styles.markFuture,
                        ]}
                      />
                    );
                  })}
                </View>
              ))}
            </View>
            <AppText variant="captionStrong" tone="textSecondary" align="center">
              {`${shown.claimed} claimed · ${shown.unclaimed} unclaimed`}
            </AppText>
          </View>
          <View style={[styles.panel, styles.totals]}>
            <Icon name="star" size={28} color={color.accent} />
            <View style={styles.grow}>
              <AppText variant="coinValue" tone="textAccent">{`+${grouped(shown.xp)} XP`}</AppText>
              <AppText variant="caption" tone="textSecondary">
                Goal XP collected
              </AppText>
            </View>
            <Coin size={32} />
            <View style={styles.grow}>
              <AppText variant="coinValue" tone="textAccent">{`+${grouped(shown.coins)}`}</AppText>
              <AppText variant="caption" tone="textSecondary">
                Coins collected
              </AppText>
            </View>
          </View>
          {shown.rows.length === 0 ? (
            <AppText tone="textSecondary">Nothing here yet.</AppText>
          ) : (
            <View style={styles.panel}>
              {shown.rows.map((e) => (
                <View key={`${e.goalId}:${e.windowStart}`} style={styles.entry} testID={`history-${e.goalId}-${e.status}`}>
                  <Image
                    source={goalIcon(icons[e.goalId] ?? "xp")}
                    style={[styles.icon, (e.status === "late" || e.status === "lapsed") && styles.dim]}
                  />
                  <View style={styles.grow}>
                    <AppText variant="cardTitle">{e.title}</AppText>
                    <AppText variant="caption" tone="textSecondary">
                      {`${date(e.windowStart)} · ${e.cadence === "daily" ? "Daily" : "Weekly"}`}
                    </AppText>
                  </View>
                  <AppText variant="captionStrong" tone={e.status === "claimed" ? "textAccent" : "textSecondary"} align="right" style={styles.status}>
                    {e.status === "claimed"
                      ? `+${e.xp} XP · +${e.coins}`
                      : e.status === "in_progress"
                        ? `${grouped(Math.min(e.progress, e.target))} / ${grouped(e.target)}`
                        : HISTORY_STATUS[e.status]}
                  </AppText>
                </View>
              ))}
            </View>
          )}
          <AppText variant="caption" tone="textTertiary">
            Rewards are given once per goal and window. A completed goal can be claimed until six hours after its window closes.
          </AppText>
        </>
      )}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  panel: { padding: 14, gap: 10, borderRadius: radius.card, backgroundColor: color.surfaceRaised },
  days: { flexDirection: "row", justifyContent: "space-between" },
  day: { alignItems: "center", gap: 6, flex: 1 },
  mark: { width: 20, height: 10, borderRadius: 3, backgroundColor: color.progressTrack },
  markDone: { backgroundColor: color.accent },
  markWaiting: { backgroundColor: color.accentEstimate },
  markFuture: { opacity: 0.5 },
  totals: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: color.accentEstimate },
  grow: { flex: 1 },
  entry: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52 },
  icon: { width: 36, height: 36 },
  dim: { opacity: 0.5 },
  status: { maxWidth: 130 },
});
