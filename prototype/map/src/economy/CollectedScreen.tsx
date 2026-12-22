// Goal collected (design/journeys 69): only the server's confirmed values. A claim that crosses a
// level shows the level rewards apart from the goal's own (M10.1 R08).
import { useEffect } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { itemIcon } from "../avatar/sprites";
import { buildReceipt } from "../progression/model";
import { Group, RewardRow } from "../progression/parts";
import { LEVEL_ITEMS, levelCoins, levelXp } from "../progression/rules";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import { levelBounds } from "../progressDisplay";
import { AppText, Button, Coin, LandscapeHero, ProgressTrack, ScreenBackground, Land, color, layout } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { goalIcon } from "./goalIcons";
import { grouped } from "./model";

const burst = require("../../assets/ui/goals/burst.png");

export function CollectedScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<Record<string, string>>();
  const economy = useEconomy();
  const xp = Number(params.xp ?? 0);
  const coins = Number(params.coins ?? 0);
  const total = Number(params.totalXp ?? 0);
  const level = Number(params.level ?? 1);
  const bounds = levelBounds(level);
  /** M10.1: levels this claim crossed paid their own Coins into the same balance (R08). */
  const crossed: number[] = [];
  if (economy.progression) {
    for (let n = level; n > 1 && levelXp(n) > total - xp; n--) crossed.unshift(n);
  }
  const levelReward = crossed.reduce((sum, n) => sum + levelCoins(n), 0);
  const unlocked = LEVEL_ITEMS.filter((item) => crossed.includes(item.level) && economy.owned.has(item.id));
  // This screen is the claim's receipt: when nothing else is waiting, it is not repeated by a second one.
  const pending = buildReceipt(economy.progression?.receipts ?? []);
  const seen = levelReward && economy.progression?.receipts.every((grant) => grant.origin.startsWith("goal:")) ? pending?.through : undefined;
  const acknowledge = economy.acknowledge;
  useEffect(() => {
    if (seen) void acknowledge(seen);
  }, [seen, acknowledge]);
  const done = () => (router.canGoBack() ? router.back() : router.replace("/goals"));
  const remaining = `${grouped(Math.max(0, bounds.end - total))} XP to level ${level + 1}`;

  // design/journeys 69: the coin bursting in the landscape, what the claim paid, progress to the next level, Done.
  return (
    <ScreenBackground>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safe} testID="collected-screen">
        <ScrollView contentContainerStyle={styles.content}>
          <LandscapeHero source={BACKDROP_STILLS.bloom} height={295} fadeTop={112} fadeBottom={147.5} style={styles.landscape}>
            <Land from={0.5} style={styles.burst}>
              <Image source={burst} resizeMode="contain" style={[styles.burstArt, pixelated]} accessibilityIgnoresInvertColors />
            </Land>
            <Land from={0.3} delay={70} style={styles.coin}><Coin size={94} /></Land>
          </LandscapeHero>
          <AppText variant="collectedTitle" tone="textAccent" accessibilityRole="header" align="center" style={styles.title}>Goal collected</AppText>
          <View style={styles.totals} accessible accessibilityLabel={`${params.title ?? "Goal"}: ${xp} XP and ${coins} coins collected`}>
            <AppText variant="collectedFigure">{`+${grouped(xp)} XP`}</AppText>
            <View style={styles.totalRule} />
            <AppText variant="collectedFigure">{`+${grouped(coins)} coins`}</AppText>
          </View>
          <View style={styles.track}>
            <ProgressTrack value={total - bounds.start} max={bounds.end - bounds.start} height={7}
              label={`Level ${level}, ${grouped(total)} of ${grouped(bounds.end)} XP`} />
          </View>
          <AppText variant="explanation" tone="textSecondary" align="center" style={styles.remaining}>{remaining}</AppText>
          {crossed.length ? (
            <Group testID="collected-level-reward">
              {crossed.map((n, i) => (
                <RewardRow key={n} divided={i > 0} image={goalIcon("xp")} title={`Level ${n}`} detail="Level reward"
                  trailing={levelCoins(n) ? { text: `+${levelCoins(n)} Coins`, tone: "textAccent" } : undefined} />
              ))}
              {unlocked.map((item) => (
                <RewardRow key={item.id} divided image={itemIcon(item.id)} title={item.name} detail={`${item.slot} unlocked`}
                  onPress={() => router.push(`/item/${item.id}`)} />
              ))}
            </Group>
          ) : null}
          <View style={styles.action}>
            <Button label="Done" icon="check" onPress={done} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const pixelated = { imageRendering: "pixelated" } as object;

// design/journeys 69, from the top of the safe area: landscape at 57 (burst 7 and coin 80 into it), title 375, the
// paid figures 438, the level track 526 and its line 542, Done 685.
const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: layout.screenMargin, paddingTop: 57, paddingBottom: 19 },
  landscape: {},
  burst: { position: "absolute", top: 7, alignSelf: "center", width: 246, height: 246 },
  burstArt: { width: 246, height: 246 },
  coin: { position: "absolute", top: 80, alignSelf: "center", ...pixelated },
  title: { marginTop: 23 },
  totals: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 14 },
  totalRule: { width: 1, height: 20, marginLeft: 10, marginRight: 10, backgroundColor: color.textPrimary, opacity: 0.52 },
  track: { marginTop: 43, marginHorizontal: 2 },
  remaining: { marginTop: 9, lineHeight: 35, marginBottom: 12 },
  action: { marginTop: "auto", paddingTop: 12 },
});
