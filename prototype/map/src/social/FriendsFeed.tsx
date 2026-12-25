// The Friends side of Activity (SOC-01). Shows friends' shared zone snapshots, newest first, with keyset
// paging. The list is re-requested whenever the tab opens and at most every 5 minutes otherwise (D25 point 5):
// a card the server stops returning becomes a "no longer shared" notice instead of staying readable.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { outingLabel } from "../activityMode";
import { Campfire, Sitting, You, type Seat } from "../activity/Campfire";
import { zoneInStars } from "../activity/constellation";
import { FireMessage } from "../activity/FireMessage";
import { ZoneInSky } from "../activity/PixelSky";
import { normalizeAvatar } from "../avatar/appearance";
import { useSceneScale, type PlaceBottom } from "../places/PlaceScreen";
import { AppText, Appear, Button, Icon, LoadingText, color, layout, places } from "../ui";
import { cardStats, decodeSilhouette, mergeFeed } from "./model";
import { FriendCard, GoneCard } from "./parts";
import { AddFriends, useAsk } from "./Players";
import { useCardSession, useLoad, useSocial } from "./SocialProvider";
import type { Card } from "./types";

export function FriendsFeed({ bottom, story, onCloseStory }: { bottom: PlaceBottom; story?: string; onCloseStory?: () => void }) {
  const session = useCardSession();
  // Only the cursor keys survive reauthorization, never a protected card.
  const [seen, remember] = useState<Pick<Card, "id" | "sharedAt">[]>([]);
  return (
    <View style={{ paddingBottom: bottom.inset + bottom.banner + 12 }}>
      {session === null ? <Campfire fire="solo"><You withPet={false} /></Campfire>
        : story ? <StoryPage key={`${session}:${story}`} story={story} seen={seen} remember={remember} onClose={onCloseStory} />
        : <FeedPage key={session} seen={seen} remember={remember} />}
    </View>
  );
}

const Unlit = () => <Campfire fire="cold"><You cold withPet={false} /></Campfire>;
function Unreachable({ what, retry }: { what: string; retry: () => void }) {
  return (
    <>
      <Unlit />
      <FireMessage title="Can’t reach Wayborn" line={`Connect to the internet to load ${what}.`} action={<Button icon="retry" label="Try again" onPress={retry} />} />
    </>
  );
}
function Waiting({ children }: { children: string }) {
  return (
    <>
      <Campfire fire="solo"><You withPet={false} /></Campfire>
      <View style={styles.loading}><LoadingText>{children}</LoadingText></View>
    </>
  );
}

/**
 * FEED-12: an inbox link to one shared story. While the feed's rules still allow it, the story joins the feed; once
 * it was unshared, the friendship ended or a block exists, design/places activity 14 says so without saying why.
 */
function StoryPage({ story, seen, remember, onClose }: { story: string; seen: Keys; remember: (keys: Keys) => void; onClose?: () => void }) {
  const { api } = useSocial();
  const read = useLoad(() => api.story(story), `story:${story}`);
  if (read.status === "loading") return <Waiting>Loading the summary…</Waiting>;
  if (read.status === "offline" || !read.data) return <Unreachable what="this summary" retry={() => void read.reload()} />;
  if (read.data.status !== "ok" || !read.data.card)
    return (
      <>
        <Unlit />
        <FireMessage pixel testID="story-unavailable" title="Summary unavailable" line="The player removed this summary or changed who can see it."
          action={<Button label="Back to friends" onPress={() => onClose?.()} />} />
      </>
    );
  return <FeedPage seen={seen} remember={remember} pinned={read.data.card} />;
}

/**
 * Without a story: someone without friends sees players to add (design/places/players 01), the only time they stand on
 * this tab. With friends, adding is behind the button at the top right alone (03).
 */
function NothingShared() {
  const { api } = useSocial();
  const { status, data } = useLoad(async () => {
    const view = await api.friends();
    return view && { players: view.friends.length ? null : await api.playersToAdd() };
  }, "nothing-shared");
  const asking = useAsk(data);
  if (status === "loading") return <Waiting>Loading friends’ activity…</Waiting>;
  if (data?.players?.length)
    return (
      <>
        <Campfire fire="solo" lift={108}><You withPet={false} /></Campfire>
        <Appear style={styles.list}>
          <AppText variant="placeLine" tone="textSecondary" align="center" style={styles.promise}>Friends’ shared adventures appear here.</AppText>
          <AddFriends players={data.players} {...asking} />
          <Private />
        </Appear>
      </>
    );
  return (
    <>
      <Campfire fire="solo"><You withPet={false} /></Campfire>
      <FireMessage title="No shared stories yet" line="When friends share an adventure it appears here.">
        <Private />
      </FireMessage>
    </>
  );
}

type Keys = Pick<Card, "id" | "sharedAt">[];
function FeedPage({ seen, remember, pinned }: { seen: Keys; remember: (keys: Keys) => void; pinned?: Card }) {
  const router = useRouter();
  const { api } = useSocial();
  const [previous] = useState(seen);
  const { status, data, reload } = useLoad(() => api.feed(), "feed");
  const [older, setOlder] = useState<Card[]>([]);
  const [more, setMore] = useState<boolean>();
  const [paging, setPaging] = useState(false);
  const [failed, setFailed] = useState(false);
  // An inbox story older than the loaded pages still appears, in its place by share time.
  const cards = React.useMemo(() => {
    const all = [...(data?.cards ?? []), ...older];
    if (!pinned || all.some((c) => c.id === pinned.id)) return all;
    return [...all, pinned].sort((a, b) => b.sharedAt - a.sharedAt || (a.id < b.id ? 1 : -1));
  }, [data, older, pinned]);
  const hasMore = more ?? data?.hasMore ?? false;
  const items = data ? mergeFeed(previous, cards, !hasMore) : [];
  React.useEffect(() => {
    if (data) remember(cards.map(({ id, sharedAt }) => ({ id, sharedAt })));
  }, [cards, data, remember]);
  const loadMore = async () => {
    const last = cards.at(-1);
    if (!last || paging) return;
    setPaging(true);
    const page = await api.feed({ at: last.sharedAt, id: last.id });
    setPaging(false);
    setFailed(!page);
    if (!page) return;
    const known = new Set(cards.map((c) => c.id));
    setOlder((old) => [...old, ...page.cards.filter((c) => !known.has(c.id))]);
    setMore(page.hasMore);
  };

  // "Today" and "Earlier"; a story that is gone keeps its place under the one above it.
  const midnight = new Date().setHours(0, 0, 0, 0);
  const groups: { title: "Today" | "Earlier"; items: typeof items }[] = [];
  for (const item of items) {
    const title = item.kind === "card" ? (item.card.sharedAt >= midnight ? "Today" : "Earlier") : (groups.at(-1)?.title ?? "Today");
    if (groups.at(-1)?.title !== title) groups.push({ title, items: [] });
    groups.at(-1)!.items.push(item);
  }

  // The newest shared zone is in the sky; the last three who shared sit at the fire. That says nothing about who is online.
  const newest = cards.find((card) => card.silhouette);
  const zone = React.useMemo(() => (newest?.silhouette ? zoneInStars(decodeSilhouette(newest.silhouette), 58, 38) : null), [newest]);
  const atTheFire = cards.filter((card, i) => cards.findIndex((c) => c.author === card.author) === i).slice(0, SEATS.length);
  const scale = useSceneScale();
  const visit = (name: string) => router.push({ pathname: "/players/[name]", params: { name } });

  if (status === "loading" && !data) return <Waiting>Loading friends’ activity…</Waiting>;
  if (status === "offline" && !data) return <Unreachable what="your friends’ activity" retry={() => void reload()} />;
  if (!items.length) return <NothingShared />;
  return (
    <View>
      <Campfire fire="friends">
        <You withPet={false} name="You" />
        {atTheFire.map((card, i) => <Sitting key={card.author} seat={SEATS[i]} look={normalizeAvatar(card.look)} name={card.author} marked={!!zone && card.author === newest?.author}
          onPress={() => visit(card.author)} />)}
        {zone && newest ? (
          <Appear rise={0} style={[styles.sky, { top: 160 * scale, height: 178 * scale }]}>
            <View style={styles.zone}><ZoneInSky zone={zone} owner="friend" px={3 * scale} testID="friend-zone" /></View>
            <View style={styles.caption}>
              <AppText variant="skyCaption" align="center" numberOfLines={1}>{`${newest.author}’s ${outingLabel(newest.mode)}`}</AppText>
              <AppText variant="rowDetail" tone="textSecondary" align="center">{[cardStats(newest).area, cardStats(newest).duration].filter(Boolean).join("  ·  ")}</AppText>
            </View>
          </Appear>
        ) : null}
      </Campfire>
      <View style={styles.list}>
      {groups.map((group, index) => (
        <Appear key={`${group.title}-${index}`} style={index === 0 ? styles.firstBlock : styles.laterBlock}>
          <View style={styles.head}>
            <AppText variant="subheading" accessibilityRole="header">
              {group.title}
            </AppText>
          </View>
          <View>
            {group.items.map((item) =>
              item.kind === "card" ? (
                <FriendCard
                  key={item.card.id}
                  card={item.card}
                  onOpen={() => visit(item.card.author)}
                />
              ) : (
                <GoneCard key={`gone-${item.id}`} />
              ),
            )}
          </View>
        </Appear>
      ))}
      {hasMore ? (
        <Button
          variant="secondary"
          label={failed ? "Retry older stories" : "Show older"}
          loading={paging}
          onPress={() => void loadMore()}
          style={styles.more}
        />
      ) : null}
      <Private />
      </View>
    </View>
  );
}

/** Newest beside the fire, then the seat next to the player, then the outer one. */
const SEATS = ["right", "farLeft", "farRight"] as const satisfies readonly Seat[];

const Private = () => (
  <View style={styles.privacy}>
    <Icon name="lock" size={15} color={color.success} />
    <AppText variant="rowDetail" tone="textSecondary">Routes and live locations stay private.</AppText>
  </View>
);

// design/places activity 11: "Today" at 518 under a scene that ends at 516, rows 60 apart from 546, the private line 4 under them.
const styles = StyleSheet.create({
  list: { paddingHorizontal: layout.screenMargin },
  firstBlock: { marginTop: 2 },
  // design/places/players 01: the line at 443 under a scene that ends at 408, "Add friends" at 497.
  promise: { marginTop: 12, marginBottom: 20 },
  laterBlock: { marginTop: 18 },
  head: { minHeight: 28, justifyContent: "center" },
  loading: { paddingTop: 20, alignItems: "center" },
  sky: { position: "absolute", left: 0, right: 0, alignItems: "center", justifyContent: "flex-end" },
  zone: { flex: 1, justifyContent: "center" },
  caption: { maxWidth: 230, minWidth: 142, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 5, backgroundColor: places.nameTag },
  more: { marginTop: 18 },
  privacy: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, minHeight: 22, marginTop: 14 },
});
