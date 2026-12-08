import React, { useState } from "react";
import { signOutOnRequest } from "../../../auth";
import { TabScreen } from "../../../navigation/TabScreen";
import { AppText, Button } from "../../../ui";

// The coin-free M2 profile is not designed yet (A-40, plan step 8); only sign-out exists.
export default function Profile() {
  const [error, setError] = useState("");
  async function logout() {
    try {
      await signOutOnRequest();
    } catch {
      setError("Sign-out failed. Please try again.");
    }
  }
  return (
    <TabScreen title="Profile">
      <Button variant="secondary" label="Sign out" onPress={() => void logout()} />
      {!!error && (
        <AppText accessibilityRole="alert" tone="textDanger">
          {error}
        </AppText>
      )}
    </TabScreen>
  );
}
