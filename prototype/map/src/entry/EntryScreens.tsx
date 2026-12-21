// Account entry (design/journeys page 04): A01 Welcome, A02 Sign in, A03 Create account,
// A04 Verify email, A05 Forgot password?, A06 New password, A07 Opening Wayborn.
// Each screen is an Expo Router route in src/app/(auth), on a native stack, so pushes
// animate natively and iOS swipe-back works. These screens use the Supabase client
// and sign-in helpers from src/auth/auth.ts. Once a session starts, the root
// layout selects onboarding or the app.
import * as Apple from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import { appleLogin } from "../auth/appleLogin";
import { layout, radius } from "../ui/tokens";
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
import { ActivityIndicator, Platform, StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { describeAuthError, describeGoogleFailure } from "../auth/authErrors";
import { accounts, resetPassword, signInWithGoogle } from "../auth/auth";
import {
  AppText,
  Button,
  GoogleButton,
  InfoNotice,
  LandscapeHero,
  OrDivider,
  TextField,
  color,
  haptics,
  type IconName,
} from "../ui";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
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
import { WelcomeHero } from "./EntryArt";
import { EntryScaffold, FitScrollView, FooterAction, FormNotice, InlineLink, entryStyles } from "./EntryScaffold";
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
  if (loading) return <ActivityIndicator accessibilityLabel="Signing in with Apple" style={{ height: layout.buttonHeight }} />;
  return (
    <View pointerEvents={disabled ? "none" : "auto"} accessibilityElementsHidden={disabled} style={{ opacity: disabled ? 0.5 : 1 }}>
      <Apple.AppleAuthenticationButton
        buttonType={Apple.AppleAuthenticationButtonType.CONTINUE}
        buttonStyle={Apple.AppleAuthenticationButtonStyle.WHITE}
        cornerRadius={radius.button}
        style={{ height: layout.buttonHeight, width: "100%" }}
        onPress={onPress}
      />
    </View>
  );
}

/** design/journeys A01 Welcome. */
function Welcome({
  busy,
  available,
  notice,
  onApple,
  onGoogle,
  onEmail,
  onCreate,
}: Common & { onApple: () => void; onGoogle: () => void; onEmail: () => void; onCreate: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.page} testID="welcome-screen">
      <StatusBar style="light" />
      {/* A01 ends with Create account at 792 of 844: 52 pt to the edge, the home indicator inset included. */}
      <FitScrollView contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 16 }}>
        <WelcomeHero />
        <View style={entryStyles.body}>
          <AppText variant="resultTitle" align="center" style={styles.welcomeTitle}>Explore your world</AppText>
          <AppText variant="explanation" tone="textSecondary" align="center" style={styles.welcomeLine}>
            Walk, run or cycle to lift the fog.
          </AppText>
          {!accounts && <FormNotice tone="info" text="Accounts are unavailable in this build." />}
          <FormNotice text={notice.text} tone={notice.tone} />
          <View style={styles.welcomeActions}>
            <AppleButton disabled={!available || !!busy} loading={busy === "apple"} onPress={onApple} />
            <GoogleButton
              label="Continue with Google"
              onPress={onGoogle}
              disabled={!available || (!!busy && busy !== "google")}
              loading={busy === "google"}
            />
            <Button variant="secondary" icon="mail" label="Sign in with email" onPress={onEmail} disabled={!!busy || !accounts} />
          </View>
          <FooterAction label="Create account" tone="textAccent" onPress={onCreate} disabled={!!busy || !accounts} style={styles.welcomeCreate} />
        </View>
      </FitScrollView>
    </View>
  );
}

/** The sunward band under the title (design/journeys A02, A03). */
function SignInBand() {
  return <LandscapeHero source={BACKDROP_STILLS.sunward} height={136} fadeTop={51.7} fadeBottom={68} style={styles.band} />;
}

/** The beacon landscape and its gold mark (design/journeys A04 to A07). */
function BeaconBand({ icon, spinner }: { icon?: IconName; spinner?: boolean }) {
  return (
    <LandscapeHero source={BACKDROP_STILLS.beacon} height={195} fadeTop={74.1} fadeBottom={97.5} icon={icon} mark={72} markTop={121}
      iconSize={32} iconColor={color.accent} markContent={spinner ? <ActivityIndicator size="large" color={color.accent} /> : undefined} style={styles.beacon} />
  );
}

/** design/journeys A02 Sign in and A03 Create account. */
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
  onApple,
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
    <EntryScaffold
      backdrop={{ kind: "plain" }}
      title={register ? "Create account" : "Sign in"}
      onBack={onBack}
      testID={register ? "register-screen" : "sign-in-screen"}
    >
      <View style={entryStyles.body}>
        <SignInBand />
        <View style={styles.google}>
          <AppleButton disabled={!available || !!busy} loading={busy === "apple"} onPress={onApple} />
          <GoogleButton
            label="Continue with Google"
            onPress={onGoogle}
            disabled={!available || (!!busy && busy !== "google")}
            loading={busy === "google"}
          />
        </View>
        <View style={styles.or}>
          <OrDivider />
        </View>
        <View style={styles.email}>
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
        </View>
        <View style={styles.password}>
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
        {!register && (
          <View style={styles.forgot}>
            <InlineLink label="Forgot password?" variant="rowDetail" align="flex-end" onPress={onForgot} disabled={!!busy} />
          </View>
        )}
        <FormNotice text={notice.text} tone={notice.tone} />
        <Button
          label={register ? "Create account" : "Sign in"}
          onPress={onSubmit}
          disabled={!canSubmit || !available || (!!busy && busy !== "submit")}
          loading={busy === "submit"}
          style={register ? styles.submitAfterHelper : styles.submit}
        />
        <FooterAction label={register ? "Already registered? Sign in" : "Create account"} onPress={onSwitch} disabled={!!busy}
          style={styles.after} />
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

/** "Resend in 0:30", then "Resend code" (design/journeys A04, A06). */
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
 * Six digit boxes (design/journeys A04, A06) over one native code field, so paste, the
 * one-time-code suggestion and screen readers work on a single input.
 */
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
  const digits = normaliseCode(code).slice(0, 6);
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.code}>
      <View style={styles.codeBoxes} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {Array.from({ length: 6 }, (_, i) => (
          <View key={i} style={[styles.codeBox, focused && i === Math.min(digits.length, 5) && styles.codeBoxActive]}>
            <AppText variant="codeDigit" align="center">{digits[i] ?? ""}</AppText>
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

/** design/journeys A04 Verify email. */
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
  const ready = normaliseCode(code).length === 6;
  // design/journeys E08: after a failed attempt the art gives way to a heading and the reason in a notice.
  const failed = notice.tone === "error" && !!notice.text;
  const sentTo = (
    <AppText variant="explanation" tone="textSecondary" style={styles.lines}>
      {"Enter the six-digit code sent to\n"}
      <AppText variant="explanation" tone="textSecondary" style={styles.lines}>
        {email}
      </AppText>
      .
    </AppText>
  );
  const field = <CodeField code={code} onCode={onCode} busy={busy} onSubmit={() => ready && onSubmit()} />;
  const resend = <ResendLink codeSent={codeSent} busy={busy} onResend={onResend} />;
  const submit = (style: StyleProp<ViewStyle>) => (
    <Button
      label="Verify email"
      onPress={onSubmit}
      disabled={!ready || !available || (!!busy && busy !== "submit")}
      loading={busy === "submit"}
      style={style}
    />
  );
  return (
    <EntryScaffold backdrop={{ kind: "plain" }} title="Verify email" onBack={onBack} testID="verify-screen">
      {failed ? (
        <View style={entryStyles.body}>
          <AppText variant="blockHeading" accessibilityRole="header" style={styles.checkTitle}>
            Check your email
          </AppText>
          <View style={[styles.sentTo, styles.failedSentTo]}>{sentTo}</View>
          <View style={styles.failedCode}>{field}</View>
          <View style={styles.failedNotice}>
            <InfoNotice alert icon="alert" iconColor={color.danger} text={notice.text} minHeight={78} />
          </View>
          <View style={[styles.resend, styles.failedResend]}>{resend}</View>
          {submit(styles.failedVerify)}
          <FooterAction label="Use a different email" onPress={onDifferentEmail} disabled={!!busy} style={styles.failedFooter} />
        </View>
      ) : (
        <View style={entryStyles.body}>
          <BeaconBand icon="mailCheck" />
          <View style={styles.sentTo}>{sentTo}</View>
          <View style={styles.codeAfterText}>{field}</View>
          <View style={styles.noticeSlot}>
            <FormNotice text={notice.text} tone={notice.tone} />
          </View>
          <View style={styles.resend}>{resend}</View>
          {submit(styles.afterResend)}
          <FooterAction label="Use a different email" onPress={onDifferentEmail} disabled={!!busy} style={styles.afterCode} />
        </View>
      )}
    </EntryScaffold>
  );
}

/** design/journeys A05 Forgot password? */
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
    <EntryScaffold backdrop={{ kind: "plain" }} title="Forgot password?" onBack={onBack} testID="forgot-screen">
      <View style={entryStyles.body}>
        <BeaconBand icon="key" />
        <View style={styles.forgotText}>
          <AppText variant="explanation" tone="textSecondary" style={styles.lines}>
            We’ll send a six-digit reset code to your email.
          </AppText>
        </View>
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
        </View>
        <View style={styles.forgotNotice}>
          <FormNotice text={notice.text} tone={notice.tone} />
        </View>
        <Button
          label="Send reset code"
          onPress={onSubmit}
          disabled={!looksLikeEmail(email) || !available || !!busy}
          loading={busy === "submit"}
          style={styles.forgotSend}
        />
        <FooterAction label="Back to sign in" onPress={onSignIn} disabled={!!busy} style={styles.forgotBack} />
      </View>
    </EntryScaffold>
  );
}

/** design/journeys A06 New password (code plus new password). */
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
    <EntryScaffold backdrop={{ kind: "plain" }} title="New password" onBack={onBack} testID="reset-screen">
      <View style={entryStyles.body}>
        <BeaconBand icon="mailCheck" />
        <View style={styles.sentTo}>
          <AppText variant="explanation" tone="textSecondary" style={styles.lines}>
            {"Enter the six-digit code sent to\n"}
            <AppText variant="explanation" tone="textSecondary" style={styles.lines}>
              {email}
            </AppText>
            .
          </AppText>
        </View>
        <View style={styles.codeAfterText}>
          <CodeField code={code} onCode={onCode} busy={busy} onSubmit={() => passwordRef.current?.focus()} />
        </View>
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
        <FormNotice text={notice.text} tone={notice.tone} />
        <View style={styles.resetResend}>
          <ResendLink codeSent={codeSent} busy={busy} onResend={onResend} />
        </View>
        <Button
          label="Reset password"
          onPress={onSubmit}
          disabled={!ready || !available || (!!busy && busy !== "submit")}
          loading={busy === "submit"}
          style={styles.afterResend}
        />
        <FooterAction label="Back to sign in" onPress={onSignIn} disabled={!!busy} style={styles.afterCode} />
      </View>
    </EntryScaffold>
  );
}

/**
 * design/journeys A07: shown while a Google sign-in finishes. Back cancels the browser
 * session where the platform can.
 */
export function OpeningWayborn({ onBack }: { onBack?: () => void }) {
  return (
    <EntryScaffold backdrop={{ kind: "plain" }} title="Opening Wayborn" onBack={onBack} testID="opening-screen">
      <View style={entryStyles.body}>
        <BeaconBand spinner />
        <View style={styles.openingTitle}>
          <AppText variant="authTitle" align="center" accessibilityLiveRegion="polite">Signing you in…</AppText>
        </View>
        <View style={styles.openingBody}>
          <AppText variant="explanation" tone="textSecondary" align="center" style={styles.lines}>
            You’ll return to Wayborn automatically.
          </AppText>
        </View>
      </View>
    </EntryScaffold>
  );
}

// Positions from the 390 × 844 frames of design/journeys page 04 (the header row ends at 99).
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.background },
  lines: { lineHeight: 18 },
  // A01: title at 503, line at 553, Google at 613, email at 678, Create account at 748.
  welcomeTitle: { lineHeight: 45 },
  welcomeLine: { lineHeight: 32, marginTop: -11 },
  welcomeActions: { marginTop: 12, gap: 11 },
  welcomeCreate: { marginTop: 0 },
  // A02, A03: band at 111, Google at 268, "or" at 351, Email at 404, Password at 510,
  // Forgot or helper at 605, the button at 666 and the footer action at 745.
  band: { marginTop: 12 },
  google: { marginTop: 5, gap: 11 },
  or: { marginTop: 13 },
  email: { marginTop: 9 },
  password: { marginTop: 6 },
  forgot: { marginTop: -5, height: 28, justifyContent: "center" },
  submit: { marginTop: 17 },
  submitAfterHelper: { marginTop: 17 },
  after: { marginTop: 9 },
  // A04 to A07: landscape at 115, the explanation at 330, the code boxes at 423.
  beacon: { marginTop: 16 },
  sentTo: { minHeight: 66, marginTop: 4, paddingHorizontal: 2, justifyContent: "center" },
  codeAfterText: { marginTop: 11 },
  code: { height: 59 },
  codeBoxes: { flexDirection: "row", gap: 10 },
  codeBox: { flex: 1, height: 59, borderRadius: 14, backgroundColor: color.surfaceRaised, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: "transparent" },
  codeBoxActive: { borderColor: color.accent },
  codeInput: {
    ...StyleSheet.absoluteFill,
    opacity: 0.011,
    color: "transparent",
    ...({ outlineStyle: "none" } as object),
  },
  // A04: Resend at 604, the button at 671, "Use a different email" at 745.
  noticeSlot: { minHeight: 90, justifyContent: "center" },
  resend: { marginTop: 0, minHeight: 44, alignItems: "center", justifyContent: "center" },
  afterResend: { marginTop: 7 },
  afterCode: { marginTop: 4 },
  // design/journeys E08 (the column's 16 pt gap is part of each margin).
  checkTitle: { marginTop: 47, lineHeight: 29 },
  failedSentTo: { marginTop: 11 },
  failedCode: { marginTop: 34 },
  failedNotice: { marginTop: 28 },
  failedResend: { marginTop: 41 },
  failedVerify: { marginTop: 45 },
  failedFooter: { marginTop: 8 },
  // A05: explanation at 336, Email at 430, Send at 609, Back to sign in at 687.
  forgotText: { minHeight: 63, marginTop: 10, paddingHorizontal: 2, justifyContent: "center" },
  forgotEmail: { marginTop: 15 },
  forgotNotice: { minHeight: 63, justifyContent: "center" },
  forgotSend: { marginTop: 0 },
  forgotBack: { marginTop: 8 },
  // A06: New password at 506, Resend at 604.
  newPassword: { marginTop: 8 },
  resetResend: { marginTop: -2, minHeight: 44, alignItems: "center", justifyContent: "center" },
  // A07: "Signing you in…" at 398, the line at 465.
  openingTitle: { minHeight: 42, marginTop: 72, justifyContent: "center" },
  openingBody: { minHeight: 52, marginTop: 9, paddingHorizontal: 2, justifyContent: "center" },
});
