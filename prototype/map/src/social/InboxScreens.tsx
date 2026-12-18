// Inbox (SOC-13) and the territory-loss detail (SOC-02). The inbox always holds every event; push is only a
// nudge. Opening an event never touches the active adventure: these routes sit above the tabs, and the
// recording lives in the session provider above all of them.
import React, { useMemo, useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { gridDisk } from "h3-js";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, BlockHead, Button, GlassRoundButton, Icon, IconTile, RaisedSurface, Rule, Segmented, TextAction, color, palette, radius } from "../ui";
import { Emblem } from "../guild/parts";
import type { EmblemId } from "../guild/types";
import { formatArea } from "../progressDisplay";
import { useWalkSession } from "../WalkSession";
import { zoneBlocks } from "../territory/overlay";
import { focusBounds, requestMapFocus } from "../map/mapFocus";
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
  const markAll = async () => {
    const n = await api.markRead();
    if (typeof n !== "number") return setNote("Couldn’t mark notifications as read. Try again.");
    setRead(new Set(events.map(e => e.id)));
    setUnread(n);
    setNote("");
  };
  return (
    <PushedScreen title="Inbox" testID="inbox-screen" onBack={() => router.back()}
      accessory={<GlassRoundButton testID="inbox-settings" icon="settings" accessibilityLabel="Notification settings" onPress={() => router.push("/profile/notifications")} />}>
      <Segmented label="Inbox filter" value={filter} onChange={changeFilter} options={filters} />
      {view.status === "loading" ? <AppText tone="textSecondary">Loading…</AppText> : null}
      {view.status === "offline" && !view.data ? <OfflineNotice what="your inbox" retry={() => void view.reload()} /> : null}
      {view.status === "offline" && view.data ? <AppText tone="textSecondary">Showing the last list. Can&apos;t reach Wayborn right now.</AppText> : null}
      {note ? <AppText accessibilityLiveRegion="polite" tone="textDanger">{note}</AppText> : null}
      {view.data && events.length === 0 ? <Notice title="All quiet" body="Territory changes, friend news and guild news appear here." /> : null}
      {sections.map((section, index) => (
        <View key={section.title} style={[styles.section, index === 0 ? styles.first : styles.later]}>
          {index > 0 ? <Rule /> : null}
          <BlockHead
            title={section.title}
            action={index === 0 && view.data && unread > 0 ? "Mark all read" : undefined}
            onAction={() => void markAll()}
          />
          {section.events.map((event) => (
            <EventRow key={event.id} event={event} onOpen={() => void open(event)} onRespond={(accept) => void respond(event, accept)} />
          ))}
        </View>
      ))}
      {canLoadMore ? <Button variant="secondary" label="Show older" loading={paging} onPress={() => void loadMore()} /> : null}
    </PushedScreen>
  );
}

/** The approved generic ground-changed picture: never the player's actual ground. */
const lossThumb = require("../../assets/ui/loss-thumb.png") as number;

function EventRow({ event, onOpen, onRespond }: { event: InboxEvent; onOpen: () => void; onRespond: (accept: boolean) => void }) {
  const text = inboxText(event);
  const loss = event.kind === "territory_loss" || event.kind === "territory_reset";
  const guild = event.kind.startsWith("guild_");
  const pending = event.kind === "friend_request" && event.state === "pending";
  const detail = [text.detail, ago(event.at)].filter(Boolean).join("  ·  ");
  return (
    <View testID={`inbox-${event.kind}`} style={styles.entry}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${text.title}. ${detail}${event.read ? "" : ". Unread"}`} onPress={onOpen} style={({ pressed }) => [styles.event, pressed && styles.pressed]}>
        <View style={styles.art}>
          {loss ? <Image source={lossThumb} style={styles.thumb} accessibilityIgnoresInvertColors />
            : guild ? (event.emblem ? <Emblem id={event.emblem as EmblemId} width={44} /> : <Icon name="shield" size={28} color={color.textSecondary} />)
            : <Portrait look={event.look} size={50} />}
        </View>
        <View style={styles.text}>
          <AppText variant="listTitle">{text.title}</AppText>
          <AppText variant="rowDetail" tone="textSecondary">{detail}</AppText>
        </View>
        {!event.read ? <View style={styles.dot} accessibilityLabel="Unread" /> : null}
        {pending ? null : <Icon name="chevronRight" size={18} color={color.textSecondary} />}
      </Pressable>
      {pending ? (
        <View style={styles.actions}>
          <Button compact label="Accept" onPress={() => onRespond(true)} style={styles.accept} />
          <TextAction label="Decline" tone="textPrimary" onPress={() => onRespond(false)} />
        </View>
      ) : null}
    </View>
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
          <AppText variant="subtitle" tone="textSecondary">{`${ago(detail.event.at)}`}</AppText>
          <RaisedSurface style={styles.owner}>
            {detail.event.look ? <Portrait look={detail.event.look} size={48} /> : <IconTile icon="person" tone="neutral" />}
            <View style={styles.text}>
              <AppText variant="cardTitle">{detail.event.actor ?? owner ?? "Another player"}</AppText>
              <AppText variant="caption" tone="textSecondary">{shape.taken.length ? "Now holds this ground" : "You hold this ground again"}</AppText>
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
  // Spacing from the approved frame 35.
  section: { gap: 15 },
  first: { marginTop: 24 },
  later: { marginTop: 33 },
  entry: { gap: 9 },
  event: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 80 },
  pressed: { opacity: 0.82 },
  art: { width: 50, alignItems: "center", marginHorizontal: -3 },
  thumb: { width: 50, height: 50, resizeMode: "cover" },
  text: { flex: 1, gap: 3 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: color.accent },
  actions: { flexDirection: "row", alignItems: "center", gap: 45, marginLeft: 62 },
  accept: { width: 135, minHeight: 47 },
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
