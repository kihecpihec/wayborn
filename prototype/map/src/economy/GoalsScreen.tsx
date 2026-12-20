// Goals (design/simplicity 02, 54, 68). Windows, progress and claim state are the server's; the
// countdown runs on the server's clock. Places waiting to sync are drawn dashed and never counted.
import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { TabScreen } from "../navigation/TabScreen";
import { useWalkSession } from "../WalkSession";
import {
  AppText, BlockHead, Button, FeatureCard, HeaderIconButton, ProgressTrack, Segmented, color, haptics,
} from "../ui";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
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

  return (
    <TabScreen
      title="Goals"
      headerAccessory={
        <View style={styles.accessory}>
          {/* design/journeys 03, 04: Mastery and Trials add help beside the history; on Trials it shows what counts. */}
          {progression && segment === "mastery" ? (
            <HeaderIconButton icon="help" accessibilityLabel="How mastery works" testID="mastery-help"
              onPress={() => router.push("/goals/mastery-how")} />
          ) : progression && segment === "trials" ? (
            <HeaderIconButton icon="help" accessibilityLabel="What counts?" testID="trial-help"
              onPress={() => router.push("/goals/what-counts")} />
          ) : null}
          <HeaderIconButton
            icon="history"
            accessibilityLabel="Completed goals"
            testID="goal-history"
            onPress={() => {
              haptics.selection();
              router.push("/goals/history");
            }}
          />
        </View>
      }
    >
      {progression ? (
        <View style={styles.views}>
          <Segmented label="Goals sections" value={segment} onChange={setSegment}
            options={[{ value: "goals", label: "Now" }, { value: "mastery", label: "Mastery" }, { value: "trials", label: "Trials" }]} />
        </View>
      ) : null}
      {progression && segment === "mastery" ? <MasterySection /> : progression && segment === "trials" ? <TrialsSection /> : (
        <View style={styles.now} testID="goals-now">
          {/* design/journeys 68 and 02: rewards to claim first, then the pin, each on a backdrop card. */}
          {ready.map((card, index) => (
            <ReadyCard key={`${card.goal.id}:${card.window.start}`} {...card} now={now} style={index === 0 ? styles.firstCard : styles.nextCard} />
          ))}
          {pinned ? <Pinned item={pinned} style={ready.length ? styles.nextCard : styles.firstCard} /> : null}
          {!view || !sections ? (
            <OfflineNotice what="your goals" />
          ) : (
            <>
              <Section title="Daily" left={end(sections.daily) ? `${timeLeft(end(sections.daily)!, now)} left` : null} cards={sections.daily}
                style={ready.length || pinned ? styles.afterCard : styles.first} />
              <Section title="Weekly" left={end(sections.weekly) ? `${timeLeft(end(sections.weekly)!, now)} left` : null} cards={sections.weekly}
                style={styles.weekly} rowsStyle={styles.weeklyRows} />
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

/** The one private pin (design/journeys 02): its path, what to do, the days and the prize it leads to. */
function Pinned({ item, style }: { item: Objective; style: StyleProp<ViewStyle> }) {
  const router = useRouter();
  const title = item.path ? PATH_RULES[item.path].action : item.title;
  const figures = item.done ? ["Completed", item.title] : item.path ? [`${item.value} of ${item.max} days`, item.title] : [item.detail];
  return (
    <FeatureCard
      testID="goals-pinned"
      style={style}
      source={BACKDROP_STILLS.hollow}
      kicker={`Pinned   /   ${item.path ? PATH_NAMES[item.path] : "Compass trials"}`}
      title={title}
      figures={figures}
      accessibilityLabel={`Pinned: ${item.title}. ${title}, ${figures.join(", ")}`}
      onPress={() => router.push(objectiveRoute(item))}
      trailing={<Image source={objectiveIcon(item)} resizeMode="contain" style={[styles.prize, { imageRendering: "pixelated" } as object]} accessibilityIgnoresInvertColors />}
    />
  );
}

/** A reward that can be claimed now (design/journeys 68): when it must be claimed by, what it pays, Claim. */
function ReadyCard({ goal, window, now, style }: GoalCard & { now: number; style: StyleProp<ViewStyle> }) {
  const router = useRouter();
  const title = goalHeading(goal, true).title;
  return (
    <FeatureCard
      testID={`goal-${goal.id}`}
      style={style}
      source={BACKDROP_STILLS.bloom}
      kicker={`Claim by ${deadline(window.claimUntil, now)}`}
      kickerTone="textSuccess"
      title={title}
      figures={[`${grouped(goal.xp)} XP`, `${grouped(goal.coins)} coins`]}
      accessibilityLabel={`${title}, complete, reward ${goal.xp} XP and ${goal.coins} coins, claim by ${deadline(window.claimUntil, now)}`}
      onPress={() => open(router, { goal, window })}
      trailing={
        <Button
          testID={`claim-${goal.id}`}
          label="Claim"
          accessibilityLabel={`Claim ${title}`}
          onPress={() => router.push(`/claim?goal=${goal.id}&window=${window.start}`)}
          style={styles.claim}
        />
      }
    />
  );
}

function Section({ title, left, cards, style, rowsStyle }: {
  title: string;
  left: string | null;
  cards: GoalCard[];
  style: StyleProp<ViewStyle>;
  rowsStyle?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={style}>
      <BlockHead title={title} note={left ?? undefined} testID={`window-${title.toLowerCase()}`} />
      <View style={[styles.rows, rowsStyle]}>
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

/** design/journeys 02: the goal's art, its task and progress, what it pays and a thin track. */
function GoalRow({ goal, window }: GoalCard) {
  const router = useRouter();
  const places = usePendingPlaces(window);
  const pending = countsPlaces(goal) && goal.status === "in_progress" ? places : 0;
  const claimed = goal.status === "claimed";
  const heading = goalHeading(goal, true);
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
      <Image source={goalIcon(goal.icon)} style={[styles.goalArt, { imageRendering: "pixelated" } as object]} accessibilityIgnoresInvertColors />
      <View style={styles.goalText}>
        <View style={styles.line}>
          <AppText variant="goalTitle" numberOfLines={1} style={styles.grow}>{heading.title}</AppText>
          <AppText variant="goalValue" tone={claimed ? "textSuccess" : "textPrimary"}>{claimed ? "Collected" : value}</AppText>
        </View>
        <View style={styles.rewards}>
          <AppText variant="goalReward" tone="textSecondary">{`${grouped(goal.xp)} XP`}</AppText>
          <View style={styles.rewardRule} />
          <AppText variant="goalReward" tone="textSecondary">{`${grouped(goal.coins)} coins`}</AppText>
        </View>
        <View style={styles.track}>
          <ProgressTrack value={goal.progress} max={goal.target} pending={pending} tone={claimed ? "green" : "gold"} height={6} label={`${heading.title}: ${label}`} />
        </View>
        {pending ? <AppText variant="caption" tone="textSecondary" style={styles.pending}>{`+${pending} waiting to sync`}</AppText> : null}
      </View>
    </Pressable>
  );
}

// design/journeys 02, 54, 68: the card 24 under the switch, "Daily" 26 under the card (28 under the switch without
// one), rows on an 83 pt pitch 14 under their heading; "Weekly" 6 after the last daily row, its rows 9 lower.
const styles = StyleSheet.create({
  accessory: { flexDirection: "row", gap: 9, marginRight: -7 },
  views: { marginHorizontal: -2 },
  now: {},
  firstCard: { marginTop: 10 },
  nextCard: { marginTop: 12 },
  first: { marginTop: 12.5 },
  afterCard: { marginTop: 24.5 },
  weekly: { marginTop: 6.5 },
  weeklyRows: { marginTop: 8.5 },
  rows: { marginTop: 11.5 },
  prize: { width: 76, height: 76 },
  claim: { width: 84, height: 54, minHeight: 54, borderRadius: 17, paddingHorizontal: 0, marginTop: 6 },
  goal: { flexDirection: "row", alignItems: "flex-start", minHeight: 83, paddingTop: 4 },
  goalArt: { width: 39, height: 39, marginTop: 5 },
  goalText: { flex: 1, marginLeft: 15 },
  grow: { flex: 1 },
  line: { flexDirection: "row", alignItems: "center", gap: 12 },
  rewards: { flexDirection: "row", alignItems: "center", marginTop: 3 },
  rewardRule: { width: 1, height: 13, marginHorizontal: 10, backgroundColor: color.textSecondary, opacity: 0.52 },
  track: { marginTop: 9 },
  pending: { marginTop: 4 },
  pressed: { opacity: 0.82 },
});
