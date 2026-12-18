// Delete account (SET-09, design/simplicity 39), a full-height sheet over Account. Deletion is permanent: the server erases the account
// (account_erase, D29), then this device removes what it stored for that account and signs out. Not offered
// while an adventure is under way. The typed confirmation and the missing re-authentication step are
// proposals in the design, kept as designed.
import { useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import * as SecureStore from "expo-secure-store";
import { useRouter } from "expo-router";
import { accountRpc } from "../auth/accountRpc";
import { useAccountId } from "../AccountContext";
import { signOutOnRequest } from "../auth/auth";
import { clearLocalAccountData, confirmationMatches, confirmationWord, readErasureStatus } from "../settings/accountErasure";
import { useTerritoryProfile } from "../territory/TerritoryProfileProvider";
import { useOnline } from "../useOnline";
import { sharedWalkDatabase } from "../adventure/useAccountWalks";
import { useWalkSession } from "../WalkSession";
import { AppText, Button, GlassRoundButton, Icon, Rule, TextAction, TextField, color } from "../ui";
import { SheetFrame } from "../economy/SheetFrame";
import { signOutModel } from "./signOutModel";

const CONFIRM = "delete my account";

async function deleteKey(key: string) {
  if (Platform.OS === "web") globalThis.localStorage?.removeItem(key);
  else await SecureStore.deleteItemAsync(key);
}

export function DeleteAccountSheet() {
  const router = useRouter();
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

  return (
    <SheetFrame testID="delete-account-sheet" scroll>
      <View style={styles.head}>
        <AppText variant="pushedTitle" accessibilityRole="header" style={styles.grow}>
          {model.kind === "adventure" ? "Finish your adventure first" : "Delete account?"}
        </AppText>
        <GlassRoundButton icon="close" accessibilityLabel="Close" disabled={busy} onPress={close} />
      </View>
      {model.kind === "adventure" ? (
        <>
          <AppText variant="body" tone="textSecondary">{model.body}</AppText>
          <Button label="Go to the Map" icon="map" onPress={() => { close(); router.navigate("/"); }} />
        </>
      ) : (
        <>
          <AppText variant="statusHeading" tone="textDanger">This cannot be undone.</AppText>
          <AppText variant="paragraph" style={styles.losses}>
            You’ll lose your routes, adventures, discoveries, coins, cosmetics, level, friends and guild membership. Your territory will be released.
          </AppText>
          <Rule style={styles.rule} />
          {unsynced > 0 && (
            <View style={styles.unsynced} testID="delete-unsynced">
              <View style={styles.unsyncedHead}>
                <Icon name="cloudOff" size={21} color={color.accent} />
                <AppText variant="listTitle" tone="textAccent">
                  {`${unsynced} unsynced ${unsynced === 1 ? "adventure" : "adventures"}`}
                </AppText>
              </View>
              <AppText variant="paragraph" tone="textSecondary">
                {`${unsynced === 1 ? "It" : "They"} will be deleted from this device too.`}
              </AppText>
            </View>
          )}
          <AppText variant="rowValue" tone="textSecondary" style={unsynced > 0 ? styles.backups : undefined}>
            Erased data may remain in backups for up to 30 days. It won’t be used for anything else.
          </AppText>
          <View style={styles.confirm}>
            <AppText variant="listTitle">{`Type ${word} to confirm`}</AppText>
            <TextField
              hideLabel
              label={`Type ${word} to confirm`}
              value={typed}
              onChangeText={setTyped}
              valid={confirmationMatches(typed, word)}
              editable={!busy}
              autoCapitalize="none"
              autoCorrect={false}
              testID="delete-confirm-field"
            />
          </View>
          <View style={styles.erase}>
            <Button
              variant="destructive"
              label="Delete account"
              loading={busy}
              disabled={!confirmationMatches(typed, word)}
              onPress={() => void erase()}
              testID="confirm-delete-account"
            />
          </View>
        </>
      )}
      {!!error && (
        <AppText accessibilityRole="alert" tone="textDanger" align="center">
          {error}
        </AppText>
      )}
      <View style={styles.cancel}>
        <TextAction large label="Cancel" tone="textPrimary" disabled={busy} onPress={close} />
      </View>
    </SheetFrame>
  );
}

const styles = StyleSheet.create({
  // Spacing from the approved frame 39; the sheet adds 12 between blocks.
  head: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 30 },
  grow: { flex: 1 },
  losses: { marginTop: 20 },
  rule: { marginTop: 32, marginBottom: 23 },
  unsynced: { gap: 19 },
  unsyncedHead: { flexDirection: "row", alignItems: "center", gap: 16 },
  backups: { marginTop: 30 },
  confirm: { gap: 21, marginTop: 49 },
  erase: { marginTop: 33 },
  cancel: { alignItems: "center", paddingTop: 14, paddingBottom: 7 },
});
