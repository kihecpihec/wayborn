// The Friends side of Activity (SOC-01). Shows friends' shared zone snapshots, newest first, with keyset
// paging. The list is re-requested whenever the tab opens and at most every 5 minutes otherwise (D25 point 5):
// a card the server stops returning becomes a "no longer shared" notice instead of staying readable.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useRouter } from "expo-router";
import { AppText, Button } from "../ui";
import { mergeFeed, type FeedItem } from "./model";
import { FriendCard, GoneCard, Notice, OfflineNotice } from "./parts";
import { useSocial } from "./SocialProvider";

export const FEED_MAX_AGE_MS = 5 * 60_000;

export function FriendsFeed() {
  const router = useRouter();
  const { api } = useSocial();
  const [items, setItems] = useState<FeedItem[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "offline">("loading");
  const [hasMore, setHasMore] = useState(false);
  const itemsRef = useRef<FeedItem[]>([]);
  const fresh = useRef(0);

  const refresh = useCallback(async () => {
    const page = await api.feed();
    if (!page) return setStatus("offline");
    const merged = mergeFeed(itemsRef.current, page.cards, !page.hasMore);
    itemsRef.current = merged;
    fresh.current = Date.now();
    setItems(merged);
    setHasMore(page.hasMore);
    setStatus("ready");
  }, [api]);
  useEffect(() => {
    let live = true;
    void api.feed().then((page) => {
      if (!live) return;
      if (!page) return setStatus("offline");
      const merged = mergeFeed(itemsRef.current, page.cards, !page.hasMore);
      itemsRef.current = merged;
      fresh.current = Date.now();
      setItems(merged);
      setHasMore(page.hasMore);
      setStatus("ready");
    });
    const sub = AppState.addEventListener("change", (state) => state === "active" && Date.now() - fresh.current > FEED_MAX_AGE_MS && void refresh());
    const timer = setInterval(() => Date.now() - fresh.current > FEED_MAX_AGE_MS && void refresh(), 60_000);
    return () => {
      live = false;
      sub.remove();
      clearInterval(timer);
    };
  }, [api, refresh]);

  const loadMore = async () => {
    const cards = items.filter((i): i is FeedItem & { kind: "card" } => i.kind === "card");
    const last = cards[cards.length - 1]?.card;
    const page = await api.feed(last ? { at: last.sharedAt, id: last.id } : undefined);
    if (!page) return setStatus("offline");
    const known = new Set(items.map((i) => (i.kind === "card" ? i.card.id : i.id)));
    const merged = [...items.filter((i) => i.kind === "card"), ...page.cards.filter((c) => !known.has(c.id)).map((card): FeedItem => ({ kind: "card", card })), ...items.filter((i) => i.kind === "gone")];
    itemsRef.current = merged;
    setItems(merged);
    setHasMore(page.hasMore);
  };

  return (
    <>
      <AppText variant="caption" tone="textSecondary">Zone shapes and summaries only. No routes or live location.</AppText>
      {status === "loading" ? <AppText tone="textSecondary" accessibilityLiveRegion="polite">Loading friends&apos; activity…</AppText> : null}
      {status === "offline" ? <OfflineNotice what="your friends' activity" retry={() => void refresh()} /> : null}
      {status === "ready" && items.length === 0 ? (
        <Notice title="No shared stories yet" body="When friends share an adventure it appears here. Find players to add friends." action={undefined} />
      ) : null}
      {items.map((item) =>
        item.kind === "card" ? (
          <FriendCard key={item.card.id} card={item.card} onOpen={() => router.push({ pathname: "/players/[name]", params: { name: item.card.author } })} />
        ) : (
          <GoneCard key={`gone-${item.id}`} />
        ),
      )}
      {hasMore ? <Button variant="secondary" label="Show older" onPress={() => void loadMore()} /> : null}
    </>
  );
}
