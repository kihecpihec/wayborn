// Inbox (SOC-13) and the territory-loss detail (SOC-02). The inbox always holds every event; push is only a
// nudge. Opening an event never touches the active adventure: these routes sit above the tabs, and the
// recording lives in the session provider above all of them.
import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { gridDisk } from "h3-js";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Button, Card, GlassRoundButton, Icon, IconTile, RaisedSurface, Segmented, SectionHeader, TextLink, color, palette, radius } from "../ui";
import { formatArea } from "../progressDisplay";
import { useWalkSession } from "../WalkSession";
import { zoneBlocks } from "../territory/overlay";
import { focusBounds, requestMapFocus } from "../mapFocus";
import { ago, areaOfCells, inboxSections, inboxText } from "./model";
import { Notice, OfflineNotice, Portrait } from "./parts";
import { useLoad, useSocial } from "./SocialProvider";
import type { InboxEvent, InboxFilter, InboxPage } from "./types";

const filters = [
  { value: "all", label: "All" },
  { value: "territory", label: "Territory" },
  { value: "friends", label: "Friends" },
  { value: "guild", label: "Guild" },
] as const;

export function InboxScreen() {
  const [filter, setFilter] = useState<InboxFilter>("all");
  return <InboxList key={filter} filter={filter} changeFilter={setFilter} />;
}

function InboxList({filter,changeFilter}: {filter: InboxFilter; changeFilter: (filter: InboxFilter) => void}) {
  const router = useRouter();
  const { api, unread, setUnread, refreshUnread } = useSocial();
  const view = useLoad(() => api.inbox(filter), filter);
  const [read, setRead] = useState<Set<string>>(new Set());
  const [paging, setPaging] = useState(false);
  const [more, setMore] = useState<InboxEvent[]>([]);
  const [hasMore, setHasMore] = useState<boolean | null>(null);
  const [note, setNote] = useState("");
  const events = useMemo(() => [...(view.data?.events ?? []), ...more], [view.data, more]);
  const sections = inboxSections(events.map(e => read.has(e.id) ? {...e,read:true} : e));
  const canLoadMore = hasMore ?? view.data?.hasMore ?? false;

  const loadMore = async () => {
    if (paging) return;
    setPaging(true);
    const last = events[events.length - 1];
    const next = await api.inbox(filter, last ? { at: last.at, id: last.id } : undefined);
    setPaging(false);
    setNote(next ? "" : "Couldn’t load older notifications. Try again.");
    if (next) {
      setMore((current) => [...current, ...next.events]);
      setHasMore(next.hasMore);
    }
  };
  const open = (event: InboxEvent) => {
    void api.markRead([event.id]).then(n => {
      if (typeof n === "number") {
        setRead(ids => new Set(ids).add(event.id));
        setUnread(n);
      } else setNote("Couldn’t mark this notification as read.");
    });
    if (event.kind === "territory_loss") router.push({ pathname: "/inbox/[id]", params: { id: event.id } });
    else if (event.kind === "territory_reset") router.push({pathname:"/frontier",params:{page:"reset"}});
    else if (event.competitionId) router.push({pathname:"/frontier",params:{page:"results",id:event.competitionId}});
    else if (event.kind.startsWith("guild_")) router.navigate("/guild");
    else if (event.actor) router.push({ pathname: "/players/[name]", params: { name: event.actor } });
  };
  const respond = async (event: InboxEvent, accept: boolean) => {
    if (!event.friendshipId) return;
    const result = await api.respond(event.friendshipId, accept);
    setNote(!result ? "Couldn’t confirm the change. Try again."
      : result.status === "friend_limit" ? "You have reached the friend limit."
      : result.status === "not_found" ? "That request is no longer open." : "");
    void view.reload();
    void refreshUnread();
  };
  return (
    <PushedScreen title="Inbox" testID="inbox-screen" onBack={() => router.back()}
      accessory={<GlassRoundButton testID="inbox-settings" icon="sliders" accessibilityLabel="Notification settings" onPress={() => router.push("/profile/notifications")} />}>
      <Segmented label="Inbox filter" value={filter} onChange={changeFilter} options={filters} />
      {view.data && unread > 0 ? (
        <TextLink label="Mark all read" onPress={async () => {
          const n = await api.markRead();
          if (typeof n !== "number") return setNote("Couldn’t mark notifications as read. Try again.");
          setRead(new Set(events.map(e => e.id)));
          setUnread(n);
          setNote("");
        }} />
      ) : null}
      {view.status === "loading" ? <AppText tone="textSecondary">Loading…</AppText> : null}
      {view.status === "offline" && !view.data ? <OfflineNotice what="your inbox" retry={() => void view.reload()} /> : null}
      {view.status === "offline" && view.data ? <AppText tone="textSecondary">Showing the last list. Can&apos;t reach Wayborn right now.</AppText> : null}
      {note ? <AppText accessibilityLiveRegion="polite" tone="textDanger">{note}</AppText> : null}
      {view.data && events.length === 0 ? <Notice title="All quiet" body="Territory changes, friend news and guild news appear here." /> : null}
      {sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <SectionHeader title={section.title} />
          {section.events.map((event) => (
            <EventCard key={event.id} event={event} onOpen={() => void open(event)} onRespond={(accept) => void respond(event, accept)} />
          ))}
        </View>
      ))}
      {canLoadMore ? <Button variant="secondary" label="Show older" loading={paging} onPress={() => void loadMore()} /> : null}
      <AppText variant="caption" tone="textSecondary">Your inbox keeps every event. Notification settings only control alerts on this device.</AppText>
    </PushedScreen>
  );
}

function EventCard({ event, onOpen, onRespond }: { event: InboxEvent; onOpen: () => void; onRespond: (accept: boolean) => void }) {
  const text = inboxText(event);
  const loss = event.kind === "territory_loss" || event.kind === "territory_reset";
  const guild = event.kind.startsWith("guild_");
  return (
    <Card testID={`inbox-${event.kind}`} style={event.kind === "territory_loss" ? styles.loss : undefined}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${text.title}. ${text.detail}. ${ago(event.at)}${event.read ? "" : ". Unread"}`} onPress={onOpen} style={styles.event}>
        {guild ? <IconTile icon="shield" tone="neutral" /> : loss ? <IconTile icon="flag" tone="neutral" /> : <Portrait look={event.look} size={48} />}
        <View style={styles.text}>
          <AppText variant="cardTitle">{text.title}</AppText>
          <AppText variant="caption" tone="textSecondary">{text.detail}</AppText>
          <AppText variant="caption" tone="textSecondary">{ago(event.at)}</AppText>
        </View>
        {!event.read ? <View style={styles.dot} accessibilityLabel="Unread" /> : null}
      </Pressable>
      {event.kind === "friend_request" && event.state === "pending" ? (
        <View style={styles.actions}>
          <View style={styles.grow}><Button label="Accept" onPress={() => onRespond(true)} /></View>
          <View style={styles.grow}><Button variant="secondary" label="Decline" onPress={() => onRespond(false)} /></View>
        </View>
      ) : null}
    </Card>
  );
}

/** SOC-02: what changed, who holds it now and what stays yours. Shows the ground as it is now, not as it was. */
export function LossDetailScreen({ id }: { id: string }) {
  const router = useRouter();
  const { api, setUnread } = useSocial();
  const { walks } = useWalkSession();
  const view = useLoad(() => api.lossDetail(id), id);
  const detail = view.data && view.data.status === "ok" ? view.data : null;
  const shape = useMemo(() => {
    if (!detail) return null;
    const taken = detail.cells.filter(([, , mine]) => !mine).map(([cell]) => cell);
    const regained = detail.cells.filter(([, , mine]) => mine).map(([cell]) => cell);
    const lost = new Set(detail.cells.map(([cell]) => cell));
    // "Still yours": the player's own ground around the lost cells, from the revealed map already on this device.
    const own = new Set(walks.territory.cells.filter(([, , mine]) => mine).map(([cell]) => cell));
    const near = new Set<string>();
    if (own.size && lost.size <= 400) for (const cell of lost) for (const n of gridDisk(cell, 3)) if (own.has(n) && !lost.has(n)) near.add(n);
    const frame = [...lost, ...near];
    return {
      taken,
      regained,
      near: [...near],
      takenBlocks: taken.length ? zoneBlocks(taken, 32, 18, frame) : null,
      yoursBlocks: near.size + regained.length ? zoneBlocks([...near, ...regained], 32, 18, frame) : null,
    };
  }, [detail, walks.territory.cells]);
  React.useEffect(() => {
    if (!detail || detail.event.read) return;
    void api.markRead([id]).then(count => {
      if (typeof count === "number") setUnread(count);
    });
  }, [api, id, detail, setUnread]);
  // The server returns only cells the player has revealed (territory_loss_detail checks capture_reveals), so framing
  // them never uncovers fog; a loss over ground that was never revealed has no cells and nothing to frame.
  const framing = useMemo(() => (detail ? focusBounds(detail.cells.map(([cell]) => cell)) : null), [detail]);
  const showOnMap = () => {
    if (!framing) return;
    requestMapFocus(framing);
    router.navigate("/");
  };
  const owner = detail?.cells.find(([, name]) => name)?.[1] ?? null;
  const takenArea = shape ? areaOfCells(shape.taken.length) : 0;
  const stillArea = shape ? areaOfCells(shape.near.length + shape.regained.length) : 0;
  return (
    <PushedScreen title="Territory changed" testID="loss-screen" onBack={() => router.back()}>
      {view.status === "loading" ? <AppText tone="textSecondary">Loading…</AppText> : null}
      {view.status === "offline" && !view.data ? <OfflineNotice what="this update" retry={() => void view.reload()} /> : null}
      {view.data && !detail ? <Notice title="Update not available" body="This update is no longer available." action={{ label: "Open inbox", onPress: () => router.replace("/inbox") }} /> : null}
      {detail && shape ? (
        <>
          <RaisedSurface style={styles.map} testID="loss-shape" accessible accessibilityLabel={`${formatArea(takenArea)} taken, ${formatArea(stillArea)} still yours`}>
            {Array.from({ length: 18 }, (_, y) => (
              <View key={y} style={styles.shapeRow}>
                {Array.from({ length: 32 }, (_, x) => (
                  <View key={x} style={[styles.block, shape.yoursBlocks?.[y][x] && styles.yours, shape.takenBlocks?.[y][x] && styles.taken]} />
                ))}
              </View>
            ))}
          </RaisedSurface>
          <View style={styles.legend}>
            <Legend tone={palette.rival} text={`Taken · ${formatArea(takenArea)}`} />
            <Legend tone={color.success} text={`Still yours · ${formatArea(stillArea)}`} />
          </View>
          <AppText variant="subtitle" tone="textSecondary">{`${ago(detail.event.at)} · one grouped event`}</AppText>
          <RaisedSurface style={styles.owner}>
            {detail.event.look ? <Portrait look={detail.event.look} size={48} /> : <IconTile icon="person" tone="neutral" />}
            <View style={styles.text}>
              <AppText variant="cardTitle">{detail.event.actor ?? owner ?? "Another player"}</AppText>
              <AppText variant="caption" tone="textSecondary">{shape.taken.length ? "Current owner of the taken part" : "You hold this ground again"}</AppText>
            </View>
          </RaisedSurface>
          <View style={styles.note}>
            <Icon name="shieldCheck" size={18} color={color.success} />
            <AppText variant="caption" tone="textSecondary" style={styles.grow}>Only the changed zone is shown. No routes, no live position, nothing beyond what you have discovered.</AppText>
          </View>
          <Button label="Show on map" icon="map" disabled={!framing} onPress={showOnMap} />
          {!framing ? <AppText variant="caption" tone="textSecondary">None of this ground is on your revealed map.</AppText> : null}
          {detail.event.actor ? <Button variant="secondary" label={`View ${detail.event.actor}'s profile`} onPress={() => router.push({ pathname: "/players/[name]", params: { name: detail.event.actor! } })} /> : null}
        </>
      ) : null}
    </PushedScreen>
  );
}
const Legend = ({ tone, text }: { tone: string; text: string }) => (
  <View style={styles.legendItem}>
    <View style={[styles.swatch, { backgroundColor: tone }]} />
    <AppText variant="caption">{text}</AppText>
  </View>
);
export type { InboxPage };
const styles = StyleSheet.create({
  section: { gap: 10 },
  event: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  text: { flex: 1, gap: 2 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: color.accent },
  loss: { borderWidth: 1, borderColor: palette.rival },
  actions: { flexDirection: "row", gap: 10, paddingHorizontal: 14, paddingBottom: 14 },
  grow: { flex: 1 },
  map: { aspectRatio: 32 / 18, overflow: "hidden", borderRadius: radius.tile },
  shapeRow: { flex: 1, flexDirection: "row" },
  block: { flex: 1 },
  yours: { backgroundColor: color.success },
  taken: { backgroundColor: palette.rival },
  legend: { flexDirection: "row", gap: 18, flexWrap: "wrap" },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 8 },
  swatch: { width: 14, height: 14, borderRadius: 3 },
  owner: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  note: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
});
