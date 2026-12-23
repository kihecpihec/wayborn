// Friends with their requests (SOC-03, SOC-04) and Find players, laid out as design/places activity 15 to 18. The player
// profile (SOC-14) is in PlayerProfile.tsx.
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { Campfire, You, nightSky } from "../activity/Campfire";
import { FireMessage } from "../activity/FireMessage";
import { PlaceNavHeader, PlaceScreen } from "../places/PlaceScreen";
import { AppText, BlockHead, Button, FlatRow, TextAction, TextField, Appear, LoadingText, haptics, places } from "../ui";
import { ago } from "./model";
import { ActionMenu, OfflineNotice, PlayerPortrait, confirmRemoveFriend } from "./parts";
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
  const cancel = async (id: string) => {
    setNote((await api.cancel(id))?.status === "ok" ? "Request cancelled." : "Can't reach Wayborn. Nothing changed.");
    void view.reload();
  };
  const message = safety.message || note;
  const back = () => (router.canGoBack() ? router.back() : router.navigate("/activity"));
  const profile = (name: string) => router.push({ pathname: "/players/[name]", params: { name } });
  // design/places activity 18: nobody yet, no requests either.
  if (data && !data.friends.length && !data.incoming.length && !data.outgoing.length)
    return (
      <PlaceScreen testID="friends-screen" place="campfire" headerPlace="campfire" ground={places.night} art={{ ...nightSky, anchor: 100 }} header={<PlaceNavHeader title="Friends" onBack={back} />}>
        {({ inset, banner }) => (
          <View style={{ paddingBottom: inset + banner + 16 }}>
            <Campfire fire="cold" headerEnd={100}><You cold withPet={false} /></Campfire>
            <FireMessage pixel title="No friends yet" line="Find players by display name to share your adventures."
              action={<Button testID="find-players" icon="search" label="Find players" onPress={() => router.push("/find")} />} />
            {message ? <AppText accessibilityLiveRegion="polite" tone="textSecondary" align="center" style={styles.note}>{message}</AppText> : null}
          </View>
        )}
      </PlaceScreen>
    );
  return (
    <PushedScreen
      title="Friends"
      testID="friends-screen"
      place="campfire"
      onBack={back}
      accessory={
        <View style={styles.headerAction}>
          <TextAction testID="find-players" label="Find players" onPress={() => router.push("/find")} />
        </View>
      }
    >
      {view.status === "offline" && !data ? <OfflineNotice what="your friends" retry={() => void view.reload()} /> : null}
      {view.status === "loading" ? <LoadingText /> : null}
      {message ? <AppText accessibilityLiveRegion="polite" tone="textSecondary">{message}</AppText> : null}
      {data ? (
        // design/places activity 15 and 17: requests to answer, requests the player sent, then the friends. One screen.
        <Appear style={styles.page}>
          {data.incoming.length > 0 ? (
            <View testID="friend-requests">
              <BlockHead large title="Requests" note={`${data.incoming.length} new`} noteTone="textAccent" />
              {data.incoming.map((request, i) => (
                <View key={request.friendshipId} style={i ? styles.nextRequest : styles.request} testID={`request-${request.name}`}>
                  <FlatRow ruled small rule={false} height={62} leading={<PlayerPortrait look={request.look} />} title={request.name} detail="Friend request"
                    accessibilityLabel={`${request.name}, friend request, ${ago(request.at)}`} onPress={() => profile(request.name)} />
                  <View style={styles.actions}>
                    <Button label="Accept" onPress={() => void respond(request.friendshipId, true)} style={styles.answer} />
                    <Button variant="secondary" label="Decline" onPress={() => void respond(request.friendshipId, false)} style={styles.answer} />
                  </View>
                </View>
              ))}
            </View>
          ) : null}
          {data.outgoing.length > 0 ? (
            <View style={data.incoming.length > 0 ? styles.nextGroup : undefined} testID="sent-requests">
              <BlockHead large title="Sent" note={String(data.outgoing.length)} />
              <View style={styles.people}>
                {data.outgoing.map((request) => (
                  // The row and its action are siblings: a button never sits inside another button.
                  <View key={request.friendshipId} testID={`sent-${request.name}`}>
                    <FlatRow ruled small height={66} chevron={false} leading={<PlayerPortrait look={request.look} />} title={request.name} detail="Waiting for a response"
                      accessibilityLabel={`${request.name}, waiting for a response, ${ago(request.at)}`} onPress={() => profile(request.name)} />
                    <View style={styles.relation}>
                      <TextAction label="Cancel" accessibilityLabel={`Cancel request to ${request.name}`} onPress={() => void cancel(request.friendshipId)} />
                    </View>
                  </View>
                ))}
              </View>
              <AppText variant="rowDetail" tone="textSecondary" style={styles.sentNote}>Pending requests can’t see your friend-only activity.</AppText>
            </View>
          ) : null}
          {data.friends.length > 0 ? (
            <View style={data.incoming.length || data.outgoing.length ? styles.nextGroup : undefined}>
              <BlockHead large title="Friends" note={String(data.friends.length)} />
              <View style={styles.people}>
                {data.friends.map((friend) => (
                  <View key={friend.friendshipId} testID={`friend-${friend.name}`}>
                    <FlatRow ruled small height={68} chevron={false} leading={<PlayerPortrait look={friend.look} />} title={friend.name} onPress={() => profile(friend.name)} />
                    <View style={styles.relation}>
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
            </View>
          ) : null}
        </Appear>
      ) : null}
      {safety.picker}
    </PushedScreen>
  );
}

/** Find players (design/places activity 16). */
export function FindPlayersScreen() {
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
    <PushedScreen title="Find players" testID="find-screen" place="campfire" onBack={() => (router.canGoBack() ? router.back() : router.navigate("/friends"))}>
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
          <BlockHead large title="Players" />
          <View style={styles.playerRows}>
            {results.map((hit) => (
              // The row and its action are siblings: a button never sits inside another button.
              <View key={hit.name} testID={`hit-${hit.name}`}>
                <FlatRow
                  ruled
                  small
                  height={68}
                  chevron={false}
                  leading={<PlayerPortrait look={hit.look} />}
                  title={hit.name}
                  onPress={() => router.push({ pathname: "/players/[name]", params: { name: hit.name } })}
                />
                <View style={styles.relation}>
                  {hit.relation === "friend" ? (
                    <AppText variant="textAction" tone="textSecondary">Friends</AppText>
                  ) : hit.relation === "requested" ? (
                    <AppText variant="textAction" tone="textSecondary">Requested</AppText>
                  ) : hit.relation === "incoming" ? (
                    <TextAction label="Accept" accessibilityLabel={`Accept ${hit.name}`} onPress={() => hit.friendshipId && void respond(hit.friendshipId, hit.name)} />
                  ) : (
                    <TextAction label="Add" accessibilityLabel={`Add ${hit.name}`} onPress={() => void ask(hit.name)} />
                  )}
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}
      {note ? <AppText accessibilityLiveRegion="polite" tone="textSecondary" style={styles.note}>{note}</AppText> : null}
      {results?.length ? null : (
        <AppText variant="placeLine" tone="textSecondary" style={styles.hint} accessibilityLiveRegion="polite">
          {results ? "No players found." : "Search by display name."}
        </AppText>
      )}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  // design/places activity 15: "Requests" at 120 under a header that ends at 100, its row at 156, the answers at 228;
  // "Friends" at 316, its rows 68 apart from 352. 16: the search at 112, "Players" at 196, rows 68 apart from 232.
  page: { marginTop: 7 },
  request: { marginTop: 8 },
  nextRequest: { marginTop: 16 },
  actions: { flexDirection: "row", gap: 10, marginTop: 10 },
  answer: { flex: 1, minHeight: 50 },
  nextGroup: { marginTop: 38 },
  people: { marginTop: 8 },
  sentNote: { marginTop: 14 },
  relation: { position: "absolute", right: 0, top: 0, bottom: 0, justifyContent: "center" },
  search: { marginTop: 0 },
  players: { marginTop: 24 },
  playerRows: { marginTop: 8 },
  hint: { marginTop: 14 },
  note: { marginTop: 8 },
  // The header's text action ends 20 from the screen edge.
  headerAction: { marginRight: 8 },
});
