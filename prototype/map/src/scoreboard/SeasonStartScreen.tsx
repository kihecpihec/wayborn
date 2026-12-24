// design/places frontier 33, 34 (SCOREBOARD-31, SCOREBOARD-32): the screen every player sees once when a new
// official season starts. The SeasonStartGate opens it from a calm tab; the server decides whether it is due
// and remembers that it was seen, so it never returns on another device or after a reinstall.
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useOpenTab } from "../navigation/useOpenTab";
import { useAccountId } from "../AccountContext";
import { useEconomy } from "../economy/EconomyProvider";
import { FooterAction } from "../entry/EntryScaffold";
import { PlaceScreen, UnderScene, useSceneScale } from "../places/PlaceScreen";
import { AppText as T, Button, Icon, color, journeys, placeThemes, type IconName } from "../ui";
import { CALM_PATHS } from "../navigation/tabs";
import { useRecording } from "../WalkSession";
import { scoreboardApi } from "./api";
import { seasonStartCopy, type SeasonShow } from "./seasonStart";
import { TrailBadges, summitGround, trailArt, underTrailBadge } from "./summit";

/** The season and round over the scene end here in the frame, just above Legend's badge. */
const HEADER_END = 90;

// The intro the gate fetched, so the screen opens without a second request.
let handed: { account: string; intro: SeasonShow } | null = null;
// Seasons shown in this app session ("account:season"), so the gate never reopens one the screen already marked.
const shown = new Set<string>();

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
  const scale = useSceneScale();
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
  const marks = [
    ...(copy.start ? [{ tier: copy.start, word: "Start" }] : []),
    ...(copy.best && copy.best !== copy.start ? [{ tier: copy.best, word: "Best" }] : []),
  ];
  return (
    <PlaceScreen testID="season-start" place="summit" headerPlace="summitHeader" ground={summitGround}
      art={trailArt("mountain", HEADER_END, { look, x: 320, children: <TrailBadges marked={marks.map(({ tier }) => tier)} /> })}
      header={
        <View style={styles.kicker}>
          <T variant="outlook" tone="textAccent" chrome numberOfLines={1} style={styles.shrink}>{copy.kicker}</T>
          <T variant="outlook" tone="textAccent" chrome numberOfLines={1}>{copy.left}</T>
        </View>
      }>
      {(bottom) => (
        <UnderScene from={444} headerEnd={HEADER_END} bottom={bottom}>
          {marks.map(({ tier, word }) => {
            const at = underTrailBadge(tier);
            return (
              <View key={word} style={[styles.mark, word === "Start" ? styles.startMark : styles.bestMark, { left: at.x * scale - 25, top: (at.y - HEADER_END) * scale }]}>
                <T variant="seasonMark" chrome style={word === "Start" ? styles.startWord : styles.bestWord}>{word}</T>
              </View>
            );
          })}
          <T variant="seasonTitle" align="center" accessibilityRole="header">{copy.title}</T>
          <T variant="placeLine" tone="textSecondary" align="center" style={styles.hook}>{copy.hook}</T>
          <View style={styles.steps}>
            {STEPS.map((s, i) => (
              <View key={s.icon} style={styles.step}>
                <View style={styles.tile}><Icon name={s.icon} size={22} color={color.success} /></View>
                <View style={styles.stepText}>
                  <T variant="seasonStep">{i === 2 ? copy.climb : s.title}</T>
                  <T variant="seasonStepDetail" tone="textSecondary">{s.detail}</T>
                </View>
              </View>
            ))}
          </View>
          <Button label="Enter the Frontier" onPress={() => openTab("/frontier")} testID="season-start-enter" style={styles.enter} />
          <FooterAction label="Later" onPress={close} />
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

const { summit } = placeThemes;
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: summit.background },
  // 62 to 82, from 24 to 366.
  kicker: { height: HEADER_END - 52, paddingTop: 10, paddingHorizontal: 24, flexDirection: "row", justifyContent: "space-between", gap: 12 },
  shrink: { flexShrink: 1 },
  mark: { position: "absolute", width: 50, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  startMark: { backgroundColor: journeys.mint },
  bestMark: { backgroundColor: "#1a2036" },
  startWord: { color: journeys.onAccent },
  bestWord: { color: journeys.silver },
  hook: { marginTop: 5, alignSelf: "center", maxWidth: 320 },
  steps: { marginTop: 17, marginHorizontal: 16, gap: 6 },
  step: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 16 },
  tile: { width: 44, height: 44, borderRadius: 13, backgroundColor: summit.surface, alignItems: "center", justifyContent: "center" },
  stepText: { flex: 1, gap: 1 },
  enter: { marginTop: 12 },
});
