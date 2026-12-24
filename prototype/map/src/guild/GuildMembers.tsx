// The guild's members (design/places guild 07, 08): waiting join requests first, then everyone with their role, and a plus
// to befriend those the player doesn't know yet (TEAM-19). The roster
// never reaches a non-member (D26 point 6) and the server enforces every action.
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useOpenTab } from "../navigation/useOpenTab";
import { FireMessage } from "../activity/FireMessage";
import { PushedScreen } from "../navigation/TabScreen";
import { ActionMenu, PlayerPortrait, type MenuItem } from "../social/parts";
import { relationTo, requestMessage } from "../social/model";
import { useLoad, useSocial } from "../social/SocialProvider";
import { useSafety } from "../social/useSafety";
import { AppText, BlockHead, Button, FlatRow, HeaderIconButton, LoadingText, TextAction, confirmAction, haptics, layout, placeThemes } from "../ui";
import { useGuild, useOwnGuild } from "./GuildProvider";
import { joinMessage, OFFLINE_NOTE, roleLabel } from "./model";
import { StaleNote } from "./parts";
import type { RosterEntry, StaffView } from "./types";

export function GuildMembersScreen() {
  const router = useRouter();
  const openTab = useOpenTab();
  const { api, state } = useGuild();
  const { view, offline, reload, changed } = useOwnGuild();
  const [note, setNote] = useState("");
  const safety = useSafety(() => void reload());
  const role = view?.role ?? state?.role ?? null;
  const staff = role === "leader" || role === "officer";
  const requestsLoad = useLoad<StaffView | null>(async () => (staff ? api.staff() : { status: "forbidden" }), `staff:${staff}`);
  const requests = requestsLoad.data?.status === "ok" ? requestsLoad.data.requests : [];
  const { api: social } = useSocial();
  const friends = useLoad(() => social.friends(), "friends");
  const [asked, setAsked] = useState<ReadonlySet<string>>(new Set());
  const roster = useMemo(() => view?.roster ?? [], [view]);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/guild"));

  const run = async (task: () => Promise<{ status: string } | null>, done: string, bad: Record<string, string> = {}) => {
    const result = await task();
    if (!result) setNote(OFFLINE_NOTE);
    else if (result.status === "ok") {
      haptics.confirmed();
      setNote(done);
    } else setNote(bad[result.status] ?? "That is not allowed.");
    await changed();
  };
  const decide = async (id: string, accept: boolean) => {
    const result = await api.respondRequest(id, accept);
    if (!result) setNote(OFFLINE_NOTE);
    else if (result.status === "accepted") setNote("Request accepted.");
    else if (result.status === "declined") setNote("Request declined.");
    else setNote(joinMessage(result.status as never));
    await Promise.all([requestsLoad.reload(), changed()]);
  };
  const befriend = async (name: string) => {
    const result = await social.request(name);
    setNote(result ? requestMessage[result.status] : "Can’t reach Wayborn. The request was not sent.");
    if (result?.status === "requested") setAsked((names) => new Set(names).add(name));
    if (result) await friends.reload();
  };
  const acceptFriend = async (name: string) => {
    const waiting = friends.data?.incoming.find((request) => request.name === name);
    if (!waiting) return;
    const result = await social.respond(waiting.friendshipId, true);
    setNote(!result ? OFFLINE_NOTE : result.status === "friends" || result.status === "friend_limit" ? requestMessage[result.status] : "That request is no longer open.");
    if (result) await friends.reload();
  };
  const guild = view?.guild.name ?? state?.guild?.name ?? "";
  const remove = async (name: string) => {
    const yes = await confirmAction({ title: `Remove ${name}?`, message: `${name} will have to wait 24 hours before joining or creating another guild.`, confirmLabel: "Remove from guild", cancelLabel: "Cancel", destructive: true });
    if (yes) await run(() => api.remove(name), `${name} was removed.`);
  };
  const transfer = async (name: string) => {
    const yes = await confirmAction({ title: "Transfer leadership?", message: `${name} will become the leader of ${guild}. You’ll give up your role as leader.`, confirmLabel: `Make ${name} leader`, cancelLabel: "Cancel" });
    if (yes) await run(() => api.transfer(name), `${name} is the Leader now.`);
  };
  const actions = (entry: RosterEntry) => {
    if (entry.you || entry.role === "leader") return null;
    const items: MenuItem[] = [];
    if (role === "leader") {
      items.push(
        entry.role === "officer"
          ? { label: "Make Member", icon: "person", onPress: () => void run(() => api.setRole(entry.name, "member"), `${entry.name} is a Member.`) }
          : { label: "Make Officer", icon: "shieldCheck", onPress: () => void run(() => api.setRole(entry.name, "officer"), `${entry.name} is an Officer.`, { officer_limit: "A guild has at most 5 Officers." }) },
        { label: "Make Leader", icon: "crown", onPress: () => void transfer(entry.name) },
      );
    }
    // Across a block there is no direct interaction left to offer: management stays.
    if (!entry.blocked) items.push({ label: "Report", icon: "flag", onPress: () => safety.report(entry.name) }, { label: "Block", icon: "block", destructive: true, onPress: () => void safety.block(entry.name) });
    if (role === "leader" || (role === "officer" && entry.role === "member")) items.push({ label: "Remove from guild", icon: "personRemove", destructive: true, onPress: () => void remove(entry.name) });
    return items.length ? <ActionMenu label={`More for ${entry.name}`} title={entry.name} items={items} /> : null;
  };

  // Nothing is offered until the server has said who the player's friends are, and never across a block.
  const connection = (entry: RosterEntry) => {
    if (entry.you || entry.blocked || !friends.data) return null;
    const relation = relationTo(entry.name, friends.data, asked);
    if (relation === "none") return <HeaderIconButton testID={`befriend-${entry.name}`} icon="add" accessibilityLabel={`Add ${entry.name} as a friend`} onPress={() => void befriend(entry.name)} />;
    if (relation === "incoming") return <TextAction label="Accept" accessibilityLabel={`Accept ${entry.name}’s friend request`} onPress={() => void acceptFriend(entry.name)} />;
    return relation === "requested" ? <AppText variant="textAction" tone="textSecondary">Requested</AppText> : null;
  };
  const controls = (entry: RosterEntry) => {
    const friend = connection(entry);
    const more = actions(entry);
    return friend || more ? <View style={styles.controls}>{friend}{more ?? <View style={styles.noMore} />}</View> : null;
  };

  const line = placeThemes.hall.separator;
  const message = note || safety.message;
  const gone = !!state && !state.guild;
  return (
    <PushedScreen place="hall" title="Members" testID="guild-members-screen" onBack={back}
      accessory={staff ? <View style={styles.invite}><TextAction testID="guild-invite" label="Invite a friend" onPress={() => router.push("/guild/invite")} /></View> : undefined}>
      {message ? <AppText accessibilityLiveRegion="polite" tone="textSecondary">{message}</AppText> : null}
      {gone ? <FireMessage title="No guild" line="Join or start a guild first." action={<Button label="Back to Guild" onPress={() => openTab("/guild")} />} style={styles.message} /> : null}
      {!gone && !view ? (offline ? (
        <FireMessage title="Can’t reach Wayborn" line="Connect to the internet to load your guild’s members." style={styles.message} action={<Button icon="retry" label="Try again" onPress={() => void reload()} />} />
      ) : <LoadingText />) : null}
      {view && (offline || friends.status === "offline") ? <StaleNote retry={() => void Promise.all([changed(), friends.reload()])} /> : null}
      {view && requests.length ? (
        <View testID="guild-requests" style={styles.requests}>
          <BlockHead large title={requests.length === 1 ? "Join request" : "Join requests"} />
          {requests.map((r) => (
            <View key={r.requestId} style={styles.request}>
              <FlatRow ruled small rule={false} testID={`request-${r.name}`} height={60} leading={<PlayerPortrait look={r.look} />} title={r.name} detail="Wants to join"
                onPress={() => router.push({ pathname: "/players/[name]", params: { name: r.name } })} />
              <View style={styles.decide}>
                <Button label="Accept" accessibilityLabel={`Accept ${r.name}`} onPress={() => void decide(r.requestId, true)} style={styles.half} />
                <Button variant="secondary" label="Decline" accessibilityLabel={`Decline ${r.name}`} onPress={() => void decide(r.requestId, false)} style={styles.half} />
              </View>
            </View>
          ))}
        </View>
      ) : null}
      {view ? (
        <View testID="guild-roster">
          <BlockHead large title={`${view.guild.members} ${view.guild.members === 1 ? "member" : "members"}`} />
          <View style={styles.rows}>
            {roster.map((entry, i) => (
              // The row and its actions are siblings: a button never sits inside another button.
              <View key={entry.name} testID={`member-${entry.name}`} style={styles.member}>
                <View style={styles.who}>
                  <FlatRow ruled small height={64} rule={false} chevron={false} leading={<PlayerPortrait look={entry.look ?? {}} />} title={entry.name}
                    detail={[roleLabel[entry.role], ...(entry.you ? ["You"] : []), ...(entry.blocked ? ["Blocked"] : [])].join("  ·  ")}
                    accessibilityHint={entry.you || entry.blocked ? undefined : "Opens their profile"}
                    onPress={entry.you || entry.blocked ? undefined : () => router.push({ pathname: "/players/[name]", params: { name: entry.name } })} />
                </View>
                {controls(entry)}
                {i < roster.length - 1 ? <View style={[styles.rule, { backgroundColor: line }]} /> : null}
              </View>
            ))}
          </View>
        </View>
      ) : null}
      {safety.picker}
    </PushedScreen>
  );
}

// The frame's y: the head 110, a request 142 with its answers 206 (50 high), the members' head 284 and rows from 316, 64 apart.
const styles = StyleSheet.create({
  invite: { marginRight: 11 },
  message: { marginHorizontal: -20, paddingTop: 40 },
  requests: { marginTop: -4, marginBottom: 12, gap: 1 },
  request: { gap: 2, marginBottom: 4 },
  decide: { flexDirection: "row", gap: 10 },
  half: { flex: 1, minHeight: 50 },
  rows: { marginTop: 0 },
  member: { flexDirection: "row", alignItems: "center" },
  who: { flex: 1, minWidth: 0 },
  // As a row draws its own: from the name to the edge, also under the actions.
  rule: { position: "absolute", left: 58, right: 0, bottom: 0, height: 1 },
  controls: { flexDirection: "row", alignItems: "center", marginRight: -11 },
  // The plus stands in one column, also beside a member without options.
  noMore: { width: layout.glassButtonSize },
});
