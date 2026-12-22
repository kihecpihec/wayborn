// Inbox (SOC-13) and the territory-loss detail (SOC-02). The inbox always holds every event; push is only a
// nudge. Opening an event never touches the active adventure: these routes sit above the tabs, and the
// recording lives in the session provider above all of them.
import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, BlockHead, Button, FlatRow, HeaderIconButton, LandscapeState, Segmented, TextAction, color } from "../ui";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import { ZoneImage } from "../territory/ZoneImage";
import { formatArea } from "../progressDisplay";
import { focusBounds, requestMapFocus } from "../map/mapFocus";
import { requestPetSheet } from "../pets/petRequest";
import { PetImage } from "../pets/PetArt";
import { ago, areaOfCells, inboxSections, inboxText } from "./model";
import { OfflineNotice, PlayerPortrait } from "./parts";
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
    // NOTIFY-13: a season start opens the Frontier; its own screen showed once already.
    else if (event.kind === "season_start") router.push("/frontier");
    else if (event.kind === "pet_back") {
      requestPetSheet();
      router.navigate("/");
    }
    else if (event.competitionId) router.push({pathname:"/frontier",params:{page:"results",id:event.competitionId}});
    else if (event.kind.startsWith("guild_")) router.navigate("/guild");
    // FEED-12: a shared adventure opens on its story in Activity › Friends (J08 once it is gone).
    else if (event.kind === "friend_share" && event.expeditionId) router.navigate({ pathname: "/activity", params: { view: "friends", story: event.expeditionId } });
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
      accessory={<HeaderIconButton testID="inbox-settings" icon="settings" accessibilityLabel="Notification settings" onPress={() => router.push("/profile/notifications")} />}>
      <View style={styles.views}>
        <Segmented label="Inbox filter" value={filter} onChange={changeFilter} options={filters} />
      </View>
      {view.status === "loading" ? <AppText tone="textSecondary">Loading…</AppText> : null}
      {view.status === "offline" && !view.data ? <OfflineNotice what="your inbox" retry={() => void view.reload()} /> : null}
      {view.status === "offline" && view.data ? <AppText tone="textSecondary">Showing the last list. Can&apos;t reach Wayborn right now.</AppText> : null}
      {note ? <AppText accessibilityLiveRegion="polite" tone="textDanger">{note}</AppText> : null}
      {view.data && events.length === 0 ? (
        // design/journeys E07: the beacon landscape 30 pt under the filter.
        <LandscapeState
          style={styles.quiet}
          source={BACKDROP_STILLS.beacon}
          icon="bell"
          title="All quiet"
          line="Territory changes, friend requests and guild news will appear here."
        />
      ) : null}
      {sections.map((section, index) => (
        <View key={section.title} style={index === 0 ? styles.first : styles.later}>
          <BlockHead
            title={section.title}
            action={index === 0 && view.data && unread > 0 ? "Mark all read" : undefined}
            onAction={() => void markAll()}
          />
          <View style={section.title === "Today" ? styles.todayRows : styles.earlierRows}>
            {section.events.map((event, position) => (
              <EventRow key={event.id} first={position === 0} event={event} onOpen={() => void open(event)} onRespond={(accept) => void respond(event, accept)} />
            ))}
          </View>
        </View>
      ))}
      {canLoadMore ? (
        <View style={styles.older}>
          <TextAction label={paging ? "Loading…" : "Show older"} disabled={paging} onPress={() => void loadMore()} />
        </View>
      ) : null}
    </PushedScreen>
  );
}

function EventRow({ event, first, onOpen, onRespond }: { event: InboxEvent; first: boolean; onOpen: () => void; onRespond: (accept: boolean) => void }) {
  const text = inboxText(event);
  const ground = event.kind === "territory_loss" || event.kind === "territory_reset";
  const guild = event.kind.startsWith("guild_");
  const pending = event.kind === "friend_request" && event.state === "pending";
  const detail = [text.detail, ago(event.at)].filter(Boolean);
  // design/journeys 35: a gold flag for ground, a blue shield for the guild, the player's portrait otherwise.
  // A season start has a gold trophy (design/journeys FS03 has no inbox frame; the closest is the flag).
  const icon = ground ? { icon: "flag" as const, iconColor: color.accent } : guild ? { icon: "shield" as const, iconColor: color.info }
    : event.kind === "season_start" ? { icon: "trophy" as const, iconColor: color.accent } : null;
  return (
    <View testID={`inbox-${event.kind}`} style={first ? undefined : styles.next}>
      <FlatRow
        ruled
        small
        height={ground ? 79 : pending ? 76 : 72}
        {...(icon ? { ...icon, iconSize: 24 }
          // design/pets T13: the unicorn's face, 33 pt wide.
          : { leading: event.kind === "pet_back" ? <PetImage art="face" cell={1.74} /> : <PlayerPortrait look={event.look} /> })}
        title={text.title}
        detail={detail}
        accessibilityLabel={`${text.title}. ${detail.join(", ")}${event.read ? "" : ". Unread"}`}
        onPress={onOpen}
      />
      {pending ? (
        <View style={styles.actions}>
          <Button label="Accept" onPress={() => onRespond(true)} style={styles.grow} />
          <Button variant="secondary" label="Decline" onPress={() => onRespond(false)} style={styles.grow} />
        </View>
      ) : null}
    </View>
  );
}

/** SOC-02: what changed, who holds it now and what stays yours. Shows the ground as it is now, not as it was. */
export function LossDetailScreen({ id }: { id: string }) {
  const router = useRouter();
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
    router.navigate("/");
  };
  const owner = detail?.cells.find(([, name]) => name)?.[1] ?? null;
  // The event's own area counts ground the player never revealed too; the cells are only the revealed part.
  const takenArea = detail?.event.areaM2 ?? (shape ? areaOfCells(shape.taken.length) : 0);
  const who = detail?.event.actor ?? owner;
  if (view.data && !detail) return <UnavailableUpdate onOpenInbox={() => router.replace("/inbox")} />;
  return (
    <PushedScreen title="Territory changed" testID="loss-screen" onBack={() => router.back()}>
      {view.status === "loading" ? <AppText tone="textSecondary">Loading…</AppText> : null}
      {view.status === "offline" && !view.data ? <OfflineNotice what="this update" retry={() => void view.reload()} /> : null}
      {detail && shape ? (
        // design/journeys J05: when and how much, the claimed shape (only the changed zone, never routes or a
        // position), who holds it now, and what stays yours.
        <View style={styles.loss}>
          <AppText variant="setupStep" tone="textAccent" style={styles.kicker}>
            {`${formatArea(takenArea)}   /   ${ago(detail.event.at)}`.toUpperCase()}
          </AppText>
          <View style={styles.shape}>
            <ZoneImage
              card
              cells={shape.taken.length ? shape.taken : shape.regained}
              grid={{ columns: 24, rows: 14 }}
              height={200}
              label={`Shape of the changed zone, ${formatArea(takenArea)}`}
              testID="loss-shape"
            />
          </View>
          <AppText variant="promptTitle" align="center" accessibilityRole="header" style={styles.lossTitle}>
            {shape.regained.length && !shape.taken.length ? "You hold this ground again" : `${who ?? "Another player"} claimed this area`}
          </AppText>
          <AppText variant="explanation" tone="textSecondary" align="center" style={styles.lossLine}>
            You can still see the places you discovered. Only ownership changed.
          </AppText>
          <View style={styles.lossActions}>
            <Button label="Show on map" icon="map" disabled={!framing} onPress={showOnMap} />
            {!framing ? <AppText variant="caption" tone="textSecondary" align="center">None of this ground is on your revealed map.</AppText> : null}
            {detail.event.actor ? (
              <Button variant="secondary" label={`View ${detail.event.actor}’s profile`} onPress={() => router.push({ pathname: "/players/[name]", params: { name: detail.event.actor! } })} />
            ) : null}
          </View>
        </View>
      ) : null}
    </PushedScreen>
  );
}

/** design/journeys J06: an update that no longer exists (deleted, or its ground is gone from the revealed map). */
function UnavailableUpdate({ onOpenInbox }: { onOpenInbox: () => void }) {
  const router = useRouter();
  return (
    <PushedScreen title="Inbox" testID="loss-screen" onBack={() => router.back()}>
      <LandscapeState
        style={styles.unavailable}
        source={BACKDROP_STILLS.beacon}
        icon="mailOpen"
        title="Update unavailable"
        line="This update is no longer available."
        action={<Button variant="tonal" label="Open inbox" onPress={onOpenInbox} />}
      />
    </PushedScreen>
  );
}
export type { InboxPage };
const styles = StyleSheet.create({
  // design/journeys 35: the switch at the header's foot, "Today" 30 below it and its first row 22 lower; rows about
  // 6 apart, a request's answers 19 under it; "Earlier" 38 after the answers; "Show older" 42 after the last row.
  views: { marginHorizontal: -2 },
  first: { marginTop: 18 },
  later: { marginTop: 27 },
  todayRows: { marginTop: 21 },
  earlierRows: { marginTop: 17 },
  next: { marginTop: 7 },
  actions: { flexDirection: "row", gap: 12, marginTop: 19 },
  older: { alignItems: "center", justifyContent: "center", minHeight: 44, marginTop: 32 },
  grow: { flex: 1 },
  // design/journeys J05: the kicker 37 under the header, the shape 37 under it; the name 39 under the shape, the
  // line 29 under it; the actions 74 lower, 17 apart.
  loss: { flex: 1 },
  kicker: { marginTop: 37, lineHeight: 18, paddingHorizontal: 3 },
  shape: { marginTop: 37 },
  lossTitle: { marginTop: 39, lineHeight: 40, marginHorizontal: -4 },
  lossLine: { marginTop: 29, lineHeight: 18, paddingVertical: 16.5, paddingHorizontal: 2 },
  lossActions: { marginTop: 74, gap: 17 },
  // design/journeys J06: the beacon 74 under the header, the title just under it, the line 4 below, the button 28 lower.
  unavailable: { marginTop: 74 },
  quiet: { marginTop: 20 },
});
