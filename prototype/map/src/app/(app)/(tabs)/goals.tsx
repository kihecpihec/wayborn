import React from "react";
import { TabPlaceholder, TabScreen } from "../../../navigation/TabScreen";

// No Goals placeholder is designed (A-09): it reuses the M2-15 pattern.
export default function Goals() {
  return (
    <TabScreen title="Goals" subtitle="Goals arrive in a later update">
      <TabPlaceholder
        icon="flag"
        title="Goals are on the way"
        body="Goals come in a later version of Wayborn. Your adventure keeps recording while you look around."
      />
    </TabScreen>
  );
}
