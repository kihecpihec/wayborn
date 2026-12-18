import { Stack } from "expo-router";
import { color } from "../../ui";

// Onboarding (AUTH-11, SPECIALIZATION-04). Available only to a signed-in player who has not finished
// it (root layout). Steps are native stack screens, so they slide in like any push.
export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        gestureEnabled: true,
        contentStyle: { backgroundColor: color.background },
      }}
    >
      <Stack.Screen name="index" options={{ animation: "none" }} />
      <Stack.Screen name="username" />
      <Stack.Screen name="specialization" />
      <Stack.Screen name="location" />
      <Stack.Screen name="area" />
      <Stack.Screen name="intro" />
      <Stack.Screen name="world" />
    </Stack>
  );
}
