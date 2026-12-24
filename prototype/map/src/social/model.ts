// Pure rules for the social screens: card and inbox copy, grouping, the silhouette codec, quiet-hour
// times and the feed's no-longer-shared notice. No React, so Node tests run it.
import { countLabel } from "../progression/model";
import { cellsOf, formatCells, formatPlaces } from "../progressDisplay";
import { guildEventText } from "../guild/model";
import type { Card, FriendsView, InboxEvent, InboxKind, Relation, RequestStatus } from "./types";

export const SILHOUETTE_COLUMNS = 32;
export const SILHOUETTE_ROWS = 12;

/** Rows of filled flags to the 384-character string the server stores. */
export function encodeSilhouette(rows: readonly (readonly boolean[])[]): string {
  return rows.map((row) => row.map((on) => (on ? "1" : "0")).join("")).join("");
}
export function decodeSilhouette(text: string): boolean[][] {
  const valid = text.length === SILHOUETTE_COLUMNS * SILHOUETTE_ROWS && /^[01]+$/.test(text);
  return Array.from({ length: SILHOUETTE_ROWS }, (_, y) =>
    Array.from({ length: SILHOUETTE_COLUMNS }, (_, x) => valid && text[y * SILHOUETTE_COLUMNS + x] === "1"),
  );
}
/** The server refuses an empty or solid shape; so does the phone, before asking. */
export const silhouetteUsable = (text: string) => {
  const on = [...text].filter((c) => c === "1").length;
  return text.length === SILHOUETTE_COLUMNS * SILHOUETTE_ROWS && on >= 4 && text.length - on >= 4;
};

export function ago(at: number, now = Date.now()): string {
  const minutes = Math.max(0, Math.floor((now - at) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const day = new Date(now);
  day.setHours(0, 0, 0, 0);
  if (at >= day.getTime() - 86_400_000) return "Yesterday";
  // design/journeys 35: the weekday within the last week, then the date.
  if (at >= day.getTime() - 6 * 86_400_000) return new Date(at).toLocaleDateString("en-GB", { weekday: "long" });
  return new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export const cardStats = (card: Card) => ({
  area: card.areaM2 ? formatCells(cellsOf(card.areaM2)) : null,
  duration: `${card.minutes} min`,
  // Shared distances are rounded to 100 m on the server: one decimal is exact (journeys M03).
  distance: `${(Math.max(0, card.distanceM || 0) / 1000).toFixed(1)} km`,
  places: card.newCells > 0 ? formatPlaces(card.newCells) : null,
});

export type Section = { title: "Today" | "Earlier"; events: InboxEvent[] };
/** Inbox sections (SOC-13, design/journeys 35). `events` are newest first. */
export function inboxSections(events: readonly InboxEvent[], now = Date.now()): Section[] {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const today = start.getTime();
  const out: Section[] = [
    { title: "Today", events: [] },
    { title: "Earlier", events: [] },
  ];
  for (const event of events) out[event.at >= today ? 0 : 1].events.push(event);
  return out.filter((section) => section.events.length > 0);
}

/** One inbox row: a short title and, when there is something to add, one detail before the time. */
export function inboxText(event: InboxEvent): { title: string; detail: string } {
  const who = event.actor ?? "Another player";
  switch (event.kind as InboxKind) {
    case "territory_loss":
      return { title: "Territory changed", detail: formatCells(cellsOf(event.areaM2 ?? 0)) };
    case "guild_result": return {title:"Frontier results",detail:""};
    case "pet_back": return { title: "Your unicorn is back", detail: event.count ? `${countLabel(event.count, "cell")} captured` : "No cells this time" };
    case "season_start": return { title: "The Frontier is open", detail: "New season has started" };
    case "guild_disqualified": return {title:"Competition update",detail:"A moderation decision affected your round."};
    case "territory_reset":
      return { title: "A season ended", detail: "Territory was reset. Discovery stays." };
    case "friend_request":
      return {
        title: `${who} sent a request`,
        detail: event.state === "pending" ? "" : event.state === "accepted" ? "You are friends" : event.state === "declined" ? "Declined" : "No longer available",
      };
    case "friend_accepted":
      return { title: "Friend request accepted", detail: who };
    case "guild_invite":
    case "guild_request":
    case "guild_accepted":
    case "guild_removed":
      return guildEventText(event.kind, event.guild, event.actor, event.state);
    default:
      return { title: `${who} shared an adventure`, detail: event.areaM2 ? formatCells(cellsOf(event.areaM2)) : "Summary only" };
  }
}

/**
 * Merges a refreshed feed into what the screen already showed. A card the server no longer returns was
 * unshared, or the friendship ended: it stays as a notice instead of vanishing (SOC-01). A card that is
 * no longer authorised keeps no content, only its id. `ids` is what was visible before the refresh.
 */
export type FeedItem = { kind: "card"; card: Card } | { kind: "gone"; id: string };
type CardKey = Pick<Card, "id" | "sharedAt">;
export function mergeFeed(previous: readonly CardKey[], fresh: readonly Card[], complete: boolean): FeedItem[] {
  const freshIds = new Set(fresh.map(c => c.id));
  const oldest = fresh.at(-1);
  const items: FeedItem[] = fresh.map(card => ({kind:"card",card}));
  for (const {id,sharedAt} of previous) {
    // Match the database's descending (shared_at, expedition_id) cursor exactly.
    const covered = complete || !oldest || sharedAt > oldest.sharedAt || (sharedAt === oldest.sharedAt && id >= oldest.id);
    if (covered && !freshIds.has(id)) items.push({kind:"gone",id});
  }
  return items;
}

export const minutesToClock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
/** Offset of this device from UTC in minutes, east positive; what quiet hours are judged against. */
export const deviceUtcOffset = (now = new Date()) => -now.getTimezoneOffset();

/** What the player reads after asking someone to be friends. */
export const requestMessage: Record<RequestStatus, string> = {
  requested: "Request sent.",
  friends: "You are friends.",
  not_found: "No player with that name.",
  blocked: "You blocked this player. Unblock them in Settings first.",
  friend_limit: "You have reached the friend limit (200).",
  request_limit: "You have 20 requests waiting. Wait for answers or cancel some.",
};

/** How the player stands with someone, by name. `asked`: requests sent on this page. The server never tells the sender that
 * a request was declined, so one it no longer lists still reads as sent. */
export function relationTo(name: string, friends: FriendsView, asked: ReadonlySet<string>): Relation {
  const has = (people: { name: string }[]) => people.some((person) => person.name === name);
  if (has(friends.friends)) return "friend";
  if (has(friends.incoming)) return "incoming";
  return has(friends.outgoing) || asked.has(name) ? "requested" : "none";
}
