import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { AppState } from "react-native";
import { useAccountId } from "./AccountContext";
import { sha256Hex } from "./sha256";
import {
  createSyncController,
  type SyncReason,
  type SyncSnapshot,
} from "./sync/syncController";
import type { SyncReport } from "./sync/syncWorker";
import { createSubmissionTransport } from "./sync/submissionTransport";
import { accounts } from "./auth/auth";
import { createSyncAuthListener } from "./sync/syncAuth";
import { sharedWalkDatabase } from "./adventure/useAccountWalks";

type Value = {
  snapshot: SyncSnapshot;
  trigger: (reason: SyncReason) => void;
  /** Runs (or joins) a pass and resolves when it ends; null when nothing ran. */
  run: (reason: SyncReason) => Promise<SyncReport | null>;
};
const SyncContext = createContext<Value | null>(null);

/**
 * Runs sync for the signed-in account. A pass starts when the account opens, when the app returns to
 * the foreground (throttled) and when a walk finishes or the player asks. The provider is keyed by
 * account upstream, so a switch disposes this controller and no queue is ever sent under another account.
 */
export function SyncProvider({ children }: { children: ReactNode }) {
  const accountId = useAccountId();
  const controller = useMemo(
    () =>
      createSyncController({
        accountId,
        openDatabase: sharedWalkDatabase,
        getTransport: () => {
          const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
          const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
          if (!url || !key || !accounts) return null;
          return createSubmissionTransport({
            url,
            key,
            accountId,
            session: async () => {
              const { data, error } = await accounts!.auth.getSession();
              return error || !data.session
                ? null
                : {
                    accountId: data.session.user.id,
                    accessToken: data.session.access_token,
                  };
            },
          });
        },
        sha256Hex,
        isCurrent: () => true,
      }),
    [accountId],
  );
  const snapshot = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getSnapshot,
  );
  useEffect(() => {
    void controller.trigger("signed-in");
    const authListener = createSyncAuthListener(accountId, () => { void controller.trigger("signed-in"); });
    const authSubscription = accounts?.auth.onAuthStateChange(authListener.onAuthStateChange);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void controller.trigger("foreground");
    });
    return () => {
      subscription.remove();
      authSubscription?.data.subscription.unsubscribe();
      authListener.dispose();
      controller.dispose();
    };
  }, [controller, accountId]);
  const value = useMemo<Value>(
    () => ({
      snapshot,
      trigger: (reason) => void controller.trigger(reason),
      run: (reason) => controller.trigger(reason),
    }),
    [snapshot, controller],
  );
  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync() {
  const value = useContext(SyncContext);
  if (!value) throw new Error("SyncProvider is required");
  return value;
}
