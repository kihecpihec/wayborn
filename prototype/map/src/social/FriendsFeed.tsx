// The Friends side of Activity (SOC-01). Shows friends' shared zone snapshots, newest first, with keyset
// paging. The list is re-requested whenever the tab opens and at most every 5 minutes otherwise (D25 point 5):
// a card the server stops returning becomes a "no longer shared" notice instead of staying readable.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { AppText, Button, InfoNotice, LandscapeState, color } from "../ui";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import { mergeFeed } from "./model";
import { FriendCard, GoneCard, Notice, OfflineNotice } from "./parts";
import { useCardSession, useLoad, useSocial } from "./SocialProvider";
import type { Card } from "./types";

export function FriendsFeed({ story, onCloseStory }: { story?: string; onCloseStory?: () => void } = {}) {
  const session = useCardSession();
  // Only the cursor keys survive reauthorization, never a protected card.
  const [seen, remember] = useState<Pick<Card, "id" | "sharedAt">[]>([]);
  if (session === null) return null;
  if (story) return <StoryPage key={`${session}:${story}`} story={story} seen={seen} remember={remember} onClose={onCloseStory} />;
  return <FeedPage key={session} seen={seen} remember={remember} />;
}

/**
 * FEED-12: an inbox link to one shared story. While the feed's rules still allow it, the story joins the feed; once
 * it was unshared, the friendship ended or a block exists, design/journeys J08 says so without saying why.
 */
function StoryPage({ story, seen, remember, onClose }: { story: string; seen: Keys; remember: (keys: Keys) => void; onClose?: () => void }) {
  const { api } = useSocial();
  const read = useLoad(() => api.story(story), `story:${story}`);
  if (read.status === "loading") return <AppText tone="textSecondary" accessibilityLiveRegion="polite">Loading the summary…</AppText>;
  if (read.status === "offline" || !read.data) return <OfflineNotice what="this summary" retry={() => void read.reload()} />;
  if (read.data.status !== "ok" || !read.data.card)
    return (
      <LandscapeState
        testID="story-unavailable"
        source={BACKDROP_STILLS.beacon}
        icon="shield"
        title="Summary unavailable"
        line="The player removed this summary or changed who can see it."
        style={styles.unavailable}
        action={<Button variant="tonal" label="Back to friends" onPress={() => onClose?.()} />}
      />
    );
  return <FeedPage seen={seen} remember={remember} pinned={read.data.card} />;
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

  // One child of the tab's content, so its gap does not add to the frame's spacing.
  return (
    <View>
      {status === "loading" ? (
        <AppText tone="textSecondary" accessibilityLiveRegion="polite">
          Loading friends&apos; activity…
        </AppText>
      ) : null}
      {status === "offline" ? <OfflineNotice what="your friends' activity" retry={() => void reload()} /> : null}
      {status === "ready" && items.length === 0 ? (
        <Notice
          title="No shared stories yet"
          body="When friends share an adventure it appears here. Find players to add friends."
        />
      ) : null}
      {groups.map((group, index) => (
        <View key={`${group.title}-${index}`} style={index === 0 ? styles.firstBlock : styles.laterBlock}>
          <View style={styles.head}>
            <AppText variant="blockHeading" accessibilityRole="header">
              {group.title}
            </AppText>
          </View>
          <View style={styles.rows}>
            {group.items.map((item) =>
              item.kind === "card" ? (
                <FriendCard
                  key={item.card.id}
                  card={item.card}
                  onOpen={() => router.push({ pathname: "/players/[name]", params: { name: item.card.author } })}
                />
              ) : (
                <GoneCard key={`gone-${item.id}`} />
              ),
            )}
          </View>
        </View>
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
      <View style={styles.privacy}>
        <InfoNotice icon="lock" iconColor={color.success} text="Shared summaries and zone shapes only. Routes and live locations stay private." minHeight={65} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // design/journeys J08: the landscape 33 pt under the switch.
  unavailable: { marginTop: 18 },
  // design/journeys 33: "Today" 33 below the switch, its first row 11 below it; the notice 21 after the last row.
  firstBlock: { marginTop: 20 },
  laterBlock: { marginTop: 30 },
  head: { minHeight: 29, justifyContent: "center", paddingHorizontal: 2 },
  rows: { marginTop: 11 },
  more: { marginTop: 21 },
  privacy: { marginTop: 21, paddingBottom: 16 },
});
