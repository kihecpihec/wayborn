// A goal (design/journeys 13): its art, the target, its reward and both cutoffs.
import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Button, Figures, FlatRow, Icon, InfoNotice, MetaLine, ProgressTrack, Appear, color, type IconName } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { goalIcon } from "./goalIcons";
import { usePendingPlaces, useServerNow } from "./GoalsScreen";
import { countsPlaces, findGoal, goalHeading, grouped, progressLabel, type GoalCard } from "./model";
import { OfflineNotice } from "./OfflineNotice";

export function GoalDetailScreen() {
  const router = useRouter();
  const { id, window } = useLocalSearchParams<{ id: string; window: string }>();
  const economy = useEconomy();
  const card = findGoal(economy.goals, id, Number(window));
  const now = useServerNow(economy.goals?.serverNow ?? 0, economy.goalsAt);
  const back = () =>
    router.canGoBack() ? router.back() : router.navigate("/goals");
  const state = card ? goalState(card, now) : null;
  return (
    <PushedScreen
      title={
        !card ? "Goal"
          : state === "expired" ? "Expired goal"
            : state === "complete" ? "Goal complete"
              : card.window.cadence === "daily" ? "Daily goal" : "Weekly goal"
      }
      testID="goal-screen"
      onBack={back}
    >
      {card ? <Detail {...card} now={now} /> : <OfflineNotice what="this goal" />}
    </PushedScreen>
  );
}

function criteria({
  goal,
  window,
}: GoalCard): { icon: IconName; text: string }[] {
  const what = {
    new_cells: "Places you discover for the first time",
    effort_places: "Each new place counts once. Five revisits count as one.",
    distance_m: "Distance of your adventures",
    effort_distance:
      "Walk 3 km, run 4 km or cycle 10 km. You can mix activities.",
    captures: "Adventures that capture an area with a closed loop",
    active_days: "Days with a confirmed adventure",
  }[goal.metric];
  return [
    { icon: "sparkles", text: what },
    {
      icon: "walk",
      text: goal.modes
        ? `Activity · ${goal.modes.join(" and ")}`
        : "Walk, run or cycle",
    },
    ...(goal.metric === "effort_distance" || goal.metric === "effort_places"
      ? [
          {
            icon: "shieldCheck" as IconName,
            text: "One reward a day, however you reach it",
          },
        ]
      : []),
    { icon: "shieldCheck", text: "Confirmed adventures only" },
    {
      icon: "clock",
      text:
        window.cadence === "daily"
          ? "Today's window, shown in your timezone"
          : "This week's window, shown in your timezone",
    },
  ];
}

const cutoff = (time: number) =>
  new Date(time).toLocaleString(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/**
 * Which frame a goal follows: 13 (daily, in progress), G01 (weekly, in progress), G02 (complete, ready to claim)
 * or G03 (the claim window closed while it was open). A claimed goal keeps its in-progress layout.
 */
type GoalState = "daily" | "weekly" | "complete" | "expired";
const goalState = ({ goal, window }: GoalCard, now: number): GoalState =>
  goal.status !== "claimed" && now >= window.claimUntil ? "expired"
    : goal.status === "complete" ? "complete"
      : window.cadence === "daily" ? "daily" : "weekly";

/** "All 20 credits confirmed." under a complete goal (design/journeys G02). */
function confirmedLine(goal: GoalCard["goal"]): string {
  const n = grouped(goal.target);
  switch (goal.metric) {
    case "new_cells":
    case "effort_places":
      return `All ${n} credits confirmed.`;
    case "active_days":
      return `All ${n} days confirmed.`;
    case "captures":
      return goal.target === 1 ? "Your loop is confirmed." : `All ${n} loops confirmed.`;
    default:
      return "Your distance is confirmed.";
  }
}

/** The count under the goal's name: "3 / 5 days" for days (design/journeys G01). */
const countLabel = (goal: GoalCard["goal"]) => (goal.metric === "active_days" ? `${progressLabel(goal)} days` : progressLabel(goal));

function Detail({ goal, window, now }: GoalCard & { now: number }) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const places = usePendingPlaces(window);
  const done = Math.min(goal.progress, goal.target);
  const pending =
    countsPlaces(goal) && goal.status === "in_progress"
      ? Math.min(places, goal.target - done)
      : 0;
  const rules = criteria({ goal, window });
  const heading = goalHeading(goal, true);
  const conversion = goal.metric === "effort_places" ? "One new place or five revisits earn one credit." : (heading.detail ?? goal.subtitle);
  const state = goalState({ goal, window }, now);
  const art = <Image source={goalIcon(goal.icon)} style={[styles.art, state !== "daily" && styles.largeArt, state === "expired" && styles.expiredArt, { imageRendering: "pixelated" } as object]} accessibilityIgnoresInvertColors />;
  const track = (tone: "gold" | "green" | "muted", style: object) => (
    <View style={style}>
      <ProgressTrack value={done} max={goal.target} pending={pending} height={7} tone={tone} label={progressLabel(goal)} />
    </View>
  );
  const figures = (style: object) => (
    <View style={[style, state !== "daily" && styles.figureBox]}>
      <Figures items={[{ value: `+${grouped(goal.xp)}`, label: "XP" }, { value: `+${grouped(goal.coins)}`, label: "Coins" }]} />
    </View>
  );
  const cutoffRow = (label: string, time: number) => (
    <View key={label} style={styles.cutoff} accessible accessibilityLabel={`${label} ${cutoff(time)}`}>
      <AppText variant="cutoffLabel" tone="textSecondary" style={styles.grow}>{label}</AppText>
      <AppText variant="cutoffValue">{cutoff(time)}</AppText>
    </View>
  );
  const counts = (style: object) => (
    <View style={style}>
      <FlatRow icon="help" ruled title="What counts?" accessibilityLabel="What counts?" expanded={expanded} onPress={() => setExpanded(!expanded)} />
      {expanded && (
        <Appear rise={-6} style={styles.rules} testID="goal-rules">
          {rules.map((row) => (
            <View key={row.text} style={styles.rule}>
              <Icon name={row.icon} size={18} color={color.accent} />
              <AppText variant="rowValue" tone="textSecondary" style={styles.grow}>
                {row.text}
              </AppText>
            </View>
          ))}
        </Appear>
      )}
    </View>
  );

  // design/journeys G03: the window closed with the goal unfinished or unclaimed.
  if (state === "expired")
    return (
      <View style={styles.body}>
        <View style={styles.expiredArtSlot}>{art}</View>
        <AppText variant="goalStateTitle" align="center" accessibilityRole="header" style={styles.expiredTitle}>Claim window closed</AppText>
        <View style={styles.expiredMeta}>
          <MetaLine center items={[heading.title, `${countLabel(goal)} confirmed`]} testID="goal-progress" />
        </View>
        {track("muted", styles.expiredTrack)}
        <View style={styles.expiredNotice}>
          <InfoNotice icon="time" iconColor={color.info} minHeight={80} text="Late syncs can still count toward mastery. This goal has ended." />
        </View>
      </View>
    );

  // design/journeys G02: everything counted, the reward waiting.
  if (state === "complete")
    return (
      <View style={styles.body}>
        <View style={styles.completeArtSlot}>{art}</View>
        <AppText variant="goalStateTitle" align="center" accessibilityRole="header" style={styles.stateTitle}>{heading.title}</AppText>
        <AppText variant="goalDoneValue" tone="textSuccess" align="center" style={styles.completeValue} testID="goal-progress">{countLabel(goal)}</AppText>
        {track("green", styles.completeTrack)}
        <View style={styles.completeLine}>
          <AppText variant="explanation" tone="textSecondary" align="center">{confirmedLine(goal)}</AppText>
        </View>
        {figures(styles.completeFigures)}
        <View style={styles.completeCutoff}>{cutoffRow("Claim by", window.claimUntil)}</View>
        <View style={styles.completeAction}>
          <Button label="Claim reward" icon="gift" onPress={() => router.push(`/claim?goal=${goal.id}&window=${window.start}`)} />
        </View>
      </View>
    );

  const action = (
    goal.status === "claimed" ? (
      <View style={styles.collected}>
        <Icon name="confirmed" size={22} color={color.success} />
        <AppText variant="primaryButton" tone="textSuccess">Reward collected</AppText>
      </View>
    ) : (
      <Button label="Go to Map" icon="map" onPress={() => router.navigate("/")} />
    )
  );

  // design/journeys G01: a weekly goal has its count, reward and one cutoff.
  if (state === "weekly")
    return (
      <View style={styles.body}>
        <View style={styles.weeklyArtSlot}>{art}</View>
        <AppText variant="goalStateTitle" align="center" accessibilityRole="header" style={styles.weeklyTitle}>{heading.title}</AppText>
        <AppText variant="goalWeekValue" tone="textAccent" align="center" style={styles.weeklyValue} testID="goal-progress">{countLabel(goal)}</AppText>
        {track("gold", styles.weeklyTrack)}
        {pending > 0 && (
          <AppText variant="caption" tone="textSecondary" align="center" style={styles.pending}>
            {done} confirmed · {pending} syncing, not counted yet
          </AppText>
        )}
        {figures(styles.weeklyFigures)}
        <View style={styles.weeklyCutoff}>{cutoffRow("Finish by", window.end)}</View>
        {now >= window.end && goal.status === "in_progress" ? (
          <AppText variant="rowValue" tone="textSecondary" style={styles.ended}>Goal ended</AppText>
        ) : null}
        {counts(styles.weeklyCounts)}
        <View style={styles.weeklyAction}>{action}</View>
      </View>
    );

  // design/journeys 13: the goal's art, its name and count, a track, what earns credit, the reward, both cutoffs.
  return (
    <View style={styles.body}>
      {art}
      <AppText variant="goalDetailTitle" align="center" accessibilityRole="header" style={styles.title}>{heading.title}</AppText>
      <AppText variant="goalDetailValue" tone="textAccent" align="center" style={styles.value} testID="goal-progress">{progressLabel(goal)}</AppText>
      {track("gold", styles.track)}
      {pending > 0 && (
        <AppText variant="caption" tone="textSecondary" align="center" style={styles.pending}>
          {done} confirmed · {pending} syncing, not counted yet
        </AppText>
      )}
      <AppText variant="explanation" tone="textSecondary" align="center" style={styles.conversion}>{conversion}</AppText>
      {figures(styles.rewards)}
      <View style={styles.cutoffs}>
        {cutoffRow("Finish by", window.end)}
        {cutoffRow("Sync and claim by", window.claimUntil)}
      </View>
      {now >= window.end && goal.status === "in_progress" ? (
        <AppText variant="rowValue" tone="textSecondary" style={styles.ended}>Goal ended</AppText>
      ) : null}
      {counts(styles.counts)}
      <View style={styles.action}>{action}</View>
    </View>
  );
}

// design/journeys 13, measured from the frame: art at 119, title 204, count 253, track 312, line 333, reward 394,
// cutoff rows 459 and 513 (54 pt, ruled), "What counts?" 581, the action 671.
const styles = StyleSheet.create({
  body: { paddingHorizontal: 2 },
  art: { width: 80, height: 80, alignSelf: "center", marginTop: 4 },
  title: { marginTop: 7 },
  value: { marginTop: 5 },
  track: { marginTop: 9 },
  pending: { marginTop: 6 },
  conversion: { marginTop: 14, lineHeight: 48 },
  rewards: { marginTop: 13, marginHorizontal: -6 },
  cutoffs: { marginTop: 8 },
  cutoff: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 54, borderBottomWidth: 1, borderBottomColor: color.separator, marginHorizontal: -2, paddingHorizontal: 2 },
  grow: { flex: 1 },
  ended: { marginTop: 8 },
  counts: { marginTop: 16, marginHorizontal: -2 },
  rules: { gap: 10, paddingVertical: 8 },
  rule: { flexDirection: "row", alignItems: "center", gap: 10 },
  action: { marginTop: 36, marginHorizontal: -2 },
  // design/journeys G01 to G03 (frame positions under the 115 pt content top): the 108 pt art, a 26 pt name in a
  // 42 pt line, the count, a 7 pt track and what follows.
  figureBox: { minHeight: 67 },
  largeArt: { width: 108, height: 108, marginTop: 0 },
  expiredArt: { width: 110, height: 110 },
  stateTitle: { marginTop: 32, lineHeight: 42 },
  weeklyArtSlot: { marginTop: 23 },
  weeklyTitle: { marginTop: 28, lineHeight: 42 },
  weeklyValue: { marginTop: 11, lineHeight: 47 },
  weeklyTrack: { marginTop: 26 },
  weeklyFigures: { marginTop: 30, marginHorizontal: -6 },
  weeklyCutoff: { marginTop: 15 },
  weeklyCounts: { marginTop: 17, marginHorizontal: -2 },
  weeklyAction: { marginTop: 26, marginHorizontal: -2 },
  completeArtSlot: { marginTop: 39 },
  completeValue: { marginTop: 6, lineHeight: 49 },
  completeTrack: { marginTop: 14 },
  completeLine: { marginTop: 20, minHeight: 43, justifyContent: "center" },
  completeFigures: { marginTop: 14, marginHorizontal: -6 },
  completeCutoff: { marginTop: 16 },
  completeAction: { marginTop: 43, marginHorizontal: -2 },
  expiredArtSlot: { marginTop: 52 },
  expiredTitle: { marginTop: 27, lineHeight: 42 },
  expiredMeta: { marginTop: 15, minHeight: 45, justifyContent: "center" },
  expiredTrack: { marginTop: 30 },
  expiredNotice: { marginTop: 66 },
  collected: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, minHeight: 54 },
});
