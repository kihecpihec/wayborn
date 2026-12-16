// GOL-03 Claim reward. Success is shown and felt only after the server confirms the claim.
import React, { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { AppText, Button, Coin, Icon, color, haptics, radius } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { goalIcon } from "./goalIcons";
import { findGoal } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import { SheetFrame } from "./SheetFrame";

const burst = require("../../assets/ui/goals/burst.png");

export function ClaimSheet() {
  const router = useRouter();
  const params = useLocalSearchParams<{ goal: string; window: string }>();
  const economy = useEconomy();
  const card = findGoal(economy.goals, params.goal, Number(params.window));
  const [claiming, setClaiming] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const close = () => (router.canGoBack() ? router.back() : router.replace("/goals"));

  if (!card)
    return (
      <SheetFrame testID="claim-sheet">
        <OfflineNotice what="this goal" />
        <Button variant="secondary" label="Close" onPress={close} />
      </SheetFrame>
    );
  const { goal, window } = card;

  const claim = async () => {
    setClaiming(true);
    setMessage(null);
    const result = await economy.claim(goal.id, window.start);
    setClaiming(false);
    if (result?.status === "ok") {
      haptics.confirmed();
      router.replace({
        pathname: "/collected",
        params: {
          goal: goal.id,
          title: goal.title,
          icon: goal.icon,
          cadence: window.cadence,
          xp: String(result.xp),
          coins: String(result.coins),
          totalXp: String(result.totals.xp),
          level: String(result.totals.level),
          balance: String(result.totals.balance),
        },
      });
      return;
    }
    haptics.failure();
    setMessage(
      !result
        ? "Couldn't reach Wayborn. Try again; a reward is never paid twice."
        : result.status === "window_closed"
          ? "The time to claim this reward has passed."
          : "Wayborn hasn't confirmed enough progress for this goal yet.",
    );
  };

  return (
    <SheetFrame testID="claim-sheet">
      <View style={styles.art}>
        <Image source={burst} resizeMode="contain" style={styles.burst} />
        <View style={styles.iconTile}>
          <Image source={goalIcon(goal.icon)} style={styles.icon} />
        </View>
      </View>
      <AppText variant="title" accessibilityRole="header" align="center">
        Goal complete!
      </AppText>
      <AppText variant="subtitle" tone="textSecondary" align="center">
        {`${goal.title} · ${window.cadence === "daily" ? "Daily" : "Weekly"} · confirmed by the server`}
      </AppText>
      <RewardRow icon={<Icon name="star" size={22} color={color.accent} />} title="Goal XP" detail="Adds to your level" value={`+${goal.xp} XP`} />
      <RewardRow icon={<Coin size={24} />} title="Coins" detail="Spendable once collected" value={`+${goal.coins}`} />
      <View style={styles.note}>
        <Icon name="shieldCheck" size={18} color={color.textTertiary} />
        <AppText variant="caption" tone="textTertiary" style={styles.grow}>
          Rewarded once per goal and window. Tapping twice or retrying never pays twice.
        </AppText>
      </View>
      {message ? (
        <AppText accessibilityRole="alert" tone="textDanger" align="center">
          {message}
        </AppText>
      ) : null}
      <Button testID="collect-reward" label="Collect rewards" loading={claiming} onPress={() => void claim()} />
      <Button variant="secondary" label="Not now" disabled={claiming} onPress={close} />
    </SheetFrame>
  );
}

function RewardRow({ icon, title, detail, value }: { icon: React.ReactNode; title: string; detail: string; value: string }) {
  return (
    <View style={styles.reward}>
      <View style={styles.rewardIcon}>{icon}</View>
      <View style={styles.grow}>
        <AppText variant="cardTitle">{title}</AppText>
        <AppText variant="caption" tone="textSecondary">
          {detail}
        </AppText>
      </View>
      <AppText variant="coinValue" tone="textAccent">
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  art: { height: 150, alignItems: "center", justifyContent: "center" },
  burst: { position: "absolute", width: 150, height: 150 },
  iconTile: {
    width: 78,
    height: 78,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: color.accent,
    backgroundColor: "#24406a",
    alignItems: "center",
    justifyContent: "center",
  },
  icon: { width: 52, height: 52 },
  reward: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: radius.card, backgroundColor: color.surfaceRaised },
  rewardIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: color.accentTint, alignItems: "center", justifyContent: "center" },
  note: { flexDirection: "row", gap: 8 },
  grow: { flex: 1 },
});
