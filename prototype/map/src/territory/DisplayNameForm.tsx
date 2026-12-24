// The username field of Settings (SET-02) and the Map prompt, and what it shares with the onboarding's name board (ENT-04).
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, Button, InfoNotice, TextField, haptics, type IconName } from "../ui";
import {
  DISPLAY_NAME_PATTERN,
  DISPLAY_NAME_RULE,
  DISPLAY_NAME_RULE_SHORT,
  DISPLAY_NAME_SEEN,
  DISPLAY_NAME_VISIBILITY,
  displayNameMessage,
  type DisplayNameStatus,
} from "./displayName";

export type SaveName = (name: string) => Promise<{ status: DisplayNameStatus; nextChangeAt?: number }>;

/** A name being typed: the rules, saving it and what the server says. */
export function useNameForm({ initial = "", save, onSaved }: { initial?: string; save: SaveName; onSaved: () => void }) {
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
  return {
    name, error, busy, valid, submit: () => void submit(),
    field: {
      value: name,
      onChangeText: (value: string) => {
        setName(value.trim());
        setError("");
      },
      autoCapitalize: "none",
      autoCorrect: false,
      maxLength: 20,
      returnKeyType: "done",
      onSubmitEditing: () => void submit(),
      testID: "display-name",
    },
  } as const;
}

export function DisplayNameForm({
  initial = "",
  confirmLabel,
  save,
  onSaved,
  screen = false,
  icon = "arrowRight",
}: {
  /** Change username (design/journeys K01): the field, the rule, a visibility notice and Save name at the bottom. */
  screen?: boolean;
  icon?: IconName;
  initial?: string;
  confirmLabel: string;
  save: SaveName;
  onSaved: () => void;
}) {
  const { error, busy, valid, submit, field } = useNameForm({ initial, save, onSaved });
  if (screen)
    return (
      <View style={styles.screen}>
        <TextField
          label="Player name"
          leadingIcon="person"
          {...field}
          helper={error ? { text: error, tone: "error" } : undefined}
        />
        <View style={styles.rule}>
          <AppText variant="explanation" tone="textSecondary" style={styles.ruleText}>{`Use ${DISPLAY_NAME_RULE_SHORT}`}</AppText>
        </View>
        <View style={styles.notice}>
          <InfoNotice icon="flag" minHeight={65} text={DISPLAY_NAME_SEEN} />
        </View>
        <View style={styles.save}>
          <Button label={confirmLabel} loading={busy} disabled={!valid} onPress={submit} />
        </View>
      </View>
    );
  return (
    <View style={styles.form}>
      <TextField label="Username" {...field}
        helper={error ? { text: error, tone: "error" } : { text: `${DISPLAY_NAME_VISIBILITY} ${DISPLAY_NAME_RULE}`, tone: "info" }} />
      <Button label={confirmLabel} icon={icon} loading={busy} disabled={!valid} onPress={submit} />
    </View>
  );
}

// design/journeys K01 (screen y): the field's label at 297, the rule centred in 396 to 456, the notice at 494 and
// Save name on the bottom margin.
const styles = StyleSheet.create({
  form: { gap: 14, alignSelf: "stretch" },
  screen: { flexGrow: 1, alignSelf: "stretch" },
  rule: { marginTop: 15, minHeight: 60, justifyContent: "center" },
  ruleText: { lineHeight: 18, marginLeft: 2 },
  notice: { marginTop: 38 },
  save: { marginTop: "auto", paddingTop: 24, marginBottom: 17 },
});
