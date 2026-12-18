// The player's display name and whether the first-capture explanation was seen. The account is the
// source; a device copy keeps both available offline (an adventure started offline can still capture).
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { inMetadataOrder } from "../auth/accountMetadata";
import { accounts } from "../auth/auth";
import { DISPLAY_NAME_PATTERN, type DisplayNameStatus } from "./displayName";

export const CAPTURE_EXPLAINED_KEY = "wayborn_capture_explained";
const safe = (accountId: string) => accountId.replace(/[^A-Za-z0-9._-]/g, "_");

async function readLocal(key: string): Promise<string | null> {
  try {
    return Platform.OS === "web" ? (globalThis.localStorage?.getItem(key) ?? null) : await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}
async function writeLocal(key: string, value: string) {
  try {
    if (Platform.OS === "web") globalThis.localStorage?.setItem(key, value);
    else await SecureStore.setItemAsync(key, value);
  } catch {
    // The account copy remains.
  }
}

export const readDeviceName = (accountId: string) => readLocal(`wayborn.display-name.${safe(accountId)}`);

/** The account's name: null when none is chosen, undefined when it cannot be read now. */
export async function fetchDisplayName(accountId: string): Promise<string | null | undefined> {
  if (!accounts) return undefined;
  try {
    const { data, error } = await accounts.from("profiles").select("display_name").eq("id", accountId).maybeSingle();
    if (error) return undefined;
    const name = (data?.display_name as string | null | undefined) ?? null;
    await writeLocal(`wayborn.display-name.${safe(accountId)}`, name ?? "");
    return name;
  } catch {
    return undefined;
  }
}

export async function saveDisplayName(
  accountId: string,
  name: string,
): Promise<{ status: DisplayNameStatus; nextChangeAt?: number }> {
  if (!DISPLAY_NAME_PATTERN.test(name)) return { status: "invalid" };
  if (!accounts) return { status: "offline" };
  try {
    // Never write one account's name through another account's session.
    const { data } = await accounts.auth.getSession();
    if (data.session?.user.id !== accountId) return { status: "offline" };
    const result = await accounts.rpc("set_display_name", { p_name: name });
    if (result.error) return { status: "offline" };
    const value = result.data as { status: DisplayNameStatus; nextChangeAt?: number };
    if (value.status === "ok") await writeLocal(`wayborn.display-name.${safe(accountId)}`, name);
    return value;
  } catch {
    return { status: "offline" };
  }
}

const explainedKey = (accountId: string) => `wayborn.capture-explained.${safe(accountId)}`;

export async function readCaptureExplained(accountId: string): Promise<boolean> {
  if ((await readLocal(explainedKey(accountId))) === "1") return true;
  try {
    const { data } = (await accounts?.auth.getSession()) ?? { data: { session: null } };
    return data.session?.user.id === accountId && data.session.user.user_metadata?.[CAPTURE_EXPLAINED_KEY] === true;
  } catch {
    return false;
  }
}

export async function writeCaptureExplained(accountId: string) {
  await writeLocal(explainedKey(accountId), "1");
  await inMetadataOrder(async () => {
    try {
      const { data } = (await accounts?.auth.getSession()) ?? { data: { session: null } };
      if (data.session?.user.id !== accountId) return;
      await accounts?.auth.updateUser({ data: { [CAPTURE_EXPLAINED_KEY]: true } });
    } catch {
      // Kept on this device; another device may explain it once more.
    }
  });
}
