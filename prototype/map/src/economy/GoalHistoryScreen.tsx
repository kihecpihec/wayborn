// Completed goals (design/places goals 18, 19): this week and last week, with what was actually collected.
import { useEffect, useMemo, useState } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { pixelated } from "../places/Paper";
import { PlaceNavHeader, PlaceScreen } from "../places/PlaceScreen";
import { PaperFigures, PaperRule, Sheet, onWood, woodArt } from "../places/wood";
import { AppText, Button, Segmented, Appear, places } from "../ui";
import { economyApi } from "./api";
import { useEconomy } from "./EconomyProvider";
import { goalIcon } from "./goalIcons";
import { countLabel, facts } from "./goalText";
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
  const icon = (entry: HistoryEntry) => goalIcon(entry.icon ?? goals[entry.goalId]?.icon ?? "xp");

  return (
    <PlaceScreen testID="history-screen" headerPlace="boardHeader" ground={places.wood} art={woodArt} contentKey={week}
      header={
        <PlaceNavHeader title="Completed goals" onBack={() => (router.canGoBack() ? router.back() : router.navigate("/goals"))}>
          <Segmented label="Week" value={week} onChange={setWeek} options={[{ value: "0", label: "This week" }, { value: "1", label: "Last week" }]} />
        </PlaceNavHeader>
      }>
      {({ inset, banner }) => (
        <View style={[styles.body, { paddingBottom: inset + banner + 22 }]}>
          {entries === undefined ? (
            <Sheet kind="plain" style={styles.page} contentStyle={styles.message}><LoadingInk /></Sheet>
          ) : !shown ? (
            <>
              <Sheet kind="plain" contentStyle={styles.message}>
                <AppText variant="stripTitle" tone="textInk" align="center">Can’t reach Wayborn</AppText>
                <AppText variant="sheetRow" tone="textInkSoft" align="center" style={styles.messageLine}>Your rewards are safe.</AppText>
              </Sheet>
              <Button label="Try again" icon="retry" onPress={() => setAttempt((n) => n + 1)} style={[styles.retry, onWood]} />
            </>
          ) : shown.rows.length === 0 ? (
            <Appear style={styles.empty}>
              <Sheet kind="plain" contentStyle={styles.message}><AppText variant="stripTitle" tone="textInk" align="center">Nothing here yet.</AppText></Sheet>
            </Appear>
          ) : (
            <Appear style={styles.page}>
              <Sheet kind="plain" style={styles.page} contentStyle={styles.ledger}>
                <PaperFigures items={[
                  { value: `+${grouped(shown.xp)}`, label: "XP collected", testID: "history-xp" },
                  { value: `+${grouped(shown.coins)}`, label: "Coins", testID: "history-coins" },
                ]} />
                <PaperRule style={styles.firstRule} />
                {shown.rows.map((entry) => <Entry key={`${entry.goalId}:${entry.windowStart}`} entry={entry} title={historyTitle(entry, goals[entry.goalId])} art={icon(entry)} />)}
                {/* The rest of the notebook page stays ruled. */}
                {Array.from({ length: Math.max(0, 5 - shown.rows.length) }, (_, i) => <View key={i} style={styles.line} />)}
              </Sheet>
            </Appear>
          )}
        </View>
      )}
    </PlaceScreen>
  );
}

const dayOf = (time: number) => new Date(time).toLocaleDateString(undefined, { weekday: "long", timeZone: "UTC" });

const LoadingInk = () => <AppText variant="sheetRow" tone="textInkSoft" align="center" accessibilityLiveRegion="polite">Loading…</AppText>;

/** One line of the page: the goal, its day, its state and the XP it paid. */
function Entry({ entry, title, art }: { entry: HistoryEntry; title: string; art: ImageSourcePropType }) {
  const { status, cadence, windowStart, xp, coins } = entry;
  const claimed = status === "claimed";
  const { metric } = entry;
  const state = status === "in_progress" ? metric ? countLabel({ ...entry, metric }) : `${grouped(Math.min(entry.progress, entry.target))} / ${grouped(entry.target)}` : HISTORY_STATUS[status];
  const day = dayOf(windowStart);
  return (
    <View style={styles.line} testID={`history-${entry.goalId}-${status}`} accessible
      accessibilityLabel={`${title}, ${day}, ${cadence}, ${state}${claimed ? `, ${xp} XP and ${coins} coins` : ""}`}>
      <Image source={art} style={[styles.icon, pixelated, (status === "late" || status === "lapsed") && styles.dim]} accessibilityIgnoresInvertColors />
      <View style={styles.grow}>
        <AppText variant="noteTitle" tone="textInk">{title}</AppText>
        <AppText variant="stripLine" tone="textInkSoft" style={styles.detail}>{facts(cadence === "weekly" ? "Weekly" : day, state)}</AppText>
      </View>
      {claimed ? <AppText variant="sheetRowStrong" tone="textInkDone">{`+${grouped(xp)} XP`}</AppText> : null}
    </View>
  );
}

// 18: the page starts 23 under the switch, its first rule 103 into it, a line every 74.
const styles = StyleSheet.create({
  body: { flexGrow: 1, paddingTop: 23, paddingHorizontal: 24 },
  page: { flexGrow: 1 },
  ledger: { paddingTop: 24, paddingBottom: 80 },
  firstRule: { marginTop: 30 },
  line: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 74, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: places.rule },
  icon: { width: 36, height: 36 },
  grow: { flex: 1 },
  detail: { marginTop: 2 },
  dim: { opacity: 0.5 },
  empty: { marginTop: 34 },
  message: { minHeight: 123, justifyContent: "center" },
  messageLine: { marginTop: 6 },
  retry: { marginTop: 22 },
});
