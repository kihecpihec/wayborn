// Goal collected (design/simplicity 69): only the server's confirmed values. A claim that crosses a
// level shows the level rewards apart from the goal's own (M10.1 R08).
import { useEffect } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { itemIcon } from "../avatar/sprites";
import { buildReceipt } from "../progression/model";
import { Group, RewardRow } from "../progression/parts";
import { LEVEL_ITEMS, levelCoins, levelXp } from "../progression/rules";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { levelBounds } from "../progressDisplay";
import { AppText, Button, GlassRoundButton, ScreenBackground, XpBar, layout } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { goalIcon } from "./goalIcons";
import { grouped } from "./model";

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

  return (
    <ScreenBackground>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safe} testID="collected-screen">
        <View style={styles.top}>
          <GlassRoundButton icon="close" accessibilityLabel="Close" onPress={done} />
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <AppText variant="title" tone="textAccent" accessibilityRole="header" align="center">Goal collected</AppText>
          <SceneShowcase bleed containerStyle={styles.scene} look={economy.look} backdrop={economy.backdrop} />
          <View style={styles.totals} accessible accessibilityLabel={`${params.title ?? "Goal"}: ${xp} XP and ${coins} coins collected`}>
            <AppText variant="rewardTotal" tone="textAccent" align="center">{`+${grouped(xp)} XP    +${grouped(coins)} coins`}</AppText>
          </View>
          <XpBar
            levelStartXp={bounds.start}
            levelEndXp={bounds.end}
            confirmedXp={total}
            accessibilityLabel={`Level ${level}, ${grouped(total)} of ${grouped(bounds.end)} XP`}
          />
          <AppText variant="cardTitle" tone="textSecondary" align="center" style={styles.remaining}>{remaining}</AppText>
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

const styles = StyleSheet.create({
  safe: { flex: 1 },
  top: { alignItems: "flex-end", paddingHorizontal: layout.screenMargin, paddingTop: 8 },
  content: { flexGrow: 1, paddingHorizontal: layout.screenMargin, paddingTop: 4, paddingBottom: 17 },
  scene: { marginTop: 46 },
  totals: { marginTop: 48, marginBottom: 73 },
  remaining: { marginTop: 22, marginBottom: 24 },
  action: { marginTop: "auto" },
});
