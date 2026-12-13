import { useNetworkState } from "expo-network";

/**
 * False only when the device reports no connection. Unknown counts as online, so the
 * offline notice (M2-13) never appears without evidence. Recording never depends on it.
 */
export function useOnline(): boolean {
  const state = useNetworkState();
  return state.isConnected !== false;
}
