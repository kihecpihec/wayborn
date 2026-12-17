// The Friends side of Activity (SOC-01). Shows friends' shared zone snapshots, newest first, with keyset
// paging. The list is re-requested whenever the tab opens and at most every 5 minutes otherwise (D25 point 5):
// a card the server stops returning becomes a "no longer shared" notice instead of staying readable.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { AppText, BlockHead, Button, Icon, Rule, color } from "../ui";
import { mergeFeed } from "./model";
import { FriendCard, GoneCard, Notice, OfflineNotice } from "./parts";
import { useCardSession, useLoad, useSocial } from "./SocialProvider";
import type { Card } from "./types";

export function FriendsFeed() {
  const session = useCardSession();
  // Only the cursor keys survive reauthorization, never a protected card.
  const [seen, remember] = useState<Pick<Card, "id" | "sharedAt">[]>([]);
  return session === null ? null : <FeedPage key={session} seen={seen} remember={remember} />;
}

type Keys = Pick<Card, "id" | "sharedAt">[];
function FeedPage({ seen, remember }: { seen: Keys; remember: (keys: Keys) => void }) {
  const router = useRouter();
  const { api } = useSocial();
  const [previous] = useState(seen);
  const { status, data, reload } = useLoad(() => api.feed(), "feed");
  const [older, setOlder] = useState<Card[]>([]);
  const [more, setMore] = useState<boolean>();
  const [paging, setPaging] = useState(false);
  const [failed, setFailed] = useState(false);
  const cards = React.useMemo(() => [...(data?.cards ?? []), ...older], [data, older]);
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

  return (
    <>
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
        <View key={`${group.title}-${index}`} style={[styles.group, index === 0 && styles.first]}>
          {index > 0 ? <Rule /> : null}
          <BlockHead title={group.title} />
          {group.items.map((item, position) => (
            <React.Fragment key={item.kind === "card" ? item.card.id : `gone-${item.id}`}>
              {position > 0 ? <Rule style={styles.rule} /> : null}
              {item.kind === "card" ? (
                <FriendCard
                  card={item.card}
                  onOpen={() => router.push({ pathname: "/players/[name]", params: { name: item.card.author } })}
                />
              ) : (
                <GoneCard />
              )}
            </React.Fragment>
          ))}
        </View>
      ))}
      {hasMore ? (
        <Button
          variant="secondary"
          label={failed ? "Retry older stories" : "Show older"}
          loading={paging}
          onPress={() => void loadMore()}
        />
      ) : null}
      <View style={styles.privacy}>
        <Icon name="lock" size={18} color={color.textSecondary} />
        <AppText variant="rowValue" tone="textSecondary" style={styles.grow}>
          {"Shared summaries and zones only.\nNo routes or live locations."}
        </AppText>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  // Spacing from the approved frame 33.
  group: { gap: 10 },
  first: { marginTop: 17 },
  rule: { marginTop: 29, marginBottom: 3 },
  privacy: { flexDirection: "row", alignItems: "flex-start", gap: 15, paddingTop: 61, paddingBottom: 16 },
  grow: { flex: 1 },
});
