// Sign out (SET-08, design/journeys K06 and K07), a full screen over Account. Signing out never deletes or
// submits local work: adventures not synced yet stay on this device for this account and sync when
// it signs in again (ISOLATION-03). Not offered while an adventure is under way (ISOLATION-04).
import React, { useState } from "react";
import { Image, Pressable, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { useRouter } from "expo-router";
import { signOutOnRequest } from "../auth/auth";
import { revokePushOnSignOut } from "../social/pushRoute";
import { largeSprite } from "../avatar/sprites";
import { outingLabel } from "../activityMode";
import { PushedScreen } from "../navigation/TabScreen";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import { useEconomy } from "../economy/EconomyProvider";
import { useAccountId } from "../AccountContext";
import { syncStorage } from "../storage/syncStorage";
import { sharedWalkDatabase } from "../adventure/useAccountWalks";
import { useSync } from "../SyncProvider";
import { useOnline } from "../useOnline";
import { useWalkSession } from "../WalkSession";
import { useAccountIdentity } from "../settings/useAccountIdentity";
import { AppText, Button, Icon, LandscapeHero, color, type IconName } from "../ui";
import { signOutModel, type SignOutModel } from "./signOutModel";

export function SignOutSheet() {
  const router = useRouter();
  const { walks, session } = useWalkSession();
  const sync = useSync();
  const online = useOnline();
  const identity = useAccountIdentity();
  const [busy, setBusy] = useState<"syncing" | "signingOut" | null>(null);
  const [error, setError] = useState("");
  const [afterSync, setAfterSync] = useState<string | null>(null);
  const accountId = useAccountId();
  const { look } = useEconomy();

  const input = {
    status: walks.status,
    entries: walks.entries,
    drafts: walks.drafts,
    phase: session.phase,
    sessionAdventures: session.completed.length,
    syncAvailable: sync.snapshot.availability !== "unavailable",
    online,
  };
  const model = signOutModel(input);
  const close = () => (router.canGoBack() ? router.back() : router.navigate("/profile"));

  async function signOut() {
    setBusy("signingOut");
    setError("");
    try {
      // Account entry replaces the signed-in app; nothing stored on this device is removed.
      await revokePushOnSignOut();
      await signOutOnRequest();
    } catch {
      setBusy(null);
      setError("Sign-out failed. Check your connection and try again.");
    }
  }

  async function syncThenSignOut() {
    setBusy("syncing");
    setError("");
    setAfterSync(null);
    await sync.run("manual");
    try {
      // Read what is left straight from storage: sign out only when nothing waits any more.
      const db = await sharedWalkDatabase();
      const [entries, drafts] = await Promise.all([
        db ? syncStorage(db, accountId).entries() : Promise.resolve(walks.entries),
        walks.store ? walks.store.drafts() : Promise.resolve(walks.drafts),
      ]);
      void walks.refresh();
      const left = signOutModel({ ...input, entries, drafts });
      if (left.kind === "clear") return void (await signOut());
    } catch {
      // Unreadable now: keep the sheet and let the player choose.
    }
    setBusy(null);
    setAfterSync("Not everything could sync yet. You can sign out anyway; it stays on this device for this account.");
  }

  return (
    <SignOutSheetView
      model={model}
      email={identity?.email ?? null}
      sprite={largeSprite(look)}
      outing={outingLabel(session.mode ?? "walk")}
      busy={busy}
      error={error}
      afterSync={afterSync}
      onCancel={close}
      onGoToMap={() => {
        close();
        router.navigate("/");
      }}
      onSync={() => void syncThenSignOut()}
      onSignOut={() => void signOut()}
    />
  );
}

export type SignOutSheetViewProps = {
  model: SignOutModel;
  email: string | null;
  busy: "syncing" | "signingOut" | null;
  error: string;
  afterSync: string | null;
  onCancel: () => void;
  onGoToMap: () => void;
  onSync: () => void;
  onSignOut: () => void;
  /** Showcase: draw the content inline instead of filling the route. */
  inline?: boolean;
  /** The equipped look, standing in the scene while an adventure is under way (K07). */
  sprite?: ImageSourcePropType;
  /** The adventure in copy: "walk", "run", "ride". */
  outing?: string;
};

const count = (n: number) => (n === 1 ? "One" : String(n));

/** The "Finish your walk first" screen (design/journeys K07), shared by Sign out and Delete account. */
export function AdventureFirst({ sprite, outing = "walk", onGoToMap, onCancel }: {
  sprite?: ImageSourcePropType;
  outing?: string;
  onGoToMap: () => void;
  onCancel: () => void;
}) {
  return (
    <>
      <LandscapeHero source={BACKDROP_STILLS.beacon} height={267} fadeTop={101.5} fadeBottom={133.5}>
        {sprite ? <Image source={sprite} resizeMode="stretch" style={[styles.sprite, pixelated]} accessibilityIgnoresInvertColors /> : null}
      </LandscapeHero>
      <AppText variant="leaveTitle" align="center" accessibilityRole="header" style={styles.adventureTitle}>{`Finish your ${outing} first`}</AppText>
      <View style={styles.adventureBody}>
        <AppText variant="explanation" tone="textSecondary" align="center" style={styles.lines} testID="sign-out-notice">
          Return to the map to finish or discard your adventure before leaving your account.
        </AppText>
      </View>
      <View style={styles.adventureActions}>
        <Button label="Go to the Map" icon="map" onPress={onGoToMap} />
        <Cancel onPress={onCancel} gap={19} />
      </View>
    </>
  );
}

function Cancel({ onPress, disabled, gap }: { onPress: () => void; disabled?: boolean; gap: number }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled} hitSlop={8} style={({ pressed }) => [styles.cancel, { marginTop: gap }, pressed && styles.pressed]}>
      <AppText variant="textAction" align="center">Cancel</AppText>
    </Pressable>
  );
}

/** Sign out (design/journeys K06, K07) for every `signOutModel` state; the showcase renders it with illustrative values. */
export function SignOutSheetView({
  model,
  email,
  busy,
  error,
  afterSync,
  onCancel: close,
  onGoToMap,
  onSync,
  onSignOut,
  inline = false,
  sprite,
  outing = "walk",
}: SignOutSheetViewProps) {
  let content: React.ReactNode;
  if (model.kind === "adventure") content = <AdventureFirst sprite={sprite} outing={outing} onGoToMap={onGoToMap} onCancel={close} />;
  else {
    let icon: IconName = "signOut";
    let title = model.title;
    const lines: string[] = [];
    let actions: React.ReactNode;
    const anyway = (label: string, primary = false) => (
      <Button variant={primary ? "destructive" : "secondary"} label={label} loading={busy === "signingOut"} disabled={busy === "syncing"} onPress={onSignOut} testID="confirm-sign-out" />
    );
    switch (model.kind) {
      case "clear":
        lines.push(model.body);
        if (email) lines.push(email);
        actions = anyway("Sign out", true);
        break;
      case "unsynced": {
        const sync = model.notices.find((n) => n.kind === "sync");
        const recovery = model.notices.find((n) => n.kind === "recovery");
        if (sync) {
          icon = "cloudUpload";
          title = model.waiting === 1 ? "One adventure hasn’t synced" : `${count(model.waiting)} adventures haven’t synced`;
          lines.push(model.waiting === 1
            ? "Your adventure stays on this device for this account. Sign in again to sync it later."
            : "Your adventures stay on this device for this account. Sign in again to sync them later.");
        } else if (recovery) {
          icon = "alert";
          title = recovery.title;
        }
        if (recovery) lines.push(recovery.body);
        if (afterSync) lines.push(afterSync);
        if (model.syncBlocked) lines.push(model.syncBlocked);
        actions = (
          <>
            {model.offerSync ? (
              <Button label="Sync now, then sign out" icon="cloudUpload" loading={busy === "syncing"} disabled={!!model.syncBlocked || busy === "signingOut"} onPress={onSync} testID="sync-then-sign-out" />
            ) : null}
            {model.interrupted > 0 && !model.offerSync ? (
              <Button variant="secondary" label="Recover on the Map" icon="map" onPress={onGoToMap} testID="recover-on-map" />
            ) : null}
            {anyway(model.offerSync || model.interrupted > 0 ? "Sign out anyway" : "Sign out")}
          </>
        );
        break;
      }
      case "notStored":
      case "unknown":
        icon = "alert";
        title = model.notice.title;
        lines.push(model.notice.body);
        actions = anyway("Sign out anyway");
        break;
    }
    content = (
      <>
        <View style={styles.icon}>
          <Icon name={icon} size={58} color={color.accent} />
        </View>
        <AppText variant="honorName" align="center" accessibilityRole="header" style={styles.title}>{title}</AppText>
        <View style={styles.body}>
          {lines.map((line) => (
            <AppText key={line} variant="explanation" tone="textSecondary" align="center" numberOfLines={line === email ? 1 : undefined} style={styles.lines}>{line}</AppText>
          ))}
        </View>
        {!!error && (
          <AppText accessibilityRole="alert" tone="textDanger" align="center">
            {error}
          </AppText>
        )}
        <View style={styles.actions}>
          <View style={styles.buttons}>{actions}</View>
          <Cancel onPress={close} disabled={busy === "signingOut"} gap={38} />
        </View>
      </>
    );
  }
  if (inline) return <View style={styles.inline}>{content}</View>;
  return (
    <PushedScreen title={model.kind === "adventure" ? "Adventure in progress" : "Sign out?"} testID="sign-out-sheet" onBack={close}>
      {content}
    </PushedScreen>
  );
}

const pixelated = { imageRendering: "pixelated" } as object;

// design/journeys K06 and K07 (screen y; the body starts at 111, 10 apart; the home indicator's 34 pt below).
const styles = StyleSheet.create({
  inline: { gap: 10, paddingHorizontal: 20, paddingBottom: 24, minHeight: 700 },
  icon: { alignItems: "center", marginTop: 52 },
  title: { marginTop: 50, marginHorizontal: -4 },
  body: { marginTop: 27, minHeight: 98, justifyContent: "center", gap: 8 },
  lines: { lineHeight: 18 },
  actions: { marginTop: "auto", paddingTop: 24, marginBottom: 12 },
  adventureActions: { marginTop: "auto", paddingTop: 24, marginBottom: -8 },
  buttons: { gap: 18 },
  cancel: { minHeight: 44, justifyContent: "center" },
  pressed: { opacity: 0.82 },
  sprite: { position: "absolute", top: 109, alignSelf: "center", width: 88.3, height: 109 },
  adventureTitle: { marginTop: 25, marginHorizontal: -4 },
  adventureBody: { marginTop: 25, minHeight: 94, justifyContent: "center" },
});
