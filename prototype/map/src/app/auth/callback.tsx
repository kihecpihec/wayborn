import { Redirect } from "expo-router";

// A signed-in player can land here from a deep link while a Google sign-in finishes.
// The sign-in itself is completed in src/auth.ts, so this route only returns to the map.
export default function AuthCallback() {
  return <Redirect href="/" />;
}
