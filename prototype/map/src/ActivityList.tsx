// Activity (design/simplicity 06, 57, 33): the private journal of finished adventures, newest
// first in Today and Earlier, and the friends feed. A row opens the same result sheet as the
// Map (NAV-02), which holds the full breakdown. The active adventure is not listed here; the
// banner above the tab bar shows it (NAV-03, NAV-06).
import React from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { TabScreen } from "./navigation/TabScreen";
import { useSync } from "./SyncProvider";
import { syncChip, type SyncChip } from "./sync/syncCopy";
import { useWalkSession } from "./WalkSession";
import { useOnline } from "./useOnline";
import { useStoredAdventures } from "./adventure/useStoredAdventure";
import type { ActivityMode } from "./activityMode";
import { journalTitle } from "./journalTitle";
import { summaryDistance, summaryDuration } from "./progressDisplay";
import {
  AppText,
  BlockHead,
  Button,
  FlatRow,
  GlassRoundButton,
  Icon,
  MapNotice,
  ModeArt,
  Rule,
  Segmented,
  color,
  haptics,
  modeArt,
} from "./ui";
import { FriendsFeed } from "./social/FriendsFeed";
import { useSocial } from "./social/SocialProvider";

const time = (at: number) => new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const sameDay = (x: Date, y: Date) => x.toDateString() === y.toDateString();

type Status = { label: string; tone: "textSuccess" | "textAccent" | "textDanger" | "textSecondary" };

/** One short line: the confirmed XP, or why there is none yet. Never an estimate. */
function journalStatus(state: string, xp: number | null, sync: SyncChip, captured: boolean): Status {
  if (xp !== null) return { label: `+${xp} XP`, tone: "textSuccess" };
  if (state === "rejected") return { label: "Not accepted", tone: "textDanger" };
  // A closed loop that still waits for the server stays visible as pending (CAPTURE-06).
  if (sync.state === "waiting" || sync.state === "offline") return { label: captured ? "Capture pending" : "Waiting to sync", tone: "textAccent" };
  return { label: sync.label, tone: "textAccent" };
}

type Entry = {
  key: string;
  id: string;
  mode: ActivityMode;
  at: number;
  meters: number | null;
  milliseconds: number | null;
  status: Status;
};

export function ActivityList({ onOpen }: { onOpen: (id: string) => void }) {
  const router = useRouter();
  const social = useSocial();
  const [tab, setTab] = React.useState<"journal" | "friends">("journal");
  const { walks, session, lastFinished, finishedAt, saveError, saving, finish, activeWalkId, capturePreview } = useWalkSession();
  const sync = useSync();
  const online = useOnline();
  const available = sync.snapshot.availability !== "unavailable";
  const [offset, setOffset] = React.useState(0);
  const end = walks.entries.length - (offset < walks.entries.length ? offset : 0);
  const recent = React.useMemo(() => walks.entries.slice(Math.max(0, end - 20), end).reverse(), [walks.entries, end]);
  const confirmedIds = recent.filter(e => walks.results[e.id]).map(e => e.id).join("|");
  const [durations, setDurations] = React.useState<Record<string, number>>({});
  React.useEffect(() => {
    if (!walks.store || !confirmedIds) return;
    let live = true;
    void walks.store.durations(confirmedIds.split("|")).then(
      values => { if (live) setDurations(values); },
      () => { if (live) setDurations({}); },
    );
    return () => { live = false; };
  }, [walks.store, confirmedIds]);
  const stored = useStoredAdventures(walks.store, recent.filter(e => !walks.results[e.id]).map(e => e.id));
  const syncing = sync.snapshot.running;
  const interrupted = walks.drafts.some((d) => d.id !== activeWalkId);

  const entries: Entry[] =
    walks.status === "unavailable"
      ? // A browser keeps this session's adventures in memory only.
        session.completed.map((walk) => ({
          key: `session-${walk.number}`,
          id: `session-${walk.number}`,
          mode: walk.mode,
          at: finishedAt[walk.number] ?? 0,
          meters: walk.meters,
          milliseconds: walk.elapsed * 1000,
          status:
            lastFinished?.number === walk.number && session.phase === "finished" && capturePreview.cells.size
              ? { label: "Capture pending · this browser only", tone: "textAccent" }
              : { label: "Not synced · this browser only", tone: "textSecondary" },
        }))
      : recent.map((entry) => {
          const summary = stored[entry.id]?.summary ?? null;
          const result = walks.results[entry.id];
          const confirmed = entry.state.state === "confirmed" && result;
          const seconds = confirmed ? (durations[entry.id] ?? null) : (summary?.activeSeconds ?? null);
          return {
            key: entry.id,
            id: entry.id,
            // A confirmed result carries the mode the server recorded; otherwise the one stored on this device.
            mode: (confirmed ? result.mode : walks.modes[entry.id]) ?? "walk",
            at: result?.startedAt ?? summary?.startedAt ?? entry.finishedAt,
            meters: confirmed ? result.distanceM : (summary?.meters ?? null),
            milliseconds: seconds === null ? null : seconds * 1000,
            status: journalStatus(
              entry.state.state,
              confirmed ? result.xpAwarded : null,
              syncChip(entry, { available, online, formatTime: time }),
              Boolean(stored[entry.id]?.capture?.cells.length),
            ),
          };
        });
  entries.sort((a, b) => b.at - a.at);
  const today = entries.filter((c) => sameDay(new Date(c.at), new Date()));
  const earlier = entries.filter((c) => !sameDay(new Date(c.at), new Date()));
  const waiting = walks.entries.filter((e) => e.state.state !== "confirmed" && e.state.state !== "rejected").length;
  const empty = walks.status !== "loading" && walks.status !== "failed" && !walks.refreshFailed && entries.length === 0;
  const scope = walks.status === "unavailable" ? "This browser session only" : "Private journal";

  const renderEntry = (entry: Entry) => {
    const figures = [
      entry.meters === null ? null : summaryDistance(entry.meters),
      entry.milliseconds === null ? null : summaryDuration(entry.milliseconds),
    ].filter(Boolean).join("   ·   ");
    const title = journalTitle(entry.mode, entry.at);
    return (
      <Pressable
        key={entry.key}
        testID="adventure-card"
        accessibilityRole="button"
        accessibilityLabel={[title, figures, entry.status.label].filter(Boolean).join(", ")}
        onPress={() => {
          haptics.selection();
          onOpen(entry.id);
        }}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={styles.art}>
          <ModeArt mode={entry.mode} size={60} />
        </View>
        <View style={styles.text}>
          <AppText variant="listTitle">{title}</AppText>
          {figures ? <AppText variant="pairValue">{figures}</AppText> : null}
          <AppText variant="rowDetail" tone={entry.status.tone} style={styles.status}>{entry.status.label}</AppText>
        </View>
        <Icon name="chevronRight" size={18} color={color.textSecondary} />
      </Pressable>
    );
  };

  return (
    <TabScreen
      title="Activity"
      headerAccessory={
        <View style={styles.accessory}>
          <GlassRoundButton
            testID="open-inbox"
            icon="bell"
            accessibilityLabel={social.unread > 0 ? `Inbox, ${social.unread} unread` : "Inbox"}
            onPress={() => router.push("/inbox")}
          />
          {social.unread > 0 ? <View style={styles.unread} pointerEvents="none" /> : null}
          <GlassRoundButton testID="open-friends" icon="friends" accessibilityLabel="Friends" onPress={() => router.push("/friends")} />
        </View>
      }
    >
      <View style={styles.views}>
        <Segmented
          label="Activity view"
          value={tab}
          onChange={setTab}
          options={[
            { value: "journal", label: "Journal" },
            { value: "friends", label: "Friends" },
          ]}
        />
      </View>
      {tab === "friends" ? (
        <FriendsFeed />
      ) : (
        <>
          {saveError !== "" && session.phase !== "finished" && (
            <MapNotice
              kind="storage"
              title="Adventure not fully saved"
              body={saveError}
              action={{ label: saving ? "Saving…" : "Retry", onPress: () => void finish() }}
            />
          )}
          {walks.status === "failed" && (
            <MapNotice
              kind="storage"
              title="Storage unavailable"
              body={walks.error}
              action={{ label: "Retry", onPress: () => void walks.retry() }}
            />
          )}
          {walks.refreshFailed && (
            <MapNotice
              kind="storage"
              title="List not refreshed"
              body={walks.error}
              action={{ label: "Retry", onPress: () => void walks.refresh() }}
            />
          )}
          {walks.error !== "" && !walks.refreshFailed && walks.status !== "failed" && (
            <AppText accessibilityRole="alert" tone="textDanger">
              {walks.error}
            </AppText>
          )}
          {interrupted && (
            <MapNotice
              kind="gps-lost"
              title="An adventure was interrupted"
              body="Finish and save it or discard it on the Map."
              action={{ label: "Map", onPress: () => router.navigate("/") }}
            />
          )}
          {sync.snapshot.error !== "" && (
            <AppText accessibilityRole="alert" tone="textDanger">
              {sync.snapshot.error}
            </AppText>
          )}
          {walks.status === "loading" && (
            <AppText tone="textSecondary" accessibilityLiveRegion="polite">
              Opening saved adventures…
            </AppText>
          )}
          {empty && (
            <View style={styles.empty}>
              <Image source={modeArt.walk} style={styles.emptyArt} resizeMode="contain" accessibilityIgnoresInvertColors />
              <AppText variant="pushedTitle" align="center" accessibilityRole="header" style={styles.emptyTitle}>
                No adventures yet
              </AppText>
              <Button variant="secondary" label="Go to Map" onPress={() => router.navigate("/")} style={styles.emptyAction} />
            </View>
          )}
          {today.length > 0 && (
            <View style={[styles.head, styles.firstHead]}>
              <BlockHead title="Today" note={scope} />
            </View>
          )}
          {today.map(renderEntry)}
          {today.length > 0 && earlier.length > 0 && <Rule style={styles.dayRule} />}
          {earlier.length > 0 && (
            <View style={[styles.head, today.length ? styles.laterHead : styles.firstHead]}>
              <BlockHead title="Earlier" note={today.length ? undefined : scope} />
            </View>
          )}
          {earlier.map(renderEntry)}
          {offset > 0 && <Button variant="secondary" label="Show newer" onPress={() => setOffset(n => Math.max(0, n - 20))} />}
          {end > 20 && <Button variant="secondary" label="Show older" onPress={() => setOffset(walks.entries.length - end + 20)} />}
          {available && waiting > 0 && (
            <View style={styles.sync}>
            <FlatRow
              testID="sync-now"
              icon="uploading"
              title={syncing ? "Syncing…" : "Sync now"}
              value={`${waiting} pending`}
              valueTone="textAccent"
              chevron={false}
              disabled={syncing}
              accessibilityLabel={`${syncing ? "Syncing" : "Sync now"}, ${waiting} pending`}
              onPress={() => sync.trigger("manual")}
            />
            </View>
          )}
        </>
      )}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  accessory: { flexDirection: "row", gap: 10 },
  unread: { position: "absolute", left: 34, top: 2, width: 12, height: 12, borderRadius: 6, backgroundColor: color.accent },
  // Spacing from the approved frames 06 and 57; the screen adds 12 between blocks.
  views: { marginTop: 2 },
  head: { marginBottom: -6 },
  firstHead: { marginTop: 15 },
  laterHead: { marginTop: 11 },
  dayRule: { marginTop: 5 },
  sync: { marginTop: 39 },
  row: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 12, minHeight: 98 },
  pressed: { opacity: 0.82 },
  art: { width: 80, alignItems: "center" },
  text: { flex: 1, gap: 5 },
  status: { marginTop: 2 },
  empty: { alignItems: "center", marginTop: 98, paddingBottom: 24 },
  emptyArt: { width: 126, height: 126 },
  emptyTitle: { marginTop: 40 },
  emptyAction: { alignSelf: "stretch", marginTop: 73, minHeight: 52 },
});
