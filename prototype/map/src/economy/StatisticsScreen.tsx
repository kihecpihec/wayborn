// Statistics (design/journeys 19, 20): confirmed records and achievements. Only confirmed
// server data is shown; awards are automatic, so there is nothing to claim here.
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { itemIcon } from "../avatar/sprites";
import { PushedScreen } from "../navigation/TabScreen";
import { formatArea, placesArea, summaryDistance } from "../progressDisplay";
import { AppText, ArtRow, BlockHead, ModeArt, ProgressTrack, Segmented, Appear, color } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { goalIcon } from "./goalIcons";
import { achievementLine, grouped } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import type { Achievement } from "./types";

type Section = "records" | "achievements";

export function StatisticsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ section?: string }>();
  const [section, setSection] = useState<Section>(params.section === "achievements" ? "achievements" : "records");
  return (
    <PushedScreen title="Statistics" testID="statistics-screen" onBack={() => router.back()}>
      <View style={styles.switch}>
        <Segmented
          label="Statistics section"
          value={section}
          onChange={setSection}
          options={[{ value: "records", label: "Records" }, { value: "achievements", label: "Achievements" }]}
        />
      </View>
      {section === "records" ? <Records /> : <Achievements />}
    </PushedScreen>
  );
}

const MODES = [
  { mode: "walk", label: "Walk" },
  { mode: "run", label: "Run" },
  { mode: "cycle", label: "Cycle" },
] as const;

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.line} accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText variant="cutoffLabel" tone="textSecondary" style={styles.grow}>{label}</AppText>
      <AppText variant="cutoffValue">{value}</AppText>
    </View>
  );
}

// design/journeys 19: the confirmed distance, three ruled 54 pt lines, then the adventures by mode in 60 pt rows.
function Records() {
  const { records } = useEconomy();
  if (!records) return <OfflineNotice what="your records" />;
  return (
    <Appear style={styles.records} testID="records">
      <View accessible accessibilityLabel={`Confirmed distance: ${summaryDistance(records.distanceM)}`} testID="profile-distance">
        <AppText variant="recordDistance" tone="textAccent" align="center">{summaryDistance(records.distanceM)}</AppText>
        <AppText variant="explanation" tone="textSecondary" align="center" style={styles.recordLabel}>Confirmed distance</AppText>
      </View>
      <View style={styles.lines}>
        <Line label="Longest adventure" value={summaryDistance(records.longestM)} />
        <Line label="Explored, lifetime" value={formatArea(placesArea(records.discoveredCells))} />
        <Line label="Territory held now" value={formatArea(placesArea(records.territoryCells))} />
      </View>
      <AppText variant="blockHeading" accessibilityRole="header" style={styles.adventures}>
        {`${grouped(records.adventures)} ${records.adventures === 1 ? "adventure" : "adventures"}`}
      </AppText>
      <View style={styles.modes}>
        {MODES.map(({ mode, label }) => {
          const { adventures, distanceM } = records.byMode[mode];
          return (
            <View key={mode} style={styles.mode} accessible accessibilityLabel={`${label}: ${adventures} adventures, ${summaryDistance(distanceM)}`} testID={`record-${mode}`}>
              <ModeArt mode={mode} size={44} />
              <View style={styles.modeText}>
                <AppText variant="rewardTitle">{label}</AppText>
                <View style={styles.modeRule} />
                <AppText variant="rewardTitle" style={styles.grow}>{grouped(adventures)}</AppText>
                <AppText variant="headNote">{summaryDistance(distanceM)}</AppText>
              </View>
            </View>
          );
        })}
      </View>
    </Appear>
  );
}

// design/journeys 20: what is in progress, each with a 7 pt track in place of its rule, then what is unlocked.
function Achievements() {
  const economy = useEconomy();
  const view = economy.achievements;
  if (!view) return <OfflineNotice what="your achievements" />;
  const open = view.achievements.filter((a) => a.unlockedAt === null);
  const done = view.achievements.filter((a) => a.unlockedAt !== null);
  const count = `${done.length} of ${view.achievements.length} unlocked`;
  const row = (a: Achievement) => {
    const unlocked = a.unlockedAt !== null;
    const item = a.unlockItem ? economy.state?.catalog.find((c) => c.id === a.unlockItem) : undefined;
    const detail = [
      achievementLine(a),
      unlocked ? new Date(a.unlockedAt!).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : item?.name,
    ].filter((part): part is string => !!part);
    return (
      <View key={a.id} style={unlocked ? undefined : styles.openRow} testID={`achievement-${a.id}`}
        accessible accessibilityLabel={[a.title, a.description, ...detail, a.coins > 0 ? `${a.coins} coins` : null, unlocked ? "Unlocked" : null].filter(Boolean).join(", ")}>
        <ArtRow art={a.unlockItem ? itemIcon(a.unlockItem) : goalIcon(a.icon)} title={a.title} detail={detail} height={unlocked ? 79 : 77}
          note={a.coins > 0 ? { label: `+${grouped(a.coins)} coins`, tone: unlocked ? "textSuccess" : "textAccent" } : undefined} />
        {unlocked ? null : (
          <View style={styles.achievementTrack}>
            <ProgressTrack height={7} value={Math.min(a.progress, a.target)} max={a.target} label={`${a.title}: ${achievementLine(a)}`} />
          </View>
        )}
      </View>
    );
  };
  return (
    <View testID="achievements">
      {open.length ? <View style={styles.progressHead}><BlockHead title="In progress" note={count} noteTone="textSuccess" /></View> : null}
      <View style={styles.rows}>{open.map(row)}</View>
      {done.length ? <View style={open.length ? styles.doneHead : styles.progressHead}><BlockHead title="Unlocked" note={open.length ? undefined : count} noteTone="textSuccess" /></View> : null}
      <View style={styles.doneRows}>{done.map(row)}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  switch: { marginTop: 0, marginHorizontal: -2 },
  // design/journeys 19: the distance at 192, its label 252, lines of 54 from 313, the head 497, rows of 60 from 544.
  records: { marginTop: 25 },
  recordLabel: { marginTop: 6, lineHeight: 35 },
  lines: { marginTop: 26 },
  line: { flexDirection: "row", alignItems: "center", gap: 12, height: 54, paddingHorizontal: 2, borderBottomWidth: 1, borderBottomColor: color.separator },
  adventures: { marginTop: 23, marginLeft: 2, lineHeight: 29 },
  modes: { marginTop: 18 },
  mode: { flexDirection: "row", alignItems: "center", height: 60 },
  modeText: { flex: 1, flexDirection: "row", alignItems: "center", alignSelf: "stretch", marginLeft: 14, paddingRight: 1, borderBottomWidth: 1, borderBottomColor: color.separator },
  modeRule: { width: 1, height: 16, marginHorizontal: 10, backgroundColor: color.textPrimary, opacity: 0.52 },
  // design/journeys 20: the head at 193, rows of 77 from 244 every 109, "Unlocked" at 589, rows of 79 from 632.
  progressHead: { marginTop: 24, marginHorizontal: 2 },
  rows: { marginTop: 20 },
  openRow: { marginBottom: 32 },
  achievementTrack: { position: "absolute", left: 58, right: 0, top: 76 },
  doneHead: { marginTop: 18, marginHorizontal: 2 },
  doneRows: { marginTop: 14 },
});
