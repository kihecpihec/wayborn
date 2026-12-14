// Activity (M2-09): finished adventures with their sync states, newest first, grouped into
// Today and Earlier. A card opens the same result sheet as the Map (NAV-02). The active
// adventure is not listed here; the banner above the tab bar shows it (NAV-03, NAV-06).
import React from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { TabScreen } from "./navigation/TabScreen";
import { useSync } from "./SyncProvider";
import { syncChip, type SyncChip } from "./syncCopy";
import { useWalkSession } from "./WalkSession";
import { useOnline } from "./useOnline";
import { useStoredAdventures } from "./useStoredAdventure";
import { newPlaces } from "./adventureSummary";
import { modeLabel, modeStat, type ActivityMode } from "./activityMode";
import {
  ESTIMATED_XP_PER_PLACE,
  formatActiveTime,
  formatArea,
  formatDistance,
  formatPlaces,
  placesArea,
} from "./progressDisplay";
import { cellsArea } from "./territory/overlay";
import { ZoneImage } from "./territory/ZoneImage";
import { AdventureCard, AppText, Button, GlassRoundButton, MapNotice, Segmented, SectionHeader, type IconName } from "./ui";
import { FriendsFeed } from "./social/FriendsFeed";
import { useSocial } from "./social/SocialProvider";

const time = (at: number) => new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** "Today, 18:20" or "Sun 6 Dec, 17:10". */
export function cardDate(at: number, now = Date.now()) {
  const d = new Date(at);
  if (sameDay(d, new Date(now))) return `Today, ${time(at)}`;
  const day = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
  return `${day}, ${time(at)}`;
}

type Card = {
  key: string;
  id: string;
  mode: ActivityMode;
  at: number;
  meters: number | null;
  seconds: number | null;
  places: { count: number; estimate: boolean } | null;
  rejected: boolean;
  xp: { value: string; state: "estimate" | "confirmed" | "none" };
  sync: SyncChip;
  /** The captured zone: confirmed cells, or the pending preview. */
  zone: { cells: string[]; estimate: boolean } | null;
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

  const cards: Card[] =
    walks.status === "unavailable"
      ? // A browser keeps this session's adventures in memory only.
        session.completed.map((walk) => {
          const latest = lastFinished?.number === walk.number && session.phase === "finished";
          const places = latest ? [...session.discovery.cells].filter((c) => !walks.confirmed.has(c)).length : null;
          return {
            key: `session-${walk.number}`,
            id: `session-${walk.number}`,
            mode: walk.mode,
            at: finishedAt[walk.number] ?? 0,
            meters: walk.meters,
            seconds: walk.elapsed,
            places: places === null ? null : { count: places, estimate: true },
            rejected: false,
            xp: { value: `≈ +${(places ?? 0) * ESTIMATED_XP_PER_PLACE} XP`, state: "estimate" },
            sync: { state: "waiting", label: "Kept in this browser session · not synced" },
            zone: latest && capturePreview.cells.size ? { cells: [...capturePreview.cells], estimate: true } : null,
          };
        })
      : recent.map((entry) => {
          const summary = stored[entry.id]?.summary ?? null;
          const result = walks.results[entry.id];
          const confirmed = entry.state.state === "confirmed" && result;
          const rejected = entry.state.state === "rejected";
          const estimate = summary ? newPlaces(summary.cells, walks.confirmed) : null;
          return {
            key: entry.id,
            id: entry.id,
            // A confirmed result carries the mode the server recorded; otherwise the one stored on this device.
            mode: (confirmed ? result.mode : walks.modes[entry.id]) ?? "walk",
            at: result?.startedAt ?? summary?.startedAt ?? entry.finishedAt,
            meters: confirmed ? result.distanceM : (summary?.meters ?? null),
            seconds: confirmed ? durations[entry.id] ?? null : summary?.activeSeconds ?? null,
            places: confirmed
              ? { count: result.newCellCount, estimate: false }
              : rejected || estimate === null
                ? null
                : { count: estimate, estimate: true },
            rejected,
            xp: confirmed
              ? { value: `+${result.xpAwarded} XP`, state: "confirmed" }
              : rejected
                ? { value: "0 XP", state: "none" }
                : { value: `≈ +${(estimate ?? 0) * ESTIMATED_XP_PER_PLACE} XP`, state: "estimate" },
            sync: syncChip(entry, { available, online, formatTime: time }),
            zone: confirmed
              ? walks.captures[entry.id]?.length ? { cells: walks.captures[entry.id], estimate: false } : null
              : !rejected && stored[entry.id]?.capture?.cells.length
                ? { cells: stored[entry.id]!.capture!.cells, estimate: true }
                : null,
          };
        });
  cards.sort((a, b) => b.at - a.at);
  const today = cards.filter((c) => sameDay(new Date(c.at), new Date()));
  const earlier = cards.filter((c) => !sameDay(new Date(c.at), new Date()));
  const waiting = walks.entries.some((e) => e.state.state !== "confirmed" && e.state.state !== "rejected");

  const renderCard = (card: Card) => {
    const stats: { icon: IconName; label: string; accessibilityLabel?: string }[] = [];
    if (card.meters !== null) stats.push({ icon: "route", label: formatDistance(card.meters) });
    if (card.seconds !== null) stats.push({ icon: "timer", label: `${formatActiveTime(card.seconds)} active` });
    const rate = card.meters !== null && card.seconds !== null ? modeStat(card.mode, card.meters, card.seconds) : null;
    if (rate) stats.push({ icon: "timer", label: rate.value, accessibilityLabel: `${rate.label} ${rate.value}` });
    if (card.rejected) stats.push({ icon: "place", label: "No places added" });
    else if (card.places)
      stats.push({
        icon: "place",
        label: `${card.places.estimate ? "≈ " : ""}${formatPlaces(card.places.count)}${card.places.count ? ` · ${formatArea(placesArea(card.places.count))}` : ""}`,
        accessibilityLabel: `${card.places.estimate ? "about " : ""}${formatPlaces(card.places.count)}`,
      });
    const zoneArea = card.zone ? formatArea(cellsArea(card.zone.cells)) : null;
    if (card.zone)
      stats.push({
        icon: "flag",
        label: `${card.zone.estimate ? "≈ " : ""}${zoneArea} zone`,
        accessibilityLabel: `${card.zone.estimate ? "about " : ""}${zoneArea} captured zone`,
      });
    return (
      <AdventureCard
        key={card.key}
        testID="adventure-card"
        title={`${modeLabel(card.mode)} · ${cardDate(card.at)}`}
        xp={card.xp.value}
        xpState={card.xp.state}
        stats={stats}
        sync={card.sync}
        art={card.zone ? <ZoneImage cells={card.zone.cells} label={`Zone of ${zoneArea}`} /> : undefined}
        onPress={() => onOpen(card.id)}
      />
    );
  };

  return (
    <TabScreen
      title="Activity"
      subtitle={
        tab === "friends"
          ? "Friends' shared adventures"
          : walks.status === "unavailable"
            ? "Private to you · kept in this browser session"
            : "Routes stay private · sharing by adventure"
      }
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
      <Segmented
        label="Activity view"
        value={tab}
        onChange={setTab}
        options={[
          { value: "journal", label: "Journal" },
          { value: "friends", label: "Friends" },
        ]}
      />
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
      {walks.status !== "loading" && walks.status !== "failed" && !walks.refreshFailed && cards.length === 0 && (
        <View style={styles.empty}>
          <AppText variant="placeholderTitle" align="center">
            No adventures yet
          </AppText>
          <AppText variant="placeholderBody" tone="textSecondary" align="center">
            Start an adventure on the Map. Finished adventures appear here.
          </AppText>
        </View>
      )}
      {today.length > 0 && <SectionHeader title="Today" />}
      {today.map(renderCard)}
      {earlier.length > 0 && <SectionHeader title="Earlier" />}
      {earlier.map(renderCard)}
      {offset > 0 && <Button variant="secondary" label="Show newer" onPress={() => setOffset(n => Math.max(0, n - 20))} />}
      {end > 20 && <Button variant="secondary" label="Show older" onPress={() => setOffset(walks.entries.length - end + 20)} />}
      {available && waiting && (
        <Button
          variant="secondary"
          icon="uploading"
          label={syncing ? "Syncing…" : "Sync now"}
          loading={syncing}
          onPress={() => sync.trigger("manual")}
        />
      )}
        </>
      )}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  empty: { paddingVertical: 48, gap: 10, alignItems: "center" },
  accessory: { flexDirection: "row", gap: 10 },
  unread: { position: "absolute", left: 34, top: 2, width: 12, height: 12, borderRadius: 6, backgroundColor: "#ffc93c" },
});
