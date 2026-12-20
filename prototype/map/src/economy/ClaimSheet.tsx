// Claim reward (design/journeys 31). Success is shown and felt only after the server confirms the claim.
import { useState } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { AppText, Button, Figures, LandscapeHero, ScreenBackground, TextAction, haptics, layout } from "../ui";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import { useEconomy } from "./EconomyProvider";
import { goalIcon } from "./goalIcons";
import { findGoal, goalHeading, grouped, progressLabel } from "./model";
import { OfflineNotice } from "./OfflineNotice";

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

  // design/journeys 31: the goal's art in its landscape, what was confirmed, the reward, Collect or Not now.
  return (
    <ScreenBackground>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safe} testID="claim-sheet">
        <ScrollView contentContainerStyle={styles.content}>
          {!card ? (
            <OfflineNotice what="this goal" />
          ) : (
            <>
              <LandscapeHero source={BACKDROP_STILLS.bloom} height={296} fadeTop={112.5} fadeBottom={148} style={styles.landscape}>
                <Image source={goalIcon(card.goal.icon)} style={[styles.icon, { imageRendering: "pixelated" } as object]} accessibilityIgnoresInvertColors />
              </LandscapeHero>
              <AppText variant="claimTitle" accessibilityRole="header" align="center" style={styles.title}>
                {goalHeading(card.goal, true).title}
              </AppText>
              <AppText variant="explanation" tone="textSuccess" align="center" style={styles.confirmed}>
                {`${progressLabel(card.goal)} confirmed`}
              </AppText>
              <View style={styles.rewards}>
                <Figures items={[{ value: `+${grouped(card.goal.xp)}`, label: "XP" }, { value: `+${grouped(card.goal.coins)}`, label: "Coins" }]} />
              </View>
              <View style={styles.actions}>
                {message ? (
                  <AppText accessibilityRole="alert" tone="textDanger" align="center" style={styles.message}>
                    {message}
                  </AppText>
                ) : null}
                <Button testID="collect-reward" label="Collect rewards" icon="gift" loading={claiming} onPress={() => void claim()} />
                <View style={styles.later}>
                  <TextAction label="Not now" tone="textPrimary" disabled={claiming} onPress={close} />
                </View>
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </ScreenBackground>
  );
}

// design/journeys 31, from the top of the safe area: landscape at 23 (296 tall, art 111 into it), title 347, the
// confirmed count 396, the reward 481, Collect rewards 614 and Not now under it.
const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: layout.screenMargin, paddingTop: 23, paddingBottom: 23 },
  landscape: {},
  icon: { position: "absolute", top: 111, alignSelf: "center", width: 128, height: 128 },
  title: { marginTop: 28 },
  confirmed: { marginTop: 6, lineHeight: 40 },
  rewards: { marginTop: 45, marginHorizontal: -4 },
  actions: { marginTop: "auto", paddingTop: 24, gap: 23 },
  message: { marginBottom: -8 },
  later: { alignItems: "center", minHeight: 44, justifyContent: "center" },
});
