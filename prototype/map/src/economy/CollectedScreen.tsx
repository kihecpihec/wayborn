// Goal collected (design/places goals 15, 16): only the server's confirmed values. A goal that crosses a level shows the
// level's rewards apart from its own (M10.1 R08).
import { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, View, useWindowDimensions, type ImageSourcePropType } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { itemIcon } from "../avatar/sprites";
import { PaperTrack, pixelated } from "../places/Paper";
import { useSceneScale } from "../places/PlaceScreen";
import { PaperRule, Sheet, onWood, woodArt } from "../places/wood";
import { buildReceipt } from "../progression/model";
import { LEVEL_ITEMS, levelCoins, levelXp } from "../progression/rules";
import { levelBounds } from "../progressDisplay";
import { audio } from "../audio/audio";
import { AppText, Button, Coin, Icon, Land, Tap, color, haptics, places } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { FireflyCaught } from "./Fireflies";
import { rewardText } from "./goalText";
import { FIREFLIES, FIREFLY_KEEPER, SLOT_LABELS, grouped } from "./model";

const burst = require("../../assets/ui/goals/burst.png");
const COIN = require("../../assets/ui/coin.png");

export function CollectedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scale = useSceneScale();
  const params = useLocalSearchParams<Record<string, string>>();
  const economy = useEconomy();
  const xp = Number(params.xp ?? 0);
  const coins = Number(params.coins ?? 0);
  const total = Number(params.totalXp ?? 0);
  const level = Number(params.level ?? 1);
  const bounds = levelBounds(level);
  /** M10.1: levels this goal crossed paid their own coins into the same balance (R08). */
  const crossed: number[] = [];
  if (economy.progression) {
    for (let n = level; n > 1 && levelXp(n) > total - xp; n--) crossed.unshift(n);
  }
  const levelReward = crossed.reduce((sum, n) => sum + levelCoins(n), 0);
  const unlocked = LEVEL_ITEMS.filter((item) => crossed.includes(item.level) && economy.owned.has(item.id));
  // This screen is the goal's receipt: when nothing else is waiting, it is not repeated by a second one.
  const pending = buildReceipt(economy.progression?.receipts ?? []);
  const seen = levelReward && economy.progression?.receipts.every((grant) => grant.origin.startsWith("goal:")) ? pending?.through : undefined;
  const { acknowledge, setCollecting } = economy;
  useEffect(() => {
    if (seen) void acknowledge(seen);
  }, [seen, acknowledge]);
  // The result is on screen: other receipts may follow it from here.
  useEffect(() => setCollecting(false), [setCollecting]);
  const done = () => (router.canGoBack() ? router.back() : router.replace("/goals"));
  const levelled = crossed.length > 0;
  useEffect(() => {
    if (levelled) audio.playOnce(`level ${level}`, "level-up");
  }, [levelled, level]);
  const light = levelled ? 200 : 240;
  const coin = levelled ? 60 : 72;
  // A daily goal sends a firefly to the lantern until it is full. The collect already asked the server for the new count.
  const [caught] = useState(() => (params.cadence === "daily" ? (economy.achievements?.achievements.find((a) => a.id === FIREFLY_KEEPER)?.progress ?? 0) : 0));
  const { width } = useWindowDimensions();

  return (
    <View style={styles.screen} testID="collected-screen">
      <StatusBar style="light" />
      <Image source={woodArt.source} resizeMode="stretch" style={[styles.wood, { width: 390 * scale, height: 846 * scale }, pixelated]} accessibilityIgnoresInvertColors />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top, paddingBottom: insets.bottom + 18 }]} alwaysBounceVertical={false}>
        <View style={[styles.light, { height: light, marginTop: levelled ? -12 : 48, marginBottom: levelled ? -61 : -7 }]} pointerEvents="none">
          <Land from={0.5} style={styles.centred}>
            <Image source={burst} resizeMode="contain" style={[{ width: light, height: light }, pixelated]} accessibilityIgnoresInvertColors />
          </Land>
          <Land from={0.3} delay={70} style={styles.centred}><Coin size={coin} /></Land>
        </View>
        {caught > 0 && caught <= FIREFLIES ? (
          <FireflyCaught caught={caught} coin={{ x: width / 2, y: insets.top + (levelled ? -12 : 48) + light / 2 }} top={insets.top - 24} />
        ) : null}
        <Sheet kind="ready" pinned={false} contentStyle={levelled ? styles.levelled : styles.paid}>
          <AppText variant="collectedTitle" tone="textInk" accessibilityRole="header" align="center">Goal collected</AppText>
          <AppText variant="sheetReward" tone="textInkDone" align="center" style={levelled ? styles.levelledReward : styles.reward}
            accessibilityLabel={`${params.title ?? "Goal"}: ${xp} XP and ${coins} coins collected`}>
            {rewardText({ xp, coins }, true)}
          </AppText>
          {levelled ? (
            <View testID="collected-level-reward">
              <PaperRule style={styles.levelRule} />
              <AppText variant="sheetValue" tone="textInk" align="center" accessibilityRole="header" style={styles.level}>{`Level ${level}`}</AppText>
              {crossed.filter((n) => levelCoins(n)).map((n) => (
                <LevelReward key={n} art={COIN} size={54} title={crossed.length > 1 ? `Level ${n} reward` : "Level reward"} line={`+${levelCoins(n)} coins`} />
              ))}
              {unlocked.map((item) => (
                <LevelReward key={item.id} art={itemIcon(item.id)} size={70} title={item.name} line={`${SLOT_LABELS[item.slot as keyof typeof SLOT_LABELS] ?? item.slot} unlocked`}
                  onPress={() => router.push(`/item/${item.id}`)} />
              ))}
            </View>
          ) : (
            <>
              <View style={styles.track}>
                <PaperTrack value={total - bounds.start} max={bounds.end - bounds.start} height={10} colour={places.bar.ready}
                  label={`Level ${level}, ${grouped(total)} of ${grouped(bounds.end)} XP`} />
              </View>
              <AppText variant="sheetRow" tone="textInkSoft" align="center" style={styles.remaining}>{`${grouped(Math.max(0, bounds.end - total))} XP to level ${level + 1}`}</AppText>
              <View style={styles.stamp}>
                <Icon name="check" size={19} color={color.textInkDone} />
                <AppText variant="sheetRowStrong" tone="textInkDone">{params.title ?? "Goal"}</AppText>
              </View>
            </>
          )}
        </Sheet>
        <View style={styles.action}>
          <Button label="Done" icon="check" onPress={done} style={onWood} />
        </View>
      </ScrollView>
    </View>
  );
}

function LevelReward({ art, size, title, line, onPress }: { art: ImageSourcePropType; size: number; title: string; line: string; onPress?: () => void }) {
  return (
    <Tap disabled={!onPress} accessibilityRole={onPress ? "button" : "text"} accessibilityLabel={`${title}, ${line}`} style={[styles.item, size > 60 && styles.gear]}
      onPress={() => {
        haptics.selection();
        onPress?.();
      }}>
      <View style={styles.itemArt}><Image source={art} resizeMode="contain" style={[{ width: size, height: size }, pixelated]} accessibilityIgnoresInvertColors /></View>
      <View style={styles.itemText}>
        <AppText variant="noteTitle" tone="textInk">{title}</AppText>
        <AppText variant="sheetRow" tone="textInkSoft">{line}</AppText>
      </View>
      {onPress ? <Icon name="chevronRight" size={18} color={color.textInkSoft} /> : null}
    </Tap>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: places.wood, overflow: "hidden" },
  wood: { position: "absolute", left: 0, top: 0 },
  content: { flexGrow: 1, paddingHorizontal: 24 },
  light: { alignItems: "center", justifyContent: "center" },
  centred: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  // 15: the paper at 333 (336 tall), the title 43 into it, the reward 103, the track 167, the goal's name 253.
  paid: { minHeight: 336, paddingTop: 41, paddingBottom: 43 },
  reward: { marginTop: 13 },
  track: { marginTop: 38 },
  remaining: { marginTop: 18 },
  stamp: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 40, marginTop: 38 },
  // 16: the paper at 179 (534 tall), the level 175 into it, rewards every 94 from 253.
  levelledReward: { marginTop: 8 },
  levelled: { minHeight: 534, paddingTop: 22, paddingBottom: 30 },
  levelRule: { marginTop: 27 },
  level: { marginTop: 41, marginBottom: 34 },
  item: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 95, borderBottomWidth: 1, borderBottomColor: places.rule },
  gear: { minHeight: 104 },
  itemArt: { width: 70, alignItems: "center" },
  itemText: { flex: 1, gap: 4 },
  action: { marginTop: "auto", paddingTop: 24 },
});
