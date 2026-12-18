import { Redirect } from "expo-router";

// A signed-in player can land here from a deep link while a Google sign-in finishes.
// completeGoogleSignIn in src/auth/auth.ts handles the exchange. This route returns to the map.
export default function AuthCallback() {
  return <Redirect href="/" />;
}
