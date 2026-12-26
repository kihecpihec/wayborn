// What the M7 RPCs return (docs/m7-guilds.md). Names are display names; no account ids, cells or coordinates.
import type { Specialization } from "../activityMode";
import type { Look } from "../social/types";

export type EmblemId = "heron" | "northgate" | "mossgate" | "ember" | "starfall" | "riverbend";
export type JoinPolicy = "request" | "open";
export type GuildRole = "leader" | "officer" | "member";

export type GuildSummary = {
  id: string;
  name: string;
  description: string;
  emblem: EmblemId;
  policy: JoinPolicy;
  members: number;
  areaM2: number;
  mix: Record<Specialization, number>;
  leader: { name: string; look: Look | null } | null;
};
export type DiscoverHit = GuildSummary & { nearYou: boolean; requested: boolean };

export type GuildState = {
  guild: GuildSummary | null;
  role: GuildRole | null;
  specialization: Specialization | null;
  /** Join requests waiting for this player's decision (Leader and Officers only). */
  requests: number;
  /** Milliseconds before the player may join or create a guild again. */
  waitMs: number;
  pending: { requestId: string; guild: GuildSummary }[];
  invites: { inviteId: string; guild: GuildSummary; by: string | null }[];
};

/** `blocked`: a block exists between the viewer and this member; their look is withheld (D26 amendment). */
export type RosterEntry = { name: string; look: Look | null; blocked?: boolean; role: GuildRole; specialization: Specialization; you: boolean; areaM2: number };
export type GuildView =
  | { status: "not_found" }
  | { status: "ok"; guild: GuildSummary; member: boolean; role: GuildRole | null; requested: boolean; roster?: RosterEntry[] | null };

export type StaffView =
  | { status: "forbidden" }
  | {
      status: "ok";
      requests: { requestId: string; name: string; look: Look; at: number }[];
      invites: { inviteId: string; name: string; look: Look }[];
      /** Names of the player's friends who are in a guild, this one or another. Missing from an older server. */
      inGuild?: string[];
    };

/** [cell, owner's display name, mine]. Only ground inside the player's own revealed map. */
export type GuildCell = [string, string, boolean];
export type GuildTerritory = { status: "ok"; cells: GuildCell[]; next: string | null; totalM2: number } | { status: "not_member" };

/**
 * The map in the hall: the ground of every member who holds any, also where the player hasn't been. Rows of squares; "A" is the
 * first member, "." nobody. No cells and no coordinates. `flag` is null without a choice and across a block.
 */
export type GuildPicture = { members: { name: string; you: boolean; areaM2: number; flag: string | null }[]; wall: string[]; table: string[] };

export type CreateStatus = "ok" | "invalid" | "taken" | "in_guild" | "wait" | "no_display_name";
export type JoinStatus = "joined" | "requested" | "not_found" | "in_guild" | "wait" | "full" | "no_display_name" | "request_limit" | "guild_busy";
export type Sort = "near" | "active" | "new";
