// The Guild tab (design/journeys S20 and S21) opens with Frontier for members and solo players. Every state is
// explained: loading, offline, the wait after leaving.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { TabScreen } from "../navigation/TabScreen";
import { AppText, Button, FlatRow, HeaderIconButton, Icon, TextAction, TextField, color, haptics, journeys } from "../ui";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import { formatArea } from "../progressDisplay";
import { Notice, OfflineNotice } from "../social/parts";
import { ZoneImage } from "../territory/ZoneImage";
import { Emblem } from "./parts";
import { useLoad } from "../social/SocialProvider";
import { useGuild } from "./GuildProvider";
import { heldText, joinMessage, roleLabel, waitText, zoneCount, zonesText, OFFLINE_NOTE } from "./model";
import type { DiscoverHit, GuildRole, GuildState, Sort } from "./types";

export function GuildHome() {
  const { state, status, refresh } = useGuild();
  useFocusEffect(useCallback(() => void refresh(), [refresh]));
  if (!state) {
    return (
      <TabScreen title="Guild" testID="guild-screen">
        {status === "offline" ? (
          <OfflineNotice what="your guild" retry={() => void refresh()} />
        ) : (
          <AppText tone="textSecondary" accessibilityLiveRegion="polite">Loading…</AppText>
        )}
      </TabScreen>
    );
  }
  return state.guild ? <Overview state={state} offline={status === "offline"} /> : <Discover state={state} offline={status === "offline"} />;
}

function Discover({ state, offline }: { state: GuildState; offline: boolean }) {
  const router = useRouter();
  const { api, refresh } = useGuild();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("near");
  const [hits, setHits] = useState<DiscoverHit[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const rows = await api.discover(query.trim(), sort);
    setFailed(rows === null);
    if (rows) setHits(rows);
  }, [api, query, sort]);
  useEffect(() => {
    // Search waits for a pause in typing.
    const timer = setTimeout(() => void load(), query ? 350 : 0);
    return () => clearTimeout(timer);
  }, [load, query]);

  const waiting = state.waitMs > 0;
  const answer = async (inviteId: string, accept: boolean) => {
    setBusy(inviteId);
    const result = await api.respondInvite(inviteId, accept);
    setBusy(null);
    if (!result) setNote(OFFLINE_NOTE);
    else if (result.status === "joined") haptics.confirmed();
    else if (result.status !== "declined") setNote(joinMessage(result.status as never, state.waitMs));
    else setNote("");
    void refresh();
  };
  const cancel = async (requestId: string) => {
    setNote((await api.cancelRequest(requestId)) ? "" : OFFLINE_NOTE);
    void refresh();
    void load();
  };
  return (
    <TabScreen
      title="Guilds"
      testID="guild-screen"
      headerAccessory={(
        <View style={styles.create}>
          <TextAction label="Create guild" tone="textSuccess" disabled={waiting} onPress={() => router.push("/guild/create")} testID="create-guild" />
        </View>
      )}
    >
      {/* design/journeys S21: Frontier at 112, the search at 251, the order at 317 and the guilds from 391. */}
      <FrontierCard />
      {offline ? <OfflineNotice what="guilds" retry={() => void refresh()} /> : null}
      {waiting ? <Notice title="Waiting period" body={`You can join or create a guild in ${waitText(state.waitMs)}.`} /> : null}
      {note ? <AppText accessibilityLiveRegion="polite" tone="textSecondary">{note}</AppText> : null}
      {state.invites.map((invite) => (
        <View key={invite.inviteId} style={styles.invite} testID="guild-invite">
          <FlatRow
            leading={<Emblem id={invite.guild.emblem} width={44} />}
            title={`${invite.by ?? "A friend"} invited you to ${invite.guild.name}`}
            detail={`${invite.guild.members} members  ·  ${formatArea(invite.guild.areaM2)}`}
            accessibilityLabel={`View ${invite.guild.name}`}
            onPress={() => router.push({ pathname: "/guild/[id]", params: { id: invite.guild.id } })}
          />
          <View style={styles.inviteActions}>
            <Button variant="primary" label="Accept" disabled={waiting || busy === invite.inviteId} onPress={() => void answer(invite.inviteId, true)} style={styles.accept} />
            <TextAction label="Decline" tone="textPrimary" disabled={busy === invite.inviteId} onPress={() => void answer(invite.inviteId, false)} />
          </View>
        </View>
      ))}
      {state.pending.map((p) => (
        <View key={p.requestId} testID="guild-pending">
          <FlatRow
            leading={<Emblem id={p.guild.emblem} width={44} />}
            title={`Request sent to ${p.guild.name}`}
            detail="A Leader or Officer will answer."
            trailing={<TextAction label="Cancel" onPress={() => void cancel(p.requestId)} />}
          />
        </View>
      ))}
      <View style={styles.search}>
        <TextField label="Search guilds" hideLabel leadingIcon="search" placeholder="Search guilds" value={query} onChangeText={setQuery} autoCapitalize="none" autoCorrect={false} maxLength={24} testID="guild-search" />
      </View>
      <View style={styles.sort} accessibilityRole="tablist" accessibilityLabel="Order guilds">
        {([{ value: "near", label: "Near you" }, { value: "active", label: "Most active" }, { value: "new", label: "New" }] as const).map((o) => {
          const on = o.value === sort;
          return (
            <Pressable key={o.value} accessibilityRole="tab" accessibilityState={{ selected: on }} aria-selected={on}
              onPress={() => { haptics.selection(); setSort(o.value); }} style={[styles.sortOption, on && styles.sortOn]}>
              <AppText variant="sortLabel" tone={on ? "textSuccess" : "textSecondary"}>{o.label}</AppText>
            </Pressable>
          );
        })}
      </View>
      {failed && !hits ? <OfflineNotice what="guilds" retry={() => void load()} /> : null}
      {hits === null && !failed ? <AppText tone="textSecondary">Loading…</AppText> : null}
      {hits && hits.length === 0 ? (
        <Notice title={query ? "No guild with that name" : "No guilds yet"} body={query ? "Check the spelling or start a guild of your own." : "Be the first: start a guild and invite your friends."} />
      ) : null}
      <View style={styles.hits}>
        {hits?.map((guild) => (
          <DiscoverRow key={guild.id} guild={guild} onPress={() => router.push({ pathname: "/guild/[id]", params: { id: guild.id } })} />
        ))}
      </View>
    </TabScreen>
  );
}

/** design/journeys S20, S21: Frontier at the top of the Guild tab, in the Sunward landscape. */
function FrontierCard() {
  const router = useRouter();
  return (
    <Pressable testID="guild-frontier" accessibilityRole="button" accessibilityLabel="Frontier, view standings" onPress={() => router.push("/frontier")}
      style={({ pressed }) => [styles.frontier, pressed && styles.pressed]}>
      <Image source={BACKDROP_STILLS.sunward} resizeMode="cover" accessibilityIgnoresInvertColors
        style={[StyleSheet.absoluteFill, styles.frontierArt, { imageRendering: "pixelated" } as object]} />
      <View style={styles.frontierFade} />
      <AppText variant="frontierCard" style={styles.frontierWord}>Frontier</AppText>
      <View style={styles.frontierLink}>
        <Icon name="trophy" size={18} color={color.success} />
        <AppText variant="frontierLink" tone="textSuccess">View standings</AppText>
      </View>
      <View style={styles.frontierGo}>
        <Icon name="external" size={24} color={journeys.onAccent} />
      </View>
    </Pressable>
  );
}

/** design/journeys S21: a guild to join: crest, name, members and held area. */
function DiscoverRow({ guild, onPress }: { guild: DiscoverHit; onPress: () => void }) {
  const size = `${guild.members} ${guild.members === 1 ? "member" : "members"}`;
  const label = `${guild.name}, ${guild.members} members, ${formatArea(guild.areaM2)}${guild.requested ? ", request sent" : ""}`;
  return (
    <Pressable testID={`guild-row-${guild.name}`} accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [styles.hit, pressed && styles.pressed]}>
      <View style={styles.hitCrest}><Emblem id={guild.emblem} width={(48 * 16) / 19} /></View>
      <View style={styles.hitText}>
        <AppText variant="discoverName" numberOfLines={1}>{guild.name}</AppText>
        <View style={styles.hitMeta}>
          <AppText variant="introNote" tone="textSecondary">{size}</AppText>
          <View style={styles.metaDivider} />
          <AppText variant="introNote" tone="textSecondary">{formatArea(guild.areaM2)}</AppText>
          {guild.requested ? (
            <>
              <View style={styles.metaDivider} />
              <AppText variant="introNote" tone="textSuccess">Request sent</AppText>
            </>
          ) : null}
        </View>
      </View>
      <View style={styles.hitChevron}><Icon name="chevronRight" size={18} color={color.textSecondary} /></View>
      <View style={styles.hitRule} />
    </Pressable>
  );
}

const ROLE_TONE: Record<GuildRole, string> = { leader: journeys.gold, officer: journeys.info, member: journeys.textSecondary };

function Overview({ state, offline }: { state: GuildState; offline: boolean }) {
  const router = useRouter();
  const { api, refresh, ground: groundLoad } = useGuild();
  const guild = state.guild!;
  const viewLoad = useLoad(() => api.view(guild.id), `${guild.id}:${guild.areaM2}`);
  const view = viewLoad.data;
  const cells = useMemo(() => (groundLoad.data ? groundLoad.data.cells.map((c) => c[0]) : null), [groundLoad.data]);
  const roster = useMemo(() => (view && view.status === "ok" ? (view.roster ?? []) : []), [view]);
  const mine = roster.find((r) => r.you);
  const zones = useMemo(() => (cells ? zoneCount(cells) : 0), [cells]);
  const open = (tab: "about" | "members" | "territory") => router.push({ pathname: "/guild/[id]", params: { id: guild.id, tab } });
  const spec = { walker: "Walker", runner: "Runner", cyclist: "Cyclist" }[state.specialization ?? "walker"];
  const territoryNote = cells === null
    ? groundLoad.status === "offline" ? "Unavailable" : "Loading…"
    : cells.length > 0 ? "Revealed only" : "None revealed yet";
  return (
    <TabScreen
      title="Guild"
      testID="guild-screen"
      headerAccessory={<HeaderIconButton testID="guild-more" icon="more" size={24} accessibilityLabel="Guild details and options" onPress={() => open("about")} />}
    >
      {/* design/journeys S20: Frontier at 112, the guild at 246, the requests at 331, the figures at 411, the
          territory at 495 and the links from 608. */}
      <FrontierCard />
      <View style={styles.identity}>
        <View style={styles.crest}><Emblem id={guild.emblem} width={(64 * 16) / 19} label={`${guild.name} emblem`} /></View>
        <View style={styles.flex}>
          <AppText variant="guildHomeName" numberOfLines={1}>{guild.name}</AppText>
          {guild.description ? <AppText variant="guildMotto" tone="textSecondary" numberOfLines={1}>{guild.description}</AppText> : null}
        </View>
        {state.role ? (
          <View style={styles.role} accessible accessibilityLabel={`Your role: ${roleLabel[state.role]}, ${spec}`}>
            <AppText variant="roleChip" style={{ color: ROLE_TONE[state.role] }}>{roleLabel[state.role]}</AppText>
          </View>
        ) : null}
      </View>
      {offline ? <OfflineNotice what="your guild" retry={() => void refresh()} /> : null}
      {state.requests > 0 ? (
        <View style={styles.requests}>
          <FlatRow
            ruled
            height={56}
            testID="guild-requests-banner"
            icon="personAdd"
            title={`${state.requests} join ${state.requests === 1 ? "request" : "requests"}`}
            accessibilityLabel={`${state.requests} join requests waiting`}
            onPress={() => open("members")}
          />
        </View>
      ) : null}
      <View style={state.requests > 0 ? styles.figures : styles.figuresAlone}>
        {[
          { value: String(guild.members), label: "Members" },
          { value: heldText(guild.areaM2), label: "Guild territory" },
          { value: mine ? heldText(mine.areaM2) : "–", label: "You hold" },
        ].map((f) => (
          <View key={f.label} style={styles.figure} accessible accessibilityLabel={`${f.label}: ${f.value}`}>
            <AppText variant="guildFigure" align="center">{f.value}</AppText>
            <AppText variant="roundMeta" tone="textSecondary" align="center">{f.label}</AppText>
          </View>
        ))}
      </View>
      {groundLoad.status === "offline" && <OfflineNotice what="guild territory" retry={() => void groundLoad.reload()} />}
      <View style={styles.well}>
        {cells && cells.length > 0 ? (
          <ZoneImage card grid={{ columns: 40, rows: 11 }} height={102} cells={cells} label={`Shape of your guild's ground that you have revealed, ${zonesText(zones)}`} />
        ) : null}
      </View>
      <View style={styles.links}>
        <FlatRow ruled height={56} testID="guild-territory-card" icon="map" title="Guild territory" value={territoryNote} onPress={() => open("territory")} />
        <View style={styles.members}>
          <FlatRow ruled height={56} testID="guild-members-card" icon="friends" title="Members" accessibilityLabel={`${guild.members} members`} onPress={() => open("members")} />
        </View>
      </View>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.75 },
  flex: { flex: 1, minWidth: 0 },
  invite: { gap: 4 },
  inviteActions: { flexDirection: "row", alignItems: "center", gap: 45, marginLeft: 60 },
  accept: { width: 135 },
  create: { paddingTop: 0 },
  // S20/S21: the card 358 × 112 at x 16, the word at 18/17, View standings at 20/58, the round arrow at 301/35.
  frontier: { height: 112, marginHorizontal: -4, borderRadius: 18, overflow: "hidden", backgroundColor: journeys.surface },
  frontierArt: { width: "100%", height: "100%" },
  frontierFade: { ...StyleSheet.absoluteFill, backgroundImage: `linear-gradient(90deg, ${journeys.background}f5, ${journeys.background}14)` } as object,
  frontierWord: { position: "absolute", left: 18, top: 17, height: 42 },
  frontierLink: { position: "absolute", left: 20, top: 58, height: 30, flexDirection: "row", alignItems: "center", gap: 10 },
  frontierGo: { position: "absolute", left: 301, top: 35, width: 42, height: 42, borderRadius: 21, backgroundColor: color.success, alignItems: "center", justifyContent: "center" },
  // S20 (the tab body adds 12 pt between blocks).
  identity: { marginTop: 10, height: 72, flexDirection: "row", alignItems: "flex-start" },
  crest: { width: 64, height: 64, marginTop: 8, marginLeft: -1, alignItems: "center" },
  role: { marginTop: 5, width: 82, height: 30, borderRadius: 10, backgroundColor: journeys.surface, alignItems: "center", justifyContent: "center" },
  requests: { marginTop: 1 },
  figures: { marginTop: 12, height: 60, marginHorizontal: -5, flexDirection: "row" },
  figuresAlone: { marginTop: 6, height: 60, marginHorizontal: -5, flexDirection: "row" },
  figure: { flex: 1 },
  well: { marginTop: 12, height: 102, borderRadius: 18, overflow: "hidden", backgroundColor: "#0a0c19" },
  links: { marginTop: -1 },
  members: { marginTop: 5 },
  // S21.
  search: { marginTop: 12, marginHorizontal: -1 },
  sort: { marginTop: 6, marginHorizontal: -1, flexDirection: "row", gap: 3 },
  sortOption: { width: 114, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  sortOn: { backgroundColor: journeys.rule },
  hits: { marginTop: 22 },
  hit: { height: 82, flexDirection: "row", alignItems: "flex-start" },
  hitCrest: { width: 48, height: 48, marginLeft: 3, alignItems: "center" },
  hitText: { flex: 1, marginLeft: 18, minWidth: 0 },
  hitMeta: { flexDirection: "row", alignItems: "center", height: 22 },
  metaDivider: { width: 1, height: 14, marginHorizontal: 10, backgroundColor: journeys.textSecondary, opacity: 0.52 },
  hitChevron: { marginTop: 15, marginRight: 5 },
  hitRule: { position: "absolute", left: 69, right: 5, top: 68, height: 1, backgroundColor: journeys.rule },
});
