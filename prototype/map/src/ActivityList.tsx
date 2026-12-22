// Activity (design/journeys 06, 57, 33): the private journal of finished adventures, newest
// first in Today and Earlier, and the friends feed. A row opens the same result sheet as the
// Map (NAV-02), which holds the full breakdown. The active adventure is not listed here; the
// banner above the tab bar shows it (NAV-03, NAV-06).
import React from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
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
  Button,
  FlatRow,
  HeaderIconButton,
  Icon,
  InfoNotice,
  LandscapeState,
  MapNotice,
  ModeArt,
  Segmented,
  TextAction,
  Appear,
  LoadingText,
  Pop,
  color,
} from "./ui";
import { BACKDROP_STILLS } from "./showcase/sources.generated";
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
  if (sync.state === "waiting" || sync.state === "offline" || sync.state === "retrying") return { label: captured ? "Capture pending" : "Pending", tone: "textAccent" };
  // A journal row has room for a short status (design/journeys 06); the sync card keeps the full sentence.
  const short: Partial<Record<SyncChip["state"], string>> = { uploading: "Syncing", clock: "Check time", signin: "Sign in again" };
  return { label: short[sync.state] ?? sync.label, tone: "textAccent" };
}

type Entry = {
  key: string;
  id: string;
  mode: ActivityMode;
  at: number;
  meters: number | null;
  milliseconds: number | null;
  status: Status;
  /** Still waiting for the server (not confirmed or refused). */
  pending: boolean;
};

export function ActivityList({ onOpen }: { onOpen: (id: string) => void }) {
  const router = useRouter();
  const social = useSocial();
  const [tab, setTab] = React.useState<"journal" | "friends">("journal");
  // FEED-12: an inbox link opens Friends on one story; "Back to friends" clears it.
  const params = useLocalSearchParams<{ view?: string; story?: string }>();
  const link = params.view === "friends" ? (params.story ?? "") : null;
  const [followed, setFollowed] = React.useState<string | null>(null);
  if (link !== followed) {
    setFollowed(link);
    if (link !== null) setTab("friends");
  }
  const story = tab === "friends" && typeof params.story === "string" && params.story ? params.story : undefined;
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
          pending: false,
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
            pending: !confirmed && entry.state.state !== "rejected",
          };
        });
  entries.sort((a, b) => b.at - a.at);
  const today = entries.filter((c) => sameDay(new Date(c.at), new Date()));
  const earlier = entries.filter((c) => !sameDay(new Date(c.at), new Date()));
  const waiting = walks.entries.filter((e) => e.state.state !== "confirmed" && e.state.state !== "rejected").length;
  const empty = walks.status !== "loading" && walks.status !== "failed" && !walks.refreshFailed && entries.length === 0;
  const scope = walks.status === "unavailable" ? "This browser session only" : "Private journal";

  const pendingIn = (list: Entry[]) => list.some((e) => e.pending);
  const syncAction = available && waiting > 0 ? (
    <TextAction
      compact
      testID="sync-now"
      label={syncing ? "Syncing…" : "Sync now"}
      accessibilityLabel={`${syncing ? "Syncing" : "Sync now"}, ${waiting} pending`}
      disabled={syncing}
      onPress={() => sync.trigger("manual")}
    />
  ) : null;
  // The notice follows the first block with an adventure that waits for the server (design/journeys 06).
  const noticeAfter = pendingIn(today) ? "today" : pendingIn(earlier) ? "earlier" : null;

  const renderEntry = (entry: Entry) => {
    const title = journalTitle(entry.mode, entry.at);
    const figures = [
      entry.meters === null ? null : summaryDistance(entry.meters),
      entry.milliseconds === null ? null : summaryDuration(entry.milliseconds),
    ].filter((part): part is string => part !== null);
    return (
      <FlatRow
        key={entry.key}
        testID="adventure-card"
        ruled
        small
        height={76}
        leading={<ModeArt mode={entry.mode} size={44} />}
        title={title}
        detail={figures.length ? figures : undefined}
        status={entry.status}
        accessibilityLabel={[title, ...figures, entry.status.label].join(", ")}
        onPress={() => onOpen(entry.id)}
      />
    );
  };

  const block = (name: "today" | "earlier", title: string, list: Entry[], first: boolean) =>
    list.length ? (
      <View style={first ? styles.firstBlock : styles.laterBlock}>
        <View style={styles.head}>
          <AppText variant="blockHeading" accessibilityRole="header" style={styles.grow}>
            {title}
          </AppText>
          {first ? syncAction : null}
        </View>
        <View style={name === "today" ? styles.todayRows : styles.earlierRows}>{list.map(renderEntry)}</View>
        {noticeAfter === name ? (
          <View style={styles.notice}>
            <InfoNotice icon="cloudUpload" text="Saved on this device. Rewards appear after sync." minHeight={65} />
          </View>
        ) : null}
      </View>
    ) : null;

  return (
    <TabScreen
      title="Activity"
      headerAccessory={
        <View style={styles.accessory}>
          <HeaderIconButton testID="open-friends" icon="friends" accessibilityLabel="Friends" onPress={() => router.push("/friends")} />
          <View>
            <HeaderIconButton
              testID="open-inbox"
              icon="bell"
              accessibilityLabel={social.unread > 0 ? `Inbox, ${social.unread} unread` : "Inbox"}
              onPress={() => router.push("/inbox")}
            />
            <Pop show={social.unread > 0} style={styles.unreadAt}><View style={styles.unread} /></Pop>
          </View>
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
        <Appear key="friends">
          <FriendsFeed story={story} onCloseStory={() => router.setParams({ story: undefined, view: undefined })} />
        </Appear>
      ) : (
        <Appear key="journal">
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
            <LoadingText>Opening saved adventures…</LoadingText>
          )}
          {empty && (
            // design/journeys 57: the beacon landscape with a footprints mark, then the way to the Map.
            <LandscapeState
              style={styles.empty}
              source={BACKDROP_STILLS.beacon}
              icon="walk"
              title="No adventures yet"
              line="Start on the map. Every saved adventure will appear here."
              lineBox={66}
              action={<Button variant="tonal" label="Go to Map" onPress={() => router.navigate("/")} />}
            />
          )}
          {block("today", "Today", today, true)}
          {block("earlier", "Earlier", earlier, today.length === 0)}
          {offset > 0 && <Button variant="secondary" label="Show newer" onPress={() => setOffset(n => Math.max(0, n - 20))} />}
          {end > 20 && <Button variant="secondary" label="Show older" onPress={() => setOffset(walks.entries.length - end + 20)} />}
          {entries.length > 0 ? (
            <View style={styles.scope}>
              <Icon name="lock" size={15} color={color.textSecondary} />
              <AppText variant="explanation" tone="textSecondary" style={styles.scopeText}>{scope}</AppText>
            </View>
          ) : null}
        </Appear>
      )}
    </TabScreen>
  );
}

// Positions from the 390 × 844 frames of design/journeys 06 and 57: the views at 113, Today at 189,
// rows of 76 pt from 231, the notice at 324, Earlier at 419 and the private line at 697.
const styles = StyleSheet.create({
  accessory: { flexDirection: "row", gap: 9, marginRight: -7 },
  unreadAt: { position: "absolute", right: 9, top: 9, pointerEvents: "none" },
  unread: { width: 9, height: 9, borderRadius: 5, backgroundColor: color.accent },
  views: { marginHorizontal: -2 },
  grow: { flex: 1 },
  firstBlock: { marginTop: 20 },
  laterBlock: { marginTop: 30 },
  head: { flexDirection: "row", alignItems: "center", minHeight: 29, paddingHorizontal: 2 },
  todayRows: { marginTop: 13 },
  earlierRows: { marginTop: 9 },
  notice: { marginTop: 17 },
  scope: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 34, marginTop: 15, paddingLeft: 4 },
  scopeText: { flex: 1 },
  empty: { marginTop: 18 },
});
