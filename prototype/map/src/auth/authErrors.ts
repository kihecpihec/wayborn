type AuthFailure = { code?: string; status?: number; name?: string; message?: string };

const again = " Please try again.";

/** Player-facing text for a sign-in problem. Server text is never shown, so it cannot echo credentials. */
export function describeAuthError(error: unknown): string {
  const failure = (typeof error === "object" && error !== null ? error : {}) as AuthFailure;
  if (error instanceof TypeError || failure.name === "AuthRetryableFetchError")
    return "Can't reach Wayborn. Check your connection and try again. Walks saved on this device are kept.";
  switch (failure.code) {
    case "invalid_credentials":
      return "The email or password is incorrect.";
    case "email_not_confirmed":
      return "Verify your email first. Use the code we sent you.";
    case "otp_expired":
    case "otp_disabled":
      return "That code didn’t work. Check the latest email or request a new code.";
    case "weak_password":
      return "Use 8 or more characters for your password.";
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Sign in instead.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Too many attempts. Wait a few minutes and try again. Walks saved on this device are kept.";
  }
  if (failure.status === 429)
    return "Too many attempts. Wait a few minutes and try again. Walks saved on this device are kept.";
  return "Something went wrong." + again;
}

/** Text for a Google sign-in that ended without a session. Saved walks are never touched. */
export function describeGoogleFailure(reason: "cancelled" | "failed"): string {
  return (reason === "cancelled"
    ? "Google sign-in was cancelled."
    : "Google sign-in didn't finish. Try again, or use your email and password.") +
    " Walks saved on this device are kept.";
}
