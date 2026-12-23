import { accounts } from "../auth/auth";
import { accountRpc as call } from "../auth/accountRpc";
import type { PetTripRequest } from "./rules";
import type { PetRenameResult, PetSaveResult, PetView, TripAnswer } from "./types";
import { tripAnswer } from "./model";

const TIMEOUT_MS = 12_000;

export function petApi(accountId: string) {
  return {
    view: () => call<PetView | { status: "inactive" }>(accountId, "pet_view", undefined,
      (v) => v.status === "inactive" || (v.status === "ok" && Array.isArray(v.pets) && Array.isArray(v.receipts))),
    save: (pet: string | null, revision: number, key: string) =>
      call<PetSaveResult>(accountId, "pet_save", { p_pet: pet, p_revision: revision, p_key: key }, (v) => typeof v.status === "string"),
    rename: (pet: string, name: string) =>
      call<PetRenameResult>(accountId, "pet_rename", { p_pet: pet, p_name: name }, (v) => typeof v.status === "string"),
    seen: (trip: string) => call<{ status: string }>(accountId, "pet_trip_seen", { p_trip: trip }, (v) => typeof v.status === "string"),
    growthSeen: (pet: string, reach: number) =>
      call<{ status: string }>(accountId, "pet_growth_seen", { p_pet: pet, p_reach: reach }, (v) => typeof v.status === "string"),
    async send(request: PetTripRequest): Promise<TripAnswer> {
      const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
      const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      if (!accounts || !url || !key) return { status: "failed" };
      const { data } = await accounts.auth.getSession().catch(() => ({ data: { session: null } }));
      if (data.session?.user.id !== accountId) return { status: "failed" };
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
      try {
        const response = await fetch(`${url.replace(/\/$/, "")}/functions/v1/pets/trip`, {
          method: "POST",
          signal: controller.signal,
          headers: { Authorization: `Bearer ${data.session.access_token}`, apikey: key, "Content-Type": "application/json" },
          body: JSON.stringify(request),
        });
        return tripAnswer(response.status, await response.json().catch(() => null));
      } catch {
        return { status: "lost" };
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
