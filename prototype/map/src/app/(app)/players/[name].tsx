import React from "react";
import { useLocalSearchParams } from "expo-router";
import { PlayerProfileScreen } from "../../../social/FriendsScreens";

export default function PlayerRoute() {
  const { name } = useLocalSearchParams<{ name: string }>();
  return <PlayerProfileScreen name={String(name)} />;
}
