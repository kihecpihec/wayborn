import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { FlatRow } from "../ui";
import { scoreboardApi } from "./api";
import type { StandingsView } from "./types";
import { ordinal } from "./model";

export function AdventureStanding({ id }: { id: string }) {
  const account = useAccountId();
  const router = useRouter();
  const [loaded, set] = useState<{ account: string; id: string; result: StandingsView | null }>();
  const result = loaded?.account === account && loaded.id === id ? loaded.result : null;
  useEffect(() => {
    let live = true;
    void scoreboardApi(account)
      .outcome(id)
      .then((v) => {
        if (live) set({ account, id, result: v });
      });
    return () => {
      live = false;
    };
  }, [account, id]);
  if (result?.status !== "ok" || !result.own || !result.scope?.code || !result.scope.label) return null;
  const { own, scope } = result;
  const place = own.rank ?? own.place;
  const title = place ? `${ordinal(place)} in ${scope.label}` : `${own.points} pts in ${scope.label}`;
  const detail = own.neededCells
    ? `${own.neededCells} more to qualify`
    : place
      ? `${own.points} pts${own.private ? " · Private" : ""}`
      : "Qualified";
  return (
    <FlatRow
      testID="result-standing"
      icon="flag"
      title={title}
      detail={detail}
      height={68}
      onPress={
        result.phase === "active"
          ? () => router.push({ pathname: "/frontier", params: { section: "local", area: scope.code! } })
          : undefined
      }
    />
  );
}
