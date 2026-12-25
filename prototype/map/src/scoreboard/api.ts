import { accountRpc as call } from "../auth/accountRpc";
import { isSeasonIntro, type SeasonIntro } from "./seasonStart";
import { AGREEMENT, type RegionPage, type SeasonPlaces, type StandingsSettings, type StandingsView } from "./types";

export type LeagueAudience = "private" | "friends" | "everyone";

const isSettings = (v: StandingsSettings) => typeof v.agreed === "boolean" && typeof v.revision === "number";

// Identity always comes from the session; no call takes a user id.
export function scoreboardApi(accountId: string) {
  return {
    settings: () => call<StandingsSettings>(accountId, "scoreboard_settings", undefined, isSettings),
    agree: (local: boolean, national: boolean) =>
      call<StandingsSettings>(accountId, "scoreboard_agree", { p_agreement: AGREEMENT, p_local: local, p_national: national }, isSettings),
    setVisibility: (local: boolean, national: boolean, revision: number) =>
      call<StandingsSettings>(accountId, "scoreboard_visibility_set", { p_local: local, p_national: national, p_revision: revision }),
    select: (country: string, code?: string) =>
      call<StandingsSettings>(accountId, "scoreboard_select", { p_country: country, p_code: code ?? null }),
    regions: (country: string, query = "", after = "") =>
      call<RegionPage>(accountId, "scoreboard_regions", { p_country: country, p_query: query, p_after: after, p_limit: 50 }),
    // LEAGUES-12/13: who sees your current player league on your profile; "private" until you choose.
    profileAudience: () => call<{ status: "ok"; audience: LeagueAudience }>(accountId, "league_profile_audience_get", undefined, (v) => typeof v.audience === "string"),
    setProfileAudience: (audience: LeagueAudience) =>
      call<{ status: "ok" | "invalid"; audience?: LeagueAudience }>(accountId, "league_profile_audience_set", { p_audience: audience }),
    /** Another player's league on their profile: a tier only when they allow you to see it. */
    profileLeague: (name: string) => call<{ status: "ok" | "hidden"; tier?: number }>(accountId, "profile_league", { p_name: name }, (v) => typeof v.status === "string"),
    /** design/journeys FS01, FS02: the season start screen, once per account and season. */
    seasonIntro: () => call<SeasonIntro>(accountId, "frontier_season_intro", undefined, isSeasonIntro),
    seasonSeen: (season: number) => call<"ok" | "invalid">(accountId, "frontier_season_seen", { p_season: season }),
    /** Your own places so far this season. `code`: the municipality whose places you want; yours without it. */
    seasonPlaces: (code?: string) => call<SeasonPlaces>(accountId, "frontier_season_places", { p_code: code ?? null }, (v) => v.status === "no_season" || Array.isArray(v.places)),
    outcome: (id: string) => call<StandingsView>(accountId, "scoreboard_outcome", {p_expedition:id}, v=>v.status==="ok"),
    view: (scope?: string, cursor?: string, competition?: string, mode: "all" | "walk" | "run" | "cycle" = "all") =>
      call<StandingsView>(accountId, "scoreboard_view", {
        p_mode: mode,
        p_competition: competition ?? null,
        p_scope: scope ?? null,
        p_cursor: cursor ?? null,
        p_limit: 25,
      }, v => typeof v.status === "string"),
  };
}
export type ScoreboardApi = ReturnType<typeof scoreboardApi>;
