// Statistics (design/simplicity 19, 20): confirmed records and achievements. Only confirmed
// server data is shown; awards are automatic, so there is nothing to claim here.
import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { itemIcon } from "../avatar/sprites";
import { PushedScreen } from "../navigation/TabScreen";
import { formatArea, placesArea, summaryDistance } from "../progressDisplay";
import { AppText, BlockHead, Coin, ModeArt, ProgressTrack, Rule, Segmented } from "../ui";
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
      <Segmented
        label="Statistics section"
        value={section}
        onChange={setSection}
        options={[{ value: "records", label: "Records" }, { value: "achievements", label: "Achievements" }]}
      />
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
      <AppText variant="fieldValue" tone="textSecondary" style={styles.grow}>{label}</AppText>
      <AppText variant="pairValue">{value}</AppText>
    </View>
  );
}

function Records() {
  const { records } = useEconomy();
  if (!records) return <OfflineNotice what="your records" />;
  return (
    <View style={styles.records} testID="records">
      <View accessible accessibilityLabel={`Confirmed distance: ${summaryDistance(records.distanceM)}`} testID="profile-distance">
        <AppText variant="record" tone="textAccent" style={styles.recordValue}>{summaryDistance(records.distanceM)}</AppText>
        <AppText variant="fieldValue" tone="textSecondary">Confirmed distance</AppText>
      </View>
      <View style={styles.lines}>
        <Line label="Longest adventure" value={summaryDistance(records.longestM)} />
        <Line label="Explored, lifetime" value={formatArea(placesArea(records.discoveredCells))} />
        <Line label="Territory held now" value={formatArea(placesArea(records.territoryCells))} />
      </View>
      <Rule style={styles.recordRule} />
      <View style={styles.adventures}>
        <BlockHead title={`${grouped(records.adventures)} ${records.adventures === 1 ? "adventure" : "adventures"}`} />
      </View>
      <View style={styles.modes}>
        {MODES.map(({ mode, label }) => {
          const { adventures, distanceM } = records.byMode[mode];
          return (
            <View key={mode} style={styles.mode} accessible accessibilityLabel={`${label}: ${adventures} adventures, ${summaryDistance(distanceM)}`} testID={`record-${mode}`}>
              <View style={styles.modeArt}>
                <ModeArt mode={mode} size={33} />
              </View>
              <AppText variant="cardTitle" style={styles.grow}>{label}</AppText>
              <AppText variant="cardTitle" tone="textSecondary" style={styles.count}>{grouped(adventures)}</AppText>
              <AppText variant="cardTitle" style={styles.distance}>{summaryDistance(distanceM)}</AppText>
            </View>
          );
        })}
      </View>
    </View>
  );
}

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
    const line = [
      achievementLine(a),
      unlocked ? new Date(a.unlockedAt!).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : item?.name,
    ].filter(Boolean).join(" · ");
    return (
      <View key={a.id} style={[styles.achievement, unlocked ? styles.unlocked : styles.open]} testID={`achievement-${a.id}`}
        accessible accessibilityLabel={[a.title, a.description, line, a.coins > 0 ? `${a.coins} coins` : null, unlocked ? "Unlocked" : null].filter(Boolean).join(", ")}>
        <Image source={a.unlockItem ? itemIcon(a.unlockItem) : goalIcon(a.icon)} resizeMode="contain" style={styles.art} accessibilityIgnoresInvertColors />
        <View style={styles.grow}>
          <View style={[styles.head, !unlocked && styles.headOpen]}>
            <View style={styles.text}>
              <AppText variant="listTitle">{a.title}</AppText>
              <AppText variant="rowDetail" tone="textSecondary">{line}</AppText>
            </View>
            {a.coins > 0 ? (
              <View style={styles.coins}>
                <Coin size={18} />
                <AppText variant="link" tone={unlocked ? "textSuccess" : "textAccent"} align="right" style={styles.amount}>{`+${grouped(a.coins)}`}</AppText>
              </View>
            ) : null}
          </View>
          {unlocked ? null : <ProgressTrack value={Math.min(a.progress, a.target)} max={a.target} label={`${a.title}: ${achievementLine(a)}`} />}
        </View>
      </View>
    );
  };
  return (
    <View style={styles.achievements} testID="achievements">
      {open.length ? <BlockHead title="In progress" note={count} /> : null}
      <View style={styles.rows}>{open.map(row)}</View>
      {open.length && done.length ? <Rule style={styles.doneRule} /> : null}
      {done.length ? <BlockHead title="Unlocked" note={open.length ? undefined : count} /> : null}
      <View style={styles.doneRows}>{done.map(row)}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Offsets from design/simplicity 19 and 20.
  records: { marginTop: 27 },
  recordValue: { marginBottom: 10 },
  lines: { marginTop: 28, gap: 10 },
  line: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 35 },
  recordRule: { marginTop: 31 },
  adventures: { marginTop: 20 },
  modes: { marginTop: 10 },
  mode: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 58 },
  modeArt: { marginLeft: -3 },
  count: { minWidth: 48, textAlign: "right" },
  distance: { minWidth: 132, textAlign: "right" },
  grow: { flex: 1, gap: 2 },
  achievements: { marginTop: 16 },
  rows: { marginTop: 25 },
  doneRule: { marginTop: 0, marginBottom: 20 },
  doneRows: { marginTop: 20 },
  achievement: { flexDirection: "row", gap: 13 },
  open: { paddingBottom: 34 },
  unlocked: { minHeight: 58 },
  art: { width: 50, height: 50, marginLeft: -3 },
  text: { flex: 1, gap: 3 },
  head: { flexDirection: "row", alignItems: "center", gap: 10 },
  headOpen: { marginBottom: 18 },
  coins: { flexDirection: "row", alignItems: "center", gap: 5 },
  amount: { minWidth: 36 },
});
