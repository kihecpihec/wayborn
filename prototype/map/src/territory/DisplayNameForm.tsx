// The username field shared by onboarding (ENT-04), Settings (SET-02) and the Map prompt.
import { useState } from "react";
import { View } from "react-native";
import { AppText, Button, TextField, haptics, type IconName } from "../ui";
import {
  DISPLAY_NAME_PATTERN,
  DISPLAY_NAME_RULE,
  DISPLAY_NAME_VISIBILITY,
  displayNameMessage,
  type DisplayNameStatus,
} from "./displayName";

export function DisplayNameForm({
  initial = "",
  confirmLabel,
  save,
  onSaved,
  pinned = false,
  icon = "arrowRight",
}: {
  /** Onboarding (design/simplicity 41): the rule alone under the field and the action at the bottom. */
  pinned?: boolean;
  icon?: IconName;
  initial?: string;
  confirmLabel: string;
  save: (name: string) => Promise<{ status: DisplayNameStatus; nextChangeAt?: number }>;
  onSaved: () => void;
}) {
  const [name, setName] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const valid = DISPLAY_NAME_PATTERN.test(name);
  const submit = async () => {
    if (busy || !valid) return;
    setBusy(true);
    setError("");
    const result = await save(name);
    if (result.status === "ok") {
      haptics.selection();
      onSaved();
    } else {
      setError(displayNameMessage(result.status, result.nextChangeAt));
      setBusy(false);
    }
  };
  return (
    <View style={[{ gap: 14, alignSelf: "stretch" }, pinned && { gap: 17, flexGrow: 1 }]}>
      <TextField
        hideLabel={pinned}
        label="Username"
        value={name}
        onChangeText={(value) => {
          setName(value.trim());
          setError("");
        }}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={20}
        returnKeyType="done"
        onSubmitEditing={() => void submit()}
        helper={error ? { text: error, tone: "error" } : pinned ? undefined : { text: `${DISPLAY_NAME_VISIBILITY} ${DISPLAY_NAME_RULE}`, tone: "info" }}
        testID="display-name"
      />
      {pinned && !error ? (
        <AppText variant="rowValue" tone="textSecondary">3–20 letters, numbers or _. Start with a letter.</AppText>
      ) : null}
      <View style={pinned ? { marginTop: "auto", paddingTop: 8 } : undefined}>
        <Button label={confirmLabel} icon={icon} loading={busy} disabled={!valid} onPress={() => void submit()} />
      </View>
    </View>
  );
}
