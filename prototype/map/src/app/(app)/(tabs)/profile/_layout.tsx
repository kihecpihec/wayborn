import React from "react";
import { Stack } from "expo-router";
import { color } from "../../../../ui";

// Settings is pushed inside the Profile tab, so the tabs and the active-adventure banner stay
// available (NAV-08). Screens draw their own Pixelify headers.
export default function ProfileStack() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.background } }} />;
}
