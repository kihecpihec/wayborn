// Invite a friend (the "Invite a friend" button of GLD-07). Only friends can be invited (D26 point 1); the list comes from
// the M6 friends API and each row shows what happened to the last invitation.
import React, { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Button, ListGroup, haptics } from "../ui";
import { Notice, OfflineNotice, PlayerRow } from "../social/parts";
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
  return (
    <PushedScreen title="Invite a friend" testID="guild-invite-screen" onBack={() => router.back()}>
      {friends.status === "offline" && !data ? <OfflineNotice what="your friends" retry={() => void friends.reload()} /> : null}
      {friends.status === "loading" ? <AppText tone="textSecondary">Loading…</AppText> : null}
      {note ? <AppText accessibilityLiveRegion="polite" tone="textSecondary">{note}</AppText> : null}
      {state && !state.guild ? <Notice title="No guild" body="Join or start a guild first." /> : null}
      {data && data.friends.length === 0 ? <Notice title="No friends yet" body="Invitations go to friends. Find players by their display name first." action={{ label: "Find players", icon: "search", onPress: () => router.push("/find") }} /> : null}
      {data && data.friends.length > 0 ? (
        <ListGroup>
          {data.friends.map((friend) => (
            <PlayerRow
              key={friend.friendshipId}
              testID={`invite-${friend.name}`}
              name={friend.name}
              look={friend.look}
              detail={invited.has(friend.name) ? "Invitation sent" : undefined}
              trailing={
                invited.has(friend.name) ? (
                  <Button variant="secondary" label="Withdraw" onPress={() => void cancel(friend.name)} />
                ) : (
                  <Button variant="primary" label="Invite" icon="personAdd" onPress={() => void invite(friend.name)} />
                )
              }
            />
          ))}
        </ListGroup>
      ) : null}
      <AppText variant="caption" tone="textSecondary">Your friend sees the invitation in their inbox and in Guild, and chooses whether to join. They can only join one guild.</AppText>
    </PushedScreen>
  );
}
