// Collecting a goal in one tap (design/places goals 03, 10, M01). Success is shown and felt only after the server confirms.
import { useCallback, useEffect, useRef, useState } from "react";
import { useIsFocused, useRouter } from "expo-router";
import { audio } from "../audio/audio";
import { levelXp } from "../progression/rules";
import { haptics } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { collectProblem, goalHeading, goalKey, type CollectProblem, type GoalCard } from "./model";
import type { ClaimResult } from "./types";

type Paid = Extract<ClaimResult, { status: "ok" }>;
export type Collecting = { card: GoalCard; stage: "asking" | "paid" };

export function useCollect() {
  const router = useRouter();
  const { claim, setCollecting } = useEconomy();
  // One request at a time, also for two taps inside one frame.
  const busy = useRef(false);
  const paid = useRef<Paid | null>(null);
  const focused = useIsFocused();
  const seen = useRef(focused);
  useEffect(() => {
    seen.current = focused;
  }, [focused]);
  const [current, setCurrent] = useState<Collecting | null>(null);
  const [problems, setProblems] = useState<Readonly<Record<string, CollectProblem>>>({});

  // The player left before the answer came: the reward is still paid, and other receipts must not wait for a result nobody opens.
  useEffect(() => () => {
    if (busy.current) setCollecting(false);
  }, [setCollecting]);

  const collect = useCallback(
    async (card: GoalCard) => {
      if (busy.current) return;
      busy.current = true;
      const key = goalKey(card);
      setProblems(({ [key]: _, ...rest }) => rest);
      setCurrent({ card, stage: "asking" });
      setCollecting(true);
      const result = await claim(card.goal.id, card.window.start);
      if (result?.status === "ok") {
        haptics.confirmed();
        // A goal that crosses a level is heard as the level, on the screen that shows it (CollectedScreen).
        const { xp, level } = result.totals;
        const levels = level > 1 && levelXp(level) > xp - result.xp && seen.current;
        audio.playOnce(`goal ${key}`, levels ? null : "goal-stamped", result.coins > 0 ? "coins-collected" : undefined);
        paid.current = result;
        setCurrent({ card, stage: "paid" });
        return;
      }
      haptics.failure();
      audio.play("not-now");
      busy.current = false;
      setCurrent(null);
      setCollecting(false);
      setProblems((old) => ({ ...old, [key]: collectProblem(result) }));
    },
    [claim, setCollecting],
  );

  /** Shows what was paid. The board calls it when the note has dropped. */
  const finish = useCallback(() => {
    const result = paid.current;
    if (!result || !current) return;
    paid.current = null;
    busy.current = false;
    const { goal, window } = current.card;
    setCurrent(null);
    // The player went elsewhere while the server answered: the reward is in, and nothing covers what they do now.
    if (!seen.current) {
      setCollecting(false);
      return;
    }
    router.push({
      pathname: "/collected",
      params: {
        goal: goal.id,
        title: goalHeading(goal, true).title,
        icon: goal.icon,
        cadence: window.cadence,
        xp: String(result.xp),
        coins: String(result.coins),
        totalXp: String(result.totals.xp),
        level: String(result.totals.level),
        balance: String(result.totals.balance),
      },
    });
  }, [current, router, setCollecting]);

  return { current, problems, collect, finish };
}
