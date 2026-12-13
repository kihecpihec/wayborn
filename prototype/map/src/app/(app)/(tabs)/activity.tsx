import React from "react";
import { useRouter } from "expo-router";
import { ActivityList } from "../../../ActivityList";

export default function Activity() {
  const router = useRouter();
  return <ActivityList onOpen={(id) => router.push({ pathname: "/adventure/[id]", params: { id } })} />;
}
