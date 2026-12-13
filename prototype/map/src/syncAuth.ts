/** Defer SDK work out of Auth's callback lock; restoration can keep the same account mounted. */
export function createSyncAuthListener(accountId: string, trigger: () => void) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;
  return {
    onAuthStateChange(event: string, session: { user: { id: string } } | null) {
      if (disposed || session?.user.id !== accountId || (event !== "SIGNED_IN" && event !== "TOKEN_REFRESHED")) return;
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(() => { timer = null; if (!disposed) trigger(); }, 0);
    },
    dispose() { disposed = true; if (timer !== null) clearTimeout(timer); },
  };
}
