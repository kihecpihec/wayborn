// The username field shared by onboarding (ENT-04), Settings (SET-02) and the Map prompt.
import React, { useState } from "react";
import { View } from "react-native";
import { Button, TextField, haptics } from "../ui";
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
}: {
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
    <View style={{ gap: 14, alignSelf: "stretch" }}>
      <TextField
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
        helper={error ? { text: error, tone: "error" } : { text: `${DISPLAY_NAME_VISIBILITY} ${DISPLAY_NAME_RULE}`, tone: "info" }}
        testID="display-name"
      />
      <Button label={confirmLabel} icon="arrowRight" loading={busy} disabled={!valid} onPress={() => void submit()} />
    </View>
  );
}
