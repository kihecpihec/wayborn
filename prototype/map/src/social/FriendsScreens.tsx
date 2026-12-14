// Friends (SOC-03), Find players and requests (SOC-04) and the public player profile (SOC-14).
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Button, Chip, ListGroup, RaisedSurface, Segmented, TextField, confirmAction, color, haptics } from "../ui";
import { AvatarStage } from "../economy/AvatarStage";
import { normalizeAvatar } from "../avatar/appearance";
import { ago } from "./model";
import { GuildChip } from "../guild/parts";
import type { EmblemId } from "../guild/types";
import { ActionMenu, FriendCard, Notice, OfflineNotice, PlayerRow } from "./parts";
import { useCardSession, useLoad, useSocial } from "./SocialProvider";
import { useSafety } from "./useSafety";
import type { SearchHit, RequestStatus } from "./types";

const requestMessage: Record<RequestStatus, string> = {
  requested: "Request sent.",
  friends: "You are friends.",
  not_found: "No player with that name.",
  blocked: "You blocked this player. Unblock them in Settings first.",
  friend_limit: "You have reached the friend limit (200).",
  request_limit: "You have 20 requests waiting. Wait for answers or cancel some.",
};

export function FriendsScreen() {
  const router = useRouter();
  const { api } = useSocial();
  const view = useLoad(() => api.friends(), "friends");
  const safety = useSafety(() => void view.reset());
  const [note, setNote] = useState("");
  const data = view.data;
  const remove = async (id: string, name: string) => {
    const ok = await confirmAction({ title: `Remove ${name}?`, message: "You will stop seeing each other's shared activity.", confirmLabel: "Remove friend", cancelLabel: "Keep", destructive: true });
    if (!ok) return;
    setNote((await api.remove(id))?.status === "ok" ? "" : "Can't reach Wayborn. Nothing changed.");
    void view.reload();
  };
  return (
    <PushedScreen
      title="Friends"
      testID="friends-screen"
      onBack={() => router.back()}
      accessory={<Button variant="primary" label="Find" icon="personAdd" onPress={() => router.push("/find")} />}
    >
      {view.status === "offline" && !data ? <OfflineNotice what="your friends" retry={() => void view.reload()} /> : null}
      {view.status === "loading" ? <AppText tone="textSecondary">Loading…</AppText> : null}
      {safety.message || note ? (
        <AppText accessibilityLiveRegion="polite" tone="textSecondary">{safety.message || note}</AppText>
      ) : null}
      {data && data.incoming.length > 0 ? (
        <RaisedSurface style={styles.requests}>
          <PlayerRow
            testID="friend-requests"
            name={`${data.incoming.length} friend ${data.incoming.length === 1 ? "request" : "requests"}`}
            look={data.incoming[0].look}
            detail={data.incoming.map((r) => r.name).join(" and ")}
            onPress={() => router.push("/find")}
          />
        </RaisedSurface>
      ) : null}
      {data ? (
        data.friends.length === 0 ? (
          <Notice title="No friends yet" body="Find players by their display name. Friends see only the captures you choose to share." />
        ) : (
          <>
            <AppText variant="overline" tone="textSecondary">{`${data.friends.length} ${data.friends.length === 1 ? "FRIEND" : "FRIENDS"}`}</AppText>
            <ListGroup>
              {data.friends.map((friend) => (
                <PlayerRow
                  key={friend.friendshipId}
                  testID={`friend-${friend.name}`}
                  name={friend.name}
                  look={friend.look}
                  detail={friend.lastShared ? `Shared an adventure · ${ago(friend.lastShared)}` : "No shared activity"}
                  onPress={() => router.push({ pathname: "/players/[name]", params: { name: friend.name } })}
                  trailing={
                    <ActionMenu
                      label={`More for ${friend.name}`}
                      items={[
                        { label: "View profile", icon: "person", onPress: () => router.push({ pathname: "/players/[name]", params: { name: friend.name } }) },
                        { label: "Remove friend", icon: "personRemove", onPress: () => void remove(friend.friendshipId, friend.name) },
                        { label: "Block", icon: "block", destructive: true, onPress: () => void safety.block(friend.name) },
                        { label: "Report", icon: "flag", destructive: true, onPress: () => safety.report(friend.name) },
                      ]}
                    />
                  }
                />
              ))}
            </ListGroup>
          </>
        )
      ) : null}
      <AppText variant="caption" tone="textSecondary">Friends see only what you choose to share. No live location, routes or messages.</AppText>
      {safety.picker}
    </PushedScreen>
  );
}

export function FindPlayersScreen() {
  const router = useRouter();
  const { api } = useSocial();
  const [attempt, retry] = React.useReducer(n => n + 1, 0);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const [offline, setOffline] = useState(false);
  const [note, setNote] = useState("");
  const [tab, setTab] = useState<"incoming" | "sent">("incoming");
  const view = useLoad(() => api.friends(), "friends");
  const safety = useSafety(() => void view.reset());

  const searchable = /^[A-Za-z0-9_]{2,20}$/.test(query);
  useEffect(() => {
    // Search waits for a pause in typing, and only for names the server accepts (2 to 20 letters, digits, _).
    if (!searchable) return;
    let live = true;
    const timer = setTimeout(() => {
      void api.search(query).then((result) => {
        if (!live) return;
        setOffline(result === null);
        setNote(result === "rate_limited" ? "Search limit reached. Try again in an hour." : "");
        setHits(Array.isArray(result) ? result : null);
      });
    }, 350);
    return () => { live = false; clearTimeout(timer); };
  }, [api, query, searchable, attempt]);

  const ask = async (name: string) => {
    haptics.selection();
    const result = await api.request(name);
    setNote(result ? requestMessage[result.status] : "Can't reach Wayborn. The request was not sent.");
    if (result) {
      setHits((current) => current?.map((h) => (h.name === name ? { ...h, relation: result.status === "friends" ? "friend" : result.status === "requested" ? "requested" : h.relation } : h)) ?? null);
      void view.reload();
    }
  };
  const respond = async (id: string, accept: boolean) => {
    const result = await api.respond(id, accept);
    setNote(result ? (result.status === "friends" ? "You are friends." : result.status === "declined" ? "Request declined." : result.status === "friend_limit" ? requestMessage.friend_limit : "That request is no longer open.") : "Can't reach Wayborn. Nothing changed.");
    void view.reload();
  };
  const incoming = view.data?.incoming ?? [];
  const sent = view.data?.outgoing ?? [];
  const list = tab === "incoming" ? incoming : sent;
  return (
    <PushedScreen title="Find players" testID="find-screen" onBack={() => router.back()}>
      <TextField
        testID="find-input"
        label="Search by display name"
        value={query}
        onChangeText={(text) => { setHits(null); setNote(""); setOffline(false); setQuery(text); }}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={20}
        returnKeyType="search"
      />
      <AppText variant="caption" tone="textSecondary">Search by public display name only.</AppText>
      {searchable && offline ? <OfflineNotice what="search results" retry={retry} /> : null}
      {searchable && hits && !offline ? (
        hits.length === 0 ? (
          <AppText tone="textSecondary">No players found.</AppText>
        ) : (
          <ListGroup>
            {hits.map((hit) => (
              <PlayerRow
                key={hit.name}
                testID={`hit-${hit.name}`}
                name={hit.name}
                look={hit.look}
                onPress={() => router.push({ pathname: "/players/[name]", params: { name: hit.name } })}
                trailing={
                  hit.relation === "friend" ? (
                    <Chip label="Friends" icon="check" surface="outline" />
                  ) : hit.relation === "requested" ? (
                    <Chip label="Requested" icon="clock" surface="outline" />
                  ) : hit.relation === "incoming" ? (
                    <Button variant="primary" label="Accept" onPress={() => hit.friendshipId && void respond(hit.friendshipId, true)} />
                  ) : (
                    <Button variant="primary" label="Add" icon="personAdd" onPress={() => void ask(hit.name)} />
                  )
                }
              />
            ))}
          </ListGroup>
        )
      ) : null}
      {note ? <AppText accessibilityLiveRegion="polite" tone="textSecondary">{note}</AppText> : null}
      {safety.message ? <AppText accessibilityLiveRegion="polite" tone="textSecondary">{safety.message}</AppText> : null}
      <Segmented
        label="Requests"
        value={tab}
        onChange={setTab}
        options={[
          { value: "incoming", label: `Incoming · ${incoming.length}` },
          { value: "sent", label: `Sent · ${sent.length}` },
        ]}
      />
      {view.status === "offline" && !view.data ? <OfflineNotice what="your requests" retry={() => void view.reload()} /> : null}
      {view.data && list.length === 0 ? <AppText tone="textSecondary">{tab === "incoming" ? "No requests waiting." : "No requests sent."}</AppText> : null}
      {list.map((request) => (
        <RaisedSurface key={request.friendshipId} style={styles.request} testID={`request-${request.name}`}>
          <PlayerRow
            name={request.name}
            look={request.look}
            detail={ago(request.at)}
            trailing={
              tab === "incoming" ? (
                <ActionMenu
                  label={`More for ${request.name}`}
                  items={[
                    { label: "Block", icon: "block", destructive: true, onPress: () => void safety.block(request.name) },
                    { label: "Report", icon: "flag", destructive: true, onPress: () => safety.report(request.name) },
                  ]}
                />
              ) : undefined
            }
          />
          {tab === "incoming" ? (
            <View style={styles.actions}>
              <View style={styles.grow}><Button label="Accept" onPress={() => void respond(request.friendshipId, true)} /></View>
              <View style={styles.grow}><Button variant="secondary" label="Decline" onPress={() => void respond(request.friendshipId, false)} /></View>
            </View>
          ) : (
            <Button variant="secondary" label="Cancel request" onPress={async () => { setNote((await api.cancel(request.friendshipId))?.status === "ok" ? "Request cancelled." : "Can't reach Wayborn. Nothing changed."); void view.reload(); }} />
          )}
        </RaisedSurface>
      ))}
      <AppText variant="caption" tone="textSecondary">Pending requests can&apos;t see your friend-only activity. Block or report from the more menu.</AppText>
      {safety.picker}
    </PushedScreen>
  );
}

export function PlayerProfileScreen({ name }: { name: string }) {
  const session = useCardSession();
  return session === null ? null : <PlayerProfile name={name} key={`${name}:${session}`} />;
}

function PlayerProfile({ name }: { name: string }) {
  const router = useRouter();
  const { api } = useSocial();
  const view = useLoad(() => api.profile(name), name);
  const safety = useSafety(() => router.back());
  const [notice, setNotice] = useState("");
  const profile = view.data;
  const ok = profile && profile.status === "ok" ? profile : null;
  return (
    <PushedScreen
      title={ok?.name ?? name}
      testID="player-screen"
      onBack={() => router.back()}
      accessory={ok ? (
        <ActionMenu
          label={`More for ${ok.name}`}
          items={[
            ...(ok.relation === "friend" && ok.friendshipId
              ? [{ label: "Remove friend", icon: "personRemove" as const, onPress: async () => { if ((await api.remove(ok.friendshipId!))?.status === "ok") router.back();
                else setNotice("Couldn’t remove this friend. Check your connection and try again."); } }]
              : []),
            { label: "Block", icon: "block", destructive: true, onPress: () => void safety.block(ok.name) },
            { label: "Report", icon: "flag", destructive: true, onPress: () => safety.report(ok.name) },
          ]}
        />
      ) : undefined}
    >
      {view.status === "loading" ? <AppText tone="textSecondary">Loading…</AppText> : null}
      {view.status === "offline" && !profile ? <OfflineNotice what="this profile" retry={() => void view.reload()} /> : null}
      {notice && <AppText accessibilityLiveRegion="polite" tone="textDanger">{notice}</AppText>}
      {profile && !ok ? <Notice title="Player not found" body="This player isn't available." /> : null}
      {ok ? (
        <>
          <AvatarStage look={normalizeAvatar(ok.look)} />
          <View style={styles.chips}>
            {ok.guild ? <GuildChip testID="profile-guild" name={ok.guild.name} emblem={ok.guild.emblem as EmblemId} onPress={() => router.push({ pathname: "/guild/[id]", params: { id: ok.guild!.id } })} /> : null}
            <Chip label={ok.relation === "friend" ? "Friends" : ok.relation === "requested" ? "Requested" : ok.relation === "incoming" ? "Wants to be friends" : "Not friends"} icon={ok.relation === "friend" ? "check" : "person"} surface="outline" />
          </View>
          {ok.relation === "friend" ? (
            <RaisedSurface style={styles.stats}>
              <Stat value={`LV ${ok.level ?? 1}`} label="Level" />
              <Stat value={String(ok.since ?? "")} label="Explorer since" />
              <Stat value={String(ok.sharedCount ?? 0)} label="Shared adventures" />
            </RaisedSurface>
          ) : (
            <Notice title="Friends see more" body="Level, shared adventures and more appear once you are friends." />
          )}
          {ok.relation === "none" ? <Button label="Add friend" icon="personAdd" onPress={async () => { await api.request(ok.name); void view.reload(); }} /> : null}
          {ok.relation === "incoming" && ok.friendshipId ? <Button label="Accept request" onPress={async () => { await api.respond(ok.friendshipId!, true); void view.reload(); }} /> : null}
          {ok.relation === "friend" ? (
            <>
              <AppText variant="cardTitle" accessibilityRole="header">Shared with friends</AppText>
              {(ok.cards ?? []).length === 0 ? <AppText tone="textSecondary">Nothing shared yet.</AppText> : (ok.cards ?? []).map((card) => <FriendCard key={card.id} card={card} />)}
            </>
          ) : null}
          <RaisedSurface style={styles.private}>
            <AppText variant="cardTitle">Kept private</AppText>
            <AppText variant="body" tone="textSecondary">Routes, discovered area, location and unshared adventures are never shown.</AppText>
          </RaisedSurface>
        </>
      ) : null}
      {safety.message ? <AppText accessibilityLiveRegion="polite" tone="textSecondary">{safety.message}</AppText> : null}
      {safety.picker}
    </PushedScreen>
  );
}
const Stat = ({ value, label }: { value: string; label: string }) => (
  <View style={styles.stat}>
    <AppText variant="cardReward">{value}</AppText>
    <AppText variant="caption" tone="textSecondary">{label}</AppText>
  </View>
);
const styles = StyleSheet.create({
  requests: { padding: 12, borderWidth: 1, borderColor: color.accent },
  request: { padding: 14, gap: 10 },
  actions: { flexDirection: "row", gap: 10 },
  grow: { flex: 1 },
  chips: { flexDirection: "row", justifyContent: "center" },
  stats: { flexDirection: "row", padding: 16 },
  stat: { flex: 1, alignItems: "center", gap: 4 },
  private: { padding: 16, gap: 6, borderWidth: 1, borderStyle: "dashed", borderColor: color.strokeSheet },
});
