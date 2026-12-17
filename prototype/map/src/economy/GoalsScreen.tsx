// Goals (design/simplicity 02, 54, 68). Windows, progress and claim state are the server's; the
// countdown runs on the server's clock. Places waiting to sync are drawn dashed and never counted.
import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { TabScreen } from "../navigation/TabScreen";
import { useWalkSession } from "../WalkSession";
import {
  AppText, BlockHead, Button, Coin, FlatRow, GlassRoundButton, Icon, LargeTitleHeader, ProgressTrack, Rule, Segmented, color, haptics,
} from "../ui";
import { useEconomy } from "./EconomyProvider";
import { MasterySection, TrialsSection, objectiveIcon, objectiveRoute } from "../progression/MasteryScreens";
import { objective, type Objective } from "../progression/model";
import { PATH_NAMES, PATH_RULES } from "../progression/rules";
import { goalIcon } from "./goalIcons";
import { countsPlaces, goalHeading, goalSections, grouped, progressLabel, timeLeft, type GoalCard } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import type { GoalWindow } from "./types";

/** The server's clock, ticking: its time at the last answer plus the time since. */
export function useServerNow(serverNow: number, receivedAt: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return serverNow + Math.max(0, now - receivedAt);
}

/** New places of adventures waiting to sync, when every one of them finished inside this window. */
export function usePendingPlaces(window: GoalWindow): number {
  const { walks } = useWalkSession();
  const waiting = walks.entries.filter((e) => ["pending", "uploading", "held"].includes(e.state.state));
  if (!waiting.length || walks.discoveryIncomplete) return 0;
  if (!waiting.every((e) => e.finishedAt >= window.start && e.finishedAt < window.end)) return 0;
  return [...walks.waitingCells].filter((cell) => !walks.confirmed.has(cell)).length;
}

/** "01:00", or "Wed 01:00" when that is not today on this device. */
export function deadline(time: number, now: number) {
  const at = new Date(time);
  const clock = at.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  return at.toDateString() === new Date(now).toDateString() ? clock : `${at.toLocaleDateString(undefined, { weekday: "short" })} ${clock}`;
}

export function GoalsScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const view = economy.goals;
  const now = useServerNow(view?.serverNow ?? 0, economy.goalsAt);
  const sections = view ? goalSections(view) : null;
  const end = (cards: GoalCard[]) => cards[0]?.window.end;
  const progression = economy.progression;
  const [segment, setSegment] = useState<"goals" | "mastery" | "trials">("goals");
  // Another screen can ask for a segment once ("View mastery"); the request is cleared when honoured.
  const { section } = useLocalSearchParams<{ section?: string }>();
  if (section === "mastery" && segment !== "mastery") setSegment("mastery");
  useEffect(() => {
    if (section) router.setParams({ section: undefined });
  }, [section, router]);
  const pinned = progression?.pin ? objective(progression.pin.objective, progression) : null;

  // A window that rolled over while the screen was open: ask the server for the new one.
  const refresh = economy.refresh;
  const passed = !!sections && [end(sections.daily), end(sections.weekly)].some((e) => e !== undefined && now >= e);
  useEffect(() => {
    if (!passed) return;
    const timer = setTimeout(() => void refresh(), 1000);
    return () => clearTimeout(timer);
  }, [passed, refresh]);

  // Every reward that can be claimed now comes first, whichever window earned it.
  const ready = sections
    ? [...sections.daily, ...sections.weekly, ...sections.earlier].filter((card) => card.goal.status === "complete")
    : [];
  const claimBy = ready.length ? Math.min(...ready.map((card) => card.window.claimUntil)) : null;

  const header = (
    <LargeTitleHeader
      title="Goals"
      accessory={
        <GlassRoundButton
          icon="history"
          accessibilityLabel="Completed goals"
          testID="goal-history"
          onPress={() => {
            haptics.selection();
            router.push("/goals/history");
          }}
        />
      }
    />
  );

  return (
    <TabScreen title="Goals" header={header}>
      {progression ? (
        <Segmented label="Goals sections" value={segment} onChange={setSegment}
          options={[{ value: "goals", label: "Now" }, { value: "mastery", label: "Mastery" }, { value: "trials", label: "Trials" }]} />
      ) : null}
      {progression && segment === "mastery" ? <MasterySection /> : progression && segment === "trials" ? <TrialsSection /> : (
        <View style={styles.now} testID="goals-now">
          {pinned ? (
            <>
              <View style={styles.pinnedBlock}>
                <Pinned item={pinned} />
              </View>
              <Rule style={styles.pinnedRule} />
            </>
          ) : null}
          {!view || !sections ? (
            <OfflineNotice what="your goals" />
          ) : (
            <>
              {claimBy !== null ? (
                <>
                  <View style={styles.readyHead}>
                    <BlockHead title="Ready to claim" note={`By ${deadline(claimBy, now)}`} />
                  </View>
                  <View style={styles.readyRows}>
                    {ready.map((card) => (
                      <ReadyRow key={`${card.goal.id}:${card.window.start}`} {...card}
                        by={card.window.claimUntil === claimBy ? null : deadline(card.window.claimUntil, now)} />
                    ))}
                  </View>
                  <Rule style={styles.readyRule} />
                </>
              ) : null}
              <Section title="Daily" left={end(sections.daily) ? `${timeLeft(end(sections.daily)!, now)} left` : null} cards={sections.daily}
                style={claimBy !== null ? styles.afterReady : pinned ? styles.afterRule : styles.first}
                rows={claimBy !== null ? styles.rowsAfterReady : styles.dailyRows} />
              <Rule />
              <Section title="Weekly" left={end(sections.weekly) ? `${timeLeft(end(sections.weekly)!, now)} left` : null} cards={sections.weekly}
                style={styles.weekly} rows={styles.weeklyRows} />
              {economy.status === "offline" ? (
                <>
                  <AppText variant="caption" tone="textSecondary">
                    Offline. This is the last progress received.
                  </AppText>
                  <Button variant="secondary" label="Try again" icon="retry" onPress={() => void economy.refresh()} />
                </>
              ) : null}
            </>
          )}
        </View>
      )}
    </TabScreen>
  );
}

/** The one private pin: what to do, its path and days, and the prize it leads to. */
function Pinned({ item }: { item: Objective }) {
  const router = useRouter();
  const title = item.path ? PATH_RULES[item.path].action : item.title;
  const detail = item.done ? "Completed" : item.path ? `${PATH_NAMES[item.path]} · ${item.value} / ${item.max} days` : item.detail;
  return (
    <View>
      <View style={styles.pinnedLabel}>
        <Icon name="pin" size={18} color={color.accent} />
        <AppText variant="link" tone="textAccent" accessibilityRole="header">Pinned</AppText>
      </View>
      <FlatRow testID="goals-pinned" leading={<Image source={objectiveIcon(item)} resizeMode="contain" style={styles.art} accessibilityIgnoresInvertColors />}
        title={title} detail={detail} accessibilityLabel={`Pinned: ${item.title}. ${title}, ${detail}`} onPress={() => router.push(objectiveRoute(item))} />
    </View>
  );
}

function Section({ title, left, cards, style, rows }: {
  title: string;
  left: string | null;
  cards: GoalCard[];
  style: StyleProp<ViewStyle>;
  rows: StyleProp<ViewStyle>;
}) {
  return (
    <View style={style}>
      <BlockHead title={title} note={left ?? undefined} testID={`window-${title.toLowerCase()}`} />
      <View style={rows}>
        {cards.filter((card) => card.goal.status !== "complete").map((card) => (
          <GoalRow key={`${card.goal.id}:${card.window.start}`} {...card} />
        ))}
      </View>
    </View>
  );
}

function open(router: ReturnType<typeof useRouter>, { goal, window }: GoalCard) {
  haptics.selection();
  router.push(`/goals/${goal.id}?window=${window.start}`);
}

function GoalRow({ goal, window }: GoalCard) {
  const router = useRouter();
  const places = usePendingPlaces(window);
  const pending = countsPlaces(goal) && goal.status === "in_progress" ? places : 0;
  const claimed = goal.status === "claimed";
  const heading = goalHeading(goal);
  const value = progressLabel(goal);
  const label = `${value}${claimed ? " · collected" : ""}${pending ? ` · +${pending} waiting to sync` : ""}`;
  return (
    <Pressable
      testID={`goal-${goal.id}`}
      accessibilityRole="button"
      accessibilityLabel={[heading.title, heading.detail, label, `reward ${goal.xp} XP and ${goal.coins} coins`].filter(Boolean).join(", ")}
      onPress={() => open(router, { goal, window })}
      style={({ pressed }) => [styles.goal, pressed && styles.pressed]}
    >
      <Image source={goalIcon(goal.icon)} style={styles.goalArt} accessibilityIgnoresInvertColors />
      <View style={styles.goalText}>
        <View style={styles.line}>
          <AppText variant="cardTitle" style={styles.title}>{heading.title}</AppText>
          {claimed ? (
            <View style={styles.reward}>
              <Icon name="confirmed" size={18} color={color.success} />
              <AppText variant="link" tone="textSuccess">Collected</AppText>
            </View>
          ) : (
            <>
              <View style={[styles.reward, styles.xpReward]}>
                <Image source={goalIcon("xp")} style={styles.rewardArt} accessibilityIgnoresInvertColors />
                <AppText variant="link" tone="textAccent">{grouped(goal.xp)}</AppText>
              </View>
              <View style={[styles.reward, styles.coinReward]}>
                <Coin size={19} />
                <AppText variant="link" tone="textAccent">{grouped(goal.coins)}</AppText>
              </View>
            </>
          )}
        </View>
        {heading.detail ? <AppText variant="rowDetail" tone="textSecondary">{heading.detail}</AppText> : null}
        <View style={styles.progressLine}>
          <View style={styles.title}>
            <ProgressTrack value={goal.progress} max={goal.target} pending={pending} tone={claimed ? "green" : "gold"} label={`${heading.title}: ${label}`} />
          </View>
          <AppText variant="rowNumber" align="right" style={styles.value}>{value}</AppText>
        </View>
        {pending ? <AppText variant="caption" tone="textSecondary">{`+${pending} waiting to sync`}</AppText> : null}
      </View>
    </Pressable>
  );
}

function ReadyRow({ goal, window, by }: GoalCard & { by: string | null }) {
  const router = useRouter();
  const title = goalHeading(goal, true).title;
  const detail = [`${grouped(goal.xp)} XP`, `${grouped(goal.coins)} coins`, by ? `by ${by}` : null].filter(Boolean).join(" · ");
  return (
    <View style={styles.ready} testID={`goal-${goal.id}`}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${title}, complete, reward ${goal.xp} XP and ${goal.coins} coins`}
        onPress={() => open(router, { goal, window })} style={styles.readyOpen}>
        <Image source={goalIcon(goal.icon)} style={styles.readyArt} accessibilityIgnoresInvertColors />
        <View style={styles.readyText}>
          <AppText variant="listTitle">{title}</AppText>
          <AppText variant="rowDetail" tone="textSecondary">{detail}</AppText>
        </View>
      </Pressable>
      <Button
        testID={`claim-${goal.id}`}
        label="Claim"
        accessibilityLabel={`Claim ${title}`}
        onPress={() => router.push(`/claim?goal=${goal.id}&window=${window.start}`)}
        style={styles.claim}
        compact
      />
    </View>
  );
}

// Offsets from design/simplicity 02, 54 and 68; goal rows sit on an 81 pt pitch.
const styles = StyleSheet.create({
  now: {},
  pinnedBlock: { marginTop: 17 },
  pinnedRule: { marginTop: 12 },
  pinnedLabel: { flexDirection: "row", alignItems: "center", gap: 7 },
  readyHead: { marginTop: 23 },
  readyRows: { marginTop: 31, gap: 12 },
  readyRule: { marginTop: 40 },
  first: { marginTop: 12 },
  afterRule: { marginTop: 5 },
  afterReady: { marginTop: 28 },
  dailyRows: { marginTop: 20 },
  rowsAfterReady: { marginTop: 40 },
  weekly: { marginTop: 15 },
  weeklyRows: { marginTop: 16 },
  art: { width: 50, height: 50, marginHorizontal: -3 },
  goal: { flexDirection: "row", alignItems: "flex-start", gap: 12, minHeight: 81 },
  goalArt: { width: 51, height: 51, marginLeft: -5 },
  goalText: { flex: 1 },
  title: { flex: 1 },
  line: { flexDirection: "row", alignItems: "center", gap: 12 },
  progressLine: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  reward: { flexDirection: "row", alignItems: "center", gap: 4 },
  xpReward: { minWidth: 62 },
  coinReward: { minWidth: 51 },
  rewardArt: { width: 19, height: 19 },
  value: { minWidth: 84 },
  ready: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 50 },
  readyOpen: { flex: 1, flexDirection: "row", alignItems: "center", gap: 13, minHeight: 50 },
  readyArt: { width: 50, height: 50, marginLeft: -3 },
  readyText: { flex: 1, gap: 3 },
  claim: { alignSelf: "center", minWidth: 97, minHeight: 46 },
  pressed: { opacity: 0.82 },
});
