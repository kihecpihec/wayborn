import { Stack } from "expo-router";
import React from "react";
import { EntryProvider } from "../../entry/EntryScreens";
import { color } from "../../ui";

// Account entry (design page 05). Available only without a session (root layout).
// A native stack: pushes slide in from the right and iOS swipe-back pops them.
export const unstable_settings = {
  // A deep link or a returning player opening on Sign in still has Welcome beneath it.
  anchor: "welcome",
};

export default function EntryLayout() {
  return (
    <EntryProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          gestureEnabled: true,
          // Avoids a white flash behind the artwork during transitions.
          contentStyle: { backgroundColor: color.background },
        }}
      >
        <Stack.Screen name="welcome" />
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="register" />
        <Stack.Screen name="verify" />
        <Stack.Screen name="forgot-password" />
        <Stack.Screen name="new-password" />
      </Stack>
    </EntryProvider>
  );
}
