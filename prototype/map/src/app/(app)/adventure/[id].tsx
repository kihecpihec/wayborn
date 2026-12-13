import React from "react";
import { useLocalSearchParams } from "expo-router";
import { AdventureResult } from "../../../AdventureResult";

export default function AdventureResultRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AdventureResult id={String(id)} />;
}
