// What the (i) on Frontier opens (design/places frontier/giant 8): your season as eight stones, three short rules, and the
// coins and gear the server pays. It replaces the pages with the rules and the season's history.
import { useCallback, useEffect, useState } from "react";
import { Animated, Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type ImageSourcePropType } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAccountId } from "../AccountContext";
import { competitionApi } from "../competition/api";
import { relics } from "../competition/art";
import { pixelated } from "../places/Paper";
import { AppText as T, Icon, SheetModal, color, places } from "../ui";
import type { GiantId } from "./giant";
import { pieces, plates } from "./giantArt";
import { ordinal } from "./model";
import { PAY, RULES, seasonStones, type Board, type SeasonStone } from "./season";
import type { SeasonPlaces } from "./types";

const COIN = require("../../assets/ui/coin.png") as ImageSourcePropType;
const INKS = [places.metalInk.gold, places.metalInk.silver, places.metalInk.bronze] as const;
const lit = { textShadowColor: places.metalInk.light, textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 0 } as const;

type Pay = { participationCoins: number; boardCoins: readonly number[]; guildCoins: readonly number[]; championCoins: number };
type Props = {
  open: boolean;
  onClose: () => void;
  board: Board;
  giant: GiantId;
  season: SeasonPlaces | null | undefined;
  /** The running season from the competition, while your places are not known. */
  running: { name: string; number: number | null; official: boolean; round: number | null; rounds: number | null } | null;
};

export function SeasonSheet({ open, onClose, ...content }: Props) {
  return (
    <SheetModal open={open} scrim="#0609149e" onRequestClose={onClose} onDismiss={onClose}>
      {(sheet) => (
        <>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" />
          <Body {...content} sheet={sheet} />
        </>
      )}
    </SheetModal>
  );
}

function Body({ board, giant, season, running, sheet }: Omit<Props, "open" | "onClose"> & { sheet: { style: object; handlers: object } }) {
  const account = useAccountId();
  const [pay, setPay] = useState<Pay>(PAY);
  useEffect(() => {
    let live = true;
    void competitionApi(account).rules().then((rules) => live && rules?.rewards && setPay(rules.rewards));
    return () => {
      live = false;
    };
  }, [account]);
  const { height } = useWindowDimensions();
  const { bottom, top } = useSafeAreaInsets();
  const league = board === "league";
  const guilds = board === "guilds";
  const tint = places.giant[giant];
  const stones = seasonStones(season, board, { round: running?.round ?? null, rounds: running?.rounds ?? null });
  const now = stones.find(({ state }) => state === "now");
  const named = season?.season ?? running;
  const official = season?.season ? season.season.kind === "official" : (running?.official ?? false);
  const words = { color: tint.words };
  return (
    <Animated.View testID="frontier-info-sheet" accessibilityViewIsModal style={[styles.sheet, { backgroundColor: tint.sheet, maxHeight: height - top - 12 }, sheet.style]}>
      <View {...sheet.handlers} style={styles.grip}><View style={styles.handle} /></View>
      <ScrollView bounces={false} contentContainerStyle={[styles.content, { paddingBottom: Math.max(bottom, 16) + 18 }]}>
        <View style={styles.head}>
          <T variant="seasonHeading" accessibilityRole="header" numberOfLines={1} style={styles.grow}>{named ? (named.number ? `Season ${named.number}` : named.name) : "This season"}</T>
          {now ? <T variant="giantLeft" tone="textAccent">{`Round ${now.round} of ${stones.length}`}</T> : null}
        </View>
        {stones.length ? <View style={styles.stones}>{stones.map((stone) => <Stone key={stone.round} stone={stone} />)}</View> : null}

        <T variant="seasonHeading" accessibilityRole="header" style={styles.section}>How it works</T>
        <View style={styles.rules}>
          {RULES[league ? "league" : guilds ? "guilds" : "scoreboard"].map(({ mark, icon, title, line }) => (
            <View key={title} style={styles.rule} accessible accessibilityLabel={`${title}. ${line}`}>
              <View style={styles.mark}>
                <Image source={pieces.rule} resizeMode="stretch" accessibilityIgnoresInvertColors style={[styles.markArt, pixelated]} />
                {icon ? <Icon name={icon} size={22} color={color.accent} /> : <T variant="ruleNumber" tone="textAccent" chrome align="center">{mark}</T>}
              </View>
              <View style={styles.grow}>
                <T variant="ruleHead">{title}</T>
                <T variant="ruleText" style={words}>{line}</T>
              </View>
            </View>
          ))}
        </View>

        {league ? null : (
          <>
            <View style={[styles.head, styles.section]}>
              <T variant="seasonHeading" accessibilityRole="header" style={styles.grow}>Coins after the round</T>
              <Image source={COIN} style={styles.coin} accessibilityIgnoresInvertColors />
            </View>
            {guilds ? <Podium label="For every member with 10 cells" coins={pay.guildCoins} /> : (
              <>
                <View style={styles.single} accessible accessibilityLabel={`10 cells or more, ${pay.participationCoins} coins`}>
                  <T variant="crownPlace" style={styles.grow}>10 cells or more</T>
                  <T variant="paySingle" tone="textAccent">{pay.participationCoins}</T>
                </View>
                <Podium label="First three in walk, run or cycle" coins={pay.boardCoins} />
              </>
            )}
          </>
        )}

        {league || !official ? null : (
          <>
            <T variant="seasonHeading" accessibilityRole="header" style={styles.section}>At the end of the season</T>
            {guilds ? (
              <>
                <Gear art={relics[2]} width={42} height={18} title={`Champion laurel and ${pay.championCoins} coins`} line="For the best guild of the season" words={words} />
                <Gear art={relics[1]} width={24} height={38} title="Podium pennant" line="For the first three guilds" words={words} />
              </>
            ) : <Gear art={relics[0]} width={42} height={24} title="Season cap" line="10 cells in at least two rounds" words={words} />}
          </>
        )}
      </ScrollView>
    </Animated.View>
  );
}

function Stone({ stone: { round, state, place, known } }: { stone: SeasonStone }) {
  const label = `Round ${round}, ${state === "now" ? "now" : state === "next" ? "still to come" : place ? `you came ${ordinal(place)}` : known ? "no place" : "finished"}`;
  return (
    <View style={styles.stone} accessible accessibilityLabel={label} testID={`season-round-${round}`}>
      <Image source={state === "now" ? pieces.now : state === "done" ? pieces.round : pieces.next} resizeMode="stretch" accessibilityIgnoresInvertColors style={[styles.stoneArt, pixelated]} />
      {state === "now" ? <Icon name="flag" size={20} color={places.stoneInk.chosen} />
        : state === "next" ? null
          : place ? <T variant="seasonPlace" chrome align="center" numberOfLines={1} adjustsFontSizeToFit>{ordinal(place)}</T>
            : known ? <T variant="seasonPlace" chrome align="center">–</T> : <Icon name="check" size={18} color={color.textPrimary} />}
    </View>
  );
}

/** What the first three get, on gold, silver and bronze. */
function Podium({ label, coins }: { label: string; coins: readonly number[] }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${coins.map((n, i) => `${ordinal(i + 1)} ${n} coins`).join(", ")}`}>
      <T variant="crownPlace" style={styles.podiumLabel}>{label}</T>
      <View style={styles.podium}>
        {coins.slice(0, 3).map((n, i) => (
          <View key={i} style={styles.plate}>
            <Image source={plates[i]} resizeMode="stretch" accessibilityIgnoresInvertColors style={[StyleSheet.absoluteFill, styles.plateArt, pixelated]} />
            <T variant="ruleNumber" chrome style={[styles.grow, { color: INKS[i] }, lit]}>{ordinal(i + 1)}</T>
            <T variant="payCoins" chrome style={[{ color: INKS[i] }, lit]}>{n}</T>
          </View>
        ))}
      </View>
    </View>
  );
}

function Gear({ art, width, height, title, line, words }: { art: string; width: number; height: number; title: string; line: string; words: object }) {
  return (
    <View style={styles.rule} accessible accessibilityLabel={`${title}. ${line}`}>
      <View style={styles.mark}><Image source={{ uri: art }} resizeMode="stretch" accessibilityIgnoresInvertColors style={[{ width, height }, pixelated]} /></View>
      <View style={styles.grow}>
        <T variant="ruleHead">{title}</T>
        <T variant="ruleText" style={words}>{line}</T>
      </View>
    </View>
  );
}

/** Opens the sheet from a button. */
export function useSeasonSheet() {
  const [open, set] = useState(false);
  return { open, show: useCallback(() => set(true), []), onClose: useCallback(() => set(false), []) };
}

const styles = StyleSheet.create({
  grow: { flex: 1, minWidth: 0 },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: "hidden" },
  grip: { height: 26, paddingTop: 8, alignItems: "center", userSelect: "none" },
  handle: { width: 36, height: 5, borderRadius: 3, backgroundColor: "#ffffff59" },
  content: { paddingHorizontal: 20 },
  head: { flexDirection: "row", alignItems: "center" },
  section: { marginTop: 18, marginBottom: 10 },
  stones: { marginTop: 8, marginHorizontal: -3, flexDirection: "row", justifyContent: "space-between" },
  stone: { width: 42, height: 42, alignItems: "center", justifyContent: "center" },
  stoneArt: { position: "absolute", left: 0, top: 0, width: 42, height: 42 },
  rules: { gap: 11 },
  rule: { minHeight: 45, flexDirection: "row", alignItems: "center", gap: 13, marginBottom: 2 },
  mark: { width: 48, height: 45, marginLeft: -3, alignItems: "center", justifyContent: "center" },
  markArt: { position: "absolute", left: 0, top: 0, width: 48, height: 45 },
  coin: { width: 20, height: 20 },
  single: { minHeight: 34, flexDirection: "row", alignItems: "center" },
  podiumLabel: { marginTop: 2 },
  podium: { marginTop: 6, marginHorizontal: -3, flexDirection: "row", justifyContent: "space-between" },
  plate: { width: "32%", height: 48, flexDirection: "row", alignItems: "center", paddingHorizontal: 11 },
  plateArt: { width: "100%", height: 48 },
});
