// Another player's profile (SOC-14): a visit to their camp (design/places activity 23 to 26).
// The read is `player_profile` (docs/m6-social.md): display name, look, scene, companion, relation, guild and, for
// friends only, level, start year and shared adventures. The league comes from `profile_league` (LEAGUES-12/13): the
// player's current tier only when they let you see it; it never opens their race. The guild comes only for friends and
// fellow members (decision 11), so a stranger's missing guild is unknown and nothing is said about it.
import { useState, type ReactNode } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { FireMessage } from "../activity/FireMessage";
import { modeLabel } from "../activityMode";
import { normalizeAvatar } from "../avatar/appearance";
import { largeSprite } from "../avatar/sprites";
import { useGuild } from "../guild/GuildProvider";
import { Emblem, isEmblem } from "../guild/parts";
import { PetImage } from "../pets/PetArt";
import { knownPet } from "../pets/art";
import { pixelated } from "../places/Paper";
import { PlaceNavHeader, PlaceScreen, useSceneScale, type PlaceArt } from "../places/PlaceScreen";
import type { BackdropId } from "../progression/rules";
import { scoreboardApi } from "../scoreboard/api";
import { leagueTier } from "../scoreboard/leagueTier";
import { knownBackdrop } from "../showcase/CharacterShowcase";
import { AppText, Appear, BlockHead, Button, FlatRow, Icon, LeagueBadge, LoadingText, ModeArt, Tap, color, haptics, layout, places, usePlaceTheme } from "../ui";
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
      <PlaceScreen testID="player-screen" place="camp" headerPlace="camp" ground={places.dusk} art={clearing} contentKey="nobody"
        header={<PlaceNavHeader title={profile ? (from === "territory" ? "Territory" : "Player") : name} playerName={!profile} onBack={back} />}>
        {({ inset, banner }) => (
          <Under bottom={inset + banner}>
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
          </Under>
        )}
      </PlaceScreen>
    );

  return (
    <PlaceScreen testID="player-screen" place="camp" headerPlace="camp" ground={places.dusk} contentKey="camp"
      art={{ ...camps[knownBackdrop(ok.backdrop)], children: () => <Resident profile={ok} /> }}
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
      {({ inset, banner }) => {
        const facts = [
          ok.guild ? <GuildFact key="guild" guild={ok.guild} onPress={() => openGuild(ok.guild!)} /> : null,
          league ? (
            <Fact key="league" testID="profile-league" label={`${league.name} League`} mark={<LeagueBadge ladder="player" tier={league.rank} size={32} label={false} />}
              text={ok.relation === "friend" && ok.guild ? league.name : `${league.name} League`} />
          ) : null,
          ok.relation === "friend" ? <Fact key="friend" testID="profile-connection" label="You are friends" mark={<Icon name="friends" size={20} color={color.success} />} text="Friends" /> : null,
        ].filter((fact) => fact !== null);
        const message = notice || safety.message;
        return (
          <Under bottom={inset + banner}>
            {facts.length ? <View style={styles.facts}>{facts}</View> : null}
            {message ? <AppText accessibilityLiveRegion="polite" tone={notice ? "textDanger" : "textSecondary"} align="center" style={styles.notice}>{message}</AppText> : null}
            {ok.relation === "friend" ? <Shared profile={ok} /> : (
              <Stranger profile={ok} alone={!facts.length} busy={busy} onAdd={() => void act(() => api.request(ok.name))}
                onAccept={ok.friendshipId ? () => void act(() => api.respond(ok.friendshipId!, true)) : undefined} />
            )}
            {safety.picker}
          </Under>
        );
      }}
    </PlaceScreen>
  );
}

type Known = Extract<Profile, { status: "ok" }>;

/** The words start where the camp's ground ends. */
function Under({ bottom, children }: { bottom: number; children: ReactNode }) {
  const scale = useSceneScale();
  return <View style={[styles.under, { paddingTop: (416 - 100) * scale, paddingBottom: bottom + 16 }]}>{children}</View>;
}

/** The player as they look now, and their companion, in front of the tent. */
function Resident({ profile }: { profile: Known }) {
  const scale = useSceneScale();
  const at = (left: number, top: number, width: number, height: number) => ({ position: "absolute" as const, left: left * scale, top: top * scale, width: width * scale, height: height * scale });
  return (
    <>
      <Image source={largeSprite(normalizeAvatar(profile.look))} resizeMode="stretch" accessibilityIgnoresInvertColors style={[at(149, 284, 84, 104), pixelated]} />
      {knownPet(profile.pet) ? (
        <>
          <Image source={petShadow} resizeMode="stretch" style={[at(251, 372, 92, 20), pixelated]} />
          <PetImage art="big" cell={4 * scale} style={{ position: "absolute", left: 241 * scale, top: 276 * scale }} />
        </>
      ) : null}
    </>
  );
}

function Fact({ mark, text, label, testID, hint, onPress }: { mark: ReactNode; text: string; label: string; testID: string; hint?: string; onPress?: () => void }) {
  const place = usePlaceTheme();
  return (
    <Tap testID={testID} press="control" disabled={!onPress} accessibilityRole={onPress ? "button" : "text"} accessibilityLabel={label} accessibilityHint={hint}
      onPress={() => {
        haptics.selection();
        onPress?.();
      }}
      style={[styles.fact, { backgroundColor: place?.surface }]}>
      {mark}
      <AppText variant="rowTitle" chrome numberOfLines={1} style={styles.shrink}>{text}</AppText>
    </Tap>
  );
}
const GuildFact = ({ guild, onPress }: { guild: NonNullable<Known["guild"]>; onPress: () => void }) => (
  <Fact testID="profile-guild" label={`Guild: ${guild.name}`} hint="Opens the guild" text={guild.name} onPress={onPress}
    mark={isEmblem(guild.emblem) ? <Emblem id={guild.emblem} width={22} /> : <Icon name="shield" size={20} color={color.textPrimary} />} />
);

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

const petShadow: ImageSourcePropType = require("../../assets/places/activity/shadow-pet.png");
const scene = (source: ImageSourcePropType, above: string): PlaceArt => ({ source, above, width: 392, height: 424, anchor: 100, scrolls: true });
const camps: Record<BackdropId, PlaceArt> = {
  sunward: scene(require("../../assets/places/activity/camp-sunward.png"), "#273369"),
  beacon: scene(require("../../assets/places/activity/camp-beacon.png"), "#11193e"),
  frost: scene(require("../../assets/places/activity/camp-frost.png"), "#101635"),
  bloom: scene(require("../../assets/places/activity/camp-bloom.png"), "#3b4151"),
  harvest: scene(require("../../assets/places/activity/camp-harvest.png"), "#2f5178"),
  hollow: scene(require("../../assets/places/activity/camp-hollow.png"), "#0c0c22"),
};
const clearing = scene(require("../../assets/places/activity/camp-gone.png"), "#101635");

const styles = StyleSheet.create({
  under: { flexGrow: 1, paddingHorizontal: layout.screenMargin },
  loading: { marginTop: 24 },
  message: { marginHorizontal: -layout.screenMargin, paddingTop: 30 },
  notice: { marginTop: 12 },
  shrink: { flexShrink: 1 },
  // The facts at 416, 44 high and 7 apart; the totals at 478, "Shared with friends" at 548, rows 64 apart from 584.
  facts: { flexDirection: "row", gap: 7 },
  fact: { flex: 1, minHeight: 44, borderRadius: 14, flexDirection: "row", gap: 8, paddingHorizontal: 10, alignItems: "center", justifyContent: "center" },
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
