// GOL-04 Reward collected: only the server's confirmed values, before and after. A claim that crosses a level
// shows the goal and level rewards apart (M10.1 R08).
import { useEffect } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { itemIcon } from "../avatar/sprites";
import { PushedScreen } from "../navigation/TabScreen";
import { buildReceipt } from "../progression/model";
import { Actions, Group, ItemStage, RewardRow } from "../progression/parts";
import { LEVEL_ITEMS, levelCoins, levelXp } from "../progression/rules";
import { CharacterShowcase } from "../showcase/CharacterShowcase";
import { levelBounds } from "../progressDisplay";
import { AppText, Button, Capsule, Coin, ScreenBackground, XpBar, color, layout, radius } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { goalIcon } from "./goalIcons";
import { goalSections, grouped, progressLabel } from "./model";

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
  const sections = economy.goals ? goalSections(economy.goals) : null;
  const next = sections
    ? [...sections.daily, ...sections.weekly]
        .filter((c) => c.goal.status === "in_progress")
        .sort((a, b) => b.goal.progress / b.goal.target - a.goal.progress / a.goal.target)[0]
    : undefined;
  const done = () => (router.canGoBack() ? router.back() : router.replace("/goals"));

  if (crossed.length) {
    return (
      <PushedScreen title="Goal collected" testID="collected-screen" onBack={done}>
        <ItemStage images={[goalIcon(params.icon ?? "xp")]} backdrop={economy.backdrop} height={195} label={params.title ?? "Goal"} />
        <AppText variant="sheetTitle" accessibilityRole="header" align="center">{params.title ?? "Goal"}</AppText>
        <AppText variant="windowHeading" tone="textAccent" align="center">{`+${xp} XP  ·  +${coins} Coins`}</AppText>
        <Group testID="collected-level-reward">
          {crossed.map((n, i) => (
            <RewardRow key={n} divided={i > 0} image={goalIcon("xp")} title={`Level ${n}`}
              detail={n === level ? `${grouped(total - xp)} → ${grouped(total)} XP` : "Level reward"}
              trailing={levelCoins(n) ? { text: `+${levelCoins(n)} Coins`, tone: "textAccent" } : undefined} />
          ))}
          {unlocked.map((item) => (
            <RewardRow key={item.id} divided image={itemIcon(item.id)} title={item.name} detail={`${item.slot} unlocked`}
              onPress={() => router.push(`/item/${item.id}`)} />
          ))}
        </Group>
        <AppText variant="body" tone="textSecondary">Your goal and level rewards are separate.</AppText>
        <Actions>
          <Button label="Back to goals" icon="check" onPress={done} />
        </Actions>
      </PushedScreen>
    );
  }

  return (
    <ScreenBackground>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <CharacterShowcase look={economy.look} backdrop={economy.backdrop} height={320} footInset={70} cell={6} style={styles.scene}
            behind={<Image source={burst} resizeMode="contain" style={styles.burst} />} />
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
            <AppText variant="coinValue" tone="textAccent">{`${grouped(balance - coins)} → ${grouped(balance)}`}</AppText>
          </View>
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
  content: { flexGrow: 1 },
  hero: { height: 320 },
  scene: { borderRadius: 0, borderWidth: 0 },
  burst: { position: "absolute", width: 190, height: 190, top: 84, alignSelf: "center" },
  badge: { position: "absolute", top: 12, left: 0, right: 0, alignItems: "center" },
  centred: { alignSelf: "center" },
  body: { paddingHorizontal: layout.screenMargin, paddingVertical: 16, gap: 12 },
  panel: { padding: 16, gap: 8, borderRadius: radius.card, backgroundColor: color.surfaceRaised },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  grow: { flex: 1 },
  icon: { width: 44, height: 44 },
});
