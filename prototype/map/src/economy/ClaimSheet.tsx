// Claim reward (design/simplicity 31). Success is shown and felt only after the server confirms the claim.
import { useState } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { AppText, Button, Coin, GlassRoundButton, ScreenBackground, TextAction, haptics, layout } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { goalIcon } from "./goalIcons";
import { findGoal, goalHeading, grouped, progressLabel } from "./model";
import { OfflineNotice } from "./OfflineNotice";

const burst = require("../../assets/ui/goals/burst.png");

export function ClaimSheet() {
  const router = useRouter();
  const params = useLocalSearchParams<{ goal: string; window: string }>();
  const economy = useEconomy();
  const card = findGoal(economy.goals, params.goal, Number(params.window));
  const [claiming, setClaiming] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const close = () => (router.canGoBack() ? router.back() : router.replace("/goals"));

  const claim = async () => {
    if (!card) return;
    const { goal, window } = card;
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
          title: goalHeading(goal, true).title,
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
    <ScreenBackground>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safe} testID="claim-sheet">
        <View style={styles.top}>
          <GlassRoundButton icon="close" accessibilityLabel="Close" disabled={claiming} onPress={close} />
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          {!card ? (
            <OfflineNotice what="this goal" />
          ) : (
            <>
              <AppText variant="title" accessibilityRole="header" align="center">
                {goalHeading(card.goal, true).title}
              </AppText>
              <View style={styles.art}>
                <Image source={burst} resizeMode="contain" style={styles.burst} accessibilityIgnoresInvertColors />
                <Image source={goalIcon(card.goal.icon)} style={styles.icon} accessibilityIgnoresInvertColors />
              </View>
              <AppText variant="primaryButton" tone="textSuccess" align="center" style={styles.confirmed}>
                {`${progressLabel(card.goal)} confirmed`}
              </AppText>
              <View style={styles.rewards} accessible accessibilityLabel={`Reward: ${card.goal.xp} XP and ${card.goal.coins} coins`}>
                <View style={styles.reward}>
                  <Image source={goalIcon("xp")} style={styles.rewardArt} accessibilityIgnoresInvertColors />
                  <AppText variant="pushedTitle" tone="textAccent">{`+${grouped(card.goal.xp)} XP`}</AppText>
                </View>
                <View style={styles.reward}>
                  <Coin size={40} />
                  <AppText variant="pushedTitle" tone="textAccent">{`+${grouped(card.goal.coins)}`}</AppText>
                </View>
              </View>
              <View style={styles.actions}>
                {message ? (
                  <AppText accessibilityRole="alert" tone="textDanger" align="center">
                    {message}
                  </AppText>
                ) : null}
                <Button testID="collect-reward" label="Collect rewards" icon="gift" loading={claiming} onPress={() => void claim()} />
                <View style={styles.later}>
                  <TextAction large label="Not now" tone="textPrimary" disabled={claiming} onPress={close} />
                </View>
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  top: { alignItems: "flex-end", paddingHorizontal: layout.screenMargin, paddingTop: 8 },
  content: { flexGrow: 1, paddingHorizontal: layout.screenMargin, paddingTop: 16, paddingBottom: 24 },
  art: { height: 264, marginTop: 34, alignItems: "center", justifyContent: "center" },
  burst: { position: "absolute", width: 264, height: 264 },
  icon: { width: 142, height: 142 },
  confirmed: { marginTop: 7 },
  rewards: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-evenly", gap: 16, marginTop: 54, marginBottom: 24 },
  reward: { flexDirection: "row", alignItems: "center", gap: 12 },
  rewardArt: { width: 40, height: 40 },
  actions: { marginTop: "auto", gap: 23 },
  later: { alignItems: "center", minHeight: 44, justifyContent: "center" },
});
