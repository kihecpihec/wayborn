// Pure rules for the social screens: card and inbox copy, grouping, the silhouette codec, quiet-hour
// times and the feed's no-longer-shared notice. No React, so Node tests run it.
import { formatArea, formatDistance, formatPlaces } from "../progressDisplay";
import { guildEventText } from "../guild/model";
import type { Card, InboxEvent, InboxKind } from "./types";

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
  if (hours < 24) return `${hours} h ago`;
  const day = new Date(now);
  day.setHours(0, 0, 0, 0);
  if (at >= day.getTime() - 86_400_000) return "Yesterday";
  return new Date(at).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
}

export const cardStats = (card: Card) => ({
  area: card.areaM2 ? formatArea(card.areaM2) : null,
  duration: `${card.minutes} min`,
  distance: formatDistance(card.distanceM),
  places: card.newCells > 0 ? formatPlaces(card.newCells) : null,
});

export type Section = { title: "Today" | "Earlier this week" | "Earlier"; events: InboxEvent[] };
/** Inbox sections as in SOC-13. `events` are newest first. */
export function inboxSections(events: readonly InboxEvent[], now = Date.now()): Section[] {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const today = start.getTime();
  const week = today - 6 * 86_400_000;
  const out: Section[] = [
    { title: "Today", events: [] },
    { title: "Earlier this week", events: [] },
    { title: "Earlier", events: [] },
  ];
  for (const event of events) out[event.at >= today ? 0 : event.at >= week ? 1 : 2].events.push(event);
  return out.filter((section) => section.events.length > 0);
}

export function inboxText(event: InboxEvent): { title: string; detail: string } {
  const who = event.actor ?? "Another player";
  switch (event.kind as InboxKind) {
    case "territory_loss": {
      const area = formatArea(event.areaM2 ?? 0);
      return { title: `${who} took part of your territory`, detail: `${area} changed owner · your discovery stays` };
    }
    case "guild_result": return {title:"Weekly Frontier results",detail:"See your final standings and rewards."};
    case "guild_disqualified": return {title:"Competition update",detail:"A moderation decision affected your round."};
    case "territory_reset":
      return { title: "A season ended", detail: "Territory was reset for everyone. Your discovery stays." };
    case "friend_request":
      return {
        title: `${who} sent a friend request`,
        detail: event.state === "pending" ? "Accept or decline" : event.state === "accepted" ? "You are friends" : event.state === "declined" ? "Declined" : "No longer available",
      };
    case "friend_accepted":
      return { title: `${who} accepted your request`, detail: "You are friends" };
    case "guild_invite":
    case "guild_request":
    case "guild_accepted":
    case "guild_removed":
      return guildEventText(event.kind, event.guild, event.actor, event.state);
    default:
      return { title: `${who} shared an adventure`, detail: event.areaM2 ? `${formatArea(event.areaM2)} · zone snapshot` : "Summary only" };
  }
}

/**
 * Merges a refreshed feed into what the screen already showed. A card the server no longer returns was
 * unshared, or the friendship ended: it stays as a notice instead of vanishing (SOC-01). A card that is
 * no longer authorised keeps no content, only its id. `ids` is what was visible before the refresh.
 */
export type FeedItem = { kind: "card"; card: Card } | { kind: "gone"; id: string };
export function mergeFeed(previous: readonly FeedItem[], fresh: readonly Card[], complete: boolean): FeedItem[] {
  const freshIds = new Set(fresh.map((c) => c.id));
  const oldest = fresh.length ? fresh[fresh.length - 1] : null;
  const notices: FeedItem[] = [];
  for (const item of previous) {
    if (item.kind === "gone") notices.push(item);
    // Cards older than the fresh page are just not loaded yet; newer ones that vanished were revoked.
    else if (!freshIds.has(item.card.id) && (complete || !oldest || item.card.sharedAt >= oldest.sharedAt))
      notices.push({ kind: "gone", id: item.card.id });
  }
  return [...fresh.map((card): FeedItem => ({ kind: "card", card })), ...notices];
}

export const minutesToClock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
/** Offset of this device from UTC in minutes, east positive; what quiet hours are judged against. */
export const deviceUtcOffset = (now = new Date()) => -now.getTimezoneOffset();

/** Area shown for a number of cells: the same average-cell rule the server uses for cards and inbox rows (D25). */
export const AVERAGE_CELL_M2 = 2150;
export const areaOfCells = (count: number) => count * AVERAGE_CELL_M2;
