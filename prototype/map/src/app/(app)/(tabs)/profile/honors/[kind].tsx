import { Redirect, useLocalSearchParams } from "expo-router";
import { HonorsScreen } from "../../../../../progression/Honors";

/** Titles and frames. Crests and emblems are part of the shelf now; an old link still finds them. */
export default function Honors() {
  const { kind } = useLocalSearchParams<{ kind: string }>();
  return kind === "crests" ? <Redirect href="/profile/shelf" /> : <HonorsScreen />;
}
