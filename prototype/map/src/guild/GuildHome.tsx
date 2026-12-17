// The Guild tab (design/simplicity 07 and 08) includes Weekly Frontier for members and solo players. Every state
// is explained: loading, offline, the wait after leaving.
import { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { competitionApi } from "../competition/api";
import { useWalkSession } from "../WalkSession";
import { TabScreen } from "../navigation/TabScreen";
import { AppText, Button, Figures, FlatRow, GlassRoundButton, Rule, Segmented, TextAction, TextField, color, haptics, radius } from "../ui";
import { formatArea } from "../progressDisplay";
import { Notice, OfflineNotice } from "../social/parts";
import { ZoneImage } from "../territory/ZoneImage";
import { Emblem, GuildRow } from "./parts";
import { useLoad } from "../social/SocialProvider";
import { useGuild } from "./GuildProvider";
import { heldText, joinMessage, roleLabel, waitText, zoneCount, zonesText, OFFLINE_NOTE } from "./model";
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
      title="Guilds"
      testID="guild-screen"
      headerAccessory={(
        <View style={styles.create}>
          <TextAction label="Create guild" disabled={waiting} onPress={() => router.push("/guild/create")} testID="create-guild" />
        </View>
      )}
    >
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
      <View style={styles.sort}>
        <Segmented<Sort>
          label="Order guilds"
          value={sort}
          onChange={setSort}
          options={[{ value: "near", label: "Near you" }, { value: "active", label: "Most active" }, { value: "new", label: "New" }]}
        />
      </View>
      {failed && !hits ? <OfflineNotice what="guilds" retry={() => void load()} /> : null}
      {hits === null && !failed ? <AppText tone="textSecondary">Loading…</AppText> : null}
      {hits && hits.length === 0 ? (
        <Notice title={query ? "No guild with that name" : "No guilds yet"} body={query ? "Check the spelling or start a guild of your own." : "Be the first: start a guild and invite your friends."} />
      ) : null}
      <View style={styles.hits}>
        {hits?.map((guild) => (
          <GuildRow key={guild.id} guild={guild} requested={guild.requested} onPress={() => router.push({ pathname: "/guild/[id]", params: { id: guild.id } })} />
        ))}
      </View>
      <Rule style={styles.hitsRule} />
      <FlatRow testID="guild-frontier" icon="flag" title="Weekly Frontier" height={72} onPress={() => router.push("/frontier")} />
    </TabScreen>
  );
}

function Overview({ state, offline }: { state: GuildState; offline: boolean }) {
  const router = useRouter();
  const { api, refresh, ground: groundLoad } = useGuild();
  const guild = state.guild!;
  const account = useAccountId();
  const { current } = useWalkSession().walks.frontier;
  const round = useLoad(async () => current ? competitionApi(account).mine(current.id) : null, `${account}:${current?.id}`);
  const score = round.data?.guild;
  // The live place and score while a round runs; nothing otherwise.
  const frontier = !offline && current && round.status === "ready" && round.data?.status === "ok" && round.data.competition.id === current.id &&
    score?.id === guild.id && score.rank && score.points !== null
    ? `#${score.rank} · ${score.points} pts` : undefined;
  const viewLoad = useLoad(() => api.view(guild.id), `${guild.id}:${guild.areaM2}`);
  const view = viewLoad.data;
  const cells = useMemo(() => (groundLoad.data ? groundLoad.data.cells.map((c) => c[0]) : null), [groundLoad.data]);
  const roster = useMemo(() => (view && view.status === "ok" ? (view.roster ?? []) : []), [view]);
  const mine = roster.find((r) => r.you);
  const zones = useMemo(() => (cells ? zoneCount(cells) : 0), [cells]);
  const open = (tab: "about" | "members" | "territory") => router.push({ pathname: "/guild/[id]", params: { id: guild.id, tab } });
  const spec = { walker: "Walker", runner: "Runner", cyclist: "Cyclist" }[state.specialization ?? "walker"];
  const standing = [state.role ? roleLabel[state.role] : null, spec].filter(Boolean).join("  ·  ");
  const territoryNote = cells === null
    ? groundLoad.status === "offline" ? "Preview unavailable" : "Loading…"
    : cells.length > 0 ? "Revealed zones only" : "No guild ground in your revealed map yet";
  return (
    <TabScreen
      title={guild.name}
      testID="guild-screen"
      headerAccessory={<GlassRoundButton testID="guild-more" icon="more" accessibilityLabel="Guild details and options" onPress={() => open("about")} />}
    >
      <View style={styles.identity}>
        <Emblem id={guild.emblem} width={72} label={`${guild.name} emblem`} />
        <View style={styles.flex}>
          {guild.description ? <AppText variant="blockHeading" numberOfLines={2}>{guild.description}</AppText> : null}
          <AppText variant="rowDetail" tone="textSecondary">{standing}</AppText>
        </View>
      </View>
      {offline ? <OfflineNotice what="your guild" retry={() => void refresh()} /> : null}
      {state.requests > 0 ? (
        <View style={styles.requests}>
          <FlatRow
            testID="guild-requests-banner"
            icon="personAdd"
            title={`${state.requests} join ${state.requests === 1 ? "request" : "requests"}`}
            accessibilityLabel={`${state.requests} join requests waiting`}
            onPress={() => open("members")}
          />
        </View>
      ) : null}
      <Rule />
      <View style={styles.figures}>
        <Figures
          items={[
            { value: String(guild.members), label: "Members" },
            { value: heldText(guild.areaM2), label: "Guild territory" },
            { value: mine ? heldText(mine.areaM2) : "–", label: "You hold" },
          ]}
        />
      </View>
      {groundLoad.status === "offline" && <OfflineNotice what="guild territory" retry={() => void groundLoad.reload()} />}
      {cells && cells.length > 0 ? (
        <ZoneImage cells={cells} label={`Shape of your guild's ground that you have revealed, ${zonesText(zones)}`} />
      ) : (
        <View style={styles.emptyShape} />
      )}
      <View style={styles.links}>
        <View style={styles.territory}>
          <FlatRow testID="guild-territory-card" icon="map" title="Guild territory" detail={territoryNote} height={72} onPress={() => open("territory")} />
        </View>
        <FlatRow testID="guild-members-card" icon="friends" title="Members" accessibilityLabel={`${guild.members} members`} height={68} onPress={() => open("members")} />
        <FlatRow testID="guild-frontier" icon="flag" title="Weekly Frontier" value={frontier} height={68} onPress={() => router.push("/frontier")} />
      </View>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  // Spacing from the approved frames 07 and 08; the screen adds 12 between blocks.
  flex: { flex: 1, gap: 7 },
  invite: { gap: 4 },
  inviteActions: { flexDirection: "row", alignItems: "center", gap: 45, marginLeft: 60 },
  accept: { width: 135 },
  identity: { flexDirection: "row", alignItems: "center", gap: 19, marginTop: 7 },
  requests: { marginTop: 6 },
  figures: { paddingTop: 12, paddingBottom: 18 },
  links: { marginTop: -16 },
  territory: { marginBottom: 4 },
  create: { paddingTop: 10 },
  search: { marginTop: 12 },
  sort: { marginTop: 6 },
  hits: { marginTop: 8 },
  hitsRule: { marginTop: 20 },
  emptyShape: { aspectRatio: 32 / 12, borderRadius: radius.tile, backgroundColor: color.backgroundDeep },
});
