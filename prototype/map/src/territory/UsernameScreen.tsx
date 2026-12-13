import React from "react";
import { useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { DisplayNameForm } from "./DisplayNameForm";
import { useTerritoryProfile } from "./TerritoryProfileProvider";

export function UsernameScreen() {
  const router = useRouter();
  const { displayName, save } = useTerritoryProfile();
  const back = () => (router.canGoBack() ? router.back() : router.navigate("/"));
  return (
    <PushedScreen title="Username" testID="username-screen" onBack={back}>
      <DisplayNameForm key={displayName ?? ""} initial={displayName ?? ""} confirmLabel="Save" save={save} onSaved={back} />
    </PushedScreen>
  );
}
