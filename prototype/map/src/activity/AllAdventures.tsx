// Every saved adventure (design/places activity 06): Today and Earlier, newest first. A row opens its result.
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { useSync } from "../SyncProvider";
import { useWalkSession } from "../WalkSession";
import { Appear, AppText, Button, FlatRow, Icon, InfoNotice, LoadingText, ModeArt, TextAction, usePlaceTheme } from "../ui";
import { useJournal, useJournalIds, type JournalEntry } from "./useJournal";

const PAGE = 20;
const sameDay = (at: number) => new Date(at).toDateString() === new Date().toDateString();

export function AllAdventuresScreen() {
  const router = useRouter();
  return (
    <PushedScreen title="All adventures" testID="adventures-screen" place="campfire" onBack={() => (router.canGoBack() ? router.back() : router.navigate("/activity"))}>
      <List />
    </PushedScreen>
  );
}

function List() {
  const router = useRouter();
  const sync = useSync();
  const place = usePlaceTheme();
  const { walks } = useWalkSession();
  const ids = useJournalIds();
  const [count, setCount] = useState(PAGE);
  const entries = useJournal(ids.slice(0, count));
  const syncing = sync.snapshot.running;
  const waiting = walks.entries.filter((e) => e.state.state !== "confirmed" && e.state.state !== "rejected").length;
  const groups = [
    { title: "Today", list: entries.filter((entry) => sameDay(entry.at)) },
    { title: "Earlier", list: entries.filter((entry) => !sameDay(entry.at)) },
  ].filter(({ list }) => list.length);
  // The notice follows the first block with an adventure that waits for the server.
  const noticeAfter = groups.find(({ list }) => list.some((entry) => entry.pending))?.title;

  if (!entries.length) return walks.status === "loading" ? <LoadingText>Opening saved adventures…</LoadingText> : <AppText tone="textSecondary">No adventures yet.</AppText>;
  return (
    <View>
      {groups.map(({ title, list }, index) => (
        <Appear key={title} style={index ? styles.later : styles.first}>
          <View style={styles.head}>
            <AppText variant="subheading" accessibilityRole="header" style={styles.grow}>{title}</AppText>
            {index === 0 && sync.snapshot.availability !== "unavailable" && waiting > 0 ? (
              <TextAction compact testID="sync-now" label={syncing ? "Syncing…" : "Sync now"} accessibilityLabel={`${syncing ? "Syncing" : "Sync now"}, ${waiting} pending`} disabled={syncing} onPress={() => sync.trigger("manual")} />
            ) : null}
          </View>
          {list.map((entry) => <Row key={entry.id} entry={entry} onOpen={() => router.push({ pathname: "/adventure/[id]", params: { id: entry.id } })} />)}
          {noticeAfter === title ? (
            <View style={styles.notice}><InfoNotice icon="cloudUpload" iconColor={place?.icon} text={"Saved on this device.\nRewards appear after sync."} minHeight={64} /></View>
          ) : null}
        </Appear>
      ))}
      {ids.length > count ? <Button variant="secondary" label="Show older" onPress={() => setCount((n) => n + PAGE)} style={styles.older} /> : null}
      <View style={styles.scope}>
        <Icon name="lock" size={16} color={place?.textSecondary} />
        <AppText variant="rowValue" tone="textSecondary">{walks.status === "unavailable" ? "This browser session only" : "Private journal"}</AppText>
      </View>
    </View>
  );
}

function Row({ entry, onOpen }: { entry: JournalEntry; onOpen: () => void }) {
  const figures = [entry.distance, entry.duration].filter((part): part is string => part !== null);
  return (
    <FlatRow testID="adventure-card" ruled small height={66} ruleInset={54} leading={<ModeArt mode={entry.mode} size={40} />} title={entry.title}
      detail={figures.length ? figures.join("  ·  ") : undefined} value={entry.status.label} valueTone={entry.status.tone}
      accessibilityLabel={[entry.title, ...figures, entry.status.label].join(", ")} onPress={onOpen} />
  );
}

// design/places activity 06: Today at 116 under a header that ends at 100, rows 66 apart from 160.
const styles = StyleSheet.create({
  grow: { flex: 1 },
  first: { marginTop: 3 },
  later: { marginTop: 22 },
  head: { flexDirection: "row", alignItems: "center", minHeight: 40 },
  notice: { marginTop: 14 },
  older: { marginTop: 18 },
  scope: { flexDirection: "row", alignItems: "center", gap: 9, minHeight: 24, marginTop: 22 },
});
