// Delete account (SET-09), a native form sheet over Account. Deletion is permanent: the server erases the account
// (account_erase, D29), then this device removes what it stored for that account and signs out. Not offered
// while an adventure is under way. The typed confirmation and the missing re-authentication step are
// proposals in the design, kept as designed.
import { useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import * as SecureStore from "expo-secure-store";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { accountRpc } from "../accountRpc";
import { useAccountId } from "../AccountContext";
import { signOutOnRequest } from "../auth";
import { clearLocalAccountData, confirmationMatches, confirmationWord, readErasureStatus } from "../settings/accountErasure";
import { useTerritoryProfile } from "../territory/TerritoryProfileProvider";
import { useOnline } from "../useOnline";
import { sharedWalkDatabase } from "../useAccountWalks";
import { useWalkSession } from "../WalkSession";
import { AppText, Button, Icon, SheetNotice, TextField, color, layout, radius } from "../ui";
import { signOutModel } from "./signOutModel";

const CONFIRM = "delete my account";
const REMOVED = ["Routes, adventures and discoveries", "Coins, cosmetics and level", "Friends and guild membership"];

async function deleteKey(key: string) {
  if (Platform.OS === "web") globalThis.localStorage?.removeItem(key);
  else await SecureStore.deleteItemAsync(key);
}

export function DeleteAccountSheet() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const accountId = useAccountId();
  const online = useOnline();
  const { walks, session } = useWalkSession();
  const { displayName } = useTerritoryProfile();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const model = signOutModel({
    status: walks.status,
    entries: walks.entries,
    drafts: walks.drafts,
    phase: session.phase,
    sessionAdventures: session.completed.length,
    syncAvailable: false,
    online,
  });
  const word = confirmationWord(displayName);
  const unsynced = model.kind === "unsynced" ? model.waiting + model.interrupted : 0;
  const close = () => (router.canGoBack() ? router.back() : router.navigate("/profile"));

  async function erase() {
    if (!online) return setError("You are offline. Connect to the internet to delete your account.");
    setBusy(true);
    setError("");
    const status = readErasureStatus(await accountRpc(accountId, "account_erase", { p_confirm: CONFIRM }));
    if (status !== "ok") {
      setBusy(false);
      return setError("Your account was not deleted. Check your connection and try again.");
    }
    // The account is gone. Whatever is left on this phone goes too, then the session ends (no expiry message).
    await clearLocalAccountData(accountId, { db: (await sharedWalkDatabase()) ?? null, deleteKey }).catch(() => undefined);
    await signOutOnRequest().catch(() => undefined);
  }

  const content = (
    <View style={styles.content} testID="delete-account-sheet">
      <View style={styles.head}>
        <View style={styles.badge}>
          <Icon name="alert" size={30} color={color.danger} />
        </View>
        <AppText variant="sheetTitle" accessibilityRole="header" align="center">
          {model.kind === "adventure" ? "Finish your adventure first" : "Delete your account?"}
        </AppText>
        <AppText variant="body" tone="textSecondary" align="center">
          {model.kind === "adventure" ? model.body : "This permanently removes your account. It can't be undone."}
        </AppText>
      </View>
      {model.kind === "adventure" ? (
        <Button label="Go to the Map" icon="map" onPress={() => { close(); router.navigate("/"); }} />
      ) : (
        <>
          <View style={styles.list}>
            {REMOVED.map((line) => (
              <AppText key={line} variant="body">{line}</AppText>
            ))}
          </View>
          {unsynced > 0 && (
            <SheetNotice
              icon="cloudUpload"
              title={`${unsynced} ${unsynced === 1 ? "adventure is" : "adventures are"} not synced yet`}
              body="Deleting your account removes them from this device too. They will not be saved."
              testID="delete-unsynced"
            />
          )}
          <AppText variant="caption" tone="textSecondary">
            Territory you hold is released. Erased data can stay in our backups for up to 30 days and is never used for anything else.
          </AppText>
          <TextField
            label={`Type ${word} to confirm`}
            value={typed}
            onChangeText={setTyped}
            valid={confirmationMatches(typed, word)}
            editable={!busy}
            autoCapitalize="none"
            autoCorrect={false}
            testID="delete-confirm-field"
          />
          <Button
            variant="destructive"
            label="Delete account"
            loading={busy}
            disabled={!confirmationMatches(typed, word)}
            onPress={() => void erase()}
            testID="confirm-delete-account"
          />
        </>
      )}
      {!!error && (
        <AppText accessibilityRole="alert" tone="textDanger" align="center">
          {error}
        </AppText>
      )}
      <Pressable accessibilityRole="button" onPress={close} disabled={busy} hitSlop={8} style={styles.cancel}>
        <AppText variant="secondaryButton" tone="textSecondary" align="center">
          Cancel
        </AppText>
      </Pressable>
    </View>
  );

  if (Platform.OS !== "web") return <View style={[styles.native, { paddingBottom: Math.max(insets.bottom, 16) }]}>{content}</View>;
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
  badge: { width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: color.surfaceRaised },
  list: { gap: 10, padding: 16, borderRadius: radius.card, backgroundColor: color.surfaceRaised },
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
