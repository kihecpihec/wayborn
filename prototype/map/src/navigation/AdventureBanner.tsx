import { Platform } from "react-native";
import { useOpenTab } from "./useOpenTab";
import { ActiveAdventureBanner, haptics } from "../ui";
import { useWalkSession } from "../WalkSession";
import { useClock } from "../useClock";
import { canContinue } from "../adventure/interrupted";
import { adventureBanner } from "./adventureBannerModel";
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
  // The one the Map asks about.
  const draft = walks.drafts.filter((d) => d.id !== activeWalkId).at(-1);
  const now = useClock(draft !== undefined);
  return adventureBanner({
    phase,
    mode,
    recoveryMode: draft ? walks.modes[draft.id] : undefined,
    elapsed: track.elapsed,
    meters: track.meters,
    hasFix: track.position !== null,
    signal: signal.state,
    recovery: draft !== undefined,
    canContinue: canContinue(draft?.endedAt, now),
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
  const openTab = useOpenTab();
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
        openTab("/");
      }}
    />
  );
}
