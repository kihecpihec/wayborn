// What the M6 RPCs return (docs/m6-social.md). Names are display names; no account ids, cells or coordinates.
export type Relation = "none" | "friend" | "requested" | "incoming";
export type Look = unknown; // normalised by avatar/appearance before it is drawn

export type SearchHit = { name: string; look: Look; relation: Relation; friendshipId: string | null };
/** `level` is missing from a server before change 0068. */
export type Friend = { friendshipId: string; name: string; look: Look; level?: number; lastShared: number | null };
/** Someone the player could ask, listed without a search. `guild`: they share the player's own guild. */
export type PlayerToAdd = { name: string; look: Look; level: number; guild: boolean };
export type Request = { friendshipId: string; name: string; look: Look; at: number };
export type FriendsView = { friends: Friend[]; incoming: Request[]; outgoing: Request[] };
export type Blocked = { name: string; look: Look; at: number };

export type RequestStatus = "requested" | "friends" | "not_found" | "blocked" | "friend_limit" | "request_limit";

export type Card = {
  id: string;
  author: string;
  look: Look;
  mode: "walk" | "run" | "cycle";
  /** Null when the adventure captured nothing. */
  areaM2: number | null;
  minutes: number;
  /** Rounded to 100 m on the server. */
  distanceM: number;
  /** Places the author found on it. */
  newCells: number;
  /** Rounded down to the hour on the server. */
  sharedAt: number;
  /** 32 x 12 one-bit shape, row by row, north first. */
  /** Null when there is no zone to draw. */
  silhouette: string | null;
};
export type FeedPage = { cards: Card[]; hasMore: boolean };

export type Profile =
  | { status: "ok"; name: string; look: Look; backdrop?: string; pet?: string | null;
      /** What the player called the pet, and what stands on their shelf: one entry per spot. An older server sends the honors only. */
      petName?: string | null; shelfSpots?: (string | null)[]; shelf?: string[];
      /** The title they chose, as its honor key. Their frame travels in `look`. */
      title?: string | null; relation: Relation; friendshipId: string | null; level?: number; since?: number; cards?: Card[]; sharedCount?: number; guild?: { id: string; name: string; emblem: string } }
  | { status: "not_found" | "self" };

export type InboxKind =
  | "territory_loss"
  | "territory_reset"
  | "friend_request"
  | "friend_accepted"
  | "friend_share"
  | "guild_invite"
  | "guild_request"
  | "guild_accepted"
  | "guild_removed" | "guild_result" | "guild_disqualified"
  | "season_start"
  | "pet_back";
export type InboxEvent = {
  id: string;
  kind: InboxKind;
  at: number;
  read: boolean;
  actor: string | null;
  look: Look | null;
  count?: number;
  areaM2?: number;
  competitionId?: string;
  season?: string;
  friendshipId?: string;
  state?: "pending" | "accepted" | "declined" | "cancelled" | "gone";
  expeditionId?: string;
  /** Guild events (M7): the guild's name and emblem id. */
  guild?: string;
  emblem?: string;
};
export type InboxPage = { events: InboxEvent[]; hasMore: boolean; unread: number };
export type InboxFilter = "all" | "territory" | "friends" | "guild";

/** [cell, current owner's display name (null when it is the player's again), mine]. */
export type LossCell = [string, string | null, boolean];
export type LossDetail = { status: "ok"; event: InboxEvent; cells: LossCell[] } | { status: "not_found" };

export type NotificationPrefs = {
  push: boolean;
  territory: boolean;
  friends: boolean;
  /** M7. Absent from a server without guilds: treated as on. */
  guild?: boolean;
  /** NOTIFY-13: when a new season starts. Absent from an older server: treated as on. */
  frontier?: boolean;
  quiet: boolean;
  quietStart: number;
  quietEnd: number;
  utcOffset: number;
};
export type Audience = "private" | "friends" | "everyone";
/** The default for new adventures (D25 amendment). `chosen` is false until the player picks one. */
export type SharingPrefs = { audience: Audience; chosen: boolean };
export type ReportReason = "harassment" | "inappropriate_name" | "cheating" | "other";
