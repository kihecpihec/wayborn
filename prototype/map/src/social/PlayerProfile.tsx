// Another player's profile (SOC-14), laid out as design/journeys page 00:
//   M03 friend reached from their territory, T01/T02 a stranger's territory (with and without a guild),
//   36 a friend from anywhere else, J02 a stranger from search, T03 an owner whose profile is unavailable.
// The read is `player_profile` (docs/m6-social.md): display name, look, relation, guild and, for
// friends only, level, start year and shared adventures. The league pill comes from `profile_league`
// (LEAGUES-12/13): the player's current tier only when they let you see it; it never opens their race.
// The guild comes only for friends and fellow members (decision 11), so T02's "No guild" is never
// claimed for a stranger.
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Button, Figures, Icon, LandscapeHero, ModeArt, Rule, color } from "../ui";
import { normalizeAvatar } from "../avatar/appearance";
import { modeLabel } from "../activityMode";
import { useGuild } from "../guild/GuildProvider";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import { SilhouetteImage } from "../territory/ZoneImage";
import { FooterLink, GuildRow, LeaguePill, PairRow, ProfileScene } from "../profile/parts";
import { knownPet } from "../pets/art";
import { useAccountId } from "../AccountContext";
import { scoreboardApi } from "../scoreboard/api";
import { leagueTier } from "../scoreboard/leagueTier";
import { ago, cardStats, decodeSilhouette } from "./model";
import { ActionMenu, Notice, OfflineNotice, confirmRemoveFriend } from "./parts";
import { useCardSession, useLoad, useSocial } from "./SocialProvider";
import { useSafety } from "./useSafety";
import type { Card } from "./types";

/** Where the profile was opened from: a territory on the map, search, or anywhere else. */
export type ProfileOrigin = "territory" | "search" | "other";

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
  const friend = ok?.relation === "friend";
  const back = () => (router.canGoBack() ? router.back() : router.navigate("/"));

  // T03: the owner of the tapped ground can't be shown (blocked, removed or renamed).
  if (from === "territory" && profile && !ok) return <ProfileUnavailable onBack={back} />;

  const act = async (run: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await run();
      await view.reload();
    } finally {
      setBusy(false);
    }
  };
  const openGuild = (guild: { id: string }) =>
    guild.id === ownGuild?.id ? router.navigate("/guild") : router.push({ pathname: "/guild/[id]", params: { id: guild.id, from: "profile" } });

  return (
    <PushedScreen
      title={from === "territory" ? "Territory owner" : "Player profile"}
      testID="player-screen"
      onBack={back}
      accessory={ok ? (
        <ActionMenu
          label={`More for ${ok.name}`}
          title={ok.name}
          items={[
            ...(ok.relation === "friend" && ok.friendshipId
              ? [{ label: "Remove friend", icon: "personRemove" as const, onPress: async () => { if (!(await confirmRemoveFriend())) return;
                if ((await api.remove(ok.friendshipId!))?.status === "ok") router.back();
                else setNotice("Couldn’t remove this friend. Check your connection and try again."); } }]
              : []),
            { label: "Block", icon: "block", destructive: true, onPress: () => void safety.block(ok.name, ok.relation === "friend") },
            { label: "Report", icon: "flag", onPress: () => safety.report(ok.name, ok.look) },
          ]}
        />
      ) : undefined}
    >
      {view.status === "loading" ? <AppText tone="textSecondary">Loading…</AppText> : null}
      {view.status === "offline" && !profile ? <OfflineNotice what="this profile" retry={() => void view.reload()} /> : null}
      {notice ? <AppText accessibilityLiveRegion="polite" tone="textDanger">{notice}</AppText> : null}
      {profile && !ok ? <Notice title="Player not found" body="This player isn't available." /> : null}
      {ok ? (
        <View>
          <ProfileScene look={normalizeAvatar(ok.look)} backdrop={ok.backdrop} pet={knownPet(ok.pet)} raised={!!league}>
            {league ? <LeaguePill tier={league} /> : null}
          </ProfileScene>
          <View style={styles.name}>
            <AppText variant="playerName" align="center" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
              {ok.name}
            </AppText>
          </View>
          {friend ? (
            <>
              <View style={styles.pair}>
                <PairRow
                  guild={ok.guild}
                  onGuild={ok.guild ? () => openGuild(ok.guild!) : undefined}
                  right={{ icon: "friends", iconColor: color.success, label: "Connection", value: "Friends", testID: "profile-connection" }}
                />
              </View>
              <Rule style={styles.pairRule} />
              <View style={styles.summary}>
                <Figures
                  items={[
                    { value: String(ok.level ?? 1), label: "Level" },
                    { value: ok.since ? String(ok.since) : "–", label: "Since" },
                    { value: String(ok.sharedCount ?? 0), label: "Shared" },
                  ]}
                />
              </View>
              <View style={styles.sharedHead}>
                <AppText variant="sectionHead" accessibilityRole="header">Shared with friends</AppText>
              </View>
              <View style={styles.shared}>
                {(ok.cards ?? []).length === 0 ? (
                  <AppText variant="explanation" tone="textSecondary" style={styles.nothing}>Nothing shared yet.</AppText>
                ) : (
                  (ok.cards ?? []).map((card) => <SharedRow key={card.id} card={card} />)
                )}
              </View>
              {from !== "other" ? (
                <View style={styles.friendFooter}>
                  <FooterLink label={from === "territory" ? "Back to map" : "Back to search"} tone="textAccent" onPress={back} />
                </View>
              ) : null}
            </>
          ) : (
            <>
              {/* Decision 11 (identity amendment): a guild is returned only to friends and fellow
                  members, so a stranger's missing guild is unknown, not "No guild" (T01/T02 conflict). */}
              {ok.guild ? (
                <>
                  <View style={styles.guildRow}>
                    <GuildRow guild={ok.guild} onGuild={() => openGuild(ok.guild!)} />
                  </View>
                  <Rule style={styles.guildRule} />
                </>
              ) : (
                <Rule style={styles.pairRule} />
              )}
              <View style={styles.lock} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <Icon name="lock" size={22} color={color.info} />
              </View>
              <View style={styles.privacyTitle}>
                <AppText variant="privacyTitle" align="center" accessibilityRole="header">Only friends see shared adventures</AppText>
              </View>
              <View style={styles.privacyBody}>
                <AppText variant="explanation" tone="textSecondary" align="center">
                  {`Add ${ok.name} to see their level and the adventures they choose to share.`}
                </AppText>
              </View>
              <View style={styles.action}>
                {ok.relation === "none" ? (
                  <Button label="Add friend" icon="personAdd" loading={busy} onPress={() => void act(() => api.request(ok.name))} />
                ) : ok.relation === "incoming" && ok.friendshipId ? (
                  <Button label="Accept request" icon="personAdd" loading={busy} onPress={() => void act(() => api.respond(ok.friendshipId!, true))} />
                ) : (
                  <Button variant="secondary" label="Request sent" icon="check" disabled onPress={() => undefined} />
                )}
              </View>
              {from !== "other" ? (
                <View style={styles.footer}>
                  <FooterLink label={from === "territory" ? "Back to map" : "Back to search"} tone="textSecondary" onPress={back} />
                </View>
              ) : null}
            </>
          )}
        </View>
      ) : null}
      {safety.message ? <AppText accessibilityLiveRegion="polite" tone="textSecondary">{safety.message}</AppText> : null}
      {safety.picker}
    </PushedScreen>
  );
}

/** One adventure a friend shared (M03, 36): mode art, mode, "6.4 km | 38 min", and its zone if it has one. */
function SharedRow({ card }: { card: Card }) {
  const stats = cardStats(card);
  const facts = [stats.area ?? stats.distance, stats.duration];
  return (
    <View>
      <View
        style={styles.entry}
        testID="friend-card"
        accessible
        accessibilityLabel={`${modeLabel(card.mode)}, ${facts.join(", ")}`}
        accessibilityHint={`Shared ${ago(card.sharedAt)}`}
      >
        <ModeArt mode={card.mode} size={44} />
        <View style={styles.entryText}>
          <AppText variant="sharedTitle" numberOfLines={1}>{modeLabel(card.mode)}</AppText>
          <View style={styles.facts}>
            {facts.map((fact, i) => (
              <View key={i} style={styles.fact}>
                {i > 0 ? <View style={styles.factRule} /> : null}
                <AppText variant="figureLabel" tone="textSecondary">{fact}</AppText>
              </View>
            ))}
          </View>
        </View>
        <View style={styles.entryRule} />
      </View>
      {card.silhouette ? (
        <View style={styles.zone}>
          <View style={styles.zoneImage}>
            <SilhouetteImage rows={decodeSilhouette(card.silhouette)} label={`Zone snapshot of ${stats.area}`} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** T03: the owner of the tapped ground has no profile to show. */
function ProfileUnavailable({ onBack }: { onBack: () => void }) {
  return (
    <PushedScreen title="Territory" testID="player-screen" onBack={onBack}>
      <View testID="profile-unavailable">
        <LandscapeHero source={BACKDROP_STILLS.frost} height={275} fadeTop={104.5} fadeBottom={137.5} icon="shieldOff"
          mark={72} markTop={166} style={styles.landscape} />
        <View style={styles.unavailableTitle}>
          <AppText variant="unavailableTitle" align="center" accessibilityRole="header">Profile unavailable</AppText>
        </View>
        <View style={styles.unavailableBody}>
          <AppText variant="explanation" tone="textSecondary" align="center">
            You can still explore this area and see the ground you’ve discovered.
          </AppText>
        </View>
        <Button label="Back to map" icon="map" onPress={onBack} style={styles.unavailableAction} />
      </View>
    </PushedScreen>
  );
}

// Offsets are the frames' (content starts at y 113 under the header).
const styles = StyleSheet.create({
  name: { height: 45, marginTop: 12.25, justifyContent: "center" },
  // Friends (M03, 36): guild and connection at 394, rule at 474, summary at 490.
  pair: { marginTop: 5 },
  pairRule: { marginTop: 12 },
  summary: { marginTop: 15, marginHorizontal: -4, height: 67 },
  sharedHead: { height: 29, marginTop: 12, paddingLeft: 2, justifyContent: "center" },
  shared: { marginTop: 9 },
  nothing: { paddingVertical: 12, paddingLeft: 2 },
  entry: { height: 71, flexDirection: "row", alignItems: "center", gap: 14 },
  entryText: { flex: 1, gap: 1 },
  facts: { flexDirection: "row", alignItems: "center", height: 21 },
  fact: { flexDirection: "row", alignItems: "center" },
  factRule: { width: 1, height: 13, marginHorizontal: 10, backgroundColor: color.textSecondary, opacity: 0.52 },
  entryRule: { position: "absolute", left: 58, right: 0, bottom: 0, height: 1, backgroundColor: color.separator },
  zone: { height: 116, marginTop: 12, borderRadius: 17, backgroundColor: color.backgroundDeep, alignItems: "center", justifyContent: "center" },
  zoneImage: { height: 110, aspectRatio: 32 / 12 },
  friendFooter: { marginTop: 13, marginHorizontal: -2 },
  // Strangers (T01, T02, J02): guild at 394, rule at 474, privacy from 505.
  guildRow: { marginTop: 3 },
  guildRule: { marginTop: 14 },
  lock: {
    width: 52,
    height: 52,
    borderRadius: 26,
    marginTop: 30,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceCard,
  },
  privacyTitle: { height: 34, marginTop: 13, justifyContent: "center" },
  privacyBody: { minHeight: 59, marginTop: 1, paddingHorizontal: 2, justifyContent: "center" },
  action: { marginTop: 23 },
  footer: { marginTop: 15, marginHorizontal: -2 },
  // T03: a 390 × 275 landscape at 160, a 72 pt mark at 326, title at 428, body at 487, button at 626.
  landscape: { marginTop: 47 },
  unavailableTitle: { height: 42, marginTop: -7, marginHorizontal: -4, justifyContent: "center" },
  unavailableBody: { minHeight: 65, marginTop: 17, paddingHorizontal: 2, justifyContent: "center" },
  unavailableAction: { marginTop: 74 },
});
