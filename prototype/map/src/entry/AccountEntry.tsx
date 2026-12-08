// Account entry (design page 05): ENT-01 Welcome, ENT-02 Sign in, ENT-03 Registration,
// ENT-16 Verify email, ENT-17 Password recovery, ENT-18 New password.
// The authentication calls are the existing Supabase flows from src/auth.ts; this
// module only presents them. A session from any path unmounts this screen
// (AccountGate), so no screen navigates to the Map itself.
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef, useState, type ComponentRef } from "react";
import { BackHandler, Image, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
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
  FormNotice,
  InlineLink,
  SafeWorkCard,
  SwitchPrompt,
  entryStyles,
  useDesignScale,
} from "./EntryScaffold";
import { entryBack, initialEntryScreen, type EntryScreen } from "./entryFlow";

type Notice = { text: string; tone: "error" | "success" | "info" };
const none: Notice = { text: "", tone: "error" };

export function AccountEntry({
  ready,
  expired,
  notice: initialNotice,
  returning,
}: {
  /** False until Supabase has reported the startup session. */
  ready: boolean;
  expired: boolean;
  /** Result of a Google sign-in that returned to this page (web). */
  notice: string;
  /** The player was signed in earlier in this run (sign-out or expiry). */
  returning: boolean;
}) {
  const [screen, setScreen] = useState<EntryScreen>(() =>
    initialEntryScreen({ expired, notice: initialNotice, signedOutThisRun: returning }),
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState<"" | "google" | "submit" | "resend">("");
  const [codeSent, setCodeSent] = useState<CodeSent | null>(null);
  const [notice, setNotice] = useState<Notice>(
    initialNotice
      ? { text: initialNotice, tone: "error" }
      : expired
        ? { text: "Your session expired. Sign in again. Walks saved on this device are kept.", tone: "error" }
        : none,
  );
  const available = !!accounts && ready;

  function go(next: EntryScreen, keep: Notice = none) {
    setScreen(next);
    setNotice(keep);
    setAttempted(false);
    setPassword("");
    if (next !== "verify" && next !== "reset") setCode("");
  }

  // Android back steps back through entry instead of leaving the app.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      const target = entryBack[screen];
      if (!target || busy) return !!busy;
      go(target);
      return true;
    });
    return () => sub.remove();
  });

  function fail(error: unknown) {
    haptics.failure();
    setNotice({ text: describeAuthError(error), tone: "error" });
  }

  async function google() {
    if (busy || !available) return;
    setBusy("google");
    setNotice(none);
    const outcome = await signInWithGoogle();
    if (outcome.type === "error") {
      haptics.failure();
      setNotice({ text: describeGoogleFailure(outcome.reason), tone: "error" });
    }
    // A signed-in session unmounts this screen; a web redirect leaves the page.
    if (outcome.type !== "redirecting") setBusy("");
  }

  async function run(kind: "submit" | "resend", action: () => Promise<void>) {
    if (busy || !accounts) return;
    setBusy(kind);
    setNotice(none);
    try {
      await action();
    } catch (error) {
      const wait = serverWaitSeconds(error);
      if (wait !== null) setCodeSent({ sentAt: Date.now(), waitSeconds: wait });
      fail(error);
    } finally {
      setBusy("");
    }
  }

  const address = email.trim();
  const sent = () => setCodeSent({ sentAt: Date.now(), waitSeconds: RESEND_COOLDOWN_SECONDS });

  const signIn = () =>
    run("submit", async () => {
      const { data, error } = await accounts!.auth.signInWithPassword({ email: address, password });
      if (error?.code === "email_not_confirmed") {
        // Nothing was sent from here, so resend is offered at once.
        setCodeSent(null);
        go("verify", { text: describeAuthError(error), tone: "info" });
        return;
      }
      if (error) throw error;
      if (!data.session) go("verify");
    });

  const register = () => {
    if (!checkPassword(password, true).ok) {
      // AUTH-09: rejected on the device; no account is created and no email sent.
      setAttempted(true);
      haptics.failure();
      return;
    }
    return run("submit", async () => {
      const { data, error } = await accounts!.auth.signUp({ email: address, password });
      if (error) throw error;
      if (data.session) return;
      sent();
      go("verify");
    });
  };

  const verify = () =>
    run("submit", async () => {
      const { error } = await accounts!.auth.verifyOtp({
        email: address,
        token: normaliseCode(code),
        type: "signup",
      });
      if (error) throw error;
    });

  const resendVerification = () =>
    run("resend", async () => {
      const { error } = await accounts!.auth.resend({ type: "signup", email: address });
      if (error) throw error;
      sent();
      setNotice({ text: "We sent a new code.", tone: "success" });
    });

  const sendReset = (resend: boolean) =>
    run(resend ? "resend" : "submit", async () => {
      const { error } = await accounts!.auth.resetPasswordForEmail(address);
      if (error) throw error;
      sent();
      if (resend) setNotice({ text: "We sent a new code.", tone: "success" });
      else go("reset");
    });

  const reset = () => {
    if (!checkPassword(password, true).ok) {
      setAttempted(true);
      haptics.failure();
      return;
    }
    return run("submit", async () => {
      await resetPassword(address, normaliseCode(code), password);
      setCodeSent(null);
      go("signIn", { text: "Password updated. Sign in with your new password.", tone: "success" });
    });
  };

  const back = () => {
    const target = entryBack[screen];
    if (target) go(target);
  };
  const common = { busy, available, notice };

  switch (screen) {
    case "welcome":
      return (
        <Welcome
          {...common}
          onGoogle={google}
          onEmail={() => go("signIn")}
          onCreate={() => go("register")}
        />
      );
    case "signIn":
    case "register":
      return (
        <Credentials
          {...common}
          mode={screen}
          email={email}
          password={password}
          attempted={attempted}
          onEmail={setEmail}
          onPassword={setPassword}
          onBack={back}
          onGoogle={google}
          onSubmit={() => void (screen === "signIn" ? signIn() : register())}
          onSwitch={() => go(screen === "signIn" ? "register" : "signIn")}
          onForgot={() => go("forgot")}
        />
      );
    case "verify":
      return (
        <Verify
          {...common}
          email={address}
          code={code}
          onCode={setCode}
          codeSent={codeSent}
          onBack={back}
          onSubmit={() => void verify()}
          onResend={() => void resendVerification()}
          onDifferentEmail={() => {
            setCodeSent(null);
            go("register");
          }}
        />
      );
    case "forgot":
      return (
        <Forgot
          {...common}
          email={email}
          onEmail={setEmail}
          onBack={back}
          onSubmit={() => void sendReset(false)}
          onSignIn={() => go("signIn")}
        />
      );
    case "reset":
      return (
        <Reset
          {...common}
          email={address}
          code={code}
          password={password}
          attempted={attempted}
          codeSent={codeSent}
          onCode={setCode}
          onPassword={setPassword}
          onBack={back}
          onSubmit={() => void reset()}
          onResend={() => void sendReset(true)}
          onSignIn={() => go("signIn")}
        />
      );
  }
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
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ flexGrow: 1, paddingBottom: Math.max(insets.bottom, 20) + 42 }}
      >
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
      </ScrollView>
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
  const ready = normaliseCode(code).length === 6;
  return (
    <EntryScaffold backdrop={{ kind: "stage", scene: "mail" }} onBack={onBack} testID="verify-screen">
      <View style={[entryStyles.body, { marginTop: Math.max(0, 448 * k - 102) }]}>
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
        <View style={styles.linkRow}>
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
        <View style={styles.linkRow}>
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
