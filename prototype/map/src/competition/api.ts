import { accountRpc as call } from "../auth/accountRpc";
import type { Board, BoardView, CompetitionRules, CompetitionState, HistoryRound, MyRound, SeasonView } from "./types";

export function competitionApi(accountId: string) {
  return {
    state: () => call<CompetitionState>(accountId, "competition_state", undefined, state => Number.isFinite(state.now) && Array.isArray(state.upcoming)),
    rules: () => call<CompetitionRules>(accountId, "competition_rules"),
    board: (competitionId: string, board: Board = "guild") => call<BoardView>(accountId, "competition_board", { p_competition: competitionId, p_board: board }),
    mine: (competitionId: string) => call<MyRound>(accountId, "competition_mine", { p_competition: competitionId }),
    history: (offset = 0) => call<{ rounds: HistoryRound[] }>(accountId, "competition_history", { p_offset: offset }, v => Array.isArray(v.rounds)),
    season: (seasonId?: number) => call<SeasonView>(accountId, "competition_season", seasonId === undefined ? {} : { p_season: seasonId }),
    visibility: () => call<{ publicBoards: boolean }>(accountId, "competition_visibility_get"),
    setVisibility: (publicBoards: boolean) => call<{ status: "ok"; publicBoards: boolean }>(accountId, "competition_visibility_set", { p_public: publicBoards }),
  };
}
