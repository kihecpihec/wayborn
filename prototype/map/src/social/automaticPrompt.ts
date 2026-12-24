import { CALM_PATHS } from "../navigation/tabs.ts";
import type { idleWalk } from "../adventure/foregroundWalk";
import type { PushPermission } from "./push";

export function idleForAlerts(path: string, phase: typeof idleWalk.phase, canStart: boolean, draftCount: number) {
  return canStart && draftCount === 0 && (phase === "idle" || phase === "finished")
    && CALM_PATHS.includes(path);
}

// One gate per signed-in session. A trip to Settings, a walk or an account switch
// can invalidate a pending preferences read. iOS remembers the decision across runs.
export function automaticPrompt() {
  let requested = false;
  return async (
    permission: PushPermission,
    preferences: () => Promise<{ push: boolean } | null>,
    idle: () => boolean,
    ask: () => Promise<unknown>,
  ) => {
    if (requested || permission !== "undetermined" || !idle()) return;
    const prefs = await preferences();
    if (!prefs?.push || requested || !idle()) return;
    requested = true;
    await ask();
  };
}
