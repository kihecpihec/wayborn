// design/places frontier 41, 42 (SCOREBOARD-31, SCOREBOARD-32): the screen every player sees once when a new
// official season starts. The SeasonStartGate opens it from a calm tab; the server decides whether it is due
// and remembers that it was seen, so it never returns on another device or after a reinstall.
import { useEffect, useRef, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useOpenTab } from "../navigation/useOpenTab";
import { useAccountId } from "../AccountContext";
import { useEconomy } from "../economy/EconomyProvider";
import { FooterAction } from "../entry/EntryScaffold";
import { pixelated } from "../places/Paper";
import { PlaceScreen, UnderScene, useLargeText, useSceneScale } from "../places/PlaceScreen";
import { AppText as T, Button, journeys, placeThemes } from "../ui";
import { CALM_PATHS } from "../navigation/tabs";
import { useRecording } from "../WalkSession";
import { scoreboardApi } from "./api";
import { seasonStartCopy, type SeasonShow } from "./seasonStart";
import { morningArt, morningWord } from "./summit";

/** Nothing stands over the scene but the phone's status bar. */
const HEADER_END = 48;

// The intro the gate fetched, so the screen opens without a second request.
let handed: { account: string; intro: SeasonShow } | null = null;
// Seasons shown in this app session ("account:season"), so the gate never reopens one the screen already marked.
const shown = new Set<string>();

/** Three ways to play, with their pictures; they are not buttons. */
const WAYS = [
  { picture: require("../../assets/places/frontier/way-capture.png"), title: "Capture ground", detail: "Every new cell is a point." },
  { picture: require("../../assets/places/frontier/way-podium.png"), title: "Take the podium", detail: "Finish top three where you play." },
  { picture: require("../../assets/places/frontier/way-climb.png"), title: "Climb your league", detail: "Beat your rivals to move up." },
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
  const large = useLargeText();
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
    ...(copy.start ? [{ tier: copy.start, word: "Start" as const }] : []),
    ...(copy.best && copy.best !== copy.start ? [{ tier: copy.best, word: "Best" as const }] : []),
  ];
  return (
    <PlaceScreen testID="season-start" place="morning" headerPlace="morning" ground={morning.background} header={null}
      art={morningArt(HEADER_END, look, marks.map(({ tier }) => tier))}>
      {(bottom) => (
        <UnderScene from={440} headerEnd={HEADER_END} bottom={bottom}>
          {marks.map(({ tier, word }) => {
            const at = morningWord(tier, word);
            return (
              <View key={word} style={[styles.mark, word === "Start" ? styles.startMark : styles.bestMark, { left: at.left * scale, top: (at.top - HEADER_END) * scale }]}>
                <T variant="seasonMark" chrome style={word === "Start" ? styles.startWord : null}>{word}</T>
              </View>
            );
          })}
          <T variant="outlook" tone="textAccent" align="center">{`${copy.kicker}  ·  ${copy.left}`}</T>
          <T variant="seasonTitle" align="center" accessibilityRole="header" style={styles.title}>{copy.title}</T>
          <T variant="placeLine" tone="textSecondary" align="center" style={styles.hook}>{copy.hook}</T>
          <View style={large ? styles.stack : styles.ways}>
            {WAYS.map(({ picture, title, detail }, i) => (
              <View key={title} style={large ? styles.row : styles.way} accessible>
                <Image source={picture} resizeMode="stretch" accessibilityIgnoresInvertColors style={[styles.picture, pixelated]} />
                <View style={large ? styles.grow : null}>
                  <T variant="seasonStep" align={large ? "left" : "center"}>{i === 2 ? copy.climb : title}</T>
                  <T variant="seasonStepDetail" tone="textSecondary" align={large ? "left" : "center"}>{detail}</T>
                </View>
              </View>
            ))}
          </View>
          <Button label="Enter the Frontier" onPress={() => openTab("/frontier")} testID="season-start-enter" style={styles.enter} />
          <FooterAction label="Later" onPress={close} style={styles.later} />
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

const { morning } = placeThemes;
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: morning.background },
  mark: { position: "absolute", width: 50, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  startMark: { backgroundColor: journeys.mint },
  bestMark: { backgroundColor: morning.background },
  startWord: { color: journeys.onAccent },
  // 41: the line at 440, the title at 459, the hook at 505, the ways at 556 in columns of 122, the button at 708, Later at 766.
  title: { marginTop: 1 },
  hook: { marginTop: 2, alignSelf: "center", maxWidth: 320 },
  ways: { marginTop: 10, marginHorizontal: -8, flexDirection: "row" },
  way: { flex: 1, alignItems: "center", gap: 6, paddingHorizontal: 1 },
  stack: { marginTop: 18, gap: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 16 },
  grow: { flex: 1 },
  picture: { width: 78, height: 60 },
  enter: { marginTop: 24 },
  later: { marginTop: 4 },
});
