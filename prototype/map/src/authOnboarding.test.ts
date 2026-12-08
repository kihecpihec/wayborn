import assert from "node:assert/strict";
import test from "node:test";
import { describeAuthError } from "./authErrors.ts";
import {
  MIN_PASSWORD_LENGTH,
  checkPassword,
  formatCountdown,
  resendStatus,
  serverWaitSeconds,
} from "./entry/authRules.ts";
import { initialEntryScreen } from "./entry/entryFlow.ts";
import {
  nextOnboardingStep,
  parseOnboarding,
  recordStep,
} from "./entry/onboardingState.ts";
import { createSessionTracker } from "./entry/sessionTracker.ts";

// Expected values are written out here (D17 decisions 2 and 3, AUTH-09, AUTH-10),
// never derived from the implementation.

test("AUTH-09: passwords need 8 characters; the helper names the minimum", () => {
  assert.equal(MIN_PASSWORD_LENGTH, 8);
  assert.deepEqual(checkPassword("1234567", false), {
    ok: false,
    helper: { text: "Use 8 or more characters", tone: "info" },
  });
  assert.deepEqual(checkPassword("1234567", true), {
    ok: false,
    helper: { text: "Use 8 or more characters", tone: "error" },
  });
  assert.deepEqual(checkPassword("12345678", true), {
    ok: true,
    helper: { text: "Use 8 or more characters", tone: "success" },
  });
  // Spaces count: Supabase stores the password as typed.
  assert.equal(checkPassword("       a", true).ok, true);
  assert.equal(checkPassword("", false).helper.tone, "info");
});

test("AUTH-09: a server weak-password error names the 8-character minimum", () => {
  assert.match(describeAuthError({ code: "weak_password" }), /8 or more characters/);
});

test("AUTH-10: resend is blocked with a countdown during the cooldown", () => {
  const sent = 1_000_000;
  assert.deepEqual(resendStatus({ sentAt: sent, waitSeconds: 60 }, sent), {
    available: false,
    remaining: 60,
  });
  assert.deepEqual(resendStatus({ sentAt: sent, waitSeconds: 60 }, sent + 17_400), {
    available: false,
    remaining: 43,
  });
  assert.deepEqual(resendStatus({ sentAt: sent, waitSeconds: 60 }, sent + 60_000), {
    available: true,
    remaining: 0,
  });
  // Nothing sent from this screen yet (for example, an unverified sign-in): resend at once.
  assert.deepEqual(resendStatus(null, sent), { available: true, remaining: 0 });
  // A clock moved backwards never extends the wait beyond the cooldown.
  assert.equal(resendStatus({ sentAt: sent, waitSeconds: 60 }, sent - 90_000).remaining, 60);
});

test("AUTH-10: countdown text matches the design format", () => {
  assert.equal(formatCountdown(42), "0:42");
  assert.equal(formatCountdown(60), "1:00");
  assert.equal(formatCountdown(5), "0:05");
  assert.equal(formatCountdown(125), "2:05");
});

test("AUTH-10: the server's own wait wins over the client cooldown", () => {
  assert.equal(
    serverWaitSeconds({
      code: "over_email_send_rate_limit",
      status: 429,
      message: "For security purposes, you can only request this after 37 seconds.",
    }),
    37,
  );
  assert.equal(serverWaitSeconds({ code: "over_email_send_rate_limit", status: 429, message: "Email rate limit exceeded" }), null);
  assert.equal(serverWaitSeconds({ code: "invalid_credentials", message: "after 5 seconds" }), null);
  assert.equal(serverWaitSeconds(undefined), null);
});

test("AUTH-10: the rate-limit message says to wait and keeps saved walks", () => {
  const text = describeAuthError({ code: "over_email_send_rate_limit", status: 429 });
  assert.match(text, /too many attempts/i);
});

test("account entry opens on Welcome, or on Sign in for a returning player", () => {
  assert.equal(initialEntryScreen({ expired: false, notice: "", signedOutThisRun: false }), "welcome");
  assert.equal(initialEntryScreen({ expired: true, notice: "", signedOutThisRun: true }), "signIn");
  assert.equal(initialEntryScreen({ expired: false, notice: "", signedOutThisRun: true }), "signIn");
  // A Google sign-in that came back with an error (web redirect) shows it on Sign in (AUTH-06).
  assert.equal(initialEntryScreen({ expired: false, notice: "Google sign-in was cancelled.", signedOutThisRun: false }), "signIn");
});

test("AUTH-11: onboarding resumes at the first unfinished M2 step", () => {
  const fresh = parseOnboarding(null);
  assert.equal(nextOnboardingStep(fresh), "location");
  const located = recordStep(fresh, "location", "postponed");
  assert.equal(nextOnboardingStep(located), "intro");
  assert.equal(nextOnboardingStep(recordStep(fresh, "location", "allowed")), "intro");
  assert.equal(nextOnboardingStep(recordStep(located, "intro", "done")), null);
  // Stored state survives a round trip; corrupt or unknown data restarts safely.
  assert.equal(nextOnboardingStep(parseOnboarding(JSON.stringify(located))), "intro");
  assert.equal(nextOnboardingStep(parseOnboarding("{not json")), "location");
  assert.equal(nextOnboardingStep(parseOnboarding(JSON.stringify({ version: 99, intro: "done" }))), "location");
});

test("AUTH-11: username and specialization are not M2 onboarding steps", () => {
  const steps: string[] = [];
  let state = parseOnboarding(null);
  for (let step = nextOnboardingStep(state); step; step = nextOnboardingStep(state)) {
    steps.push(step);
    state = recordStep(state, step, step === "location" ? "postponed" : "done");
  }
  assert.deepEqual(steps, ["location", "intro"]);
});

test("L12: a revoked saved session is reported even if the refresh fails before the saved account is read", async () => {
  let resolveSaved!: (id: string | null) => void;
  const saved = new Promise<string | null>((resolve) => (resolveSaved = resolve));
  const seen: { expired: boolean; session: string | null }[] = [];
  const tracker = createSessionTracker(saved, () => false, (s) => seen.push(s));
  // Supabase reports the failed startup refresh before the saved session has been read.
  tracker.onAuthChange(null);
  resolveSaved("account-a");
  await tracker.settled();
  assert.deepEqual(seen.at(-1), { expired: true, session: null });
});

test("L12: a deliberate sign-out and a first launch are not reported as expired", async () => {
  const seen: { expired: boolean; session: string | null }[] = [];
  const first = createSessionTracker(Promise.resolve(null), () => false, (s) => seen.push(s));
  first.onAuthChange(null);
  await first.settled();
  assert.deepEqual(seen.at(-1), { expired: false, session: null });

  const signedOut = createSessionTracker(Promise.resolve("account-a"), () => true, (s) => seen.push(s));
  signedOut.onAuthChange("account-a");
  signedOut.onAuthChange(null);
  await signedOut.settled();
  assert.deepEqual(seen.at(-1), { expired: false, session: null });
});

test("L12: losing a live session the player did not end is reported as expired", async () => {
  const seen: { expired: boolean; session: string | null }[] = [];
  const tracker = createSessionTracker(Promise.resolve(null), () => false, (s) => seen.push(s));
  tracker.onAuthChange("account-a");
  tracker.onAuthChange(null);
  await tracker.settled();
  assert.deepEqual(seen, [
    { expired: false, session: "account-a" },
    { expired: true, session: null },
  ]);
});
