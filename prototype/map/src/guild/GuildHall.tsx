// Your guild's hall (design/places guild 01 to 06, 09 to 11, and navigation 2): its members on the carpet, its ground on
// the wall, its place in the league, and one tap to its members and territory.
import { useCallback, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { PlaceRow, at } from "../places/Camp";
import { PlaceScreen, UnderScene, useLargeText, useSceneScale } from "../places/PlaceScreen";
import { leagueRead, type League } from "../scoreboard/LeaguePanel";
import { AppText, HeaderIconButton, Icon, LeagueBadge, Pop, Tap, color, confirmAction, haptics, usePlaceTheme } from "../ui";
import { GuildAboutSheet } from "./AboutSheet";
import { takeGuildFocus } from "./guildFocus";
import { useGuild, useOwnGuild } from "./GuildProvider";
import { guildRace } from "./hall";
import { heldText, OFFLINE_NOTE, zoneCount, zonesText } from "./model";
import { StaleNote, useGuildReport } from "./parts";
import { UNDER, guildGround, hallArt } from "./scenes";
import type { GuildRole, GuildState, GuildSummary } from "./types";

const YOU_ARE: Record<GuildRole, string> = { leader: "You’re the Leader", officer: "You’re an Officer", member: "You’re a Member" };
const HEADER_END = 108;

/** The guild league as the server last told it, read again whenever the hall opens. */
function useGuildLeague() {
  const account = useAccountId();
  const [read, setRead] = useState<League | null>(null);
  useFocusEffect(useCallback(() => {
    let live = true;
    void leagueRead(account, true).then((next) => live && next && setRead(next), () => undefined);
    return () => {
      live = false;
    };
  }, [account]));
  return read;
}

export function GuildHall({ state, guild, offline }: { state: GuildState; guild: GuildSummary; offline: boolean }) {
  const router = useRouter();
  const large = useLargeText();
  const { api, refresh, ground } = useGuild();
  const { view, changed } = useOwnGuild();
  const [about, setAbout] = useState(false);
  const [note, setNote] = useState("");
  const report = useGuildReport(async (reason) => (await api.report(guild.id, reason))?.status === "ok");
  // A link to this guild (its door's route) opens the About sheet here.
  useFocusEffect(useCallback(() => {
    if (takeGuildFocus()) setAbout(true);
  }, []));
  const roster = useMemo(() => view?.roster ?? [], [view]);
  const mine = roster.find((entry) => entry.you);
  const cells = useMemo(() => (ground.data?.cells ?? []).map(([cell]) => cell), [ground.data]);

  const leave = async () => {
    const yes = await confirmAction({
      title: `Leave ${guild.name}?`,
      message: "You’ll need to wait 24 hours before joining or creating another guild.",
      confirmLabel: "Leave guild",
      cancelLabel: "Cancel",
      destructive: true,
    });
    if (!yes) return;
    const result = await api.leave();
    if (!result) return setNote(OFFLINE_NOTE);
    if (result.status === "transfer_first") return setNote("To leave, open a member’s options and choose Make Leader.");
    await refresh();
  };
  const disband = async () => {
    const yes = await confirmAction({
      title: `Disband ${guild.name}?`,
      message: "All members will lose their membership. You can’t undo this.",
      confirmLabel: "Disband guild",
      cancelLabel: "Cancel",
      destructive: true,
    });
    if (!yes) return;
    const result = await api.disband();
    if (!result) return setNote(OFFLINE_NOTE);
    await refresh();
  };

  const message = note || report.message;
  const staff = state.role === "leader" || state.role === "officer";
  const totals = [
    { value: String(guild.members), label: guild.members === 1 ? "Member" : "Members" },
    { value: heldText(guild.areaM2), label: "Guild territory" },
    { value: mine ? heldText(mine.areaM2) : "–", label: "You hold" },
  ];
  return (
    <PlaceScreen testID="guild-screen" place="hall" headerPlace="hall" ground={guildGround} contentKey={guild.id}
      art={hallArt({ guildId: guild.id, emblem: guild.emblem, roster, cells })}
      header={
        <View style={styles.header}>
          <View style={styles.grow}>
            <AppText variant="hallName" accessibilityRole="header" numberOfLines={1}>{guild.name}</AppText>
            {guild.description && !large ? <AppText variant="adventureWhen" tone="textSecondary" numberOfLines={1}>{guild.description}</AppText> : null}
          </View>
          <HeaderIconButton filled testID="guild-more" icon="more" accessibilityLabel={`About ${guild.name} and options`} onPress={() => setAbout(true)} />
        </View>
      }>
      {(bottom) => (
        <UnderScene from={UNDER.hall} headerEnd={HEADER_END} bottom={bottom}>
          {cells.length ? <WallMap label={`Shape of ${guild.name}'s ground inside your revealed map, ${zonesText(zoneCount(cells))}`} /> : null}
          <View style={large ? styles.totalsLarge : styles.totals}>
            {totals.map(({ value, label }) => (
              <View key={label} style={large ? styles.totalLarge : styles.total} accessible accessibilityLabel={`${label}: ${value}`}>
                <AppText variant="campTotal" numberOfLines={1} style={large && styles.last}>{value}</AppText>
                <AppText variant={large ? "placeLine" : "adventureUnit"} tone="textSecondary" numberOfLines={1}>{label}</AppText>
              </View>
            ))}
          </View>
          {offline ? <StaleNote retry={() => void changed()} /> : null}
          {message ? <AppText accessibilityLiveRegion="polite" tone="textSecondary" align="center" style={styles.note}>{message}</AppText> : null}
          <LeagueCard />
          {staff && state.requests > 0 ? (
            <Tap testID="guild-requests-row" accessibilityRole="button" accessibilityLabel={`Join requests, ${state.requests} waiting`} style={styles.requests}
              onPress={() => {
                haptics.selection();
                router.push("/guild/members");
              }}>
              <Requests count={state.requests} />
            </Tap>
          ) : staff ? <PlaceRow testID="guild-invite" icon="personAdd" title="Invite a friend" onPress={() => router.push("/guild/invite")} /> : null}
          <PlaceRow testID="guild-members" icon="friends" title="Members" value={state.role && !large ? YOU_ARE[state.role] : undefined}
            accessibilityLabel={["Members", state.role ? YOU_ARE[state.role] : null].filter(Boolean).join(", ")} onPress={() => router.push("/guild/members")} />
          <PlaceRow testID="guild-territory" icon="map" title="Guild territory" value={large || !ground.data ? undefined : cells.length ? "Revealed only" : "Nothing yet"} rule={false}
            onPress={() => router.push("/guild/territory")} />
          {view && state.role ? (
            <GuildAboutSheet view={view} role={state.role} open={about} onClose={() => setAbout(false)} onEdit={() => router.push("/guild/edit")}
              onReport={report.start} onLeave={() => void leave()} onDisband={() => void disband()} />
          ) : null}
          {report.picker}
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

/** What hangs on the wall, for assistive technology: the picture itself is silent. */
function WallMap({ label }: { label: string }) {
  const scale = useSceneScale();
  return <View testID="guild-ground" accessible accessibilityRole="image" accessibilityLabel={label} pointerEvents="none" style={at(scale, 111, 132 - HEADER_END, 168, 126)} />;
}

function Requests({ count }: { count: number }) {
  const place = usePlaceTheme()!;
  return (
    <>
      <View style={styles.requestIcon}><Icon name="personAdd" size={21} color={place.icon} /></View>
      <AppText variant="rewardTitle" style={styles.grow}>Join requests</AppText>
      <Pop><View style={styles.count}><AppText variant="noteValue" tone="textOnGold" chrome>{String(count)}</AppText></View></Pop>
      <Icon name="chevronRight" size={16} color={place.textSecondary} />
      <View style={[styles.requestRule, { backgroundColor: place.separator }]} />
    </>
  );
}

/** design/places navigation 2: the guild's place in its league. It opens that league on Frontier. */
function LeagueCard() {
  const router = useRouter();
  const place = usePlaceTheme()!;
  const { tier, title, line } = guildRace(useGuildLeague());
  return (
    <Tap press="card" testID="guild-league" accessibilityRole="button" accessibilityLabel={`${title}, ${line}`} accessibilityHint="Opens the guild league"
      onPress={() => {
        haptics.selection();
        router.navigate({ pathname: "/frontier", params: { section: "guilds" } });
      }}
      style={[styles.league, { backgroundColor: place.surface }]}>
      <View style={styles.badge}>{tier ? <LeagueBadge ladder="guild" tier={tier} size={42} label={false} /> : <Icon name="trophy" size={24} color={place.icon} />}</View>
      <View style={styles.grow}>
        <AppText variant="noteTitle" numberOfLines={1}>{title}</AppText>
        <AppText variant="noteExtra" tone="textAccent" numberOfLines={1}>{line}</AppText>
      </View>
      <Icon name="chevronRight" size={20} color={place.textSecondary} />
    </Tap>
  );
}

// The frame's y: the name 50, the totals 494, the league 546 to 602 (navigation 2), rows from 602 and 48 apart.
const styles = StyleSheet.create({
  grow: { flex: 1, minWidth: 0 },
  header: { minHeight: 58, marginTop: -2, paddingBottom: 2, paddingHorizontal: 20, flexDirection: "row", alignItems: "center", gap: 12 },
  totals: { flexDirection: "row", marginTop: 2 },
  total: { flex: 1, gap: 1, alignItems: "center" },
  totalsLarge: { marginTop: 14, gap: 12 },
  totalLarge: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", gap: 12 },
  last: { textAlign: "right" },
  note: { marginTop: 10 },
  league: { minHeight: 56, marginTop: 8, borderRadius: 14, paddingLeft: 12, paddingRight: 12, paddingVertical: 6, flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 2 },
  badge: { width: 42, minHeight: 42, alignItems: "center", justifyContent: "center" },
  requests: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 8 },
  requestIcon: { width: 27, paddingLeft: 6 },
  requestRule: { position: "absolute", left: 35, right: 1, bottom: 0, height: 1 },
  count: { minWidth: 26, height: 24, borderRadius: 12, paddingHorizontal: 7, alignItems: "center", justifyContent: "center", backgroundColor: color.accent },
});
