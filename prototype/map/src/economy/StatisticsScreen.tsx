// Statistics (design/places profile 13 to 15): confirmed records on the pages of a notebook, achievements in a cabinet.
// Only confirmed server data is shown; awards are automatic, so there is nothing to claim here.
import { useState } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cellFor } from "../avatar/itemCells";
import { itemIcon } from "../avatar/sprites";
import { campGround } from "../places/Camp";
import { GearArt, PixelArt } from "../places/Gear";
import { pixelated } from "../places/Paper";
import { TROPHY_ART } from "../places/ShelfArt";
import type { AchievementId } from "../progression/shelf";
import { PlaceNavHeader, PlaceScreen, UnderScene, useSceneScale, type PlaceArt, type PlaceBottom } from "../places/PlaceScreen";
import { formatCells, summaryDistance } from "../progressDisplay";
import { AppText, ArtRow, BlockHead, ModeArt, ProgressTrack, Segmented, placeThemes, places } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { LanternArt, StatisticsLantern } from "./Fireflies";
import { goalIcon } from "./goalIcons";
import { FIREFLY_KEEPER, achievementLine, grouped } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import type { Achievement } from "./types";

type Section = "records" | "achievements";

const book = {
  top: require("../../assets/places/profile/notebook.png"),
  page: require("../../assets/places/profile/notebook-page.png"),
  more: require("../../assets/places/profile/notebook-more.png"),
  end: require("../../assets/places/profile/notebook-end.png"),
} satisfies Record<string, ImageSourcePropType>;
/** Heights in the frame: the rings, the page, its foot, and one board of the desk. */
const TOP = 252;
const PAGE = 441;
const FOOT = 153;
const BOARD = 63;

export function StatisticsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ section?: string }>();
  const [section, setSection] = useState<Section>(params.section === "achievements" ? "achievements" : "records");
  const [boards, setBoards] = useState(0);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/profile"));
  const insets = useSafeAreaInsets();
  const keeper = useEconomy().achievements?.achievements.find((a) => a.id === FIREFLY_KEEPER);
  const header = (
    <View>
      {section === "achievements" && keeper ? (
        // It hangs from the top of the screen, behind the title and the switch.
        <View style={[styles.hanging, { top: -insets.top }]} pointerEvents="none"><StatisticsLantern caught={keeper.progress} inset={insets.top} /></View>
      ) : null}
      <PlaceNavHeader title="Statistics" onBack={back} tight={section === "achievements"}>
        <Segmented
          label="Statistics section"
          value={section}
          onChange={setSection}
          options={[{ value: "records", label: "Records" }, { value: "achievements", label: "Achievements" }]}
        />
      </PlaceNavHeader>
    </View>
  );
  const records = section === "records";
  return (
    <PlaceScreen testID="statistics-screen" place="camp" headerPlace="campHeader" ground={records ? places.notebookWood : campGround}
      art={records ? notebook(boards) : cabinet} contentKey={section} header={header}>
      {(bottom) => (records ? <Records bottom={bottom} boards={boards} onBoards={setBoards} /> : <Achievements bottom={bottom} />)}
    </PlaceScreen>
  );
}

/** The open notebook; more boards make its page longer when the text needs the room. */
const notebook = (boards: number): PlaceArt => ({
  source: book.top, above: places.notebookWood, width: 390, height: TOP, anchor: 152, scrolls: true,
  children: (scale) => {
    const piece = (source: ImageSourcePropType, top: number, height: number, key?: number) => (
      <Image key={key} source={source} resizeMode="stretch" accessibilityIgnoresInvertColors style={[{ position: "absolute", left: 0, top: top * scale, width: 390 * scale, height: height * scale + 0.5 }, pixelated]} />
    );
    return (
      <>
        {piece(book.page, TOP, PAGE)}
        {Array.from({ length: boards }, (_, n) => piece(book.more, TOP + PAGE + n * BOARD, BOARD, n))}
        {piece(book.end, TOP + PAGE + boards * BOARD, FOOT)}
      </>
    );
  },
});
const cabinet: PlaceArt = {
  source: require("../../assets/places/profile/cabinet.png"), above: places.cabinetTop, width: 392, height: 448, anchor: 144, scrolls: true,
  children: () => <Trophies />,
};

const MODES = [
  { mode: "walk", label: "Walk" },
  { mode: "run", label: "Run" },
  { mode: "cycle", label: "Cycle" },
] as const;

const ink = { color: places.ink };
const quiet = { color: places.inkQuiet };

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={[styles.line, styles.ruled]} accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText variant="cutoffLabel" style={[styles.grow, quiet]}>{label}</AppText>
      <AppText variant="cutoffValue" style={ink}>{value}</AppText>
    </View>
  );
}

/** 13: the distance at 208, three lines from 296, then the adventures by mode from 488, in dark ink on paper. */
function Records({ bottom, boards, onBoards }: { bottom: PlaceBottom; boards: number; onBoards: (boards: number) => void }) {
  const { records } = useEconomy();
  const scale = useSceneScale();
  if (!records)
    return (
      <View style={{ paddingTop: 56 * scale, paddingHorizontal: 44 * scale }}>
        <OfflineNotice what="your records" />
      </View>
    );
  return (
    <View style={{ paddingTop: 52 * scale, paddingLeft: 44 * scale, paddingRight: 50 * scale, paddingBottom: bottom.inset + bottom.banner + 120 }}>
      {/* The paper ends at 724 in the frame; longer text takes one more board at a time. */}
      <View testID="records" onLayout={(event) => {
        const over = event.nativeEvent.layout.height - (700 - 204) * scale;
        const needed = Math.max(0, Math.ceil(over / (BOARD * scale)));
        if (needed !== boards) onBoards(needed);
      }}>
        <View accessible accessibilityLabel={`Confirmed distance: ${summaryDistance(records.distanceM)}`} testID="profile-distance">
          <AppText variant="notebookTotal" align="center" style={ink}>{summaryDistance(records.distanceM)}</AppText>
          <AppText variant="placeLine" align="center" style={[styles.recordLabel, quiet]}>Confirmed distance</AppText>
        </View>
        <View style={styles.lines}>
          <Line label="Longest adventure" value={summaryDistance(records.longestM)} />
          <Line label="Explored, lifetime" value={formatCells(records.discoveredCells)} />
          <Line label="Territory held now" value={formatCells(records.territoryCells)} />
        </View>
        <AppText variant="gearTitle" accessibilityRole="header" style={[styles.adventures, ink]}>
          {`${grouped(records.adventures)} ${records.adventures === 1 ? "adventure" : "adventures"}`}
        </AppText>
        <View style={styles.modes}>
          {MODES.map(({ mode, label }, i) => {
            const { adventures, distanceM } = records.byMode[mode];
            return (
              <View key={mode} style={[styles.mode, i < MODES.length - 1 && styles.ruled]} accessible accessibilityLabel={`${label}: ${adventures} adventures, ${summaryDistance(distanceM)}`} testID={`record-${mode}`}>
                <View style={styles.plate}><ModeArt mode={mode} size={34} /></View>
                <AppText variant="noteTitle" style={[styles.grow, ink]}>{`${label}  ·  ${grouped(adventures)}`}</AppText>
                <AppText variant="cutoffValue" style={ink}>{summaryDistance(distanceM)}</AppText>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

/** What each achievement puts in the cabinet, in its places from the top left (14); a shadow until it is earned. */
const TROPHIES: readonly (readonly [id: AchievementId, shadow: ImageSourcePropType])[] = [
  ["first_steps", require("../../assets/places/profile/spot-shadow-steps.png")],
  ["regular", require("../../assets/places/profile/spot-shadow-regular.png")],
  ["first_loop", require("../../assets/places/profile/spot-shadow-loop.png")],
  ["ten_km", require("../../assets/places/profile/spot-shadow-ten-km.png")],
  ["first_run", require("../../assets/places/profile/spot-shadow-run.png")],
  ["first_ride", require("../../assets/places/profile/spot-shadow-ride.png")],
  ["level_5", require("../../assets/places/profile/spot-shadow-level-5.png")],
  ["level_10", require("../../assets/places/profile/spot-shadow-level-10.png")],
  ["veteran", require("../../assets/places/profile/spot-shadow-veteran.png")],
  ["trailblazer", require("../../assets/places/profile/spot-shadow-trailblazer.png")],
  ["cartographer", require("../../assets/places/profile/spot-shadow-cartographer.png")],
  ["hundred_km", require("../../assets/places/profile/spot-shadow-hundred-km.png")],
];

function Trophies() {
  const scale = useSceneScale();
  const earned = new Set<string>(useEconomy().achievements?.achievements.filter((a) => a.unlockedAt !== null).map((a) => a.id));
  return TROPHIES.map(([id, shadow], i) => (
    <Image key={id} testID={earned.has(id) ? `trophy-${id}` : undefined} source={earned.has(id) ? TROPHY_ART[id].source : shadow} resizeMode="stretch" accessibilityIgnoresInvertColors
      style={[{ position: "absolute", left: ((6 + 22 * (i % 4)) * 4 - 1) * scale, top: (42 + 21 * Math.floor(i / 4)) * 4 * scale, width: 80 * scale, height: 68 * scale }, pixelated]} />
  ));
}

// 14, 15: what is in progress, each with its track, then what is unlocked.
function Achievements({ bottom }: { bottom: PlaceBottom }) {
  const economy = useEconomy();
  const view = economy.achievements;
  if (!view)
    return (
      <UnderScene from={458} headerEnd={144} bottom={bottom}>
        <OfflineNotice what="your achievements" />
      </UnderScene>
    );
  const open = view.achievements.filter((a) => a.unlockedAt === null);
  const done = view.achievements.filter((a) => a.unlockedAt !== null);
  const count = `${done.length} of ${view.achievements.length} unlocked`;
  const parts = (a: Achievement) => {
    const item = a.unlockItem ? economy.state?.catalog.find((c) => c.id === a.unlockItem) : undefined;
    return [achievementLine(a), a.unlockedAt !== null ? new Date(a.unlockedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : item?.name]
      .filter((part): part is string => !!part);
  };
  const label = (a: Achievement) =>
    [a.title, a.description, ...parts(a), a.coins > 0 ? `${a.coins} coins` : null, a.unlockedAt !== null ? "Unlocked" : null].filter(Boolean).join(", ");
  const note = (a: Achievement) => (a.coins > 0 ? `+${grouped(a.coins)} coins` : null);
  return (
    <UnderScene from={458} headerEnd={144} bottom={bottom}>
      <View testID="achievements">
        {open.length ? <BlockHead large title="In progress" note={count} noteTone="textSuccess" /> : null}
        {open.map((a) => (
          <View key={a.id} style={styles.openRow} testID={`achievement-${a.id}`} accessible accessibilityLabel={label(a)}>
            <View style={styles.prize}>
              {a.id === FIREFLY_KEEPER ? <LanternArt caught={a.progress} /> : a.unlockItem ? <GearArt id={a.unlockItem} cell={cellFor(a.unlockItem, 3, PRIZE)} /> : <PixelArt source={goalIcon(a.icon)} size={36} />}
            </View>
            <View style={styles.openWords}>
              <View style={styles.openText}>
                <View style={styles.openTitle}>
                  <AppText variant="noteTitle" style={styles.grow}>{a.title}</AppText>
                  {note(a) ? <AppText variant="noteValue" tone="textAccent">{note(a)}</AppText> : null}
                </View>
                <AppText variant="stripLine" tone="textSecondary" style={styles.openDetail}>{parts(a).join("  ·  ")}</AppText>
              </View>
              <ProgressTrack height={7} value={Math.min(a.progress, a.target)} max={a.target} label={`${a.title}: ${achievementLine(a)}`} />
            </View>
          </View>
        ))}
        {done.length ? <View style={open.length ? styles.doneHead : undefined}><BlockHead large title="Unlocked" note={open.length ? undefined : count} noteTone="textSuccess" /></View> : null}
        {done.map((a) => (
          <View key={a.id} testID={`achievement-${a.id}`} accessible accessibilityLabel={label(a)}>
            <ArtRow art={a.unlockItem ? itemIcon(a.unlockItem) : goalIcon(a.icon)} title={a.title} detail={parts(a)} height={67}
              note={a.coins > 0 ? { label: note(a)!, tone: "textSuccess" } : undefined} />
          </View>
        ))}
      </View>
    </UnderScene>
  );
}

const PRIZE = 46;
const styles = StyleSheet.create({
  grow: { flex: 1 },
  hanging: { position: "absolute", left: 0, right: 0, bottom: 0 },
  recordLabel: { marginTop: 3 },
  lines: { marginTop: 13, gap: 0 },
  line: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 46, paddingTop: 4 },
  ruled: { borderBottomWidth: 1, borderBottomColor: places.inkRule },
  adventures: { marginTop: 22 },
  modes: { marginTop: 8 },
  mode: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 54, marginLeft: -3 },
  plate: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: placeThemes.camp.surface },
  // 14: the head at 458, an achievement every 78 from 496 with its track at 546.
  openRow: { marginTop: 6, minHeight: 72, flexDirection: "row", alignItems: "flex-end", gap: 58 - PRIZE },
  openWords: { flex: 1, gap: 8, paddingBottom: 15 },
  /** What it gives, as wide as in the list of what is unlocked. */
  prize: { width: PRIZE, alignSelf: "stretch", alignItems: "center", justifyContent: "center", paddingBottom: 9 },
  openText: { minHeight: 42 },
  openTitle: { flexDirection: "row", gap: 12 },
  openDetail: { marginTop: 1 },
  doneHead: { marginTop: 14 },
});
