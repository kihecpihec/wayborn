import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { useAccountId } from "../AccountContext";
import { leagueRead } from "../scoreboard/LeaguePanel";
import { confirmedTier, type LeagueTier } from "../scoreboard/leagueTier";

/**
 * The player's own confirmed league tier, read on focus. Only the owner sees it; a
 * pending, unseated or unavailable read shows no badge (never a default Bronze).
 */
export function useOwnLeagueTier() {
  const account = useAccountId();
  const [tier, setTier] = useState<LeagueTier | null>(null);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      void leagueRead(account, false).then(
        (read) => live && setTier(confirmedTier(read)),
        () => live && setTier(null),
      );
      return () => {
        live = false;
      };
    }, [account]),
  );
  return tier;
}
