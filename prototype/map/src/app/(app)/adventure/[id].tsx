import { useLocalSearchParams } from "expo-router";
import { AdventureResult } from "../../../adventure/AdventureResult";

export default function AdventureResultRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AdventureResult id={String(id)} />;
}
