import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";

/** Reads while the screen is focused. Protected data stays with its own request; late replies after navigation are dropped. */
export function useRead<T>(fetcher: () => Promise<T | null>) {
  const [value, set] = useState<T | null>();
  const [attempt, retry] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      set(undefined);
      void fetcher().then(
        (data) => {
          if (live) set(data);
        },
        () => {
          if (live) set(null);
        },
      );
      return () => {
        live = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps -- explicit refresh restarts the focused request
    }, [fetcher, attempt]),
  );
  const reload = useCallback(() => retry((n) => n + 1), []);
  return { value, reload };
}
