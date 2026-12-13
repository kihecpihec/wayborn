import type { SupabaseClient } from "@supabase/supabase-js";

type Group = { tokens: string[]; outbox: number[] };

/**
 * push_claim takes every pending push of every player, and test files run in parallel against one database. A claim made for
 * one test would otherwise swallow another test's pending push for five minutes. This claims, keeps the groups of the given
 * tokens, and puts every other group straight back (due now) so its own test still finds it.
 * `retries` lets a test whose own push was released only a moment ago by another file's claim find it again.
 */
export async function claimOwn(admin: SupabaseClient, mine: (token: string) => boolean, retries = 0): Promise<Group[]> {
  for (let attempt = 0; ; attempt += 1) {
    const { data, error } = await admin.rpc("push_claim", { p_limit: 200 });
    if (error) throw error;
    const batch = (data ?? []) as unknown as (Group & Record<string, unknown>)[];
    const own = batch.filter((g) => g.tokens.some(mine));
    const foreign = batch.filter((g) => !g.tokens.some(mine)).flatMap((g) => g.outbox);
    if (foreign.length) {
      const { error: release } = await admin.from("push_outbox").update({ next_attempt_at: new Date().toISOString() }).in("id", foreign);
      if (release) throw release;
    }
    if (own.length || attempt >= retries) return own as unknown as Group[];
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
}
