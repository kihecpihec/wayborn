import React from "react";
import { Stack } from "expo-router";
import { color } from "../../../../ui";

// Goal details and history are pushed inside the Goals tab, so the tabs and the active-adventure banner stay
// available (D17). Screens draw their own Pixelify headers.
export default function GoalsStack() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.background } }} />;
}
