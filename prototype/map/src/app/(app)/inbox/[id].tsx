import React from "react";
import { useLocalSearchParams } from "expo-router";
import { LossDetailScreen } from "../../../social/InboxScreens";

// wayborn://inbox/<event id>, the deep link a territory alert carries. Opens above the tabs, so a recording
// in progress is untouched.
export default function InboxEventRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <LossDetailScreen id={String(id)} />;
}
