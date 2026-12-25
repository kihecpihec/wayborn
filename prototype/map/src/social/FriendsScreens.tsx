// The Friends page behind the button at the top right of Activity: search, requests (SOC-03, SOC-04), friends and players
// to add, laid out as design/places/players 04 and 05 and activity 15 to 17. The player profile (SOC-14) is in
// PlayerProfile.tsx.
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, BlockHead, Button, FlatRow, TextAction, TextField, Appear, LoadingText } from "../ui";
import { ago, requestMessage } from "./model";
import { OfflineNotice, PlayerPortrait } from "./parts";
import { AddFriends, FriendStrip, useAsk, useReturn } from "./Players";
import { useLoad, useSocial } from "./SocialProvider";
import type { SearchHit } from "./types";

const UNCHANGED = "Can’t reach Wayborn. Nothing changed.";

export function FriendsScreen() {
  const router = useRouter();
  const { api } = useSocial();
  const view = useLoad(() => api.friends(), "friends");
  const toAdd = useLoad(() => api.playersToAdd(), "players-to-add");
  const asking = useAsk(toAdd.data);
  const [typed, setTyped] = useState("");
  const [note, setNote] = useState("");
  const query = typed.trim();
  const reload = () => {
    void view.reload();
    void toAdd.reload();
  };
  useReturn(reload);
  const respond = async (id: string, accept: boolean) => {
    const result = await api.respond(id, accept);
    setNote(result ? (result.status === "friends" ? "You are friends." : result.status === "declined" ? "Request declined." : result.status === "friend_limit" ? requestMessage.friend_limit : "That request is no longer open.") : UNCHANGED);
    reload();
    return result?.status;
  };
  const cancel = async (id: string) => {
    setNote((await api.cancel(id))?.status === "ok" ? "Request cancelled." : UNCHANGED);
    reload();
  };
  const profile = (name: string) => router.push({ pathname: "/players/[name]", params: { name } });
  const data = view.data;
  const requests = data ? data.incoming.length + data.outgoing.length : 0;
  const players = toAdd.data ?? [];
  return (
    <PushedScreen title="Friends" testID="friends-screen" place="campfire" onBack={() => (router.canGoBack() ? router.back() : router.navigate("/activity"))}>
      <TextField
        testID="find-input"
        label="Search by username"
        hideLabel
        leadingIcon="search"
        placeholder="Search by username"
        value={typed}
        onChangeText={(text) => { setNote(""); asking.clearNote(); setTyped(text); }}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={20}
        returnKeyType="search"
      />
      {query.length > 1 ? (
        // Asking from here changes the lists below, but the page under the results waits for the search to be cleared.
        <SearchResults key={query} query={query} asking={asking} onAsked={() => void view.reload()} respond={respond} note={note} open={profile} />
      ) : (
        <View style={styles.page}>
          {view.status === "offline" && !data ? <OfflineNotice what="your friends" retry={reload} /> : null}
          {view.status === "loading" ? <LoadingText /> : null}
          {note ? <AppText accessibilityLiveRegion="polite" tone="textSecondary">{note}</AppText> : null}
          {data ? (
            // Requests to answer, requests the player sent, then the friends.
            <Appear>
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
                <View style={requests ? styles.nextGroup : undefined}>
                  <BlockHead large title="Friends" note={String(data.friends.length)} />
                  <FriendStrip friends={data.friends} />
                </View>
              ) : null}
            </Appear>
          ) : null}
          {/* Under the friends once both are known, so nothing moves away from a finger. */}
          {players.length > 0 && view.status !== "loading" ? (
            <Appear style={data && (requests || data.friends.length) ? styles.adding : undefined}>
              <AddFriends grid players={players} {...asking} />
              <AppText variant="rowDetail" tone="textSecondary" align="center" style={styles.end}>Search to find anyone else.</AppText>
            </Appear>
          ) : null}
          {data && !requests && !data.friends.length && !players.length && toAdd.status !== "loading" ? (
            <AppText variant="placeLine" tone="textSecondary">No friends yet.</AppText>
          ) : null}
        </View>
      )}
    </PushedScreen>
  );
}

/** What the search found takes the page's place while someone types (design/places activity 16). */
function SearchResults({ query, asking, onAsked, respond, note, open }: {
  query: string; asking: ReturnType<typeof useAsk>; onAsked: () => void; respond: (id: string, accept: boolean) => Promise<string | undefined>; note: string; open: (name: string) => void;
}) {
  const { api } = useSocial();
  const [attempt, retry] = React.useReducer((n: number) => n + 1, 0);
  const [hits, setHits] = useState<SearchHit[] | "rate_limited" | "offline" | null>(null);
  // No username has other characters (2 to 20 letters, digits, _), so nothing needs to be asked.
  const possible = /^[A-Za-z0-9_]{2,20}$/.test(query);
  useEffect(() => {
    if (!possible) return;
    let live = true;
    // Search waits for a pause in typing.
    const timer = setTimeout(() => void api.search(query).then((result) => { if (live) setHits(result ?? "offline"); }), 350);
    return () => { live = false; clearTimeout(timer); };
  }, [api, query, possible, attempt]);
  // A profile opened from here may have changed how the two stand.
  useReturn(retry);

  const found = !possible ? [] : Array.isArray(hits) ? hits : null;
  const relate = (name: string, relation: SearchHit["relation"]) =>
    setHits((now) => (Array.isArray(now) ? now.map((hit) => (hit.name === name ? { ...hit, relation } : hit)) : now));
  const ask = async (name: string) => {
    const status = await asking.ask(name);
    if (status !== "requested" && status !== "friends") return;
    relate(name, status === "friends" ? "friend" : "requested");
    onAsked();
  };
  const accept = async ({ name, friendshipId }: SearchHit) => {
    if (friendshipId && (await respond(friendshipId, true)) === "friends") relate(name, "friend");
  };
  const message = asking.note || note;
  return (
    <View style={styles.results}>
      {hits === "offline" ? <OfflineNotice what="search results" retry={() => { setHits(null); retry(); }} /> : null}
      {hits === "rate_limited" ? <AppText accessibilityLiveRegion="polite" tone="textSecondary">Search limit reached. Try again in an hour.</AppText> : null}
      {possible && !hits ? <LoadingText /> : null}
      {message ? <AppText accessibilityLiveRegion="polite" tone="textSecondary">{message}</AppText> : null}
      {found?.length ? (
        <View>
          <BlockHead large title="Players" />
          <View style={styles.people}>
            {found.map((hit) => (
              <View key={hit.name} testID={`hit-${hit.name}`}>
                <FlatRow ruled small height={68} chevron={false} leading={<PlayerPortrait look={hit.look} />} title={hit.name} onPress={() => open(hit.name)} />
                <View style={styles.relation}>
                  {hit.relation === "friend" ? (
                    <AppText variant="textAction" tone="textSecondary">Friends</AppText>
                  ) : hit.relation === "requested" ? (
                    <AppText variant="textAction" tone="textSecondary">Requested</AppText>
                  ) : hit.relation === "incoming" ? (
                    <TextAction label="Accept" accessibilityLabel={`Accept ${hit.name}`} onPress={() => void accept(hit)} />
                  ) : (
                    <TextAction label="Add" accessibilityLabel={`Add ${hit.name}`} onPress={() => void ask(hit.name)} />
                  )}
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : found ? (
        <AppText variant="placeLine" tone="textSecondary" accessibilityLiveRegion="polite">No players found.</AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // design/places/players 04: the search at 113, the first block 34 under it.
  page: { marginTop: 24, gap: 10 },
  results: { marginTop: 24, gap: 10 },
  request: { marginTop: 8 },
  nextRequest: { marginTop: 16 },
  actions: { flexDirection: "row", gap: 10, marginTop: 10 },
  answer: { flex: 1, minHeight: 50 },
  nextGroup: { marginTop: 38 },
  adding: { marginTop: 28 },
  people: { marginTop: 8 },
  sentNote: { marginTop: 14 },
  relation: { position: "absolute", right: 0, top: 0, bottom: 0, justifyContent: "center" },
  end: { marginTop: 16 },
});
