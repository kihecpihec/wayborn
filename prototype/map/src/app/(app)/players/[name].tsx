import { useLocalSearchParams } from "expo-router";
import { PlayerProfileScreen } from "../../../social/PlayerProfile";

export default function PlayerRoute() {
  const { name, from } = useLocalSearchParams<{ name: string; from?: string }>();
  return <PlayerProfileScreen name={String(name)} from={from === "territory" ? "territory" : "other"} />;
}
