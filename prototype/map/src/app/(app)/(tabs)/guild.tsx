import React from "react";
import { TabPlaceholder, TabScreen } from "../../../navigation/TabScreen";

// M2-15: Guilds arrive in M5; the tab explains that and keeps the adventure banner.
export default function Guild() {
  return (
    <TabScreen title="Guild" subtitle="Guilds arrive in a later update">
      <TabPlaceholder
        icon="shield"
        title="Guilds are on the way"
        body="Joining and creating guilds comes in a later version of Wayborn. Your adventure keeps recording while you look around."
      />
    </TabScreen>
  );
}
