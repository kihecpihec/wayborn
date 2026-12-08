// Account entry (design page 05): ENT-01 Welcome, ENT-02 Sign in, ENT-03 Registration,
// ENT-16 Verify email, ENT-17 Password recovery, ENT-18 New password.
// Each screen is an Expo Router route in src/app/(auth), on a native stack, so pushes
// animate natively and iOS swipe-back works. The authentication calls are the
// existing Supabase flows from src/auth.ts. A session from any path makes the root
// layout's protected groups switch to onboarding or the app, so no screen navigates
// to the Map itself.
import { router, useFocusEffect } from "expo-router";
import React, {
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
import { Image, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { describeAuthError, describeGoogleFailure } from "../authErrors";
import { accounts, resetPassword, signInWithGoogle } from "../auth";
import {
  AppText,
  Button,
  GoogleButton,
  Icon,
  OrDivider,
  TextField,
  color,
  haptics,
  layout,
  type GoogleButtonProps,
} from "../ui";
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
import { ArtLayer, Fade, PlacedAvatar, Sparks, entryArt } from "./EntryArt";
import {
  EntryScaffold,
  EntryTitle,
  FitScrollView,
  FormNotice,
  InlineLink,
  SafeWorkCard,
  SwitchPrompt,
  entryStyles,
  useDesignScale,
  useHeaderBottom,
} from "./EntryScaffold";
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
  const [busy, setBusy] = useState<"" | "google" | "submit" | "resend">("");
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
  return { busy, notice, setNotice, run, google };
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
  return (
    <Welcome
      busy={action.busy}
      available={!!accounts && auth.ready}
      notice={action.notice}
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

/** ENT-01 Welcome. */
function Welcome({
  busy,
  available,
  notice,
  onGoogle,
  onEmail,
  onCreate,
}: Common & { onGoogle: () => void; onEmail: () => void; onCreate: () => void }) {
  const insets = useSafeAreaInsets();
  const k = useDesignScale();
  return (
    <View style={styles.page} testID="welcome-screen">
      <StatusBar style="light" />
      <FitScrollView contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 20 }}>
        <View style={{ height: 470 * k }}>
          <ArtLayer>
            <Image
              source={entryArt.firstTrail}
              resizeMode="stretch"
              style={{ position: "absolute", left: -25 * k, top: 34 * k, width: 440 * k, height: 519 * k }}
            />
            <Fade top={330 * k} height={230 * k} stops={[[`${color.background}00`, 0], [color.background, 0.85]]} />
            <Sparks k={k} points={[[74, 226, 14], [318, 202, 12], [300, 348, 14], [52, 382, 12], [150, 374, 10], [246, 398, 10]]} />
            <PlacedAvatar x={171} y={382} k={k} />
          </ArtLayer>
          <View style={{ marginTop: Math.max(62 * k, insets.top + 4) }} accessible accessibilityRole="header" accessibilityLabel="Wayborn. The world is still full of wonders.">
            <AppText variant="wordmark" tone="textPrimary" align="center" style={{ color: color.textPrimary }} numberOfLines={1} adjustsFontSizeToFit>
              WAYBORN
            </AppText>
            <AppText variant="tagline" tone="textSecondary" align="center" numberOfLines={1} adjustsFontSizeToFit style={{ marginTop: -6 }}>
              The world is still full of wonders
            </AppText>
          </View>
        </View>
        <View style={{ flex: 1 }} />
        <View style={[entryStyles.body, { gap: 0 }]}>
          <AppText variant="heroTitle">Your adventure starts outside.</AppText>
          <AppText variant="entrySubtitle" tone="textSecondary" style={{ marginTop: 6 }}>
            Real streets. Uncharted possibilities.
          </AppText>
          <View style={{ marginTop: 18, gap: 12 }}>
            {!accounts && <FormNotice tone="info" text="Accounts are unavailable in this build." />}
            <FormNotice text={notice.text} tone={notice.tone} />
            <GoogleButton
              label="Continue with Google"
              onPress={onGoogle}
              disabled={!available || (!!busy && busy !== "google")}
              loading={busy === "google"}
            />
            <Button
              variant="secondary"
              icon="mail"
              label="Sign in with email"
              onPress={onEmail}
              disabled={!!busy || !accounts}
            />
          </View>
          <View style={{ marginTop: 8 }}>
            <SwitchPrompt prompt="New to Wayborn?" action="Create account" onPress={onCreate} disabled={!!busy || !accounts} />
          </View>
        </View>
      </FitScrollView>
    </View>
  );
}

const googleLabel: Record<"signIn" | "register", GoogleButtonProps["label"]> = {
  signIn: "Sign in with Google",
  register: "Sign up with Google",
};

/** ENT-02 Sign in and ENT-03 Registration. */
function Credentials({
  mode,
  busy,
  available,
  notice,
  email,
  password,
  attempted,
  onEmail,
  onPassword,
  onBack,
  onGoogle,
  onSubmit,
  onSwitch,
  onForgot,
}: Common & {
  mode: "signIn" | "register";
  email: string;
  password: string;
  attempted: boolean;
  onEmail: (v: string) => void;
  onPassword: (v: string) => void;
  onBack: () => void;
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
    <EntryScaffold
      backdrop={{ kind: "band", art: register ? "village" : "mountains", height: 250 }}
      onBack={onBack}
      testID={register ? "register-screen" : "sign-in-screen"}
    >
      <View style={[entryStyles.body, { marginTop: 44 }]}>
        <EntryTitle
          title={register ? "Begin your story" : "Welcome back"}
          subtitle={
            register
              ? "Create an account to keep your discoveries safe."
              : "Your world is right where you left it."
          }
        />
        <View style={{ marginTop: 36, gap: 26 }}>
          <GoogleButton
            label={googleLabel[mode]}
            onPress={onGoogle}
            disabled={!available || (!!busy && busy !== "google")}
            loading={busy === "google"}
          />
          <OrDivider />
        </View>
        <TextField
          label="Email"
          leadingIcon="mail"
          value={email}
          onChangeText={onEmail}
          valid={looksLikeEmail(email)}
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
          leadingIcon="lock"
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
        {!register && (
          <View style={{ marginTop: -14 }}>
            <InlineLink label="Forgot password?" variant="linkSmall" align="flex-end" onPress={onForgot} disabled={!!busy} />
          </View>
        )}
        <FormNotice text={notice.text} tone={notice.tone} />
        <Button
          label={register ? "Create account" : "Sign in"}
          icon="arrowRight"
          onPress={onSubmit}
          disabled={!canSubmit || !available || (!!busy && busy !== "submit")}
          loading={busy === "submit"}
          style={{ marginTop: register ? 0 : 4 }}
        />
        <SwitchPrompt
          prompt={register ? "Already a traveler?" : "New to Wayborn?"}
          action={register ? "Sign in" : "Create account"}
          onPress={onSwitch}
          disabled={!!busy}
        />
      </View>
    </EntryScaffold>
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
  const label = status.available ? "Resend code" : `Resend code in ${formatCountdown(status.remaining)}`;
  return (
    <InlineLink
      label={busy === "resend" ? "Sending…" : label}
      accessibilityLabel={
        status.available ? "Resend code" : `Resend code, available in ${status.remaining} seconds`
      }
      onPress={onResend}
      disabled={!status.available || !!busy}
      dimWhenDisabled={false}
    />
  );
}

function CodeField({
  code,
  onCode,
  busy,
  onSubmit,
}: {
  code: string;
  onCode: (v: string) => void;
  busy: string;
  onSubmit?: () => void;
}) {
  return (
    <TextField
      label="Code from your email"
      leadingIcon="key"
      value={code}
      onChangeText={(v) => onCode(v.replace(/[^\d\s]/g, ""))}
      editable={!busy}
      keyboardType="number-pad"
      autoComplete="one-time-code"
      textContentType="oneTimeCode"
      maxLength={8}
      letterSpacing={5}
      returnKeyType="done"
      onSubmitEditing={onSubmit}
    />
  );
}

/** ENT-16 Verify email. */
function Verify({
  busy,
  available,
  notice,
  email,
  code,
  onCode,
  codeSent,
  onBack,
  onSubmit,
  onResend,
  onDifferentEmail,
}: Common & {
  email: string;
  code: string;
  onCode: (v: string) => void;
  codeSent: CodeSent | null;
  onBack: () => void;
  onSubmit: () => void;
  onResend: () => void;
  onDifferentEmail: () => void;
}) {
  const k = useDesignScale();
  const headerBottom = useHeaderBottom();
  const ready = normaliseCode(code).length === 6;
  return (
    <EntryScaffold backdrop={{ kind: "stage", scene: "mail" }} onBack={onBack} testID="verify-screen" bottomSpace={0}>
      {/* The title sits at its design position (448 pt) under the stage art. */}
      <View style={[entryStyles.body, { marginTop: Math.max(0, 448 * k - headerBottom) }]}>
        <EntryTitle
          title="Check your inbox"
          align="center"
          subtitle={
            <View>
              <AppText variant="entrySubtitle" tone="textSecondary" align="center">
                Enter the 6-digit code we sent to
              </AppText>
              <AppText variant="rewardValue" align="center" style={styles.email}>
                {email}
              </AppText>
            </View>
          }
        />
        <CodeField code={code} onCode={onCode} busy={busy} onSubmit={() => ready && onSubmit()} />
        <FormNotice text={notice.text} tone={notice.tone} />
        <Button
          label="Verify email"
          icon="check"
          onPress={onSubmit}
          disabled={!ready || !available || (!!busy && busy !== "submit")}
          loading={busy === "submit"}
        />
        {/* Links keep 44 pt targets; the negative margins keep the drawn spacing. */}
        <View style={[styles.linkRow, { marginTop: -10, marginBottom: -4 }]}>
          <ResendLink codeSent={codeSent} busy={busy} onResend={onResend} />
          <AppText variant="link" tone="textAccent" accessible={false}>
            ·
          </AppText>
          <InlineLink label="Use a different email" onPress={onDifferentEmail} disabled={!!busy} />
        </View>
        <View style={styles.hint}>
          <Icon name="info" size={15} color={color.textSecondary} />
          <AppText variant="caption" tone="textSecondary">
            Can&apos;t find it? Check spam. Codes expire in 1 hour.
          </AppText>
        </View>
      </View>
    </EntryScaffold>
  );
}

/** ENT-17 Password recovery, step 1. */
function Forgot({
  busy,
  available,
  notice,
  email,
  onEmail,
  onBack,
  onSubmit,
  onSignIn,
}: Common & {
  email: string;
  onEmail: (v: string) => void;
  onBack: () => void;
  onSubmit: () => void;
  onSignIn: () => void;
}) {
  return (
    <EntryScaffold backdrop={{ kind: "band", art: "forest", height: 340 }} onBack={onBack} testID="forgot-screen">
      <View style={[entryStyles.body, { marginTop: 134 }]}>
        <EntryTitle title="Forgot password?" subtitle="We'll email you a 6-digit reset code." />
        <View style={{ marginTop: 42 }}>
          <TextField
            label="Email"
            leadingIcon="mail"
            value={email}
            onChangeText={onEmail}
            valid={looksLikeEmail(email)}
            editable={!busy}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="username"
            keyboardType="email-address"
            returnKeyType="send"
            onSubmitEditing={() => looksLikeEmail(email) && onSubmit()}
          />
        </View>
        <FormNotice text={notice.text} tone={notice.tone} />
        <Button
          label="Send reset code"
          icon="send"
          onPress={onSubmit}
          disabled={!looksLikeEmail(email) || !available || !!busy}
          loading={busy === "submit"}
          style={{ marginTop: 12 }}
        />
        <InlineLink label="Back to sign in" align="center" onPress={onSignIn} disabled={!!busy} />
        <View style={{ marginTop: 36 }}>
          <SafeWorkCard />
        </View>
      </View>
    </EntryScaffold>
  );
}

/** ENT-18 New password (code plus new password). */
function Reset({
  busy,
  available,
  notice,
  email,
  code,
  password,
  attempted,
  codeSent,
  onCode,
  onPassword,
  onBack,
  onSubmit,
  onResend,
  onSignIn,
}: Common & {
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
    <EntryScaffold backdrop={{ kind: "band", art: "forest", height: 340 }} onBack={onBack} testID="reset-screen">
      <View style={[entryStyles.body, { marginTop: 134 }]}>
        <EntryTitle title="New password" subtitle={`Enter the code we sent to ${email}.`} />
        <View style={{ marginTop: 42, gap: 16 }}>
          <CodeField code={code} onCode={onCode} busy={busy} onSubmit={() => passwordRef.current?.focus()} />
          <TextField
            ref={passwordRef}
            label="New password"
            leadingIcon="lock"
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
            helper={check.helper}
          />
        </View>
        <FormNotice text={notice.text} tone={notice.tone} />
        <Button
          label="Reset password"
          icon="check"
          onPress={onSubmit}
          disabled={!ready || !available || (!!busy && busy !== "submit")}
          loading={busy === "submit"}
        />
        <View style={[styles.linkRow, { marginTop: -10, marginBottom: -4 }]}>
          <ResendLink codeSent={codeSent} busy={busy} onResend={onResend} />
          <AppText variant="link" tone="textAccent" accessible={false}>
            ·
          </AppText>
          <InlineLink label="Back to sign in" onPress={onSignIn} disabled={!!busy} />
        </View>
        <SafeWorkCard />
      </View>
    </EntryScaffold>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.background },
  email: { marginTop: 4 },
  linkRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    columnGap: 10,
  },
  hint: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: layout.screenMargin,
  },
});
