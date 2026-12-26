// The guild's map as the server draws it (change 0071): squares and who holds them, never a place.
import { accounts } from "../auth/auth";
import type { GuildPicture } from "./types";

const TIMEOUT_MS = 12_000;

/** Null when the server could not be asked. */
export async function loadGuildPicture(accountId: string): Promise<GuildPicture | null> {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!accounts || !url || !key) return null;
  const { data } = await accounts.auth.getSession().catch(() => ({ data: { session: null } }));
  if (data.session?.user.id !== accountId) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/functions/v1/guild-map`, {
      method: "POST", signal: controller.signal,
      headers: { Authorization: `Bearer ${data.session.access_token}`, apikey: key },
    });
    const answer = await response.json();
    if (!response.ok) return null;
    if (answer?.status === "not_member") return { members: [], wall: [], table: [] };
    return answer?.status === "ok" && Array.isArray(answer.members) && Array.isArray(answer.wall) && Array.isArray(answer.table) ? answer : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
