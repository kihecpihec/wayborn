import assert from "node:assert/strict";
import test from "node:test";
import { describeAuthError } from "./auth/authErrors.ts";
import {
  MIN_PASSWORD_LENGTH,
  RESEND_COOLDOWN_SECONDS,
  checkPassword,
  formatCountdown,
  resendStatus,
  serverWaitSeconds,
} from "./entry/authRules.ts";
import { startsOnSignIn } from "./entry/entryFlow.ts";
import {
  accountIsBehind,
  createOnboardingUploader,
  mergeOnboarding,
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

test("AUTH-10: the resend cooldown is 30 seconds (decided 8 December 2026)", () => {
  assert.equal(RESEND_COOLDOWN_SECONDS, 30);
  const sent = 5_000;
  assert.deepEqual(resendStatus({ sentAt: sent, waitSeconds: RESEND_COOLDOWN_SECONDS }, sent + 12_000), {
    available: false,
    remaining: 18,
  });
  assert.equal(resendStatus({ sentAt: sent, waitSeconds: RESEND_COOLDOWN_SECONDS }, sent + 30_000).available, true);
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
  assert.equal(startsOnSignIn({ expired: false, notice: "", returning: false }), false);
  assert.equal(startsOnSignIn({ expired: true, notice: "", returning: true }), true);
  assert.equal(startsOnSignIn({ expired: false, notice: "", returning: true }), true);
  // A Google sign-in that came back with an error (web redirect) shows it on Sign in (AUTH-06).
  assert.equal(startsOnSignIn({ expired: false, notice: "Google sign-in was cancelled.", returning: false }), true);
});

test("AUTH-11: onboarding resumes at the first unfinished step", () => {
  const fresh = parseOnboarding(null);
  assert.equal(nextOnboardingStep(fresh), "username");
  const named = recordStep(fresh, "username");
  assert.equal(nextOnboardingStep(named), "specialization");
  const chosen = recordStep(named, "specialization");
  assert.equal(nextOnboardingStep(chosen), "location");
  const located = recordStep(chosen, "location");
  assert.equal(nextOnboardingStep(located), "area");
  assert.equal(nextOnboardingStep(recordStep(located, "area")), "intro");
  assert.equal(nextOnboardingStep(recordStep(located, "intro")), null);
  // Stored as JSON text (device copy) or as the account's metadata object.
  assert.equal(nextOnboardingStep(parseOnboarding(JSON.stringify(located))), "area");
  // Corrupt or unknown data restarts safely.
  assert.equal(nextOnboardingStep(parseOnboarding("{not json")), "username");
  assert.equal(nextOnboardingStep(parseOnboarding({ version: 99, location: "done", intro: "done" })), "username");
});

test("SPECIALIZATION-04: a player who got past onboarding before M3 is never sent back to choose", () => {
  // Exactly what an M2 app stored with the account.
  assert.equal(nextOnboardingStep(parseOnboarding({ version: 1, location: "done", intro: "done" })), null);
  assert.equal(nextOnboardingStep(parseOnboarding({ version: 1, location: "done" })), "area");
  // SCOREBOARD-20: a player who already entered the world is never sent back to choose an area.
  assert.equal(nextOnboardingStep(parseOnboarding({ version: 1, location: "done", intro: "done" })), null);
  assert.equal(nextOnboardingStep(parseOnboarding({ version: 1, intro: "done" })), "location");
  // The version stays 1, so an M2 app still reads progress written by M3.
  assert.equal(recordStep(parseOnboarding(null), "specialization").version, 1);
});

test("AUTH-11: onboarding progress belongs to the account and never records location permission", () => {
  const done = recordStep(recordStep(parseOnboarding(null), "location"), "intro");
  // Exactly what is stored with the account: which explanations were finished.
  assert.deepEqual(done, { version: 1, location: "done", intro: "done" });
  // A permission result from an older device copy is not carried into the account.
  assert.deepEqual(parseOnboarding({ version: 1, location: "allowed", intro: "done" }), { version: 1, intro: "done" });
  // Another device: the account copy alone finishes onboarding.
  assert.equal(nextOnboardingStep(mergeOnboarding(done, parseOnboarding(null))), null);
  // Progress made offline on this device is kept and must reach the account.
  const offline = recordStep(parseOnboarding(null), "location");
  assert.equal(accountIsBehind(parseOnboarding(null), offline), true);
  assert.equal(accountIsBehind(done, offline), false);
  assert.deepEqual(mergeOnboarding(parseOnboarding(null), offline), { version: 1, location: "done" });
});

test("AUTH-11: a new player is asked for a username first; a returning player never is", () => {
  const steps: string[] = [];
  let state = parseOnboarding(null);
  for (let step = nextOnboardingStep(state); step; step = nextOnboardingStep(state)) {
    steps.push(step);
    state = recordStep(state, step);
  }
  assert.deepEqual(steps, ["username", "specialization", "location", "area", "intro"]);
  // A player who onboarded earlier is asked on the Map and in Settings instead, never blocked here.
  assert.equal(nextOnboardingStep(parseOnboarding({ version: 1, location: "done", intro: "done" })), null);
});

test("L12: a revoked saved session is reported even if the refresh fails before the saved account is read", async () => {
  let resolveSaved!: (id: string | null) => void;
  const saved = new Promise<string | null>((resolve) => (resolveSaved = resolve));
  const seen: { expired: boolean; session: string | null }[] = [];
  const tracker = createSessionTracker<string>(saved, () => false, (s) => seen.push(s));
  // Supabase reports the failed startup refresh before the saved session has been read.
  tracker.onAuthChange(null);
  resolveSaved("account-a");
  await tracker.settled();
  assert.deepEqual(seen.at(-1), { expired: true, session: null });
  tracker.onAuthChange(null);
  await tracker.settled();
  assert.deepEqual(seen.at(-1), { expired: true, session: null });
  tracker.onAuthChange("account-b");
  await tracker.settled();
  assert.deepEqual(seen.at(-1), { expired: false, session: "account-b" });
});

test("L12: a deliberate sign-out and a first launch are not reported as expired", async () => {
  const seen: { expired: boolean; session: string | null }[] = [];
  const first = createSessionTracker<string>(Promise.resolve(null), () => false, (s) => seen.push(s));
  first.onAuthChange(null);
  await first.settled();
  assert.deepEqual(seen.at(-1), { expired: false, session: null });

  const signedOut = createSessionTracker<string>(Promise.resolve("account-a"), () => true, (s) => seen.push(s));
  signedOut.onAuthChange("account-a");
  signedOut.onAuthChange(null);
  await signedOut.settled();
  assert.deepEqual(seen.at(-1), { expired: false, session: null });
});

test("L12: losing a live session the player did not end is reported as expired", async () => {
  const seen: { expired: boolean; session: string | null }[] = [];
  const tracker = createSessionTracker<string>(Promise.resolve(null), () => false, (s) => seen.push(s));
  tracker.onAuthChange("account-a");
  tracker.onAuthChange(null);
  await tracker.settled();
  assert.deepEqual(seen, [
    { expired: false, session: "account-a" },
    { expired: true, session: null },
  ]);
});

test("AUTH-02: a repeated signed-out event does not erase the expiry notice", async () => {
  // Supabase can report the failed startup refresh (SIGNED_OUT) and then the initial null session
  // to a late subscriber. The second event must not turn "expired" back into "not expired".
  const seen: { expired: boolean; session: string | null }[] = [];
  const tracker = createSessionTracker<string>(Promise.resolve("account-a"), () => false, (s) => seen.push(s));
  tracker.onAuthChange(null);
  tracker.onAuthChange(null);
  await tracker.settled();
  assert.deepEqual(seen, [
    { expired: true, session: null },
    { expired: true, session: null },
  ]);
  // A deliberate sign-out stays unreported through a repeat, and a new session clears any notice.
  const later: { expired: boolean; session: string | null }[] = [];
  const requests = [true]; // only the first sign-out is the player's own
  const asked = createSessionTracker<string>(Promise.resolve("account-a"), () => requests.shift() ?? false, (s) => later.push(s));
  asked.onAuthChange(null);
  asked.onAuthChange(null);
  asked.onAuthChange("account-b");
  asked.onAuthChange(null);
  await asked.settled();
  assert.deepEqual(later.map((s) => s.expired), [false, false, false, true]);
});

test("AUTH-11: onboarding uploads run one at a time, never send an older state last and never mix accounts", async () => {
  const sent: { account: string; state: object }[] = [];
  const pending: ((ok: boolean) => void)[] = [];
  let inFlight = 0;
  let maxInFlight = 0;
  const upload = createOnboardingUploader((account, state) => {
    sent.push({ account, state });
    inFlight += 1;
    maxInFlight = Math.max(maxInFlight, inFlight);
    return new Promise<boolean>((resolve) => pending.push((ok) => { inFlight -= 1; resolve(ok); }));
  });
  const tick = () => new Promise((resolve) => setImmediate(resolve));
  // Location finished, then the intro while the first upload is still on its way.
  const first = upload("a", { version: 1, location: "done" });
  const second = upload("a", { version: 1, location: "done", intro: "done" });
  const other = upload("b", { version: 1, intro: "done" });
  await tick();
  assert.deepEqual(sent, [
    { account: "a", state: { version: 1, location: "done" } },
    { account: "b", state: { version: 1, intro: "done" } },
  ]);
  pending.shift()!(true);
  await tick();
  // The newer state follows only after the first answered, so it is the one the account keeps.
  assert.deepEqual(sent[2], { account: "a", state: { version: 1, location: "done", intro: "done" } });
  pending.shift()!(true);
  pending.shift()!(true);
  assert.equal(await first, true);
  assert.equal(await second, true);
  assert.equal(await other, true);
  assert.equal(maxInFlight, 2); // one per account
  // Already uploaded: nothing is sent again.
  assert.equal(await upload("a", { version: 1, location: "done" }), true);
  assert.equal(sent.length, 3);
});

test("AUTH-11: a failed onboarding upload is retried by the next call", async () => {
  const results = [false, true];
  const sent: object[] = [];
  const upload = createOnboardingUploader(async (_account, state) => {
    sent.push(state);
    return results.shift()!;
  });
  assert.equal(await upload("a", { version: 1, location: "done" }), false);
  assert.equal(await upload("a", { version: 1 }), true);
  assert.deepEqual(sent, [{ version: 1, location: "done" }, { version: 1, location: "done" }]);
});
