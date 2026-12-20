// Invite a friend (design/journeys U06, the "Invite a friend" action of GLD-07). Only friends can be invited (D26 point 1);
// the list comes from the M6 friends API and each row shows whether an invitation is waiting.
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import { AppText, BlockHead, FlatRow, LandscapeHero, confirmAction, haptics } from "../ui";
import { Notice, OfflineNotice, PlayerPortrait } from "../social/parts";
import { Emblem } from "./parts";
import { useLoad, useSocial } from "../social/SocialProvider";
import { useGuild } from "./GuildProvider";
import { OFFLINE_NOTE } from "./model";
import type { StaffView } from "./types";

export function InviteScreen() {
  const router = useRouter();
  const { api: social } = useSocial();
  const { api, state } = useGuild();
  const friends = useLoad(() => social.friends(), "friends");
  const [staff, setStaff] = useState<StaffView | null>(null);
  const [note, setNote] = useState("");
  const load = () => void api.staff().then(setStaff);
  useEffect(load, [api]);
  const invited = new Set(staff?.status === "ok" ? staff.invites.map((i) => i.name) : []);
  const invite = async (name: string) => {
    const result = await api.invite(name);
    if (!result) setNote(OFFLINE_NOTE);
    else if (result.status === "invited") {
      haptics.confirmed();
      setNote(`Invitation sent to ${name}.`);
    } else setNote({ in_guild: `${name} is already in a guild.`, not_friend: "You can only invite friends.", invite_limit: "Your guild has 20 invitations waiting.", forbidden: "Only a Leader or Officer can invite." }[result.status] ?? "That is not allowed.");
    load();
  };
  const cancel = async (name: string) => {
    const row = staff?.status === "ok" ? staff.invites.find((i) => i.name === name) : null;
    if (!row) return;
    setNote((await api.cancelInvite(row.inviteId)) ? `Invitation to ${name} withdrawn.` : OFFLINE_NOTE);
    load();
  };
  const data = friends.data;
  const guild = state?.guild;
  const withdraw = async (name: string) => {
    const yes = await confirmAction({ title: `Withdraw invitation?`, message: `${name} won’t be able to join ${guild?.name ?? "your guild"} with it.`, confirmLabel: "Withdraw", cancelLabel: "Keep", destructive: true });
    if (yes) await cancel(name);
  };
  return (
    <PushedScreen title="Invite a friend" testID="guild-invite-screen" onBack={() => router.back()}>
      {guild ? (
        <LandscapeHero source={BACKDROP_STILLS.harvest} height={189} fadeTop={71.8} fadeBottom={94.5} style={styles.hero}>
          <View style={styles.crest}>
            <Emblem id={guild.emblem} width={(74 * 16) / 19} label={`${guild.name} emblem`} />
          </View>
          <AppText variant="honorName" align="center" accessibilityRole="header" style={styles.title}>{`Invite to ${guild.name}`}</AppText>
        </LandscapeHero>
      ) : null}
      {friends.status === "offline" && !data ? <OfflineNotice what="your friends" retry={() => void friends.reload()} /> : null}
      {friends.status === "loading" ? <AppText tone="textSecondary">Loading…</AppText> : null}
      {note ? <AppText accessibilityLiveRegion="polite" tone="textSecondary">{note}</AppText> : null}
      {state && !state.guild ? <Notice title="No guild" body="Join or start a guild first." /> : null}
      {data && data.friends.length === 0 ? <Notice title="No friends yet" body="Invitations go to friends. Find players by their display name first." action={{ label: "Find players", icon: "search", onPress: () => router.push("/find") }} /> : null}
      {data && data.friends.length > 0 ? (
        <View style={styles.friends}>
          <BlockHead title="Friends" />
          <View style={styles.rows}>
            {data.friends.map((friend) => {
              const sent = invited.has(friend.name);
              return (
                <FlatRow
                  key={friend.friendshipId}
                  testID={`invite-${friend.name}`}
                  ruled
                  small
                  height={84}
                  chevron={false}
                  leading={<PlayerPortrait look={friend.look} />}
                  title={friend.name}
                  accessibilityLabel={sent ? `${friend.name}, invited. Withdraw invitation` : `Invite ${friend.name}`}
                  trailing={<AppText variant="headNote" tone={sent ? "textSecondary" : "textAccent"} style={styles.action}>{sent ? "Invited" : "Invite"}</AppText>}
                  onPress={() => void (sent ? withdraw(friend.name) : invite(friend.name))}
                />
              );
            })}
          </View>
        </View>
      ) : null}
    </PushedScreen>
  );
}

// design/journeys U06 (screen y): the landscape 108 to 297 with the crest 23 into it and the title at 219, "Friends" 315,
// rows from 354 (84 tall) with Invite or Invited on the right.
const styles = StyleSheet.create({
  hero: { marginTop: -3 },
  crest: { position: "absolute", top: 23, alignSelf: "center" },
  title: { position: "absolute", top: 111, left: -4, right: -4 },
  friends: { marginTop: 4 },
  rows: { marginTop: 9 },
  action: { marginRight: 1 },
});
