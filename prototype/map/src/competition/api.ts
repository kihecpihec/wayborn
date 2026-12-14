// The M8 RPCs. As in the guild and social APIs, a call is made only while the signed-in session is this account; null
// means the server could not be asked (offline, unreachable or not deployed yet) and nothing is assumed.
import { accounts } from "../auth";
import type { Board, BoardView, CompetitionRules, CompetitionState, HistoryRound, MyRound, SeasonView } from "./types";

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

export function competitionApi(accountId: string) {
  return {
    state: () => call<CompetitionState>(accountId, "competition_state"),
    rules: () => call<CompetitionRules>(accountId, "competition_rules"),
    board: (competitionId: string, board: Board = "guild") => call<BoardView>(accountId, "competition_board", { p_competition: competitionId, p_board: board }),
    mine: (competitionId: string) => call<MyRound>(accountId, "competition_mine", { p_competition: competitionId }),
    history: (offset = 0) => call<{ rounds: HistoryRound[] }>(accountId, "competition_history", { p_offset: offset }),
    season: (seasonId?: number) => call<SeasonView>(accountId, "competition_season", seasonId === undefined ? {} : { p_season: seasonId }),
    visibility: () => call<{ publicBoards: boolean }>(accountId, "competition_visibility_get"),
    setVisibility: (publicBoards: boolean) => call<{ status: "ok"; publicBoards: boolean }>(accountId, "competition_visibility_set", { p_public: publicBoards }),
  };
}
