// The M6 RPCs. Every call is made only while the signed-in session is this account, so one player's
// request, share or token can never be sent with another's session. null means the server could not be
// asked (offline, unreachable or not deployed yet): nothing is assumed to have happened.
import { accounts } from "../auth";
import type {
  Audience,
  Blocked,
  FeedPage,
  FriendsView,
  InboxFilter,
  InboxPage,
  LossDetail,
  NotificationPrefs,
  Profile,
  ReportReason,
  RequestStatus,
  SearchHit,
  SharingPrefs,
} from "./types";

async function call<T>(accountId: string, name: string, args?: Record<string, unknown>): Promise<T | null> {
  if (!accounts) return null;
  try {
    const { data } = await accounts.auth.getSession();
    if (data.session?.user.id !== accountId) return null;
    const result = await accounts.rpc(name, args);
    return result.error ? null : (result.data as T);
  } catch {
    return null;
  }
}
type Status = { status: string };

export function socialApi(accountId: string) {
  return {
    search: (query: string) => call<SearchHit[]>(accountId, "social_search", { p_query: query }),
    friends: () => call<FriendsView>(accountId, "friends_view"),
    request: (name: string) => call<{ status: RequestStatus; friendshipId?: string }>(accountId, "friend_request", { p_name: name }),
    respond: (friendshipId: string, accept: boolean) =>
      call<{ status: "friends" | "declined" | "not_found" | "friend_limit" }>(accountId, "friend_respond", { p_friendship: friendshipId, p_accept: accept }),
    cancel: (friendshipId: string) => call<Status>(accountId, "friend_cancel", { p_friendship: friendshipId }),
    remove: (friendshipId: string) => call<Status>(accountId, "friend_remove", { p_friendship: friendshipId }),
    block: (name: string) => call<Status>(accountId, "player_block", { p_name: name }),
    unblock: (name: string) => call<Status>(accountId, "player_unblock", { p_name: name }),
    blocked: () => call<Blocked[]>(accountId, "blocks_view"),
    report: (name: string, reason: ReportReason) => call<Status>(accountId, "player_report", { p_name: name, p_reason: reason }),
    profile: (name: string) => call<Profile>(accountId, "player_profile", { p_name: name }),
    feed: (before?: { at: number; id: string }) =>
      call<FeedPage>(accountId, "friends_feed", before ? { p_before_at: before.at, p_before_id: before.id } : {}),
    audience: (expeditionId: string) => call<{ audience: Audience }>(accountId, "capture_audience_get", { p_expedition: expeditionId }),
    setAudience: (expeditionId: string, audience: Audience, silhouette?: string) =>
      call<{ status: "ok" | "invalid" | "not_found" | "no_display_name"; audience?: Audience }>(accountId, "capture_audience_set", {
        p_expedition: expeditionId,
        p_audience: audience,
        p_silhouette: silhouette ?? null,
      }),
    sharingPrefs: () => call<SharingPrefs>(accountId, "sharing_prefs_get"),
    setSharingPrefs: (audience: Audience) => call<{ status: "ok" | "invalid"; audience?: Audience }>(accountId, "sharing_prefs_set", { p_audience: audience }),
    shapesPending: () => call<string[]>(accountId, "capture_shapes_pending"),
    attachShape: (expeditionId: string, silhouette: string) =>
      call<Status>(accountId, "capture_shape_attach", { p_expedition: expeditionId, p_silhouette: silhouette }),
    inbox: (filter: InboxFilter, before?: { at: number; id: string }) =>
      call<InboxPage>(accountId, "inbox_view", {
        // "everything" is the M7 filter that includes guild events; an older server treats it like "all".
        p_kind: filter === "all" ? "everything" : filter,
        ...(before ? { p_before_at: before.at, p_before_id: before.id } : {}),
      }),
    unread: () => call<number>(accountId, "inbox_unread"),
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
    registerToken: (token: string) => call<Status>(accountId, "push_token_register", { p_token: token, p_platform: "ios" }),
    revokeToken: (token: string) => call<Status>(accountId, "push_token_revoke", { p_token: token }),
  };
}
export type SocialApi = ReturnType<typeof socialApi>;
