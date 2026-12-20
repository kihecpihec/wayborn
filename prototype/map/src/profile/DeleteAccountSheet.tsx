// Delete account (SET-09, design/journeys 39), a full screen over Account. Deletion is permanent: the server erases the account
// (account_erase, D29), then this device removes what it stored for that account and signs out. Not offered
// while an adventure is under way. The typed confirmation and the missing re-authentication step are
// proposals in the design, kept as designed.
import { useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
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
import { AppText, Button, InfoNotice, TextField, color } from "../ui";
import { PushedScreen } from "../navigation/TabScreen";
import { useEconomy } from "../economy/EconomyProvider";
import { largeSprite } from "../avatar/sprites";
import { outingLabel } from "../activityMode";
import { signOutModel } from "./signOutModel";
import { AdventureFirst } from "./SignOutSheet";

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
  const { look } = useEconomy();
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

  const matches = confirmationMatches(typed, word);
  if (model.kind === "adventure")
    return (
      <PushedScreen title="Adventure in progress" testID="delete-account-sheet" onBack={close}>
        <AdventureFirst sprite={largeSprite(look)} outing={outingLabel(session.mode ?? "walk")} onCancel={close}
          onGoToMap={() => {
            close();
            router.navigate("/");
          }} />
      </PushedScreen>
    );
  return (
    <PushedScreen title="Delete account?" testID="delete-account-sheet" onBack={busy ? () => undefined : close}>
      <AppText variant="setupStep" tone="textDanger" style={styles.kicker}>PERMANENT DELETION</AppText>
      <View style={styles.losses}>
        <AppText variant="explanation" style={styles.lines}>
          You’ll lose your adventures, discoveries, coins, cosmetics, level, friends and guild membership. Your territory will be released.
        </AppText>
      </View>
      {unsynced > 0 && (
        <View style={styles.unsynced}>
          <InfoNotice testID="delete-unsynced" icon="warning" iconColor={color.danger} minHeight={78}
            text={unsynced === 1 ? "One unsynced adventure will also be deleted from this device." : `${unsynced} unsynced adventures will also be deleted from this device.`} />
        </View>
      )}
      <View style={styles.backups}>
        <AppText variant="explanation" tone="textSecondary" style={styles.lines}>
          Erased data may remain in backups for up to 30 days. It won’t be used for anything else.
        </AppText>
      </View>
      <View style={styles.confirm}>
        <TextField
          label={`Type ${word} to confirm`}
          value={typed}
          onChangeText={setTyped}
          valid={matches}
          editable={!busy}
          autoCapitalize="none"
          autoCorrect={false}
          testID="delete-confirm-field"
        />
      </View>
      <View style={styles.erase}>
        <Button
          variant="destructive"
          waiting
          label="Delete account"
          loading={busy}
          disabled={!matches}
          onPress={() => void erase()}
          testID="confirm-delete-account"
        />
      </View>
      {!!error && (
        <AppText accessibilityRole="alert" tone="textDanger" align="center">
          {error}
        </AppText>
      )}
      <Pressable accessibilityRole="button" disabled={busy} onPress={close} hitSlop={8} style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}>
        <AppText variant="textAction" align="center">Cancel</AppText>
      </Pressable>
    </PushedScreen>
  );
}

// design/journeys 39 (screen y; the body starts at 111, 10 apart).
const styles = StyleSheet.create({
  kicker: { marginTop: 17, marginLeft: 3, lineHeight: 18 },
  losses: { marginTop: 19, minHeight: 108, justifyContent: "center" },
  lines: { lineHeight: 18, marginLeft: 2 },
  unsynced: { marginTop: 23 },
  backups: { marginTop: 15, minHeight: 86, justifyContent: "center" },
  confirm: { marginTop: 23 },
  erase: { marginTop: 36 },
  cancel: { marginTop: 12, minHeight: 44, justifyContent: "center" },
  pressed: { opacity: 0.82 },
});
