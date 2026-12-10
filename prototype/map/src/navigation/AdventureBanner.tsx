import React from "react";
import { Platform } from "react-native";
import { useRouter } from "expo-router";
import { ActiveAdventureBanner, haptics } from "../ui";
import { useWalkSession } from "../WalkSession";
import { adventureBanner } from "./adventureBanner";
import { iosMajorVersion, supportsTabBarAccessory } from "./tabs";

/** True where the banner lives in the native tab bar accessory (iOS 26+). */
export const bannerInTabBarAccessory = supportsTabBarAccessory(
  iosMajorVersion(Platform.OS, Platform.Version),
);

/** The banner for the session above the tabs; null when no adventure is under way. */
export function useAdventureBanner() {
  const {
    session: { phase, track, signal, mode },
    walks,
    activeWalkId,
  } = useWalkSession();
  const draft = walks.drafts.find((d) => d.id !== activeWalkId);
  return adventureBanner({
    phase,
    mode,
    recoveryMode: draft ? walks.modes[draft.id] : undefined,
    elapsed: track.elapsed,
    meters: track.meters,
    hasFix: track.position !== null,
    signal: signal.state,
    recovery: draft !== undefined,
  });
}

/**
 * The active-adventure banner wired to the session. Its only action selects the Map
 * tab; the adventure stays exactly as it is (NAV-06, NAV-07).
 */
export function SessionAdventureBanner({
  placement = "panel",
}: {
  placement?: "panel" | "accessory" | "inline";
}) {
  const banner = useAdventureBanner();
  const router = useRouter();
  if (!banner) return null;
  return (
    <ActiveAdventureBanner
      testID="active-adventure-banner"
      placement={placement}
      state={banner.state}
      icon={banner.icon}
      title={banner.title}
      detail={banner.detail}
      onOpenMap={() => {
        haptics.selection();
        router.navigate("/");
      }}
    />
  );
}
