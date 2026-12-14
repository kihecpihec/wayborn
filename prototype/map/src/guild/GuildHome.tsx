// The Guild tab includes Weekly Frontier for members and solo players. Every state is explained: loading, offline, the wait after leaving.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { competitionApi } from "../competition/api";
import { useSeason } from "../competition/useSeason";
import { LinkRow } from "../competition/pieces";
import { TabScreen } from "../navigation/TabScreen";
import { AppText, Button, Card, Icon, RaisedSurface, Segmented, TextField, color, haptics } from "../ui";
import { formatArea } from "../progressDisplay";
import { Notice, OfflineNotice, Portrait } from "../social/parts";
import { ZoneImage } from "../territory/ZoneImage";
import { Emblem, GuildRow, RoleChip, SpecBadge } from "./parts";
import { loadGuildGround } from "./territory";
import { useLoad } from "../social/SocialProvider";
import { useGuild } from "./GuildProvider";
import { heldText, joinMessage, waitText, zoneCount, zonesText, OFFLINE_NOTE } from "./model";
import type { DiscoverHit, GuildState, Sort } from "./types";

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
      title="Discover"
      testID="guild-screen"
      headerAccessory={<Button variant="primary" label="Create guild" icon="flag" disabled={waiting} onPress={() => router.push("/guild/create")} testID="create-guild" />}
    >
      <RaisedSurface><LinkRow title="Weekly Frontier" icon="flag" detail="Standings, seasons and rewards" onPress={()=>router.push("/frontier")}/></RaisedSurface>
      {offline ? <OfflineNotice what="guilds" retry={() => void refresh()} /> : null}
      {waiting ? <Notice title="Waiting period" body={`You can join or create a guild in ${waitText(state.waitMs)}.`} /> : null}
      {note ? <AppText accessibilityLiveRegion="polite" tone="textSecondary">{note}</AppText> : null}
      {state.invites.map((invite) => (
        <RaisedSurface key={invite.inviteId} style={styles.invite} testID="guild-invite">
          <Pressable accessibilityRole="button" accessibilityLabel={`View ${invite.guild.name}`} onPress={() => router.push({ pathname: "/guild/[id]", params: { id: invite.guild.id } })} style={styles.inviteHead}>
            <Emblem id={invite.guild.emblem} width={36} />
            <View style={styles.flex}>
              <AppText variant="cardTitle" numberOfLines={2}>{`${invite.by ?? "A friend"} invited you to ${invite.guild.name}`}</AppText>
              <AppText variant="caption" tone="textSecondary">{`${invite.guild.members} members · ${formatArea(invite.guild.areaM2)}`}</AppText>
            </View>
            <Icon name="chevronRight" size={18} color={color.textSecondary} />
          </Pressable>
          <View style={styles.inviteActions}>
            <Button variant="primary" label="Accept" disabled={waiting || busy === invite.inviteId} onPress={() => void answer(invite.inviteId, true)} />
            <Button variant="secondary" label="Decline" disabled={busy === invite.inviteId} onPress={() => void answer(invite.inviteId, false)} />
          </View>
        </RaisedSurface>
      ))}
      {state.pending.map((p) => (
        <RaisedSurface key={p.requestId} style={styles.invite} testID="guild-pending">
          <View style={styles.inviteHead}>
            <Emblem id={p.guild.emblem} width={32} />
            <View style={styles.flex}>
              <AppText variant="cardTitle" numberOfLines={1}>{`Request sent to ${p.guild.name}`}</AppText>
              <AppText variant="caption" tone="textSecondary">A Leader or Officer will answer.</AppText>
            </View>
            <Button variant="secondary" label="Cancel" onPress={() => void cancel(p.requestId)} />
          </View>
        </RaisedSurface>
      ))}
      <TextField label="Search guilds" leadingIcon="search" placeholder="Search guilds by name" value={query} onChangeText={setQuery} autoCapitalize="none" autoCorrect={false} maxLength={24} testID="guild-search" />
      <Segmented<Sort>
        label="Order guilds"
        value={sort}
        onChange={setSort}
        options={[{ value: "near", label: "Near you" }, { value: "active", label: "Most active" }, { value: "new", label: "New" }]}
      />
      {failed && !hits ? <OfflineNotice what="guilds" retry={() => void load()} /> : null}
      {hits === null && !failed ? <AppText tone="textSecondary">Loading…</AppText> : null}
      {hits && hits.length === 0 ? (
        <Notice title={query ? "No guild with that name" : "No guilds yet"} body={query ? "Check the spelling or start a guild of your own." : "Be the first: start a guild and invite your friends."} />
      ) : null}
      {hits?.map((guild) => (
        <GuildRow key={guild.id} guild={guild} nearYou={sort === "near" && guild.nearYou} requested={guild.requested} onPress={() => router.push({ pathname: "/guild/[id]", params: { id: guild.id } })} />
      ))}
      <AppText variant="caption" tone="textSecondary">Guilds show zones and totals only: never routes or where anyone is. One guild per player.</AppText>
    </TabScreen>
  );
}

function Overview({ state, offline }: { state: GuildState; offline: boolean }) {
  const router = useRouter();
  const { api, refresh } = useGuild();
  const guild = state.guild!;
  const account = useAccountId();
  const current = useSeason()?.current;
  const round = useLoad(async () => current ? competitionApi(account).mine(current.id) : null, `${account}:${current?.id}`);
  const score = round.data?.guild;
  const frontier = !offline && current && round.status === "ready" && round.data?.status === "ok" && round.data.competition.id === current.id &&
    score?.id === guild.id && score.rank && score.points !== null
    ? `#${score.rank} · ${score.points} pts` : "Standings, seasons and rewards";
  const viewLoad = useLoad(() => api.view(guild.id), `${guild.id}:${guild.areaM2}`);
  const groundLoad = useLoad(() => loadGuildGround(api), `${guild.id}:${guild.areaM2}`);
  const view = viewLoad.data;
  const cells = useMemo(() => (groundLoad.data ? groundLoad.data.cells.map((c) => c[0]) : null), [groundLoad.data]);
  const roster = useMemo(() => (view && view.status === "ok" ? (view.roster ?? []) : []), [view]);
  const mine = roster.find((r) => r.you);
  const zones = useMemo(() => (cells ? zoneCount(cells) : 0), [cells]);
  const open = (tab: "about" | "members" | "territory") => router.push({ pathname: "/guild/[id]", params: { id: guild.id, tab } });
  return (
    <TabScreen title={guild.name} testID="guild-screen" header={<OverviewHeader state={state} onMore={() => open("about")} />}>
      {offline ? <OfflineNotice what="your guild" retry={() => void refresh()} /> : null}
      {state.requests > 0 ? (
        <RaisedSurface style={styles.requestBanner}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${state.requests} join requests waiting`} onPress={() => open("members")} style={styles.requestRow} testID="guild-requests-banner">
            <Icon name="personAdd" size={22} color={color.accent} />
            <AppText variant="cardTitle" style={styles.flex}>{`${state.requests} join ${state.requests === 1 ? "request" : "requests"} waiting`}</AppText>
            <Icon name="chevronRight" size={18} color={color.textSecondary} />
          </Pressable>
        </RaisedSurface>
      ) : null}
      <RaisedSurface style={styles.stats}>
        <StatCell value={String(guild.members)} label="Members" />
        <StatCell value={heldText(guild.areaM2)} label="Guild territory" />
        <StatCell value={mine ? heldText(mine.areaM2) : "–"} label="You hold" />
      </RaisedSurface>
      <RaisedSurface><LinkRow title="Weekly Frontier" icon="flag" detail={frontier} onPress={()=>router.push("/frontier")}/></RaisedSurface>
      {groundLoad.status === "offline" && <OfflineNotice what="guild territory" retry={() => void groundLoad.reload()} />}
      <Card style={styles.territory}>
        <Pressable accessibilityRole="button" accessibilityLabel="Guild territory" onPress={() => open("territory")} testID="guild-territory-card">
          {cells && cells.length > 0 ? <ZoneImage cells={cells} label={`Shape of your guild's ground that you have revealed, ${zonesText(zones)}`} /> : <View style={styles.emptyShape} />}
          <View style={styles.territoryText}>

            <AppText variant="cardTitle">{cells?.length ? `${zones} ${zones === 1 ? "zone" : "zones"} on your map` : "Guild territory"}</AppText>
            <AppText variant="caption" tone="textSecondary">
              {cells === null ? groundLoad.status === "offline" ? "Preview unavailable" : "Loading…" : cells.length > 0 ? "Only ground you’ve discovered is shown. Routes stay private." : "No guild ground in your revealed map yet"}
            </AppText>
          </View>
        </Pressable>
      </Card>
      <Card style={styles.membersCard}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${guild.members} members`} onPress={() => open("members")} style={styles.membersRow} testID="guild-members-card">
          <View style={styles.faces}>
            {roster.slice(0, 4).map((r, i) => (
              <View key={r.name} style={{ marginLeft: i === 0 ? 0 : -14 }}><Portrait look={r.look} size={44} /></View>
            ))}
            {guild.members > 4 ? (
              <View style={[styles.more, { marginLeft: -14 }]}><AppText variant="captionStrong">{`+${guild.members - 4}`}</AppText></View>
            ) : null}
          </View>
          <View style={styles.flex}>
            <AppText variant="cardTitle" numberOfLines={1}>{`${guild.members} ${guild.members === 1 ? "member" : "members"}`}</AppText>
            <AppText variant="caption" tone="textSecondary">{guild.leader ? `Led by ${guild.leader.name}` : ""}</AppText>
          </View>
          <Icon name="chevronRight" size={18} color={color.textSecondary} />
        </Pressable>
      </Card>
    </TabScreen>
  );
}

function OverviewHeader({ state, onMore }: { state: GuildState; onMore: () => void }) {
  const guild = state.guild!;
  return (
    <View style={styles.header}>
      <Emblem id={guild.emblem} width={72} label={`${guild.name} emblem`} />
      <View style={styles.flex}>
        <AppText variant="largeTitle" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>{guild.name}</AppText>
        {guild.description ? <AppText variant="subtitle" tone="textSecondary" numberOfLines={2}>{guild.description}</AppText> : null}
        <View style={styles.chips}>
          {state.role ? <RoleChip role={state.role} /> : null}
          <SpecBadge spec={state.specialization ?? "walker"} />
        </View>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Guild details and options" hitSlop={10} onPress={onMore} style={styles.moreButton} testID="guild-more">
        <Icon name="more" size={22} color={color.textPrimary} />
      </Pressable>
    </View>
  );
}

const StatCell = ({ value, label }: { value: string; label: string }) => (
  <View style={styles.statCell} accessible accessibilityLabel={`${label}: ${value}`}>
    <AppText variant="stat" chrome>{value}</AppText>
    <AppText variant="caption" tone="textSecondary" chrome>{label}</AppText>
  </View>
);

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  invite: { padding: 14, gap: 12 },
  inviteHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  inviteActions: { flexDirection: "row", gap: 8 },
  header: { flexDirection: "row", alignItems: "flex-start", gap: 14, paddingHorizontal: 20, paddingTop: 4 },
  chips: { flexDirection: "row", gap: 8, marginTop: 8, flexWrap: "wrap" },
  moreButton: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: color.surfaceGlass },
  stats: { flexDirection: "row", padding: 16, justifyContent: "space-between" },
  statCell: { flex: 1, gap: 2 },
  requestBanner: { padding: 0 },
  requestRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  territory: { overflow: "hidden" },
  emptyShape: { aspectRatio: 32 / 12, backgroundColor: color.backgroundDeep },
  territoryText: { padding: 14, gap: 6, alignItems: "flex-start" },
  membersCard: { padding: 0 },
  membersRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  faces: { flexDirection: "row", alignItems: "center", flexShrink: 0 },
  more: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: color.surfaceCard, borderWidth: 2, borderColor: color.surfaceRaised },
});
