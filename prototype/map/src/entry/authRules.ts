// Account entry rules from D17 (decisions 2 and 3). Pure: no react-native imports,
// so Node unit tests can load it.

/** D17 decision 2: passwords have at least 8 characters (client and supabase/config.toml). */
export const MIN_PASSWORD_LENGTH = 8;

/**
 * Seconds before a verification or reset code can be resent from this screen.
 *
 * Decided 8 December 2026 by Ismar: 30 s. The hosted Supabase project uses the same
 * minimum interval between emails to one address (Auth `smtp_max_frequency` 30 s,
 * `max_frequency` in supabase/config.toml), so the client never offers a resend the
 * server would refuse. When the server still reports a wait (its hourly email limit
 * or a clock difference), that wait is shown instead (`serverWaitSeconds`).
 */
export const RESEND_COOLDOWN_SECONDS = 30;

export type HelperTone = "info" | "success" | "error";
export type PasswordCheck = {
  ok: boolean;
  helper: { text: string; tone: HelperTone };
};

const minimumText = `Use ${MIN_PASSWORD_LENGTH} or more characters`;

/**
 * The password helper under ENT-03 and ENT-18. `attempted` turns a short password
 * into an error after the player tried to continue; before that it stays a hint.
 */
export function checkPassword(password: string, attempted: boolean): PasswordCheck {
  const ok = password.length >= MIN_PASSWORD_LENGTH;
  const tone: HelperTone = ok ? (password ? "success" : "info") : attempted ? "error" : "info";
  return { ok, helper: { text: minimumText, tone } };
}

/** A light shape check only; the server decides whether an address is valid. */
export function looksLikeEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/** Six digits, as sent by Supabase (`otp_length = 6`). Spaces from pasting are ignored. */
export function normaliseCode(code: string) {
  return code.replace(/\s+/g, "");
}

export type CodeSent = { sentAt: number; waitSeconds: number };

export function resendStatus(sent: CodeSent | null, now: number) {
  if (!sent) return { available: true, remaining: 0 };
  const elapsed = Math.max(0, (now - sent.sentAt) / 1000);
  const remaining = Math.max(0, Math.ceil(sent.waitSeconds - elapsed));
  return { available: remaining === 0, remaining };
}

/** "0:42" as drawn on ENT-16. */
export function formatCountdown(seconds: number) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Supabase's per-address email interval answers 429 with "you can only request this
 * after N seconds". Returns N so the countdown matches the server, otherwise null.
 */
export function serverWaitSeconds(error: unknown): number | null {
  const failure = (typeof error === "object" && error !== null ? error : {}) as {
    code?: string;
    status?: number;
    message?: string;
  };
  const limited =
    failure.status === 429 ||
    failure.code === "over_email_send_rate_limit" ||
    failure.code === "over_request_rate_limit";
  if (!limited) return null;
  const match = /after (\d+) seconds?/i.exec(failure.message ?? "");
  return match ? Number(match[1]) : null;
}
