import { accountRpc as call } from "../auth/accountRpc";
import type {
  Audience,
  Card,
  Blocked,
  FeedPage,
  FriendsView,
  InboxFilter,
  InboxPage,
  LossDetail,
  NotificationPrefs,
  PlayerToAdd,
  Profile,
  ReportReason,
  RequestStatus,
  SearchHit,
  SharingPrefs,
} from "./types";

const knownAudience = (v: {audience: Audience}) => ["private", "friends", "everyone"].includes(v.audience);
type Status = { status: string };

export function socialApi(accountId: string) {
  return {
    search: (query: string) => call<SearchHit[] | "rate_limited">(accountId, "social_search", { p_query: query }, Array.isArray, "rate_limited"),
    friends: () => call<FriendsView>(accountId, "friends_view", undefined, v => Array.isArray(v.friends) && Array.isArray(v.incoming) && Array.isArray(v.outgoing)),
    /** FRIENDS-06: at most ten. A server without it answers null, and the lists stay away. */
    playersToAdd: () => call<PlayerToAdd[]>(accountId, "players_to_add", undefined, Array.isArray),
    request: (name: string) => call<{ status: RequestStatus; friendshipId?: string }>(accountId, "friend_request", { p_name: name }),
    respond: (friendshipId: string, accept: boolean) =>
      call<{ status: "friends" | "declined" | "not_found" | "friend_limit" }>(accountId, "friend_respond", { p_friendship: friendshipId, p_accept: accept }),
    cancel: (friendshipId: string) => call<Status>(accountId, "friend_cancel", { p_friendship: friendshipId }),
    remove: (friendshipId: string) => call<Status>(accountId, "friend_remove", { p_friendship: friendshipId }),
    block: (name: string) => call<Status>(accountId, "player_block", { p_name: name }),
    unblock: (name: string) => call<Status>(accountId, "player_unblock", { p_name: name }),
    blocked: () => call<Blocked[]>(accountId, "blocks_view", undefined, Array.isArray),
    report: (name: string, reason: ReportReason) => call<Status>(accountId, "player_report", { p_name: name, p_reason: reason }),
    profile: (name: string) => call<Profile>(accountId, "player_profile", { p_name: name }),
    feed: (before?: { at: number; id: string }) =>
      call<FeedPage>(accountId, "friends_feed", before ? { p_before_at: before.at, p_before_id: before.id } : {}, page => Array.isArray(page.cards) && typeof page.hasMore === "boolean"),
    /** FEED-12: one friend's shared story under the feed's rules, for an inbox link. */
    story: (expeditionId: string) =>
      call<{ status: "ok" | "unavailable"; card?: Card }>(accountId, "friend_story", { p_expedition: expeditionId }, (v) => typeof v.status === "string"),
    audience: (expeditionId: string) => call<{ audience: Audience }>(accountId, "capture_audience_get", { p_expedition: expeditionId }, knownAudience),
    setAudience: (expeditionId: string, audience: Audience, silhouette?: string) =>
      call<{ status: "ok" | "invalid" | "not_found" | "no_display_name"; audience?: Audience }>(accountId, "capture_audience_set", {
        p_expedition: expeditionId,
        p_audience: audience,
        p_silhouette: silhouette ?? null,
      }),
    sharingPrefs: () => call<SharingPrefs>(accountId, "sharing_prefs_get", undefined, knownAudience),
    setSharingPrefs: (audience: Audience) => call<{ status: "ok" | "invalid"; audience?: Audience }>(accountId, "sharing_prefs_set", { p_audience: audience }),
    shapesPending: () => call<string[]>(accountId, "capture_shapes_pending"),
    attachShape: (expeditionId: string, silhouette: string) =>
      call<Status>(accountId, "capture_shape_attach", { p_expedition: expeditionId, p_silhouette: silhouette }),
    inbox: (filter: InboxFilter, before?: { at: number; id: string }) =>
      call<InboxPage>(accountId, "inbox_view", {
        // "all_with_pets" also returns season starts (NOTIFY-13) and trips (NOTIFY-15); older apps keep their own filters,
        // which never send a kind they cannot draw. A server without it treats it like "all".
        p_kind: filter === "all" ? "all_with_pets" : filter,
        ...(before ? { p_before_at: before.at, p_before_id: before.id } : {}),
      }, page => Array.isArray(page.events) && typeof page.hasMore === "boolean"),
    unread: () => call<number>(accountId, "inbox_unread", undefined, Number.isInteger),
    markRead: (ids?: string[]) => call<number>(accountId, "inbox_read", { p_ids: ids ?? null }),
    lossDetail: (eventId: string) => call<LossDetail>(accountId, "territory_loss_detail", { p_event: eventId }),
    prefs: () => call<NotificationPrefs>(accountId, "notification_prefs_get"),
    setPrefs: (p: NotificationPrefs) =>
      call<Status>(accountId, "notification_prefs_set", {
        p_push: p.push,
        p_territory: p.territory,
        p_friends: p.friends,
        p_quiet: p.quiet,
        p_quiet_start: p.quietStart,
        p_quiet_end: p.quietEnd,
        p_utc_offset: p.utcOffset,
      }),
    /** NOTIFY-13: the season start alert, its own call so a server without it leaves the others alone. */
    setFrontierAlerts: (on: boolean) => call<Status>(accountId, "notification_frontier_set", { p_frontier: on }),
    registerToken: (token: string) => call<Status>(accountId, "push_token_register", { p_token: token, p_platform: "ios" }),
    revokeToken: (token: string) => call<Status>(accountId, "push_token_revoke", { p_token: token }),
  };
}
export type SocialApi = ReturnType<typeof socialApi>;
