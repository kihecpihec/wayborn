// GOL-02 Goal details.
import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import {
  AppText,
  Button,
  Capsule,
  Coin,
  Icon,
  ProgressTrack,
  color,
  radius,
  type IconName,
} from "../ui";
import { useEconomy } from "./EconomyProvider";
import { goalIcon } from "./goalIcons";
import { usePendingPlaces, useServerNow } from "./GoalsScreen";
import {
  countsPlaces,
  findGoal,
  progressLabel,
  timeLeft,
  type GoalCard,
} from "./model";
import { OfflineNotice } from "./OfflineNotice";

const map = require("../../assets/ui/map-style-pixel.png");
const BLOCKS_PER_ROW = 10;

export function GoalDetailScreen() {
  const router = useRouter();
  const { id, window } = useLocalSearchParams<{ id: string; window: string }>();
  const economy = useEconomy();
  const card = findGoal(economy.goals, id, Number(window));
  const back = () =>
    router.canGoBack() ? router.back() : router.navigate("/goals");
  return (
    <PushedScreen
      title={
        card
          ? card.window.cadence === "daily"
            ? "Daily goal"
            : "Weekly goal"
          : "Goal"
      }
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
  const blocks =
    goal.metric !== "distance_m" &&
    goal.metric !== "effort_distance" &&
    goal.target <= 30;
  const closes = new Date(window.end).toLocaleString(undefined, {
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  const grace = new Date(window.claimUntil).toLocaleString(undefined, {
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <>
      <View style={styles.hero}>
        <Image
          source={map}
          resizeMode="cover"
          style={styles.backdrop}
          accessibilityIgnoresInvertColors
        />

        <Capsule
          label={
            now < window.end
              ? `Resets in ${timeLeft(window.end, now)}`
              : "Goal ended"
          }
          icon="timer"
          style={styles.resetChip}
        />
        <View style={styles.iconTile}>
          <Image source={goalIcon(goal.icon)} style={styles.icon} />
        </View>
      </View>
      <AppText variant="title" accessibilityRole="header">
        {goal.title}
      </AppText>
      <View style={[styles.row, { justifyContent: "space-between" }]}>
        <AppText variant="goalLevel" tone="textAccent">
          {progressLabel(goal)}
        </AppText>
        <AppText variant="status" tone="textSecondary">
          {done >= goal.target
            ? "Complete"
            : blocks
              ? `${goal.target - done} to go`
              : "Confirmed"}
        </AppText>
      </View>
      {blocks ? (
        <View
          style={styles.blocks}
          accessible
          accessibilityLabel={`${done} of ${goal.target} confirmed`}
        >
          {Array.from({ length: goal.target }, (_, i) => (
            <View key={i} style={styles.blockCell}>
              <View
                style={[
                  styles.block,
                  i < done
                    ? styles.blockDone
                    : i < done + pending
                      ? styles.blockPending
                      : null,
                ]}
              />
            </View>
          ))}
        </View>
      ) : (
        <ProgressTrack
          value={done}
          max={goal.target}
          label={progressLabel(goal)}
        />
      )}
      {pending > 0 && (
        <AppText variant="caption" tone="textSecondary">
          {done} confirmed · {pending} syncing, not counted yet
        </AppText>
      )}
      <View style={[styles.panel, styles.reward]}>
        <AppText variant="overline" tone="textTertiary">
          Goal reward
        </AppText>
        <View style={styles.row}>
          <Icon name="star" size={22} color={color.accent} />
          <AppText
            variant="coinValue"
            tone="textAccent"
          >{`+${goal.xp} XP`}</AppText>
          <Coin size={22} />
          <AppText
            variant="coinValue"
            tone="textAccent"
          >{`+${goal.coins} coins`}</AppText>
        </View>
      </View>
      <AppText variant="body">{rules[0].text}</AppText>
      <AppText variant="caption" tone="textSecondary">
        {`Finish before ${closes}\nSync and claim by ${grace}`}
      </AppText>
      {goal.status === "complete" ? (
        <Button
          label="Claim reward"
          onPress={() =>
            router.push(`/claim?goal=${goal.id}&window=${window.start}`)
          }
        />
      ) : goal.status === "claimed" ? (
        <Capsule label="Reward collected" icon="check" />
      ) : (
        <Button
          label="Start adventure"
          icon="compass"
          onPress={() => router.navigate("/")}
        />
      )}
      <Button
        variant="secondary"
        label={expanded ? "Hide details" : "What counts?"}
        onPress={() => setExpanded(!expanded)}
      />
      {expanded && (
        <View style={styles.panel}>
          <AppText variant="overline" tone="textTertiary">
            What counts
          </AppText>
          {rules.slice(1).map((row) => (
            <View key={row.text} style={styles.row}>
              <Icon name={row.icon} size={20} color={color.accent} />
              <AppText variant="rowValue" style={styles.grow}>
                {row.text}
              </AppText>
            </View>
          ))}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: "absolute",
    left: 0,
    top: 0,
    width: "100%",
    height: "100%",
  },
  hero: { height: 134, borderRadius: radius.panel, overflow: "hidden" },

  resetChip: { position: "absolute", left: 12, bottom: 12 },
  iconTile: {
    position: "absolute",
    right: 12,
    bottom: 12,
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: color.surfaceGlass,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: { width: 44, height: 44 },
  blocks: { flexDirection: "row", flexWrap: "wrap" },
  blockCell: { width: `${100 / BLOCKS_PER_ROW}%`, padding: 3 },
  block: { height: 14, borderRadius: 4, backgroundColor: color.progressTrack },
  blockDone: { backgroundColor: color.accent },
  blockPending: {
    backgroundColor: color.accentTint,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: color.accent,
  },
  panel: {
    padding: 16,
    gap: 10,
    borderRadius: radius.card,
    backgroundColor: color.surfaceRaised,
  },
  reward: {
    backgroundColor: color.accentTint,
    borderWidth: 1,
    borderColor: color.accentEstimate,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  grow: { flex: 1 },
});
