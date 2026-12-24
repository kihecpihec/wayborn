// Inbox (SOC-13), the mailbox by the path, and the territory-loss detail (SOC-02), a hill with another flag on it
// (design/places activity 19 to 22). The inbox always holds every event; push is only a
// nudge. Opening an event never touches the active adventure: these routes sit above the tabs, and the
// recording lives in the session provider above all of them.
import React, { useMemo, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useOpenTab } from "../navigation/useOpenTab";
import { zoneInStars } from "../activity/constellation";
import { FireMessage } from "../activity/FireMessage";
import { ZoneInSky } from "../activity/PixelSky";
import { PlaceNavHeader, PlaceScreen, useSceneScale, type PlaceArt } from "../places/PlaceScreen";
import { AppText, Appear, BlockHead, Button, FlatRow, Icon, LoadingText, Pop, Segmented, TextAction, color, layout, places, usePlaceTheme, type IconName } from "../ui";
import { zoneBlocks } from "../territory/overlay";
import { cellsOf, formatCells } from "../progressDisplay";
import { focusBounds, requestMapFocus } from "../map/mapFocus";
import { requestPetSheet } from "../pets/petRequest";
import { PetImage } from "../pets/PetArt";
import { ago, inboxSections, inboxText } from "./model";
import { PlayerPortrait } from "./parts";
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
  const openTab = useOpenTab();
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
    else if (event.kind === "territory_reset") router.push({pathname: "/frontier/[page]", params: { page:"reset"}});
    // NOTIFY-13: a season start opens the Frontier; its own screen showed once already.
    else if (event.kind === "season_start") openTab("/frontier");
    else if (event.kind === "pet_back") {
      requestPetSheet();
      openTab("/");
    }
    else if (event.competitionId) router.push({pathname: "/frontier/[page]", params: { page:"results",id:event.competitionId}});
    else if (event.kind.startsWith("guild_")) openTab("/guild");
    // FEED-12: a shared adventure opens on its story in Activity › Friends (J08 once it is gone).
    else if (event.kind === "friend_share" && event.expeditionId) openTab({ pathname: "/activity", params: { view: "friends", story: event.expeditionId } });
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
  const unreadHere = events.some((event) => !event.read && !read.has(event.id));
  const header = (
    <PlaceNavHeader title="Inbox" onBack={() => (router.canGoBack() ? router.back() : router.navigate("/activity"))}
      actions={[{ icon: "settings", label: "Notification settings", testID: "inbox-settings", onPress: () => router.push("/profile/notifications") }]}>
      <Segmented label="Inbox filter" value={filter} onChange={changeFilter} options={filters} />
    </PlaceNavHeader>
  );
  return (
    // The flag is up and letters wait while something is unread.
    <PlaceScreen testID="inbox-screen" place="campfire" headerPlace="campfire" ground={places.night} header={header} contentKey={filter}
      art={{ ...mailbox, source: unread > 0 || unreadHere ? post.waiting : post.empty }}>
      {({ inset, banner }) => (
        <View style={[styles.inbox, { paddingBottom: inset + banner + 16 }]}>
          <Scene from={152} to={316} />
          {view.status === "loading" ? <View style={styles.first}><LoadingText /></View> : null}
          {view.status === "offline" && !view.data ? (
            <FireMessage title="Can’t reach Wayborn" line="Connect to the internet to load your inbox." style={styles.message}
              action={<Button icon="retry" label="Try again" onPress={() => void view.reload()} />} />
          ) : null}
          {view.status === "offline" && view.data ? <AppText tone="textSecondary" style={styles.first}>Showing the last list. Can&apos;t reach Wayborn right now.</AppText> : null}
          {note ? <AppText accessibilityLiveRegion="polite" tone="textDanger" style={styles.first}>{note}</AppText> : null}
          {view.data && events.length === 0 ? (
            <FireMessage pixel title="All quiet" line="Territory changes, friend requests and guild news will appear here." style={[styles.message, styles.quiet]} />
          ) : null}
          {sections.map((section, index) => (
            <Appear key={`${filter}-${section.title}`} style={index === 0 ? styles.first : styles.later}>
              <BlockHead large title={section.title} action={index === 0 && view.data && unread > 0 ? "Mark all read" : undefined} onAction={() => void markAll()} />
              <View style={styles.rows}>
                {section.events.map((event) => (
                  <EventRow key={event.id} event={event} onOpen={() => void open(event)} onRespond={(accept) => void respond(event, accept)} />
                ))}
              </View>
            </Appear>
          ))}
          {canLoadMore ? (
            <View style={styles.older}>
              <TextAction label={paging ? "Loading…" : "Show older"} disabled={paging} onPress={() => void loadMore()} />
            </View>
          ) : null}
        </View>
      )}
    </PlaceScreen>
  );
}

function EventRow({ event, onOpen, onRespond }: { event: InboxEvent; onOpen: () => void; onRespond: (accept: boolean) => void }) {
  const place = usePlaceTheme();
  const text = inboxText(event);
  const pending = event.kind === "friend_request" && event.state === "pending";
  const detail = [text.detail, ago(event.at)].filter(Boolean);
  // design/places activity 19: a round mark for ground, the guild and the Frontier, the unicorn or the player's face.
  const icon: IconName | null = event.kind === "territory_loss" || event.kind === "territory_reset" ? "flag"
    : event.kind.startsWith("guild_") ? "shield" : event.kind === "season_start" ? "trophy" : null;
  const leading = icon ? <View style={[styles.mark, { backgroundColor: place?.surface }]}><Icon name={icon} size={21} color={place?.icon} /></View>
    : event.kind === "pet_back" ? <View style={styles.mark}><PetImage art="mini" cell={2} /></View> : <PlayerPortrait look={event.look} />;
  return (
    <View testID={`inbox-${event.kind}`}>
      <FlatRow ruled small rule={!pending} height={64} leading={leading} title={text.title} detail={detail.join("  ·  ")}
        trailing={<Pop show={!event.read}><View style={styles.unread} /></Pop>}
        accessibilityLabel={`${text.title}. ${detail.join(", ")}${event.read ? "" : ". Unread"}`} onPress={onOpen} />
      {pending ? (
        <View style={styles.actions}>
          <Button label="Accept" onPress={() => onRespond(true)} style={styles.answer} />
          <Button variant="secondary" label="Decline" onPress={() => onRespond(false)} style={styles.answer} />
        </View>
      ) : null}
    </View>
  );
}

/** SOC-02: what changed, who holds it now and what stays yours. Shows the ground as it is now, not as it was. */
export function LossDetailScreen({ id }: { id: string }) {
  const router = useRouter();
  const openTab = useOpenTab();
  const { api, setUnread } = useSocial();
  const view = useLoad(() => api.lossDetail(id), id);
  const detail = view.data && view.data.status === "ok" ? view.data : null;
  // Only the changed zone is drawn: cells the server returned because the player has revealed them.
  const shape = useMemo(() => {
    if (!detail) return null;
    return {
      taken: detail.cells.filter(([, , mine]) => !mine).map(([cell]) => cell),
      regained: detail.cells.filter(([, , mine]) => mine).map(([cell]) => cell),
    };
  }, [detail]);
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
    openTab("/");
  };
  const owner = detail?.cells.find(([, name]) => name)?.[1] ?? null;
  // The event itself counts ground the player never revealed too; the cells are only the revealed part.
  const takenCells = detail?.event.areaM2 ? cellsOf(detail.event.areaM2) : (shape?.taken.length ?? 0);
  const who = detail?.event.actor ?? owner;
  const back = () => (router.canGoBack() ? router.back() : router.navigate("/activity"));
  // Only the changed zone hangs in the sky, never a route or a position.
  const zone = useMemo(() => (shape ? zoneInStars(zoneBlocks(shape.taken.length ? shape.taken : shape.regained, 24, 14), 38, 24) : null), [shape]);
  const scale = useSceneScale();
  // design/places activity 22: an update that no longer exists (deleted, or its ground is gone from the revealed map).
  const gone = !!view.data && !detail;
  return (
    <PlaceScreen testID="loss-screen" place="campfire" headerPlace="campfire" ground={places.night} contentKey={gone ? "gone" : "loss"}
      header={<PlaceNavHeader title={gone ? "Inbox" : "Territory changed"} onBack={back} />}
      art={gone ? { ...mailbox, anchor: 100 } : lookout}>
      {({ inset, banner }) => (
        <View style={[styles.loss, { paddingBottom: inset + banner + 14 }]}>
          <Scene from={100} to={gone ? 340 : 372}>
            {zone && detail ? (
              <View style={[styles.zone, { top: 12 * scale, height: 72 * scale }]}>
                <ZoneInSky zone={zone} px={3 * scale} owner={shape?.taken.length ? "lost" : "own"} testID="loss-shape" label={`Shape of the changed zone, ${formatCells(takenCells)}`} />
              </View>
            ) : null}
          </Scene>
          {view.status === "loading" ? <LoadingText /> : null}
          {view.status === "offline" && !view.data ? (
            <FireMessage title="Can’t reach Wayborn" line="Connect to the internet to load this update." style={styles.message}
              action={<Button icon="retry" label="Try again" onPress={() => void view.reload()} />} />
          ) : null}
          {gone ? (
            <FireMessage pixel title="Update unavailable" line="This update is no longer available." style={styles.message}
              action={<Button variant="secondary" label="Open inbox" onPress={() => router.replace("/inbox")} />} />
          ) : null}
          {detail && shape ? (
            <>
              <AppText variant="lossWho" align="center" accessibilityRole="header" style={styles.who}>
                {shape.regained.length && !shape.taken.length ? "You hold this ground again" : `${who ?? "Another player"} claimed this area`}
              </AppText>
              <AppText variant="rowLabel" tone="textAccent" align="center" style={styles.when}>{`${formatCells(takenCells)}  ·  ${ago(detail.event.at)}`}</AppText>
              <AppText variant="placeLine" tone="textSecondary" align="center" style={styles.stays}>You can still see the places you discovered. Only ownership changed.</AppText>
              <View style={styles.lossActions}>
                {framing ? null : <AppText variant="rowDetail" tone="textSecondary" align="center">None of this ground is on your revealed map.</AppText>}
                <Button label="Show on map" icon="map" disabled={!framing} onPress={showOnMap} style={styles.button} />
                {detail.event.actor ? (
                  <Button variant="secondary" label={`View ${detail.event.actor}’s camp`} style={styles.button}
                    onPress={() => router.push({ pathname: "/players/[name]", params: { name: detail.event.actor! } })} />
                ) : null}
              </View>
            </>
          ) : null}
        </View>
      )}
    </PlaceScreen>
  );
}

/** The part of the frame between the header and the words; the picture itself is the screen's. */
function Scene({ from, to, children }: { from: number; to: number; children?: ReactNode }) {
  const scale = useSceneScale();
  return <View style={[styles.scene, { height: (to - from) * scale }]}>{children}</View>;
}
export type { InboxPage };

const post = { waiting: require("../../assets/places/activity/mailbox.png"), empty: require("../../assets/places/activity/mailbox-empty.png") };
const mailbox: PlaceArt = { source: post.empty, width: 392, height: 316, anchor: 152, above: places.nightTop, scrolls: true };
const lookout: PlaceArt = { source: require("../../assets/places/activity/lookout.png"), width: 390, height: 372, anchor: 100, above: places.nightTop, scrolls: true };

const styles = StyleSheet.create({
  // design/places activity 19: the mailbox to 316, "Today" at 322, rows 64 apart from 354, the answers 6 under their row,
  // "Earlier" 20 after the last row.
  inbox: { flexGrow: 1, paddingHorizontal: layout.screenMargin },
  scene: { marginHorizontal: -layout.screenMargin },
  first: { marginTop: 6 },
  later: { marginTop: 18 },
  rows: { marginTop: 4 },
  mark: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  unread: { width: 9, height: 9, borderRadius: 5, marginRight: 10, backgroundColor: color.accent },
  actions: { flexDirection: "row", gap: 10, marginTop: 4, marginBottom: 12 },
  answer: { flex: 1, minHeight: 50 },
  older: { alignItems: "center", justifyContent: "center", minHeight: 44, marginTop: 16 },
  message: { marginHorizontal: -layout.screenMargin },
  quiet: { paddingTop: 40 },
  // 21: the zone between 112 and 180, who at 392, when at 436, what stays at 480, the actions at the foot.
  loss: { flexGrow: 1, paddingHorizontal: layout.screenMargin },
  zone: { position: "absolute", left: 0, right: 0, alignItems: "center", justifyContent: "center" },
  who: { marginTop: 20 },
  when: { marginTop: 8 },
  stays: { marginTop: 22, maxWidth: 290, alignSelf: "center" },
  lossActions: { marginTop: "auto", paddingTop: 28, gap: 12 },
  button: { minHeight: 50 },
});
