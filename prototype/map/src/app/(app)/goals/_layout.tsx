import { Stack } from "expo-router";
import { color } from "../../../ui";

// Goals opens from the Map, above the tabs (design/places navigation 3). Its details, history, Mastery and Trials are
// pushed inside it. Screens draw their own headers.
export default function GoalsStack() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.background } }} />;
}
