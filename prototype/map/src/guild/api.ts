// The M7 RPCs. Like the social API, every call is made only while the signed-in session is this account; null means the
// server could not be asked (offline, unreachable or not deployed yet) and nothing is assumed to have happened.
import { accounts } from "../auth";
import type { Specialization } from "../activityMode";
import type {
  CreateStatus,
  DiscoverHit,
  EmblemId,
  GuildState,
  GuildTerritory,
  GuildView,
  JoinPolicy,
  JoinStatus,
  Sort,
  StaffView,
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
type Status<S extends string = string> = { status: S };

export function guildApi(accountId: string) {
  return {
    state: () => call<GuildState>(accountId, "guild_state"),
    discover: (query: string, sort: Sort, offset = 0) => call<DiscoverHit[]>(accountId, "guild_discover", { p_query: query || null, p_sort: sort, p_offset: offset }),
    view: (guildId: string) => call<GuildView>(accountId, "guild_view", { p_guild: guildId }),
    territory: (after = "") => call<GuildTerritory>(accountId, "guild_territory", { p_after: after }),
    nameCheck: (name: string) => call<Status<"ok" | "invalid" | "taken">>(accountId, "guild_name_check", { p_name: name }),
    create: (name: string, description: string, emblem: EmblemId, policy: JoinPolicy) =>
      call<Status<CreateStatus> & { guildId?: string; waitMs?: number }>(accountId, "guild_create", { p_name: name, p_description: description, p_emblem: emblem, p_policy: policy }),
    edit: (description: string, emblem: EmblemId, policy: JoinPolicy) =>
      call<Status>(accountId, "guild_edit", { p_description: description, p_emblem: emblem, p_policy: policy }),
    request: (guildId: string) => call<Status<JoinStatus> & { requestId?: string }>(accountId, "guild_request", { p_guild: guildId }),
    cancelRequest: (requestId: string) => call<Status>(accountId, "guild_request_cancel", { p_request: requestId }),
    staff: () => call<StaffView>(accountId, "guild_requests_view"),
    respondRequest: (requestId: string, accept: boolean) => call<Status>(accountId, "guild_request_respond", { p_request: requestId, p_accept: accept }),
    invite: (name: string) => call<Status<"invited" | "forbidden" | "not_friend" | "in_guild" | "invite_limit">>(accountId, "guild_invite", { p_name: name }),
    cancelInvite: (inviteId: string) => call<Status>(accountId, "guild_invite_cancel", { p_invite: inviteId }),
    respondInvite: (inviteId: string, accept: boolean) => call<Status<JoinStatus | "declined">>(accountId, "guild_invite_respond", { p_invite: inviteId, p_accept: accept }),
    leave: () => call<Status<"ok" | "transfer_first" | "not_member">>(accountId, "guild_leave"),
    remove: (name: string) => call<Status>(accountId, "guild_remove", { p_name: name }),
    setRole: (name: string, role: "officer" | "member") => call<Status>(accountId, "guild_role_set", { p_name: name, p_role: role }),
    transfer: (name: string) => call<Status>(accountId, "guild_transfer", { p_name: name }),
    disband: () => call<Status>(accountId, "guild_disband"),
    setSpecialization: (value: Specialization) => call<Status>(accountId, "guild_specialization_set", { p_value: value }),
    report: (guildId: string, reason: string) => call<Status>(accountId, "guild_report", { p_guild: guildId, p_reason: reason }),
    setGuildAlerts: (on: boolean) => call<Status>(accountId, "notification_guild_set", { p_guild: on }),
  };
}
export type GuildApi = ReturnType<typeof guildApi>;
