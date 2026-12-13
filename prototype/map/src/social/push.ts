// iOS push registration on top of expo-notifications (SDK 58). The permission prompt is only ever shown from an
// explicit action on the Notifications screen or the inbox notice, never at launch.
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { Linking, Platform } from "react-native";

export type PushPermission = "unsupported" | "undetermined" | "granted" | "denied";
export const pushSupported = Platform.OS === "ios";

const read = (granted: boolean, canAsk: boolean): PushPermission => (granted ? "granted" : canAsk ? "undetermined" : "denied");

export async function pushPermission(): Promise<PushPermission> {
  if (!pushSupported) return "unsupported";
  const state = await Notifications.getPermissionsAsync();
  return read(state.granted, state.canAskAgain && state.status === "undetermined");
}
export async function askPushPermission(): Promise<PushPermission> {
  if (!pushSupported) return "unsupported";
  const state = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: true, allowSound: true } });
  return read(state.granted, state.canAskAgain && state.status === "undetermined");
}
export async function expoPushToken(): Promise<string | null> {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!pushSupported || !projectId) return null;
  try {
    return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } catch {
    return null;
  }
}
export const openSystemSettings = () => void Linking.openSettings();
export const setBadge = (count: number) => void Notifications.setBadgeCountAsync(count).catch(() => undefined);

// A notice that arrives while the app is open shows as a quiet banner and updates the badge; it never takes over
// the screen, so a recording in progress is never interrupted.
export function installForegroundHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: true, shouldShowBanner: true, shouldShowList: true }),
  });
}

/** The newest tapped notification: the path it carries and a key that changes with every tap. */
export function useTappedNotification(): { key: string; data: unknown } | null {
  const response = Notifications.useLastNotificationResponse();
  if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return null;
  const request = response.notification.request;
  return { key: `${request.identifier}:${response.notification.date}`, data: request.content.data };
}
