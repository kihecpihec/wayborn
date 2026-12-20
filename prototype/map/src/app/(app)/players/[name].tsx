import { useLocalSearchParams } from "expo-router";
import { PlayerProfileScreen, type ProfileOrigin } from "../../../social/PlayerProfile";

const origins: readonly ProfileOrigin[] = ["territory", "search"];

export default function PlayerRoute() {
  const { name, from } = useLocalSearchParams<{ name: string; from?: string }>();
  const origin = origins.find((o) => o === from) ?? "other";
  return <PlayerProfileScreen name={String(name)} from={origin} />;
}
