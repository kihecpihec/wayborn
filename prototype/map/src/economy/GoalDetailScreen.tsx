// A goal (design/simplicity 13): the map, the target, its reward and both cutoffs.
import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Button, Coin, FlatRow, Icon, ProgressTrack, Rule, color, radius, type IconName } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { goalIcon } from "./goalIcons";
import { usePendingPlaces, useServerNow } from "./GoalsScreen";
import { countsPlaces, findGoal, goalHeading, grouped, progressLabel, type GoalCard } from "./model";
import { OfflineNotice } from "./OfflineNotice";

const map = require("../../assets/ui/goal-map.png");

export function GoalDetailScreen() {
  const router = useRouter();
  const { id, window } = useLocalSearchParams<{ id: string; window: string }>();
  const economy = useEconomy();
  const card = findGoal(economy.goals, id, Number(window));
  const back = () =>
    router.canGoBack() ? router.back() : router.navigate("/goals");
  return (
    <PushedScreen
      title={card ? (card.window.cadence === "daily" ? "Daily goal" : "Weekly goal") : "Goal"}
      testID="goal-screen"
      onBack={back}
    >
      {card ? <Detail {...card} /> : <OfflineNotice what="this goal" />}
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
  new Date(time).toLocaleString(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit" });

function Detail({ goal, window }: GoalCard) {
  const router = useRouter();
  const economy = useEconomy();
  const [expanded, setExpanded] = useState(false);
  const now = useServerNow(economy.goals?.serverNow ?? 0, economy.goalsAt);
  const places = usePendingPlaces(window);
  const done = Math.min(goal.progress, goal.target);
  const pending =
    countsPlaces(goal) && goal.status === "in_progress"
      ? Math.min(places, goal.target - done)
      : 0;
  const rules = criteria({ goal, window });
  const heading = goalHeading(goal, true);
  const conversion = goal.metric === "effort_places" ? "1 new place or 5 revisits per credit" : (heading.detail ?? goal.subtitle);

  return (
    <>
      <View style={styles.map}>
        <Image source={map} resizeMode="cover" style={styles.mapImage} accessibilityIgnoresInvertColors />
      </View>
      <View style={[styles.row, styles.heading]}>
        <AppText variant="stat" accessibilityRole="header" style={styles.grow}>
          {heading.title}
        </AppText>
        <AppText variant="rewardValue" tone="textAccent">
          {progressLabel(goal)}
        </AppText>
      </View>
      <View style={styles.track}>
        <ProgressTrack value={done} max={goal.target} pending={pending} label={progressLabel(goal)} />
      </View>
      {pending > 0 && (
        <AppText variant="caption" tone="textSecondary">
          {done} confirmed · {pending} syncing, not counted yet
        </AppText>
      )}
      <AppText variant="paragraph" tone="textSecondary" style={styles.conversion}>{conversion}</AppText>
      <View style={styles.rewards} accessible accessibilityLabel={`Reward: ${goal.xp} XP and ${goal.coins} coins`}>
        <View style={[styles.reward, styles.firstReward]}>
          <Image source={goalIcon("xp")} style={styles.rewardArt} accessibilityIgnoresInvertColors />
          <AppText variant="subheading" tone="textAccent">{`+${grouped(goal.xp)} XP`}</AppText>
        </View>
        <View style={styles.reward}>
          <Coin size={30} />
          <AppText variant="subheading" tone="textAccent">{`+${grouped(goal.coins)} coins`}</AppText>
        </View>
      </View>
      <Rule style={styles.divider} />
      <View style={styles.cutoffs}>
        {([["Finish by", window.end], ["Sync and claim by", window.claimUntil]] as const).map(([label, time]) => (
          <View key={label} style={styles.row} accessible accessibilityLabel={`${label} ${cutoff(time)}`}>
            <AppText variant="fieldValue" tone="textSecondary" style={styles.grow}>{label}</AppText>
            <AppText variant="pairValue">{cutoff(time)}</AppText>
          </View>
        ))}
      </View>
      {now >= window.end && goal.status === "in_progress" ? (
        <AppText variant="rowValue" tone="textSecondary">Goal ended</AppText>
      ) : null}
      <View style={styles.counts}>
        <FlatRow icon="help" title="What counts?" accessibilityLabel="What counts?" onPress={() => setExpanded(!expanded)} />
        {expanded && (
          <View style={styles.rules} testID="goal-rules">
            {rules.map((row) => (
              <View key={row.text} style={styles.rule}>
                <Icon name={row.icon} size={18} color={color.accent} />
                <AppText variant="rowValue" tone="textSecondary" style={styles.grow}>
                  {row.text}
                </AppText>
              </View>
            ))}
          </View>
        )}
      </View>
      <View style={styles.action}>
        {goal.status === "complete" ? (
          <Button label="Claim reward" onPress={() => router.push(`/claim?goal=${goal.id}&window=${window.start}`)} />
        ) : goal.status === "claimed" ? (
          <View style={[styles.reward, styles.collected]}>
            <Icon name="confirmed" size={22} color={color.success} />
            <AppText variant="primaryButton" tone="textSuccess">Reward collected</AppText>
          </View>
        ) : (
          <Button label="Go to Map" icon="map" onPress={() => router.navigate("/")} />
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  map: { width: "100%", aspectRatio: 350 / 158, borderRadius: radius.card, overflow: "hidden" },
  mapImage: { width: "100%", height: "100%" },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  grow: { flex: 1 },
  // Spacing from the approved frame 13; the screen adds 10 between blocks.
  heading: { marginTop: 17 },
  track: { marginTop: 7 },
  conversion: { marginTop: 13 },
  rewards: { flexDirection: "row", flexWrap: "wrap", columnGap: 24, rowGap: 12, marginTop: 22 },
  reward: { flexDirection: "row", alignItems: "center", gap: 10 },
  firstReward: { minWidth: 144 },
  divider: { marginTop: 15 },
  rewardArt: { width: 30, height: 30 },
  cutoffs: { gap: 21, marginTop: 12 },
  counts: { marginTop: 9 },
  rules: { gap: 10, paddingBottom: 8 },
  rule: { flexDirection: "row", alignItems: "center", gap: 10 },
  action: { marginTop: "auto" },
  collected: { justifyContent: "center", minHeight: 56 },
});
