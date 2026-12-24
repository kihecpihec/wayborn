import { useCallback } from "react";
import { useNavigation, useRouter, useSegments, type Href } from "expo-router";

/**
 * Opens a screen of the Profile tab that may already be under this one (the Shop and the Collection link to each other):
 * it goes back to it instead of opening it twice. `renew` gives that screen the new link's parameters.
 */
export function useStackLink() {
  const router = useRouter();
  const navigation = useNavigation();
  const inTabs = (useSegments() as string[]).includes("(tabs)");
  return useCallback((name: string, href: Href, renew = false) => {
    // Above the tabs, `push` would open a second copy of every tab.
    if (!inTabs) return router.dismissTo(href);
    const state = navigation.getState();
    const below = state ? state.routes.slice(0, state.index).findLastIndex((route) => route.name === name) : -1;
    if (below < 0) router.push(href);
    else if (renew) router.dismissTo(href);
    else router.dismiss(state!.index - below);
  }, [router, navigation, inTabs]);
}
