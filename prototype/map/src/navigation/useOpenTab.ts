import { useCallback } from "react";
import { useRouter, useSegments, type Href } from "expo-router";

/**
 * Opens a tab from anywhere. From inside the tabs it switches; from a screen above them it closes what stands over the
 * tabs first, because `navigate`, `push` and `replace` would open a second copy of every tab, the Map included.
 */
export function useOpenTab() {
  const router = useRouter();
  const inTabs = (useSegments() as string[]).includes("(tabs)");
  return useCallback((href: Href) => (inTabs ? router.navigate(href) : router.dismissTo(href)), [router, inTabs]);
}
