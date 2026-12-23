import { Stack } from "expo-router";
import { places } from "../../../../ui";

// The full list is pushed inside the Activity tab, so the tabs and the active-adventure banner stay available (D17).
export default function ActivityStack() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: places.night } }} />;
}
