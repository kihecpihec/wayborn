// Sign out (SET-08), a native form sheet over Profile and Settings. Signing out never deletes or
// submits local work: adventures not synced yet stay on this device for this account and sync when
// it signs in again (ISOLATION-03). Not offered while an adventure is under way (ISOLATION-04).
import React, { useState } from "react";
import { Platform, Pressable, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { signOutOnRequest } from "../auth/auth";
import { revokePushOnSignOut } from "../social/pushRoute";
import { faceSprite } from "../avatar/sprites";
import { useEconomy } from "../economy/EconomyProvider";
import { useAccountId } from "../AccountContext";
import { syncStorage } from "../storage/syncStorage";
import { sharedWalkDatabase } from "../adventure/useAccountWalks";
import { useSync } from "../SyncProvider";
import { useOnline } from "../useOnline";
import { useWalkSession } from "../WalkSession";
import { useAccountIdentity } from "../settings/useAccountIdentity";
import { AppText, AvatarPortrait, Button, SheetNotice, color, layout, radius } from "../ui";
import { signOutModel, type SignOutModel } from "./signOutModel";

export function SignOutSheet() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
      portrait={faceSprite(look)}
      busy={busy}
      error={error}
      afterSync={afterSync}
      bottomInset={insets.bottom}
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
  bottomInset: number;
  onCancel: () => void;
  onGoToMap: () => void;
  onSync: () => void;
  onSignOut: () => void;
  /** Showcase: draw the sheet inline instead of filling a form sheet route. */
  inline?: boolean;
  /** The equipped look. */
  portrait?: ImageSourcePropType;
};

/** SET-08 sheet content for every `signOutModel` state; the showcase renders it with illustrative values. */
export function SignOutSheetView({
  model,
  email,
  busy,
  error,
  afterSync,
  bottomInset,
  onCancel: close,
  onGoToMap,
  onSync,
  onSignOut,
  inline = false,
  portrait,
}: SignOutSheetViewProps) {
  let body: React.ReactNode;
  switch (model.kind) {
    case "adventure":
      body = (
        <>
          <SheetNotice icon="recording" title="An adventure is under way" body={model.body} testID="sign-out-notice" />
          <Button
            label="Go to the Map"
            icon="map"
            onPress={onGoToMap}
          />
        </>
      );
      break;
    case "clear":
      body = (
        <>
          <AppText variant="body" tone="textSecondary" align="center">
            {model.body}
          </AppText>
          <Button variant="destructive" label="Sign out" loading={busy === "signingOut"} onPress={onSignOut} testID="confirm-sign-out" />
        </>
      );
      break;
    case "unsynced":
      body = (
        <>
          {model.notices.map((notice) => (
            <SheetNotice
              key={notice.kind}
              icon={notice.kind === "sync" ? "cloudUpload" : "alert"}
              title={notice.title}
              body={notice.body}
              testID={`sign-out-${notice.kind}`}
            />
          ))}
          {afterSync && (
            <AppText variant="body" tone="textSecondary">
              {afterSync}
            </AppText>
          )}
          {model.offerSync && (
            <Button
              label="Sync now, then sign out"
              icon="uploading"
              loading={busy === "syncing"}
              disabled={!!model.syncBlocked || busy === "signingOut"}
              onPress={onSync}
              testID="sync-then-sign-out"
            />
          )}
          {model.interrupted > 0 && !model.offerSync && (
            <Button variant="secondary" label="Recover on the Map" icon="map" onPress={onGoToMap} testID="recover-on-map" />
          )}
          {model.syncBlocked && (
            <AppText variant="caption" tone="textSecondary" align="center">
              {model.syncBlocked}
            </AppText>
          )}
          <Button
            variant="destructive"
            label={model.offerSync || model.interrupted > 0 ? "Sign out anyway" : "Sign out"}
            loading={busy === "signingOut"}
            disabled={busy === "syncing"}
            onPress={onSignOut}
            testID="confirm-sign-out"
          />
        </>
      );
      break;
    case "notStored":
    case "unknown":
      body = (
        <>
          <SheetNotice icon="alert" title={model.notice.title} body={model.notice.body} testID="sign-out-notice" />
          <Button variant="destructive" label="Sign out anyway" loading={busy === "signingOut"} onPress={onSignOut} testID="confirm-sign-out" />
        </>
      );
      break;
  }

  const content = (
    <View style={styles.content} testID="sign-out-sheet">
      <View style={styles.head}>
        <AvatarPortrait size={60} source={portrait} />
        <AppText variant="sheetTitle" accessibilityRole="header" align="center" numberOfLines={2} adjustsFontSizeToFit>
          {model.title}
        </AppText>
        {email && model.kind !== "adventure" && (
          <AppText variant="subtitle" tone="textSecondary" align="center" numberOfLines={1}>
            {email}
          </AppText>
        )}
      </View>
      {body}
      {!!error && (
        <AppText accessibilityRole="alert" tone="textDanger" align="center">
          {error}
        </AppText>
      )}
      <Pressable accessibilityRole="button" onPress={close} disabled={busy === "signingOut"} hitSlop={8} style={styles.cancel}>
        <AppText variant="secondaryButton" tone="textSecondary" align="center">
          Cancel
        </AppText>
      </Pressable>
    </View>
  );

  if (inline)
    return (
      <View style={styles.webSheet}>
        <View style={styles.grabber} />
        {content}
      </View>
    );
  // A fitToContents form sheet sizes itself from this view (no flex or scroll container).
  if (Platform.OS !== "web")
    return <View style={[styles.native, { paddingBottom: Math.max(bottomInset, 16) }]}>{content}</View>;
  // The browser has no native form sheet: draw the sheet surface at the bottom.
  return (
    <View style={styles.webScrim}>
      <View style={styles.webSheet}>
        <View style={styles.grabber} />
        {content}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  native: { backgroundColor: color.surfaceSheet },
  content: { paddingHorizontal: layout.screenMargin, paddingTop: 22, gap: 14 },
  head: { alignItems: "center", gap: 8, marginBottom: 4 },
  cancel: { minHeight: layout.minTouchTarget, justifyContent: "center" },
  webScrim: { flex: 1, justifyContent: "flex-end", backgroundColor: "#0a122466" },
  webSheet: {
    backgroundColor: color.surfaceSheet,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: color.strokeSheet,
    paddingBottom: 24,
  },
  grabber: { alignSelf: "center", marginTop: 9, width: 36, height: 5, borderRadius: 3, backgroundColor: color.grabber },
});
