// Invite a friend (design/places guild 14, the "Invite a friend" action of GLD-07). Only friends can be invited (D26 point 1);
// the list comes from the M6 friends API and each row shows whether an invitation is waiting.
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { FireMessage } from "../activity/FireMessage";
import { AppText, BlockHead, Button, FlatRow, LoadingText, confirmAction, haptics } from "../ui";
import { PlayerPortrait } from "../social/parts";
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
    <PushedScreen place="hall" title="Invite a friend" testID="guild-invite-screen" onBack={() => (router.canGoBack() ? router.back() : router.replace("/guild"))}>
      {guild ? (
        <View style={styles.head}>
          <Emblem id={guild.emblem} width={64} label={`${guild.name} emblem`} />
          <AppText variant="choiceHeading" align="center" accessibilityRole="header">{`Invite to ${guild.name}`}</AppText>
        </View>
      ) : null}
      {friends.status === "offline" && !data ? (
        <FireMessage title="Can’t reach Wayborn" line="Connect to the internet to load your friends." style={styles.message} action={<Button icon="retry" label="Try again" onPress={() => void friends.reload()} />} />
      ) : null}
      {friends.status === "loading" ? <LoadingText /> : null}
      {note ? <AppText accessibilityLiveRegion="polite" tone="textSecondary" align="center">{note}</AppText> : null}
      {state && !guild ? <FireMessage title="No guild" line="Join or start a guild first." style={styles.message} /> : null}
      {guild && data && !data.friends.length ? (
        <FireMessage title="No friends yet" line="Invitations go to friends. Find players by their display name first." style={styles.message} action={<Button icon="search" label="Find players" onPress={() => router.push("/find")} />} />
      ) : null}
      {data && data.friends.length > 0 ? (
        <View style={styles.friends}>
          <BlockHead large title="Friends" />
          <View style={styles.rows}>
            {data.friends.map((friend, i) => {
              const sent = invited.has(friend.name);
              return (
                <FlatRow
                  key={friend.friendshipId}
                  testID={`invite-${friend.name}`}
                  ruled
                  small
                  height={64}
                  rule={i < data.friends.length - 1}
                  chevron={false}
                  leading={<PlayerPortrait look={friend.look} />}
                  title={friend.name}
                  detail={sent ? "Invitation sent" : undefined}
                  accessibilityLabel={sent ? `${friend.name}, invited. Withdraw invitation` : `Invite ${friend.name}`}
                  trailing={<AppText variant="rowTitle" tone={sent ? "textSecondary" : "textAccent"} style={styles.action}>{sent ? "Withdraw" : "Invite"}</AppText>}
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

// The frame's y: the emblem 116 (76 high), the title 206, "Friends" 272 and rows from 304, 64 apart.
const styles = StyleSheet.create({
  head: { alignItems: "center", gap: 14, marginTop: 3 },
  message: { marginHorizontal: -20 },
  friends: { marginTop: 18 },
  rows: { marginTop: 4 },
  action: { marginRight: 4 },
});
