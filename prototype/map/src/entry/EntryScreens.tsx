// Account entry (design/places onboarding 01, 07 to 14, 22): Welcome at the gate, Sign in, Create account, Verify email,
// Forgot password?, New password and Opening Wayborn.
// Each screen is an Expo Router route in src/app/(auth), on a native stack, so pushes
// animate natively and iOS swipe-back works. These screens use the Supabase client
// and sign-in helpers from src/auth/auth.ts. Once a session starts, the root
// layout selects onboarding or the app.
import * as Apple from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import { appleLogin } from "../auth/appleLogin";
import { router, useFocusEffect } from "expo-router";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from "react";
import { ActivityIndicator, Platform, StyleSheet, TextInput, View } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { describeAuthError, describeGoogleFailure } from "../auth/authErrors";
import { accounts, resetPassword, signInWithGoogle } from "../auth/auth";
import { AppText, Button, GoogleButton, TextField, color, haptics, layout, placeThemes, radius } from "../ui";
import { useAuthSession } from "./AuthSession";
import {
  RESEND_COOLDOWN_SECONDS,
  checkPassword,
  formatCountdown,
  looksLikeEmail,
  normaliseCode,
  resendStatus,
  serverWaitSeconds,
  type CodeSent,
} from "./authRules";
import { FooterAction, FormNotice, GateScreen, InlineLink } from "./EntryScaffold";
import { Wordmark } from "./Wordmark";
import { startsOnSignIn } from "./entryFlow";

type Notice = { text: string; tone: "error" | "success" | "info" };
const none: Notice = { text: "", tone: "error" };

type Entry = {
  email: string;
  setEmail: (email: string) => void;
  /** When the last code was sent from entry, for the resend countdown. */
  codeSent: CodeSent | null;
  setCodeSent: (sent: CodeSent | null) => void;
  /** A message handed to the next screen (for example "Password updated."). */
  flash: (notice: Notice) => void;
  takeFlash: () => Notice;
  /** True once per signed-out period: the first time entry should open on Sign in. */
  takeSignInStart: () => boolean;
};
const EntryContext = createContext<Entry | null>(null);

function useEntry() {
  const entry = useContext(EntryContext);
  if (!entry) throw new Error("EntryProvider is missing");
  return entry;
}

/** Form state shared by the entry routes: the address carries from screen to screen. */
export function EntryProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState("");
  const [codeSent, setCodeSent] = useState<CodeSent | null>(null);
  const flashRef = useRef<Notice>(none);
  const startHandled = useRef(false);
  const value = useMemo<Entry>(
    () => ({
      email,
      setEmail,
      codeSent,
      setCodeSent,
      flash: (notice) => (flashRef.current = notice),
      takeFlash: () => {
        const notice = flashRef.current;
        flashRef.current = none;
        return notice;
      },
      takeSignInStart: () => {
        if (startHandled.current) return false;
        startHandled.current = true;
        return true;
      },
    }),
    [email, codeSent],
  );
  return <EntryContext.Provider value={value}>{children}</EntryContext.Provider>;
}

/** Back with the native animation; to Welcome when entry opened deeper (deep link, expiry). */
function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace("/welcome");
}

/** Back to Sign in, dismissing the screens above it (recovery finished or abandoned). */
function backToSignIn() {
  router.dismissTo("/sign-in");
}

/** Busy flag, error notice and the shared error handling of one entry screen. */
function useAction(initial: Notice = none) {
  const [busy, setBusy] = useState<"" | "apple" | "google" | "submit" | "resend">("");
  const [notice, setNotice] = useState<Notice>(initial);
  const run = async (kind: "submit" | "resend", action: () => Promise<void>, onWait?: (seconds: number) => void) => {
    if (busy || !accounts) return;
    setBusy(kind);
    setNotice(none);
    try {
      await action();
    } catch (error) {
      // Respect the server's own interval when it reports one.
      const wait = serverWaitSeconds(error);
      if (wait !== null) onWait?.(wait);
      haptics.failure();
      setNotice({ text: describeAuthError(error), tone: "error" });
    } finally {
      setBusy("");
    }
  };
  const google = async () => {
    if (busy || !accounts) return;
    setBusy("google");
    setNotice(none);
    const outcome = await signInWithGoogle();
    if (outcome.type === "error") {
      haptics.failure();
      setNotice({ text: describeGoogleFailure(outcome.reason), tone: "error" });
    }
    // A signed-in session switches the route group; a web redirect leaves the page.
    if (outcome.type !== "redirecting") setBusy("");
  };
  const apple = async () => {
    const client = accounts;
    if (busy || !client) return;
    setBusy("apple");
    setNotice(none);
    try {
      const result = await appleLogin(
        Crypto.randomUUID(),
        value => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, value),
        nonce => Apple.signInAsync({ nonce, requestedScopes: [Apple.AppleAuthenticationScope.EMAIL] }),
        credentials => client.auth.signInWithIdToken(credentials),
      );
      if (result === "cancelled") {
        setNotice({ text: "Apple sign-in was cancelled. Walks saved on this device are kept.", tone: "info" });
      } else if (result === "failed") {
        haptics.failure();
        setNotice({ text: "Apple sign-in didn't finish. Try again or use email. Saved walks are kept.", tone: "error" });
      }
    } finally {
      setBusy("");
    }
  };
  return { busy, notice, setNotice, run, google, apple };
}

/**
 * A07 while the native Google session is open. Back dismisses it on iOS, which
 * resolves the sign-in as cancelled. Web leaves the page, so it never shows here.
 */
function googleOpening(busy: string) {
  if (busy !== "google" || Platform.OS === "web") return null;
  return <OpeningWayborn onBack={Platform.OS === "ios" ? dismissGoogle : undefined} />;
}

function dismissGoogle() {
  try {
    WebBrowser.dismissAuthSession();
  } catch {
    // Nothing to dismiss: the session already finished.
  }
}

/** ENT-01 route. A returning player (sign-out, expiry, Google error) opens Sign in. */
export function WelcomeRoute() {
  const auth = useAuthSession();
  const entry = useEntry();
  const action = useAction();
  const opensSignIn = startsOnSignIn(auth);
  useEffect(() => {
    // Pushed over Welcome, so Back and swipe-back return to it. A Google redirect
    // result can arrive after Welcome mounted, so this also runs when it changes.
    if (opensSignIn && entry.takeSignInStart()) router.push("/sign-in");
  }, [opensSignIn, entry]);
  const opening = googleOpening(action.busy);
  if (opening) return opening;
  return (
    <Welcome
      busy={action.busy}
      available={!!accounts && auth.ready}
      notice={action.notice}
      onApple={() => void action.apple()}
      onGoogle={() => void action.google()}
      onEmail={() => router.push("/sign-in")}
      onCreate={() => router.push("/register")}
    />
  );
}

/** ENT-02 route. */
export function SignInRoute() {
  const auth = useAuthSession();
  const entry = useEntry();
  const [initial] = useState<Notice>(() => {
    const flashed = entry.takeFlash();
    if (flashed.text) return flashed;
    if (auth.notice) return { text: auth.notice, tone: "error" };
    if (auth.expired)
      return { text: "Your session expired. Sign in again. Walks saved on this device are kept.", tone: "error" };
    return none;
  });
  const action = useAction(initial);
  const [password, setPassword] = useState("");
  const { setNotice } = action;
  // Returning here from recovery (dismissTo) reuses this screen: show its message.
  useFocusEffect(
    useCallback(() => {
      const flashed = entry.takeFlash();
      if (flashed.text) {
        setNotice(flashed);
        setPassword("");
      }
    }, [entry, setNotice]),
  );
  const signIn = () =>
    action.run("submit", async () => {
      const { data, error } = await accounts!.auth.signInWithPassword({ email: entry.email.trim(), password });
      if (error?.code === "email_not_confirmed") {
        // Nothing was sent from here, so resend is offered at once.
        entry.setCodeSent(null);
        entry.flash({ text: describeAuthError(error), tone: "info" });
        router.push("/verify");
        return;
      }
      if (error) throw error;
      if (!data.session) router.push("/verify");
    });
  const opening = googleOpening(action.busy);
  if (opening) return opening;
  return (
    <Credentials
      mode="signIn"
      busy={action.busy}
      available={!!accounts && auth.ready}
      notice={action.notice}
      email={entry.email}
      password={password}
      attempted={false}
      onEmail={entry.setEmail}
      onPassword={setPassword}
      onBack={goBack}
      onApple={() => void action.apple()}
      onGoogle={() => void action.google()}
      onSubmit={() => void signIn()}
      onSwitch={() => router.replace("/register")}
      onForgot={() => router.push("/forgot-password")}
    />
  );
}

/** ENT-03 route. */
export function RegisterRoute() {
  const auth = useAuthSession();
  const entry = useEntry();
  const action = useAction();
  const [password, setPassword] = useState("");
  const [attempted, setAttempted] = useState(false);
  const register = () => {
    if (!checkPassword(password, true).ok) {
      // AUTH-09: refused on the device; no account is created and no email sent.
      setAttempted(true);
      haptics.failure();
      return;
    }
    return action.run("submit", async () => {
      const { data, error } = await accounts!.auth.signUp({ email: entry.email.trim(), password });
      if (error) throw error;
      if (data.session) return;
      entry.setCodeSent({ sentAt: Date.now(), waitSeconds: RESEND_COOLDOWN_SECONDS });
      setPassword("");
      setAttempted(false);
      router.push("/verify");
    });
  };
  const opening = googleOpening(action.busy);
  if (opening) return opening;
  return (
    <Credentials
      mode="register"
      busy={action.busy}
      available={!!accounts && auth.ready}
      notice={action.notice}
      email={entry.email}
      password={password}
      attempted={attempted}
      onEmail={entry.setEmail}
      onPassword={setPassword}
      onBack={goBack}
      onApple={() => void action.apple()}
      onGoogle={() => void action.google()}
      onSubmit={() => void register()}
      onSwitch={() => router.replace("/sign-in")}
      onForgot={() => router.push("/forgot-password")}
    />
  );
}

/** ENT-16 route. */
export function VerifyRoute() {
  const auth = useAuthSession();
  const entry = useEntry();
  const [initial] = useState(() => entry.takeFlash());
  const action = useAction(initial);
  const [code, setCode] = useState("");
  const address = entry.email.trim();
  const wait = (seconds: number) => entry.setCodeSent({ sentAt: Date.now(), waitSeconds: seconds });
  const verify = () =>
    action.run("submit", async () => {
      const { error } = await accounts!.auth.verifyOtp({ email: address, token: normaliseCode(code), type: "signup" });
      if (error) throw error;
    });
  const resend = () =>
    action.run(
      "resend",
      async () => {
        const { error } = await accounts!.auth.resend({ type: "signup", email: address });
        if (error) throw error;
        wait(RESEND_COOLDOWN_SECONDS);
        action.setNotice({ text: "We sent a new code.", tone: "success" });
      },
      wait,
    );
  return (
    <Verify
      busy={action.busy}
      available={!!accounts && auth.ready}
      notice={action.notice}
      email={address}
      code={code}
      onCode={setCode}
      codeSent={entry.codeSent}
      onBack={goBack}
      onSubmit={() => void verify()}
      onResend={() => void resend()}
      onDifferentEmail={goBack}
    />
  );
}

/** ENT-17 route. */
export function ForgotRoute() {
  const auth = useAuthSession();
  const entry = useEntry();
  const action = useAction();
  const wait = (seconds: number) => entry.setCodeSent({ sentAt: Date.now(), waitSeconds: seconds });
  const send = () =>
    action.run(
      "submit",
      async () => {
        const { error } = await accounts!.auth.resetPasswordForEmail(entry.email.trim());
        if (error) throw error;
        wait(RESEND_COOLDOWN_SECONDS);
        router.push("/new-password");
      },
      wait,
    );
  return (
    <Forgot
      busy={action.busy}
      available={!!accounts && auth.ready}
      notice={action.notice}
      email={entry.email}
      onEmail={entry.setEmail}
      onBack={goBack}
      onSubmit={() => void send()}
      onSignIn={backToSignIn}
    />
  );
}

/** ENT-18 route. */
export function NewPasswordRoute() {
  const auth = useAuthSession();
  const entry = useEntry();
  const action = useAction();
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [attempted, setAttempted] = useState(false);
  const address = entry.email.trim();
  const wait = (seconds: number) => entry.setCodeSent({ sentAt: Date.now(), waitSeconds: seconds });
  const reset = () => {
    if (!checkPassword(password, true).ok) {
      setAttempted(true);
      haptics.failure();
      return;
    }
    return action.run("submit", async () => {
      await resetPassword(address, normaliseCode(code), password);
      entry.setCodeSent(null);
      entry.flash({ text: "Password updated. Sign in with your new password.", tone: "success" });
      backToSignIn();
    });
  };
  const resend = () =>
    action.run(
      "resend",
      async () => {
        const { error } = await accounts!.auth.resetPasswordForEmail(address);
        if (error) throw error;
        wait(RESEND_COOLDOWN_SECONDS);
        action.setNotice({ text: "We sent a new code.", tone: "success" });
      },
      wait,
    );
  return (
    <Reset
      busy={action.busy}
      available={!!accounts && auth.ready}
      notice={action.notice}
      email={address}
      code={code}
      password={password}
      attempted={attempted}
      codeSent={entry.codeSent}
      onCode={setCode}
      onPassword={setPassword}
      onBack={goBack}
      onSubmit={() => void reset()}
      onResend={() => void resend()}
      onSignIn={backToSignIn}
    />
  );
}

type Common = { busy: string; available: boolean; notice: Notice };

function AppleButton({ disabled, loading, onPress }: { disabled: boolean; loading: boolean; onPress: () => void }) {
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    if (Platform.OS === "ios") void Apple.isAvailableAsync().then(setSupported, () => setSupported(false));
  }, []);
  if (!supported) return null;
  if (loading) return <ActivityIndicator accessibilityLabel="Signing in with Apple" style={{ height: layout.signInHeight }} />;
  return (
    <View pointerEvents={disabled ? "none" : "auto"} accessibilityElementsHidden={disabled} style={{ opacity: disabled ? 0.5 : 1 }}>
      <Apple.AppleAuthenticationButton
        buttonType={Apple.AppleAuthenticationButtonType.CONTINUE}
        buttonStyle={Apple.AppleAuthenticationButtonStyle.WHITE}
        cornerRadius={radius.signIn}
        style={{ height: layout.signInHeight, width: "100%" }}
        onPress={onPress}
      />
    </View>
  );
}

/** 01 and 22 Welcome. */
function Welcome({ busy, available, notice, onApple, onGoogle, onEmail, onCreate }: Common & {
  onApple: () => void; onGoogle: () => void; onEmail: () => void; onCreate: () => void;
}) {
  return (
    <GateScreen testID="welcome-screen" look="moon" end={480} room={60} over={(shorter) => <Wordmark shorter={shorter} />}>
      <AppText variant="placeTitle" align="center" style={styles.title}>Explore your world</AppText>
      <AppText variant="rowValue" tone="textSecondary" align="center" style={styles.line}>Walk, run or cycle to lift the fog.</AppText>
      {!accounts && <FormNotice tone="info" text="Accounts are unavailable in this build." style={styles.notice} />}
      <FormNotice text={notice.text} tone={notice.tone} style={styles.notice} />
      <View style={styles.choices}>
        <AppleButton disabled={!available || !!busy} loading={busy === "apple"} onPress={onApple} />
        <GoogleButton label="Continue with Google" onPress={onGoogle} disabled={!available || (!!busy && busy !== "google")} loading={busy === "google"} />
        <Button variant="secondary" icon="mail" label="Sign in with email" onPress={onEmail} disabled={!!busy || !accounts} style={styles.withEmail} />
      </View>
      <FooterAction label="Create account" tone="textAccent" onPress={onCreate} disabled={!!busy || !accounts} style={styles.after} />
    </GateScreen>
  );
}

/** 07 and 14 Sign in, 08 Create account. */
function Credentials({ mode, busy, available, notice, email, password, attempted, onEmail, onPassword, onBack, onApple, onGoogle, onSubmit, onSwitch, onForgot }: Common & {
  mode: "signIn" | "register";
  email: string;
  password: string;
  attempted: boolean;
  onEmail: (v: string) => void;
  onPassword: (v: string) => void;
  onBack: () => void;
  onApple: () => void;
  onGoogle: () => void;
  onSubmit: () => void;
  onSwitch: () => void;
  onForgot: () => void;
}) {
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const register = mode === "register";
  const check = checkPassword(password, attempted);
  const canSubmit = looksLikeEmail(email) && password.length > 0;
  return (
    <GateScreen testID={register ? "register-screen" : "sign-in-screen"} title={register ? "Create account" : "Sign in"} onBack={onBack} room={60}>
      <View style={[styles.choices, styles.first]}>
        <AppleButton disabled={!available || !!busy} loading={busy === "apple"} onPress={onApple} />
        <GoogleButton label="Continue with Google" onPress={onGoogle} disabled={!available || (!!busy && busy !== "google")} loading={busy === "google"} />
      </View>
      <View style={styles.fields}>
        <TextField
          label="Email"
          leadingIcon="mail"
          value={email}
          onChangeText={onEmail}
          editable={!busy}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="username"
          keyboardType="email-address"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <TextField
          ref={passwordRef}
          label="Password"
          leadingIcon="key"
          secure
          value={password}
          onChangeText={onPassword}
          editable={!busy}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={register ? "new-password" : "current-password"}
          textContentType={register ? "newPassword" : "password"}
          passwordRules={register ? "minlength: 8;" : undefined}
          returnKeyType="go"
          onSubmitEditing={() => canSubmit && onSubmit()}
          helper={register ? check.helper : undefined}
        />
      </View>
      {!register && <InlineLink label="Forgot password?" variant="headNote" align="flex-end" onPress={onForgot} disabled={!!busy} />}
      <FormNotice text={notice.text} tone={notice.tone} style={styles.afterFields} />
      <Button
        label={register ? "Create account" : "Sign in"}
        onPress={onSubmit}
        disabled={!canSubmit || !available || (!!busy && busy !== "submit")}
        loading={busy === "submit"}
        style={styles.submit}
      />
      <FooterAction label={register ? "Already registered? Sign in" : "Create account"} onPress={onSwitch} disabled={!!busy} style={styles.after} />
    </GateScreen>
  );
}

/** Ticks once a second while a resend countdown is running. */
function useResend(codeSent: CodeSent | null) {
  const [now, setNow] = useState(() => Date.now());
  const status = resendStatus(codeSent, now);
  useEffect(() => {
    if (status.available) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [status.available, codeSent]);
  return status;
}

/** "Resend in 0:30", then "Resend code". */
function ResendLink({
  codeSent,
  busy,
  onResend,
}: {
  codeSent: CodeSent | null;
  busy: string;
  onResend: () => void;
}) {
  const status = useResend(codeSent);
  const label = status.available ? "Resend code" : `Resend in ${formatCountdown(status.remaining)}`;
  return (
    <InlineLink
      label={busy === "resend" ? "Sending…" : label}
      accessibilityLabel={
        status.available ? "Resend code" : `Resend code, available in ${status.remaining} seconds`
      }
      variant="rowTitle"
      tone={status.available ? "textAccent" : "textSecondary"}
      onPress={onResend}
      disabled={!status.available || !!busy}
      dimWhenDisabled={false}
    />
  );
}

/**
 * Six digit boxes (09, 10, 12) over one native code field, so paste, the
 * one-time-code suggestion and screen readers work on a single input.
 */
function CodeField({ code, onCode, busy, failed = false, onSubmit }: {
  code: string;
  onCode: (v: string) => void;
  busy: string;
  failed?: boolean;
  onSubmit?: () => void;
}) {
  const digits = normaliseCode(code).slice(0, 6);
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.code}>
      <View style={styles.codeBoxes} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {Array.from({ length: 6 }, (_, i) => (
          <View key={i} style={[styles.codeBox, failed && styles.codeBoxFailed, focused && i === Math.min(digits.length, 5) && styles.codeBoxActive]}>
            <AppText variant="codeDigit" align="center" chrome>{digits[i] ?? ""}</AppText>
          </View>
        ))}
      </View>
      <TextInput
        accessibilityLabel="Code from your email"
        value={code}
        onChangeText={(v) => onCode(v.replace(/[^\d\s]/g, ""))}
        editable={!busy}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={8}
        returnKeyType="done"
        onSubmitEditing={onSubmit}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        caretHidden
        selectionColor="transparent"
        style={styles.codeInput}
      />
    </View>
  );
}

function SentTo({ email }: { email: string }) {
  return (
    <AppText variant="rowValue" tone="textSecondary" style={styles.letter}>
      {"Enter the six-digit code sent to\n"}
      <AppText variant="rowTitle" style={styles.address}>{email}</AppText>
    </AppText>
  );
}

/** 09 Verify email, 10 when the code did not work. */
function Verify({ busy, available, notice, email, code, onCode, codeSent, onBack, onSubmit, onResend, onDifferentEmail }: Common & {
  email: string;
  code: string;
  onCode: (v: string) => void;
  codeSent: CodeSent | null;
  onBack: () => void;
  onSubmit: () => void;
  onResend: () => void;
  onDifferentEmail: () => void;
}) {
  const ready = normaliseCode(code).length === 6;
  return (
    <GateScreen testID="verify-screen" look="letterbox" title="Verify email" onBack={onBack}>
      <SentTo email={email} />
      <View style={styles.verifyCode}>
        <CodeField code={code} onCode={onCode} busy={busy} failed={notice.tone === "error" && !!notice.text} onSubmit={() => ready && onSubmit()} />
      </View>
      <View style={styles.afterCode}>
        <FormNotice text={notice.text} tone={notice.tone} style={styles.codeNotice} />
        <View style={styles.resend}><ResendLink codeSent={codeSent} busy={busy} onResend={onResend} /></View>
      </View>
      <Button label="Verify email" onPress={onSubmit} disabled={!ready || !available || (!!busy && busy !== "submit")} loading={busy === "submit"} />
      <FooterAction label="Use a different email" onPress={onDifferentEmail} disabled={!!busy} style={styles.after} />
    </GateScreen>
  );
}

/** 11 Forgot password? */
function Forgot({ busy, available, notice, email, onEmail, onBack, onSubmit, onSignIn }: Common & {
  email: string;
  onEmail: (v: string) => void;
  onBack: () => void;
  onSubmit: () => void;
  onSignIn: () => void;
}) {
  return (
    <GateScreen testID="forgot-screen" look="letterbox" title="Forgot password?" onBack={onBack}>
      <AppText variant="rowValue" tone="textSecondary" style={styles.letter}>We’ll send a six-digit reset code to your email.</AppText>
      <View style={styles.forgotEmail}>
        <TextField
          label="Email"
          leadingIcon="mail"
          value={email}
          onChangeText={onEmail}
          editable={!busy}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="username"
          keyboardType="email-address"
          returnKeyType="send"
          onSubmitEditing={() => looksLikeEmail(email) && onSubmit()}
        />
        <FormNotice text={notice.text} tone={notice.tone} style={styles.notice} />
      </View>
      <Button label="Send reset code" onPress={onSubmit} disabled={!looksLikeEmail(email) || !available || !!busy} loading={busy === "submit"} />
      <FooterAction label="Back to sign in" onPress={onSignIn} disabled={!!busy} style={styles.after} />
    </GateScreen>
  );
}

/** 12 New password: the code and the new password. */
function Reset({ busy, available, notice, email, code, password, attempted, codeSent, onCode, onPassword, onBack, onSubmit, onResend, onSignIn }: Common & {
  email: string;
  code: string;
  password: string;
  attempted: boolean;
  codeSent: CodeSent | null;
  onCode: (v: string) => void;
  onPassword: (v: string) => void;
  onBack: () => void;
  onSubmit: () => void;
  onResend: () => void;
  onSignIn: () => void;
}) {
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const check = checkPassword(password, attempted);
  const ready = normaliseCode(code).length === 6 && password.length > 0;
  return (
    <GateScreen testID="reset-screen" look="letterbox" title="New password" onBack={onBack}>
      <SentTo email={email} />
      <View style={styles.resetCode}><CodeField code={code} onCode={onCode} busy={busy} onSubmit={() => passwordRef.current?.focus()} /></View>
      <View style={styles.newPassword}>
        <TextField
          ref={passwordRef}
          label="New password (at least 8 characters)"
          leadingIcon="key"
          secure
          value={password}
          onChangeText={onPassword}
          editable={!busy}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
          passwordRules="minlength: 8;"
          returnKeyType="go"
          onSubmitEditing={() => ready && onSubmit()}
          helper={check.helper?.tone === "error" ? check.helper : undefined}
        />
      </View>
      <FormNotice text={notice.text} tone={notice.tone} style={styles.notice} />
      <View style={styles.resetResend}><ResendLink codeSent={codeSent} busy={busy} onResend={onResend} /></View>
      <Button label="Reset password" onPress={onSubmit} disabled={!ready || !available || (!!busy && busy !== "submit")} loading={busy === "submit"} style={styles.reset} />
      <FooterAction label="Back to sign in" onPress={onSignIn} disabled={!!busy} style={styles.after} />
    </GateScreen>
  );
}

/** 13: while a Google sign-in finishes. Back cancels the browser session where the platform can. */
export function OpeningWayborn({ onBack }: { onBack?: () => void }) {
  return (
    <GateScreen testID="opening-screen" title="Opening Wayborn" onBack={onBack}>
      <ActivityIndicator size="large" color={color.accent} style={styles.opening} />
      <AppText variant="dialogTitle" align="center" accessibilityLiveRegion="polite" style={styles.openingTitle}>Signing you in…</AppText>
      <AppText variant="rowValue" tone="textSecondary" align="center" style={styles.openingLine}>You’ll return to Wayborn automatically.</AppText>
    </GateScreen>
  );
}

// Positions from the 390 × 844 frames: under Welcome's scene from 480, under the others' from 334.
const styles = StyleSheet.create({
  title: { marginTop: 8 },
  line: { marginTop: 2 },
  notice: { marginTop: 12 },
  // 01: Apple at 568, Google at 628, email at 688, Create account at 752.
  choices: { marginTop: 20, gap: 10 },
  withEmail: { minHeight: layout.signInHeight, borderRadius: radius.signIn },
  after: { marginTop: 8 },
  // 07, 08: Apple at 340, Google at 400, the fields from 464, Forgot at 638, the button at 692.
  first: { marginTop: 6 },
  fields: { marginTop: 10, gap: 6 },
  afterFields: { marginTop: 4 },
  submit: { marginTop: 10 },
  // 09 to 12: the words at 356; the boxes at 420 (410 with a password under them); the button at 646.
  letter: { marginTop: 22 },
  address: { lineHeight: 20 },
  verifyCode: { marginTop: 24 },
  resetCode: { marginTop: 14 },
  code: { height: 58 },
  codeBoxes: { flexDirection: "row", gap: 10 },
  codeBox: { flex: 1, height: 58, borderRadius: 14, backgroundColor: placeThemes.gate.surface, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: placeThemes.gate.surface },
  codeBoxFailed: { borderColor: color.danger },
  codeBoxActive: { borderColor: color.accent },
  codeInput: {
    ...StyleSheet.absoluteFill,
    opacity: 0.011,
    color: "transparent",
    ...({ outlineStyle: "none" } as object),
  },
  afterCode: { minHeight: 168, paddingTop: 14, paddingBottom: 10 },
  codeNotice: { marginTop: 2, marginBottom: 14 },
  resend: { minHeight: 44, alignItems: "center", justifyContent: "center" },
  forgotEmail: { marginTop: 24, minHeight: 246, paddingBottom: 14 },
  newPassword: { marginTop: 16 },
  resetResend: { marginTop: 6, minHeight: 44, alignItems: "center", justifyContent: "center" },
  reset: { marginTop: 28 },
  opening: { marginTop: 64, height: 40 },
  openingTitle: { marginTop: 17 },
  openingLine: { marginTop: 8 },
});
