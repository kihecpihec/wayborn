// Friends (SOC-03) and Find players and requests (SOC-04), laid out as design/simplicity 34. The player
// profile (SOC-14) is in PlayerProfile.tsx.
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, BlockHead, Button, FlatRow, LandscapeHero, LandscapeState, Segmented, TextAction, TextField, Appear, LoadingText, haptics } from "../ui";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import { ago } from "./model";
import { ActionMenu, Notice, OfflineNotice, PlayerPortrait, confirmRemoveFriend } from "./parts";
import { useLoad, useSocial } from "./SocialProvider";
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
  const respond = async (id: string, accept: boolean) => {
    const result = await api.respond(id, accept);
    setNote(result ? (result.status === "friends" ? "You are friends." : result.status === "declined" ? "Request declined." : result.status === "friend_limit" ? requestMessage.friend_limit : "That request is no longer open.") : "Can't reach Wayborn. Nothing changed.");
    void view.reload();
  };
  const remove = async (id: string) => {
    const ok = await confirmRemoveFriend();
    if (!ok) return;
    setNote((await api.remove(id))?.status === "ok" ? "" : "Can't reach Wayborn. Nothing changed.");
    void view.reload();
  };
  // design/journeys E06: nobody yet, no requests either.
  const alone = !!data && data.friends.length === 0 && data.incoming.length === 0 && data.outgoing.length === 0;
  return (
    <PushedScreen
      title="Friends"
      testID="friends-screen"
      onBack={() => router.back()}
      accessory={
        alone ? undefined : (
          <View style={styles.headerAction}>
            <TextAction testID="find-players" label="Find players" onPress={() => router.push("/find")} />
          </View>
        )
      }
    >
      {view.status === "offline" && !data ? <OfflineNotice what="your friends" retry={() => void view.reload()} /> : null}
      {view.status === "loading" ? <LoadingText /> : null}
      {safety.message || note ? (
        <AppText accessibilityLiveRegion="polite" tone="textSecondary">{safety.message || note}</AppText>
      ) : null}
      {alone ? (
        <LandscapeState
          style={styles.alone}
          source={BACKDROP_STILLS.beacon}
          icon="friends"
          title="No friends yet"
          line="Find players by display name to share your adventures."
          action={<Button testID="find-players" variant="tonal" label="Find players" onPress={() => router.push("/find")} />}
        />
      ) : data ? (
        // design/journeys 34: incoming requests first, each with Accept and Decline, then the friends.
        <Appear style={styles.page}>
          {data.incoming.length > 0 || data.outgoing.length > 0 ? (
            <View testID="friend-requests">
              {/* The count opens all requests, received and sent (J07). */}
              <BlockHead
                title="Requests"
                action={data.incoming.length > 0 ? `${data.incoming.length} new` : `${data.outgoing.length} sent`}
                onAction={() => router.push({ pathname: "/find", params: { view: "requests" } })}
              />
              {data.incoming.map((request) => (
                <View key={request.friendshipId} style={styles.request} testID={`request-${request.name}`}>
                  <FlatRow
                    ruled
                    small
                    height={72}
                    leading={<PlayerPortrait look={request.look} />}
                    title={request.name}
                    detail="Friend request"
                    accessibilityLabel={`${request.name}, friend request, ${ago(request.at)}`}
                    onPress={() => router.push({ pathname: "/players/[name]", params: { name: request.name } })}
                  />
                  <View style={styles.actions}>
                    <Button label="Accept" onPress={() => void respond(request.friendshipId, true)} style={styles.grow} />
                    <Button variant="secondary" label="Decline" onPress={() => void respond(request.friendshipId, false)} style={styles.grow} />
                  </View>
                </View>
              ))}
            </View>
          ) : null}
          <View style={data.incoming.length > 0 ? styles.friendsAfterRequests : data.outgoing.length > 0 ? styles.friendsAfterSent : undefined}>
            <BlockHead title="Friends" note={data.friends.length > 0 ? String(data.friends.length) : undefined} />
            {data.friends.length === 0 ? (
              <Notice title="No friends yet" body="Find players by their display name. Friends see only the captures you choose to share." />
            ) : (
              <View style={styles.people}>
                {data.friends.map((friend) => (
                  // The row and its more button are siblings: a button never sits inside another button.
                  <View key={friend.friendshipId} testID={`friend-${friend.name}`}>
                    <FlatRow
                      ruled
                      small
                      height={83}
                      chevron={false}
                      leading={<PlayerPortrait look={friend.look} />}
                      title={friend.name}
                      onPress={() => router.push({ pathname: "/players/[name]", params: { name: friend.name } })}
                    />
                    <View style={styles.more}>
                      <ActionMenu
                        label={`More for ${friend.name}`}
                        title={friend.name}
                        items={[
                          { label: "Remove friend", icon: "personRemove", onPress: () => void remove(friend.friendshipId) },
                          { label: "Block", icon: "block", destructive: true, onPress: () => void safety.block(friend.name, true) },
                          { label: "Report", icon: "flag", onPress: () => safety.report(friend.name, friend.look) },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        </Appear>
      ) : null}
      {safety.picker}
    </PushedScreen>
  );
}

/** Find players (design/journeys J01), or the requests view of the same route (J07, `?view=requests`). */
export function FindPlayersScreen() {
  const { view } = useLocalSearchParams<{ view?: string }>();
  return view === "requests" ? <FriendRequestsScreen /> : <SearchPlayersScreen />;
}

function SearchPlayersScreen() {
  const router = useRouter();
  const { api } = useSocial();
  const [attempt, retry] = React.useReducer(n => n + 1, 0);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const [offline, setOffline] = useState(false);
  const [note, setNote] = useState("");
  const view = useLoad(() => api.friends(), "friends");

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
  const respond = async (id: string, name: string) => {
    const result = await api.respond(id, true);
    setNote(result ? (result.status === "friends" ? "You are friends." : result.status === "friend_limit" ? requestMessage.friend_limit : "That request is no longer open.") : "Can't reach Wayborn. Nothing changed.");
    if (result?.status === "friends") setHits((current) => current?.map((h) => (h.name === name ? { ...h, relation: "friend" } : h)) ?? null);
    void view.reload();
  };
  const results = searchable && hits && !offline ? hits : null;
  return (
    <PushedScreen title="Find players" testID="find-screen" onBack={() => router.back()}>
      <View style={styles.search}>
        <TextField
          testID="find-input"
          label="Search by display name"
          hideLabel
          leadingIcon="search"
          placeholder="Display name"
          value={query}
          onChangeText={(text) => { setHits(null); setNote(""); setOffline(false); setQuery(text); }}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={20}
          returnKeyType="search"
        />
      </View>
      {searchable && offline ? <OfflineNotice what="search results" retry={retry} /> : null}
      {results && results.length > 0 ? (
        <View style={styles.players}>
          <BlockHead title="Players" />
          <View style={styles.playerRows}>
            {results.map((hit) => (
              // The row and its action are siblings: a button never sits inside another button.
              <View key={hit.name} testID={`hit-${hit.name}`}>
                <FlatRow
                  ruled
                  small
                  height={77}
                  chevron={false}
                  leading={<PlayerPortrait look={hit.look} />}
                  title={hit.name}
                  onPress={() => router.push({ pathname: "/players/[name]", params: { name: hit.name } })}
                />
                <View style={styles.relation}>
                  {hit.relation === "friend" ? (
                    <AppText variant="headNote" tone="textSecondary">Friends</AppText>
                  ) : hit.relation === "requested" ? (
                    <AppText variant="headNote" tone="textSecondary">Requested</AppText>
                  ) : hit.relation === "incoming" ? (
                    <TextAction compact label="Accept" accessibilityLabel={`Accept ${hit.name}`} onPress={() => hit.friendshipId && void respond(hit.friendshipId, hit.name)} />
                  ) : (
                    <TextAction compact label="Add" accessibilityLabel={`Add ${hit.name}`} onPress={() => void ask(hit.name)} />
                  )}
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}
      {note ? <AppText accessibilityLiveRegion="polite" tone="textSecondary" style={styles.note}>{note}</AppText> : null}
      {/* design/journeys J01: the beacon landscape and one line under the results. */}
      <View style={results && results.length > 0 ? styles.hintAfterRows : styles.hintAfterSearch}>
        <LandscapeHero source={BACKDROP_STILLS.beacon} height={209} fadeTop={79.4} fadeBottom={104.5} />
        <AppText variant="explanation" tone="textSecondary" align="center" style={styles.hint} accessibilityLiveRegion="polite">
          {results && results.length === 0 ? "No players found." : "Search by display name."}
        </AppText>
      </View>
    </PushedScreen>
  );
}

/** Friend requests (design/journeys J07): received and sent, each with its answer. */
function FriendRequestsScreen() {
  const router = useRouter();
  const { api } = useSocial();
  const [note, setNote] = useState("");
  const [tab, setTab] = useState<"incoming" | "sent">("incoming");
  const view = useLoad(() => api.friends(), "friends");
  const safety = useSafety(() => void view.reset());
  const respond = async (id: string, accept: boolean) => {
    const result = await api.respond(id, accept);
    setNote(result ? (result.status === "friends" ? "You are friends." : result.status === "declined" ? "Request declined." : result.status === "friend_limit" ? requestMessage.friend_limit : "That request is no longer open.") : "Can't reach Wayborn. Nothing changed.");
    void view.reload();
  };
  const cancel = async (id: string) => {
    setNote((await api.cancel(id))?.status === "ok" ? "Request cancelled." : "Can't reach Wayborn. Nothing changed.");
    void view.reload();
  };
  const incoming = view.data?.incoming ?? [];
  const sent = view.data?.outgoing ?? [];
  const list = tab === "incoming" ? incoming : sent;
  const hint = !view.data
    ? null
    : list.length === 0
      ? tab === "incoming" ? "No requests waiting." : "No requests sent."
      : tab === "sent"
        ? `When ${list.length === 1 ? list[0].name : "they"} ${list.length === 1 ? "accepts" : "accept"}, you’ll find them in Friends.`
        : "Pending requests can’t see your friend-only activity.";
  return (
    <PushedScreen title="Friend requests" testID="requests-screen" onBack={() => router.back()}>
      <View style={styles.views}>
        <Segmented
          label="Requests"
          value={tab}
          onChange={setTab}
          options={[
            { value: "incoming", label: "Received" },
            { value: "sent", label: "Sent" },
          ]}
        />
      </View>
      {view.status === "offline" && !view.data ? <OfflineNotice what="your requests" retry={() => void view.reload()} /> : null}
      {list.length > 0 ? (
        <Appear key={tab} style={styles.pending}>
          <BlockHead title="Pending" note={String(list.length)} />
          {list.map((request) => (
            <View key={request.friendshipId} style={styles.pendingRequest} testID={`request-${request.name}`}>
              <FlatRow
                ruled
                small
                height={78}
                chevron={false}
                leading={<PlayerPortrait look={request.look} />}
                title={request.name}
                detail={tab === "sent" ? "Waiting for a response" : "Friend request"}
                accessibilityLabel={`${request.name}, ${tab === "sent" ? "waiting for a response" : "friend request"}, ${ago(request.at)}`}
                onPress={() => router.push({ pathname: "/players/[name]", params: { name: request.name } })}
              />
              {tab === "incoming" ? (
                <>
                  <View style={styles.actions}>
                    <Button label="Accept" onPress={() => void respond(request.friendshipId, true)} style={styles.grow} />
                    <Button variant="secondary" label="Decline" onPress={() => void respond(request.friendshipId, false)} style={styles.grow} />
                  </View>
                  <View style={styles.requestMore}>
                    <ActionMenu
                      label={`More for ${request.name}`}
                      title={request.name}
                      items={[
                        { label: "Block", icon: "block", destructive: true, onPress: () => void safety.block(request.name) },
                        { label: "Report", icon: "flag", onPress: () => safety.report(request.name, request.look) },
                      ]}
                    />
                  </View>
                </>
              ) : (
                <Button variant="secondary" label="Cancel request" onPress={() => void cancel(request.friendshipId)} style={styles.cancel} />
              )}
            </View>
          ))}
        </Appear>
      ) : null}
      {note || safety.message ? <AppText accessibilityLiveRegion="polite" tone="textSecondary" style={styles.note}>{safety.message || note}</AppText> : null}
      {hint ? (
        <View style={list.length > 0 ? styles.requestsHint : styles.hintAfterSearch}>
          <LandscapeHero source={BACKDROP_STILLS.beacon} height={220} fadeTop={83.6} fadeBottom={110} />
          <AppText variant="explanation" tone="textSecondary" align="center" style={styles.requestsHintText}>
            {hint}
          </AppText>
        </View>
      ) : null}
      {safety.picker}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  alone: { marginTop: 74 },
  request: { marginTop: 15 },
  actions: { flexDirection: "row", gap: 12, marginTop: 19 },
  grow: { flex: 1 },
  // design/journeys 34: "Requests" 25 below the header, its row 16 below; the buttons 19 under the row; "Friends"
  // 52 under the buttons, its rows 23 below. The more button's dots end 16 before the row.
  page: { marginTop: 23 },
  friendsAfterRequests: { marginTop: 50 },
  friendsAfterSent: { marginTop: 24 },
  people: { marginTop: 21 },
  more: { position: "absolute", right: 5, top: 17.5 },
  // design/journeys J01: the search 16 under the header; "Players" 43 under it, rows 9 below; the landscape 48
  // under the rows and the hint 4 under the landscape.
  search: { marginTop: 16, marginHorizontal: -1 },
  players: { marginTop: 31 },
  playerRows: { marginTop: 7 },
  relation: { position: "absolute", right: 1, top: 0, bottom: 0, justifyContent: "center" },
  hintAfterRows: { marginTop: 38 },
  hintAfterSearch: { marginTop: 40 },
  hint: { marginTop: 4, lineHeight: 37 },
  note: { marginTop: 8 },
  // design/journeys J07: the switch at the header's foot; "Pending" 32 below it, a row 17 under the heading, the
  // answer 21 under the row; the landscape 53 under the answer, the hint 17 under the landscape.
  views: { marginTop: 0, marginHorizontal: -2 },
  pending: { marginTop: 20 },
  pendingRequest: { marginTop: 16 },
  cancel: { marginTop: 21 },
  requestMore: { position: "absolute", right: 30, top: 17 },
  requestsHint: { marginTop: 43 },
  requestsHintText: { marginTop: 17, lineHeight: 55, paddingHorizontal: 2 },
  // The header's text action ends 25 from the screen edge.
  headerAction: { marginRight: 12 },
});
