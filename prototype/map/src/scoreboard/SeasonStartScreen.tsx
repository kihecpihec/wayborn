// design/journeys FS01, FS02 (SCOREBOARD-31, SCOREBOARD-32): the screen every player sees once when a new
// official season starts. The SeasonStartGate opens it from a calm tab; the server decides whether it is due
// and remembers that it was seen, so it never returns on another device or after a reinstall.
import { useEffect, useRef, useState } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useOpenTab } from "../navigation/useOpenTab";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAccountId } from "../AccountContext";
import { largeSprite } from "../avatar/sprites";
import { useEconomy } from "../economy/EconomyProvider";
import { FooterAction } from "../entry/EntryScaffold";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import { AppText as T, Button, Icon, LandscapeHero, LeagueBadge, color, journeys, type IconName } from "../ui";
import { CALM_PATHS } from "../navigation/tabs";
import { useRecording } from "../WalkSession";
import { scoreboardApi } from "./api";
import { seasonStartCopy, type SeasonShow } from "./seasonStart";

// The intro the gate fetched, so the screen opens without a second request.
let handed: { account: string; intro: SeasonShow } | null = null;
// Seasons shown in this app session ("account:season"), so the gate never reopens one the screen already marked.
const shown = new Set<string>();

// Positions on the 390 × 844 frame, whose status area is 52 pt: the landscape at 44 (300 tall), the
// badges climbing from Bronze at 26 / 191 to Legend at 312 / 96, you at 145 / 200.
const LADDER = [
  { tier: 1, x: 26, y: 191, size: 32 },
  { tier: 2, x: 64, y: 179, size: 32 },
  { tier: 3, x: 102, y: 150, size: 48 },
  { tier: 4, x: 156, y: 137, size: 48 },
  { tier: 5, x: 210, y: 125, size: 48 },
  { tier: 6, x: 264, y: 112, size: 48 },
  { tier: 7, x: 312, y: 96, size: 64 },
] as const;
const STATUS = 52;
const HERO_TOP = 44;

const STEPS: { icon: IconName; title: string; detail: string }[] = [
  { icon: "flag", title: "Capture ground", detail: "Every new cell is a point." },
  { icon: "trophy", title: "Take the podium", detail: "Finish top three where you play." },
  { icon: "promote", title: "Climb your league", detail: "Beat your rivals to move up." },
];

/** Opens the season start once per mount, from a tab's own screen and never while an adventure is recording. */
export function SeasonStartGate() {
  const account = useAccountId();
  const router = useRouter();
  const path = usePathname();
  const recording = useRecording();
  const [intro, setIntro] = useState<SeasonShow | null>(null);
  const opened = useRef(false);
  useEffect(() => {
    let live = true;
    void scoreboardApi(account).seasonIntro().then((v) => {
      if (live && v?.status === "show") setIntro(v);
    });
    return () => {
      live = false;
    };
  }, [account]);
  const calm = CALM_PATHS.includes(path) && !recording;
  useEffect(() => {
    if (!intro || !calm || opened.current || shown.has(`${account}:${intro.season}`)) return;
    opened.current = true;
    handed = { account, intro };
    router.push("/season-start");
  }, [intro, calm, account, router]);
  return null;
}

export function SeasonStartScreen() {
  const account = useAccountId();
  const router = useRouter();
  const openTab = useOpenTab();
  const insets = useSafeAreaInsets();
  const { look } = useEconomy();
  const [intro, setIntro] = useState<SeasonShow | null>(handed?.account === account ? handed.intro : null);
  const marked = useRef(false);
  const [now] = useState(() => Date.now());
  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

  // Opened from a link or a reload: ask the server; nothing is due when it was already seen.
  useEffect(() => {
    if (intro) return;
    let live = true;
    void scoreboardApi(account).seasonIntro().then((v) => {
      if (!live) return;
      if (v?.status === "show") setIntro(v);
      else router.replace("/");
    });
    return () => {
      live = false;
    };
  }, [account, intro, router]);

  // Seen as soon as it is shown, so dismissing it any way never shows it again this season.
  useEffect(() => {
    if (!intro || marked.current) return;
    marked.current = true;
    handed = null;
    shown.add(`${account}:${intro.season}`);
    void scoreboardApi(account).seasonSeen(intro.season);
  }, [account, intro]);

  if (!intro) return <View style={styles.screen} testID="season-start-loading" />;
  const copy = seasonStartCopy(intro, now);
  const top = insets.top - STATUS;
  const labelled = copy.start !== null;
  return (
    <View style={styles.screen} testID="season-start">
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom - 1, 12) }]} bounces={false}>
        <LandscapeHero source={BACKDROP_STILLS.sunward} height={300} fadeTop={120} fadeBottom={130} style={[styles.hero, { top: top + HERO_TOP }]}>
          {LADDER.map((b) => (
            <View
              key={b.tier}
              style={[styles.badge, { left: b.x, top: b.y - HERO_TOP, opacity: labelled && b.tier !== copy.start && b.tier !== copy.best ? 0.35 : 1 }]}
            >
              <LeagueBadge ladder="player" tier={b.tier} size={b.size} label={false} />
            </View>
          ))}
          {LADDER.filter((b) => b.tier === copy.start || b.tier === copy.best).map((b) => (
            <View
              key={`mark-${b.tier}`}
              style={[styles.mark, b.tier === copy.start ? styles.startMark : styles.bestMark, { left: b.x + b.size / 2 - 29, top: b.y - 7 - HERO_TOP }]}
            >
              <T variant="seasonMark" chrome style={{ color: b.tier === copy.start ? journeys.background : journeys.silver }}>
                {b.tier === copy.start ? "START" : "BEST"}
              </T>
            </View>
          ))}
          <Image
            source={largeSprite(look)}
            resizeMode="stretch"
            accessibilityLabel="Your explorer"
            style={[styles.me, { imageRendering: "pixelated" } as object]}
          />
        </LandscapeHero>
        <View style={styles.kicker}>
          <T variant="setupStep" tone="textAccent" numberOfLines={1} style={styles.shrink}>
            {copy.kicker}
          </T>
          <View style={styles.left}>
            <Icon name="time" size={14} color={color.accent} />
            <T variant="roundLeft" tone="textAccent" numberOfLines={1}>{copy.left}</T>
          </View>
        </View>
        <T variant="seasonTitle" accessibilityRole="header" style={styles.title}>
          {copy.title}
        </T>
        <View style={styles.hook}>
          <T variant="seasonHook" tone="textSecondary" style={styles.center}>
            {copy.hook}
          </T>
        </View>
        <View style={styles.steps}>
          {STEPS.map((s, i) => (
            <View key={s.icon} style={styles.step}>
              <View style={styles.tile}>
                <Icon name={s.icon} size={22} color={color.success} />
              </View>
              <View style={styles.stepText}>
                <T variant="seasonStep">{i === 2 ? copy.climb : s.title}</T>
                <T variant="seasonStepDetail" tone="textSecondary">{s.detail}</T>
              </View>
            </View>
          ))}
        </View>
        <View style={styles.actions}>
          <Button label="Enter the Frontier" onPress={() => openTab("/frontier")} testID="season-start-enter" />
          <FooterAction label="Later" onPress={close} style={styles.later} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  content: { flexGrow: 1, paddingHorizontal: 20 },
  hero: { position: "absolute", left: 0, right: 0, marginHorizontal: 0 },
  badge: { position: "absolute" },
  mark: { position: "absolute", width: 46, height: 16, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  startMark: { backgroundColor: journeys.mint },
  bestMark: { backgroundColor: journeys.surface, borderWidth: 1, borderColor: journeys.silver },
  me: { position: "absolute", left: "50%", marginLeft: -50, top: 200 - HERO_TOP, width: 100, height: 123 },
  // The kicker at 64 and "14d left" ending at 368.
  kicker: { marginTop: 12, height: 18, paddingHorizontal: 2, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  shrink: { flexShrink: 1 },
  left: { flexDirection: "row", alignItems: "center", gap: 5 },
  // The title at 348, the hook at 398 (64 tall), the steps at 482, 548 and 614.
  title: { marginTop: 266, marginHorizontal: -20, height: 46, textAlign: "center" },
  hook: { marginTop: 4, minHeight: 64, paddingHorizontal: 10, justifyContent: "center" },
  center: { textAlign: "center" },
  steps: { marginTop: 20, gap: 6 },
  step: { minHeight: 60, flexDirection: "row", alignItems: "center", gap: 14 },
  tile: { width: 44, height: 44, borderRadius: 14, backgroundColor: journeys.surface, alignItems: "center", justifyContent: "center" },
  // The title box at 6 (22 tall) and the line at 28, the tile centred.
  stepText: { flex: 1, alignSelf: "flex-start", paddingTop: 6 },
  // Enter the Frontier at 698 and Later at 762 (49 tall), above the home indicator.
  actions: { marginTop: "auto", paddingTop: 24 },
  later: { marginTop: 10, minHeight: 49 },
});
