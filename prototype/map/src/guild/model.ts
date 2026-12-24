// Pure guild rules for the screens: names, copy for every server answer, zones and contribution maths. No React, so Node
// tests run it. The numbers here only mirror D26 for early feedback; the server decides.
import { gridDisk } from "h3-js";
import { formatArea } from "../progressDisplay";
import type { CreateStatus, EmblemId, GuildRole, JoinStatus, RosterEntry } from "./types";

export const MAX_MEMBERS = 30;
export const MAX_DESCRIPTION = 140;
export const NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 '-]{1,22}[A-Za-z0-9]$/;

// In the order of the emblem picker (design/journeys U04).
export const EMBLEMS: readonly { id: EmblemId; label: string }[] = [
  { id: "heron", label: "Heron" },
  { id: "mossgate", label: "Tree" },
  { id: "northgate", label: "Gate" },
  { id: "ember", label: "Flame" },
  { id: "starfall", label: "Star" },
  { id: "riverbend", label: "Waves" },
];

/** Null when the name can be tried on the server; otherwise what is wrong with it. */
export function nameProblem(name: string): string | null {
  if (name.length === 0) return null;
  if (name.length < 3) return "Use at least 3 characters.";
  if (name.length > 24) return "Use at most 24 characters.";
  if (/ {2}/.test(name)) return "Use single spaces.";
  if (!NAME_PATTERN.test(name)) return "Use letters, numbers, spaces, ' and -. Start and end with a letter or number.";
  return null;
}

export const roleLabel: Record<GuildRole, string> = { leader: "Leader", officer: "Officer", member: "Member" };

/** "23 h" / "45 min" left of the wait after leaving or being removed. */
export function waitText(ms: number): string {
  const minutes = Math.ceil(ms / 60_000);
  if (minutes >= 60) return `${Math.ceil(minutes / 60)} h`;
  return `${Math.max(1, minutes)} min`;
}

export const createMessage = (status: CreateStatus, waitMs = 0): string =>
  ({
    ok: "",
    invalid: "Check the name and description.",
    taken: "That name is taken. Try another.",
    in_guild: "You are already in a guild.",
    wait: `You can start a guild in ${waitText(waitMs)}.`,
    no_display_name: "Choose your player name first (Profile).",
  })[status];

export const joinMessage = (status: JoinStatus, waitMs = 0): string =>
  ({
    joined: "You joined the guild.",
    requested: "Request sent. A Leader or Officer will answer.",
    not_found: "This guild is no longer available.",
    in_guild: "You are already in a guild. Leave it first.",
    wait: `You can join a guild in ${waitText(waitMs)}.`,
    full: `This guild is full (${MAX_MEMBERS} members).`,
    no_display_name: "Choose your player name first (Profile).",
    request_limit: "You have 10 requests waiting. Cancel one first.",
    guild_busy: "This guild has many waiting requests. Try again later.",
  })[status];

export const OFFLINE_NOTE = "Can't reach Wayborn. Nothing changed.";

/** Bar length of each member's contribution, relative to the largest (the design draws the leader's as the full bar). */
export function contributionShares(roster: readonly Pick<RosterEntry, "areaM2">[]): number[] {
  const most = Math.max(0, ...roster.map((r) => r.areaM2));
  return roster.map((r) => (most > 0 ? r.areaM2 / most : 0));
}

/** "6 members", "7.1 ha". */
export const guildFacts = (guild: { members: number; areaM2: number }) => [`${guild.members} ${guild.members === 1 ? "member" : "members"}`, heldText(guild.areaM2)];

export const heldText = (areaM2: number) => (areaM2 > 0 ? formatArea(areaM2) : "0 ha");

/**
 * Separate patches of ground among the revealed guild cells. Cells touching by an edge are one zone. Only what is
 * revealed on this phone is counted, so the number never describes ground the player has not seen.
 */
export function zoneCount(cells: readonly string[]): number {
  const all = new Set(cells);
  const seen = new Set<string>();
  let zones = 0;
  for (const start of all) {
    if (seen.has(start)) continue;
    zones += 1;
    const stack = [start];
    seen.add(start);
    while (stack.length) {
      const cell = stack.pop()!;
      // gridDisk(cell, 1) is the cell and its edge neighbours.
      for (const next of gridDisk(cell, 1)) {
        if (all.has(next) && !seen.has(next)) {
          seen.add(next);
          stack.push(next);
        }
      }
    }
  }
  return zones;
}

export const zonesText = (zones: number) => (zones === 1 ? "1 zone held now" : `${zones} zones held now`);

export function guildEventText(kind: string, guild: string | undefined, actor: string | null, state?: string): { title: string; detail: string } {
  const name = guild ?? "a guild";
  const outcome = (accepted: string) =>
    state === "pending" ? name : `${name}  ·  ${state === "accepted" ? accepted : state === "declined" ? "Declined" : "No longer available"}`;
  switch (kind) {
    case "guild_invite":
      return { title: "Guild invitation", detail: outcome("You joined") };
    case "guild_request":
      return { title: `${actor ?? "A player"} asked to join`, detail: outcome("Accepted") };
    case "guild_accepted":
      return { title: `You joined ${name}`, detail: "Your request was accepted" };
    default:
      return { title: `You are no longer in ${name}`, detail: "A Leader or Officer removed you" };
  }
}
