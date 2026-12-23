// Another player's profile (SOC-14): a visit to their camp (design/places activity 23 to 26).
// The read is `player_profile` (docs/m6-social.md): display name, look, scene, honor shelf, named companion, relation, guild and, for
// friends only, level, start year and shared adventures. The league comes from `profile_league` (LEAGUES-12/13): the
// player's current tier only when they let you see it; it never opens their race. The guild comes only for friends and
// fellow members (decision 11), so a stranger's missing guild is unknown and nothing is said about it.
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { FireMessage } from "../activity/FireMessage";
import { modeLabel } from "../activityMode";
import { normalizeAvatar } from "../avatar/appearance";
import { useGuild } from "../guild/GuildProvider";
import { knownPet } from "../pets/art";
import { CampFacts, PetTag, ShelfLabel, UNDER_CAMP, campArt, campGround, clearing, guildMark, type Fact } from "../places/Camp";
import { PlaceNavHeader, PlaceScreen, UnderScene, useLargeText } from "../places/PlaceScreen";
import { scoreboardApi } from "../scoreboard/api";
import { leagueTier } from "../scoreboard/leagueTier";
import { AppText, Appear, BlockHead, Button, FlatRow, Icon, LeagueBadge, LoadingText, ModeArt, color, layout, usePlaceTheme } from "../ui";
import { ago, cardStats } from "./model";
import { ActionMenu, SharedZone, confirmRemoveFriend } from "./parts";
import { useCardSession, useLoad, useSocial } from "./SocialProvider";
import { useSafety } from "./useSafety";
import type { Card, Profile } from "./types";

/** Where the profile was opened from: a territory on the map or anywhere else. */
export type ProfileOrigin = "territory" | "other";

export function PlayerProfileScreen({ name, from = "other" }: { name: string; from?: ProfileOrigin }) {
  const session = useCardSession();
  return session === null ? null : <PlayerProfile name={name} from={from} key={`${name}:${session}`} />;
}

function PlayerProfile({ name, from }: { name: string; from: ProfileOrigin }) {
  const router = useRouter();
  const { api } = useSocial();
  const ownGuild = useGuild().state?.guild ?? null;
  const view = useLoad(() => api.profile(name), name);
  const account = useAccountId();
  const leagueLoad = useLoad(() => scoreboardApi(account).profileLeague(name), `league:${account}:${name}`);
  const league = leagueLoad.data?.status === "ok" ? leagueTier(leagueLoad.data.tier) : null;
  const safety = useSafety(() => router.back());
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const large = useLargeText();
  const profile = view.data;
  const ok = profile && profile.status === "ok" ? profile : null;
  const back = () => (router.canGoBack() ? router.back() : router.navigate("/"));

  const act = async (run: () => Promise<unknown>) => {
    setBusy(true);
    try {
      setNotice((await run()) ? "" : "Can’t reach Wayborn. Nothing changed.");
      await view.reload();
    } finally {
      setBusy(false);
    }
  };
  const remove = async (friendshipId: string) => {
    if (!(await confirmRemoveFriend())) return;
    if ((await api.remove(friendshipId))?.status === "ok") router.back();
    else setNotice("Couldn’t remove this friend. Check your connection and try again.");
  };
  const openGuild = (guild: { id: string }) =>
    guild.id === ownGuild?.id ? router.navigate("/guild") : router.push({ pathname: "/guild/[id]", params: { id: guild.id, from: "profile" } });

  if (!ok)
    // Nobody camps here (26): the player is blocked, removed or renamed, still loading, or out of reach.
    return (
      <PlaceScreen testID="player-screen" place="camp" headerPlace="camp" ground={campGround} art={clearing} contentKey="nobody"
        header={<PlaceNavHeader title={profile ? (from === "territory" ? "Territory" : "Player") : name} playerName={!profile} onBack={back} />}>
        {(bottom) => (
          <UnderScene from={UNDER_CAMP} headerEnd={100} bottom={bottom}>
            {view.status === "loading" ? <View style={styles.loading}><LoadingText /></View> : null}
            {view.status === "offline" && !profile ? (
              <FireMessage title="Can’t reach Wayborn" line="Connect to the internet to load this profile." style={styles.message}
                action={<Button icon="retry" label="Try again" onPress={() => void view.reload()} />} />
            ) : null}
            {profile ? (
              <FireMessage pixel testID="profile-unavailable" title="Profile unavailable" style={styles.message}
                line={from === "territory" ? "You can still explore this area and see the ground you’ve discovered." : "This player can’t be shown."}
                action={from === "territory" ? <Button label="Back to map" icon="map" onPress={back} /> : undefined} />
            ) : null}
          </UnderScene>
        )}
      </PlaceScreen>
    );

  return (
    <PlaceScreen testID="player-screen" place="camp" headerPlace="camp" ground={campGround} contentKey="camp"
      art={campArt({ look: normalizeAvatar(ok.look), backdrop: ok.backdrop, pet: ok.pet, shelf: ok.shelf?.length ? ok.shelf : null })}
      header={
        <PlaceNavHeader title={ok.name} playerName onBack={back} accessory={
          <ActionMenu
            filled
            label={`More for ${ok.name}`}
            title={ok.name}
            items={[
              ...(ok.relation === "friend" && ok.friendshipId
                ? [{ label: "Remove friend", icon: "personRemove" as const, onPress: () => void remove(ok.friendshipId!) }]
                : []),
              { label: "Block", icon: "block", destructive: true, onPress: () => void safety.block(ok.name, ok.relation === "friend") },
              { label: "Report", icon: "flag", onPress: () => safety.report(ok.name, ok.look) },
            ]}
          />
        } />
      }>
      {(bottom) => {
        const guild = ok.guild;
        const facts: Fact[] = [
          ...(guild ? [{ key: "guild", kind: "Guild", testID: "profile-guild", label: `Guild: ${guild.name}`, hint: "Opens the guild", text: guild.name, onPress: () => openGuild(guild), mark: guildMark(guild.emblem) }] : []),
          ...(league ? [{ key: "league", kind: "League", testID: "profile-league", label: `${league.name} League`, text: ok.relation === "friend" && guild ? league.name : `${league.name} League`,
            mark: (size: number) => <LeagueBadge ladder="player" tier={league.rank} size={size + 10} label={false} /> }] : []),
          ...(ok.relation === "friend" ? [{ key: "friend", kind: "Connection", testID: "profile-connection", label: "You are friends", text: "Friends", mark: () => <Icon name="friends" size={20} color={color.success} /> }] : []),
        ];
        const message = notice || safety.message;
        return (
          <UnderScene from={UNDER_CAMP} headerEnd={100} bottom={bottom}>
            {ok.shelf?.length ? <ShelfLabel shelf={ok.shelf} /> : null}
            {knownPet(ok.pet) ? <PetTag name={ok.petName ?? "Unicorn"} /> : null}
            {facts.length ? <CampFacts facts={facts} large={large} /> : null}
            {message ? <AppText accessibilityLiveRegion="polite" tone={notice ? "textDanger" : "textSecondary"} align="center" style={styles.notice}>{message}</AppText> : null}
            {ok.relation === "friend" ? <Shared profile={ok} /> : (
              <Stranger profile={ok} alone={!facts.length} busy={busy} onAdd={() => void act(() => api.request(ok.name))}
                onAccept={ok.friendshipId ? () => void act(() => api.respond(ok.friendshipId!, true)) : undefined} />
            )}
            {safety.picker}
          </UnderScene>
        );
      }}
    </PlaceScreen>
  );
}

type Known = Extract<Profile, { status: "ok" }>;

/** 23: what a friend lets you see. */
function Shared({ profile }: { profile: Known }) {
  const totals = [
    { value: String(profile.level ?? 1), label: "Level" },
    { value: profile.since ? String(profile.since) : "–", label: "Since" },
    { value: String(profile.sharedCount ?? 0), label: "Shared" },
  ];
  const cards = profile.cards ?? [];
  return (
    <Appear>
      <View style={styles.totals}>
        {totals.map(({ value, label }) => (
          <View key={label} style={styles.total} accessible accessibilityLabel={`${label}: ${value}`}>
            <AppText variant="campTotal" align="center" numberOfLines={1}>{value}</AppText>
            <AppText variant="adventureUnit" tone="textSecondary" align="center" numberOfLines={1}>{label}</AppText>
          </View>
        ))}
      </View>
      <View style={styles.sharedHead}><BlockHead large title="Shared with friends" /></View>
      {cards.length ? cards.map((card, i) => <SharedRow key={card.id} card={card} last={i === cards.length - 1} />)
        : <AppText variant="placeLine" tone="textSecondary" style={styles.nothing}>Nothing shared yet.</AppText>}
    </Appear>
  );
}

/** One adventure a friend shared: its mode, "3 ha · 38 min" and the shape of its zone when it has one. */
function SharedRow({ card, last }: { card: Card; last: boolean }) {
  const stats = cardStats(card);
  const facts = [stats.area ?? stats.distance, stats.duration];
  return (
    <FlatRow testID="friend-card" ruled small rule={!last} ruleInset={54} height={64} leading={<ModeArt mode={card.mode} size={40} />}
      title={modeLabel(card.mode)} detail={facts.join("  ·  ")} trailing={<SharedZone card={card} />}
      accessibilityLabel={`${modeLabel(card.mode)}, ${facts.join(", ")}, shared ${ago(card.sharedAt)}`} />
  );
}

/** 24, 25: someone who is not a friend yet. */
function Stranger({ profile, alone, busy, onAdd, onAccept }: { profile: Known; alone: boolean; busy: boolean; onAdd: () => void; onAccept?: () => void }) {
  const place = usePlaceTheme();
  return (
    <Appear style={styles.stranger}>
      <View style={[styles.lock, { marginTop: alone ? 50 : 36, backgroundColor: place?.surface }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Icon name="lock" size={23} color={place?.icon} />
      </View>
      <AppText variant="campPrivate" align="center" accessibilityRole="header" style={styles.privateTitle}>Only friends see shared adventures</AppText>
      <AppText variant="placeLine" tone="textSecondary" align="center" style={styles.privateLine}>
        {`Add ${profile.name} to see their level and the adventures they choose to share.`}
      </AppText>
      <View style={[styles.room, !alone && styles.roomUnderFacts]} />
      {profile.relation === "none" ? <Button label="Add friend" icon="personAdd" loading={busy} onPress={onAdd} style={styles.button} />
        : profile.relation === "incoming" && onAccept ? <Button label="Accept request" icon="personAdd" loading={busy} onPress={onAccept} style={styles.button} />
        : <Button variant="secondary" label="Request sent" icon="check" disabled onPress={() => undefined} style={styles.button} />}
    </Appear>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: 24 },
  message: { marginHorizontal: -layout.screenMargin, paddingTop: 30 },
  notice: { marginTop: 12 },
  // The totals at 478, "Shared with friends" at 548, rows 64 apart from 584.
  totals: { flexDirection: "row", marginTop: 18 },
  total: { flex: 1, gap: 1 },
  sharedHead: { marginTop: 24, marginBottom: 6 },
  nothing: { paddingVertical: 12 },
  // The lock at 496 (466 without facts), the title 16 under it, the line 11 lower, the button at 684 where there is room.
  stranger: { flexGrow: 1 },
  lock: { width: 56, height: 56, borderRadius: 28, alignSelf: "center", alignItems: "center", justifyContent: "center" },
  privateTitle: { marginTop: 16 },
  privateLine: { marginTop: 11, maxWidth: 270, alignSelf: "center" },
  room: { flexGrow: 1, minHeight: 18, maxHeight: 71 },
  roomUnderFacts: { maxHeight: 41 },
  button: { minHeight: 50 },
});
