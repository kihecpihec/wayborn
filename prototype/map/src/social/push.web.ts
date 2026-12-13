// Web has no push in M6; the inbox is the whole feature there.
export type PushPermission = "unsupported" | "undetermined" | "granted" | "denied";
export const pushSupported = false;
export const pushPermission = async (): Promise<PushPermission> => "unsupported";
export const askPushPermission = async (): Promise<PushPermission> => "unsupported";
export const expoPushToken = async (): Promise<string | null> => null;
export const openSystemSettings = () => undefined;
export const setBadge = (_count: number) => undefined;
export const installForegroundHandler = () => undefined;
export const useTappedNotification = (): { key: string; data: unknown } | null => null;
