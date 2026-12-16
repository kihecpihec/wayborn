// GOL-04 Reward collected: only the server's confirmed values, before and after.
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { largeSprite } from "../avatar/sprites";
import { levelCoins, levelXp } from "../progression/rules";
import { levelBounds } from "../progressDisplay";
import { AppText, Button, Capsule, Coin, ScreenBackground, XpBar, color, layout, radius } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { goalIcon } from "./goalIcons";
import { goalSections, grouped, progressLabel } from "./model";

const stage = require("../../assets/ui/stage-detail.png");
const burst = require("../../assets/ui/goals/burst.png");

export function CollectedScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<Record<string, string>>();
  const economy = useEconomy();
  const xp = Number(params.xp ?? 0);
  const coins = Number(params.coins ?? 0);
  const total = Number(params.totalXp ?? 0);
  const balance = Number(params.balance ?? 0);
  const level = Number(params.level ?? 1);
  const bounds = levelBounds(level);
  /** M10.1: levels this claim crossed paid their own Coins into the same balance (R08). */
  let levelReward = 0;
  if (economy.progression) {
    for (let crossed = level; crossed > 1 && levelXp(crossed) > total - xp; crossed--) levelReward += levelCoins(crossed);
  }
  const sections = economy.goals ? goalSections(economy.goals) : null;
  const next = sections
    ? [...sections.daily, ...sections.weekly]
        .filter((c) => c.goal.status === "in_progress")
        .sort((a, b) => b.goal.progress / b.goal.target - a.goal.progress / a.goal.target)[0]
    : undefined;
  const done = () => (router.canGoBack() ? router.back() : router.replace("/goals"));

  return (
    <ScreenBackground>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Image source={stage} resizeMode="cover" style={styles.backdrop} accessibilityIgnoresInvertColors />
          <Image source={burst} resizeMode="contain" style={styles.burst} />
          <Image source={largeSprite(economy.look)} resizeMode="contain" accessibilityRole="image" accessibilityLabel="Your character" style={styles.character} />
          <SafeAreaView edges={["top"]} style={styles.badge}>
            <Capsule tone="gold" icon="check" label="Collected" style={styles.centred} />
          </SafeAreaView>
        </View>
        <SafeAreaView testID="collected-screen" edges={["left", "right", "bottom"]} style={styles.body}>
          <AppText variant="title" accessibilityRole="header" align="center">{`+${xp} XP  ·  +${coins} coins`}</AppText>
          <AppText variant="subtitle" tone="textSecondary" align="center">
            {`${params.title ?? ""} · ${params.cadence === "weekly" ? "Weekly" : "Daily"} goal`}
          </AppText>
          <View style={styles.panel}>
            <View style={styles.row}>
              <AppText variant="goalLevel" tone="textAccent" style={styles.grow}>{`Level ${level}`}</AppText>
              <AppText variant="cardStat" tone="textSecondary">{`${grouped(Math.max(0, bounds.end - total))} XP to level ${level + 1}`}</AppText>
            </View>
            <XpBar
              levelStartXp={bounds.start}
              levelEndXp={bounds.end}
              confirmedXp={total}
              accessibilityLabel={`Level ${level}, ${grouped(total)} of ${grouped(bounds.end)} XP`}
            />
            <AppText variant="cardTitle">{`${grouped(total - xp)} → ${grouped(total)} / ${grouped(bounds.end)} XP`}</AppText>
            <AppText variant="caption" tone="textTertiary">
              Goal XP · separate from discovery and capture XP
            </AppText>
          </View>
          <View style={[styles.panel, styles.row]}>
            <Coin size={32} />
            <View style={styles.grow}>
              <AppText variant="cardTitle">Coin balance</AppText>
              <AppText variant="caption" tone="textSecondary">
                Ready to spend in the Shop
              </AppText>
            </View>
            <AppText variant="coinValue" tone="textAccent">{`${grouped(balance - coins - levelReward)} → ${grouped(balance)}`}</AppText>
          </View>
          {levelReward ? (
            <View style={[styles.panel, styles.row]} testID="collected-level-reward">
              <View style={styles.grow}>
                <AppText variant="cardTitle">{`Level ${level}`}</AppText>
                <AppText variant="caption" tone="textSecondary">Level reward, added once</AppText>
              </View>
              <AppText variant="coinValue" tone="textAccent">{`+${levelReward}`}</AppText>
            </View>
          ) : null}
          {next ? (
            <View style={[styles.panel, styles.row]}>
              <Image source={goalIcon(next.goal.icon)} style={styles.icon} />
              <View style={styles.grow}>
                <AppText variant="caption" tone="textSecondary">
                  Closest next goal
                </AppText>
                <AppText variant="cardTitle">{`${next.goal.title} · ${progressLabel(next.goal)}`}</AppText>
              </View>
            </View>
          ) : null}
          <Button label="Back to goals" icon="check" onPress={done} />
        </SafeAreaView>
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: "absolute", left: 0, top: 0, width: "100%", height: "100%" },
  content: { flexGrow: 1 },
  hero: { height: 320, alignItems: "center", justifyContent: "center", overflow: "hidden", backgroundColor: color.backgroundDeep },
  burst: { position: "absolute", width: 190, height: 190, top: 84 },
  character: { width: 126, height: 156 },
  badge: { position: "absolute", top: 12, left: 0, right: 0, alignItems: "center" },
  centred: { alignSelf: "center" },
  body: { paddingHorizontal: layout.screenMargin, paddingVertical: 16, gap: 12 },
  panel: { padding: 16, gap: 8, borderRadius: radius.card, backgroundColor: color.surfaceRaised },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  grow: { flex: 1 },
  icon: { width: 44, height: 44 },
});
