// The Friends side of Activity (SOC-01). Shows friends' shared zone snapshots, newest first, with keyset
// paging. The list is re-requested whenever the tab opens and at most every 5 minutes otherwise (D25 point 5):
// a card the server stops returning becomes a "no longer shared" notice instead of staying readable.
import React, { useState } from "react";
import { useRouter } from "expo-router";
import { AppText, Button } from "../ui";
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

  return (
    <>
      <AppText variant="caption" tone="textSecondary">
        Zone shapes and summaries only. No routes or live location.
      </AppText>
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
      {items.map((item) =>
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
      {hasMore ? (
        <Button
          variant="secondary"
          label={failed ? "Retry older stories" : "Show older"}
          loading={paging}
          onPress={() => void loadMore()}
        />
      ) : null}
    </>
  );
}
