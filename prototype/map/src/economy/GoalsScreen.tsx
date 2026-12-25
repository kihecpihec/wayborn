// Goals, the village notice board (design/places goals 01 to 11). Windows, progress and rewards are the server's; the
// countdown runs on the server's clock. Places waiting to sync are drawn dashed and never counted.
import { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Character } from "../avatar/Character";
import { LivingPet } from "../pets/PetArt";
import { EDGE_WIDTH, pixelated } from "../places/Paper";
import { PlaceNavHeader, PlaceScreen, useLargeText, useSceneScale, type HeaderAction, type PlaceArt, type PlaceBottom } from "../places/PlaceScreen";
import { outingLabel } from "../activityMode";
import { audio } from "../audio/audio";
import { AppText, Icon, ModeArt, Segmented, Appear, color, places } from "../ui";
import { MasterySection, TrialsSection, crossroads, objectiveRoute, trialsCave } from "../progression/MasteryScreens";
import { objective } from "../progression/model";
import { useRecording, useWalkSession } from "../WalkSession";
import { useEconomy } from "./EconomyProvider";
import { BlankNotes, BoardMessage, CollectedStub, GoalNote, NoteRow, PinnedNote, ReadyNote } from "./GoalNotes";
import { goalBoard, goalKey, goalSections, timeLeft, type GoalCard } from "./model";
import { useServerNow } from "./serverTime";
import { useCollect } from "./useCollect";

type Section = "goals" | "mastery" | "trials";

/** Sky and village: they stay while the board scrolls. The ridge of the roof is at 165 in the frame. */
const village: PlaceArt = { source: require("../../assets/places/goals/board-back.png"), width: 390, height: 300, anchor: 152, above: places.skyTop };
const board = {
  roof: require("../../assets/places/goals/board-roof.png"),
  planks: require("../../assets/places/goals/board-planks.png"),
  ground: require("../../assets/places/goals/board-ground.png"),
};

export function GoalsScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const { progression } = economy;
  const recording = useRecording();
  // Another screen can open it on Mastery ("View mastery", "Mastery gear"). Goals is opened anew each time.
  const { section } = useLocalSearchParams<{ section?: string }>();
  const [segment, setSegment] = useState<Section>(section === "mastery" ? "mastery" : "goals");
  const shown = progression ? segment : "goals";

  // Mastery and Trials add help beside the history; on Trials it shows what counts.
  const help: HeaderAction[] =
    shown === "mastery" ? [{ icon: "help", label: "How mastery works", testID: "mastery-help", onPress: () => router.push("/goals/mastery-how") }]
      : shown === "trials" ? [{ icon: "help", label: "What counts?", testID: "trial-help", onPress: () => router.push("/goals/what-counts") }] : [];
  const header = (
    <PlaceNavHeader title="Goals" onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))} actions={[...help, { icon: "history", label: "Completed goals", testID: "goal-history", onPress: () => router.push("/goals/history") }]}>
      {progression ? (
        <Segmented label="Goals sections" value={shown} onChange={setSegment}
          options={[{ value: "goals", label: "Now" }, { value: "mastery", label: "Mastery" }, { value: "trials", label: "Trials" }]} />
      ) : null}
    </PlaceNavHeader>
  );
  const scene = shown === "mastery" ? crossroads(economy.look, recording) : shown === "trials" ? trialsCave : { art: village, ground: places.hills, place: "navy" as const, headerPlace: "boardHeader" as const };
  return (
    <PlaceScreen testID="goals-screen" header={header} contentKey={shown} {...scene}>
      {(bottom) => (shown === "mastery" ? <MasterySection bottom={bottom} /> : shown === "trials" ? <TrialsSection bottom={bottom} /> : <Board bottom={bottom} />)}
    </PlaceScreen>
  );
}

function Board({ bottom }: { bottom: PlaceBottom }) {
  const scale = useSceneScale();
  const recording = useRecording();
  const { session: { phase, mode } } = useWalkSession();
  const underway = recording || phase === "paused" || phase === "interrupted";
  const plank = Math.floor(312 * scale);
  // The frame's meadow is 79 pt high above the tab bar. The banner covers it while an adventure records.
  const meadow = Math.max(79, bottom.banner + 7) + bottom.inset;
  return (
    <View style={styles.scene} testID="goals-now">
      <Image source={board.roof} resizeMode="stretch" style={[{ width: 390 * scale, height: 93 * scale, marginTop: 12 }, pixelated]} accessibilityIgnoresInvertColors />
      <View style={styles.board}>
        <View style={styles.planks} pointerEvents="none">
          {/* One more point each, so no gap shows between two pieces. */}
          {Array.from({ length: 10 }, (_, i) => (
            <Image key={i} source={board.planks} resizeMode="stretch" style={[{ position: "absolute", left: 0, top: i * plank, width: 390 * scale, height: plank + 1 }, pixelated]} accessibilityIgnoresInvertColors />
          ))}
        </View>
        <Appear style={[styles.notes, { marginTop: -25 * scale }]}>
          {underway ? (
            // Progress is the server's, so an adventure moves it only once it is confirmed (design/places map 11).
            <View style={styles.counts} testID="goals-after-finish">
              <ModeArt mode={mode} size={24} />
              <AppText variant="boardLine" tone="textOnWood" style={styles.countsText}>{`This ${outingLabel(mode)} counts after you finish.`}</AppText>
            </View>
          ) : null}
          <Notes />
        </Appear>
      </View>
      <View style={[styles.meadow, { height: meadow }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={styles.lawn}>
          <View style={[styles.grass, { top: 170 * scale }]} />
          <Image source={board.ground} resizeMode="stretch" style={[styles.ground, { width: 390 * scale, height: 180 * scale }, pixelated]} accessibilityIgnoresInvertColors />
        </View>
        {recording ? null : <Visitor bottom={bottom.inset + 4} />}
      </View>
    </View>
  );
}

/** The player in front of the board, with the unicorn unless it is away on a trip. */
function Visitor({ bottom }: { bottom: number }) {
  const { look, pet, petTrip } = useEconomy();
  const beside = pet && !petTrip?.state.away;
  return (
    <View style={[styles.visitor, { bottom, left: beside ? "52.8%" : "42%" }]}>
      <Character look={look} cell={3} />
      {beside ? <LivingPet art="mini" cell={3} style={styles.pet} /> : null}
    </View>
  );
}

function Notes() {
  const router = useRouter();
  const economy = useEconomy();
  const { goals: view, progression, refresh } = economy;
  const now = useServerNow(view?.serverNow ?? 0, economy.goalsAt);
  const large = useLargeText();
  const { current, problems, collect, finish } = useCollect();

  // A window that rolled over while the screen was open: ask the server for the new one.
  const sections = view ? goalSections(view) : null;
  const passed = !!sections && [...sections.daily, ...sections.weekly].some((card) => now >= card.window.end);
  useEffect(() => {
    if (!passed) return;
    const timer = setTimeout(() => void refresh(), 1000);
    return () => clearTimeout(timer);
  }, [passed, refresh]);

  if (!view) return economy.status === "loading" ? <View style={styles.firstNotes}><BlankNotes /></View> : <BoardMessage kind="empty" onRetry={() => void refresh()} />;

  const pinned = progression?.pin ? objective(progression.pin.objective, progression) : null;
  const { ready, rows, collected, nextDaily } = goalBoard(view, !!pinned, large ? 1 : 2);
  // The note being collected stays in its place until it has dropped, also when the server's next answer already has it collected.
  const held = current && !ready.some((card) => goalKey(card) === goalKey(current.card)) ? current : null;
  const finished = held ? [...ready, held.card].sort((a, b) => a.window.claimUntil - b.window.claimUntil) : ready;
  const stubs = collected.filter((card) => !held || goalKey(card) !== goalKey(held.card));
  const open = ({ goal, window }: GoalCard) => {
    audio.play("note-unpinned");
    router.push(`/goals/${goal.id}?window=${window.start}`);
  };
  const stale = economy.status === "offline";
  const first = stale ? undefined : finished.length ? styles.firstReady : rows[0]?.length === 2 ? styles.firstNotes : undefined;
  return (
    <View style={first}>
      {stale ? <BoardMessage kind="stale" onRetry={() => void refresh()} /> : null}
      {finished.map((card, index) => {
        const mine = current && goalKey(current.card) === goalKey(card) ? current : null;
        return (
          <ReadyNote key={goalKey(card)} card={card} now={now} index={index} stage={mine?.stage ?? null} problem={problems[goalKey(card)]} blocked={!!current && !mine}
            onOpen={() => open(card)} onCollect={() => void collect(card)} onDropped={finish} />
        );
      })}
      {rows.map((row) => (
        <NoteRow key={row.map((note) => (note.type === "goal" ? goalKey(note.card) : "pinned")).join()}>
          {row.map((note) => note.type === "goal"
            ? <GoalNote key={goalKey(note.card)} card={note.card} now={now} wide={row.length === 1} onOpen={() => open(note.card)} />
            : pinned ? <PinnedNote key="pinned" item={pinned} wide={row.length === 1} onOpen={() => {
                audio.play("note-unpinned");
                router.push(objectiveRoute(pinned));
              }} /> : null)}
        </NoteRow>
      ))}
      {stubs.length ? (
        <View style={styles.stubs}>
          {stubs.map((card) => <CollectedStub key={goalKey(card)} card={card} onOpen={() => open(card)} />)}
        </View>
      ) : null}
      {nextDaily ? (
        <View style={styles.next}>
          <Icon name="time" size={18} color={color.textOnWood} />
          <AppText variant="boardLine" tone="textOnWood">{`New daily goals in ${timeLeft(nextDaily, now)}`}</AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { flexGrow: 1 },
  board: { flexGrow: 1 },
  planks: { ...StyleSheet.absoluteFill, overflow: "hidden" },
  // Papers start 24 from the left edge and end 30 from the right one, where their shadow ends at 24.
  notes: { flexGrow: 1, alignSelf: "center", width: "100%", maxWidth: EDGE_WIDTH, paddingLeft: 24, paddingRight: 24, paddingBottom: 6 },
  firstReady: { paddingTop: 18 },
  firstNotes: { paddingTop: 8 },
  counts: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 12, marginRight: 6, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: places.wood },
  countsText: { flex: 1 },
  stubs: { marginTop: 6 },
  next: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, marginTop: 26, marginBottom: 8 },
  // The player's cap reaches over the frame of the board.
  meadow: { zIndex: 1 },
  lawn: { ...StyleSheet.absoluteFill, overflow: "hidden" },
  ground: { position: "absolute", left: 0, top: 0 },
  grass: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: places.grass },
  visitor: { position: "absolute", flexDirection: "row", alignItems: "flex-end" },
  pet: { marginLeft: -7, marginBottom: 2 },
});
