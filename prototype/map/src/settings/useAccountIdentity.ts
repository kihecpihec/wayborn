import { useEffect, useState } from "react";
import { accounts } from "../auth/auth";
import { useAccountId } from "../AccountContext";
import { signInMethods, type SignInMethods } from "./accountIdentity";

export type AccountIdentity = { email: string | null; methods: SignInMethods };

/**
 * The signed-in account's email and sign-in methods, read from the saved session on this device
 * (no network). Only the account that owns this subtree is ever shown.
 */
export function useAccountIdentity(): AccountIdentity | null {
  const accountId = useAccountId();
  const [identity, setIdentity] = useState<AccountIdentity | null>(null);
  useEffect(() => {
    if (!accounts) return;
    let current = true;
    const apply = (user: Parameters<typeof signInMethods>[0] & { id: string; email?: string | null } | null | undefined) => {
      if (current && user && user.id === accountId) setIdentity({ email: user.email ?? null, methods: signInMethods(user) });
    };
    void accounts.auth.getSession().then(({ data }) => apply(data.session?.user), () => undefined);
    const { data } = accounts.auth.onAuthStateChange((_event, session) => apply(session?.user));
    return () => {
      current = false;
      data.subscription.unsubscribe();
    };
  }, [accountId]);
  return identity;
}
