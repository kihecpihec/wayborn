// The username field shared by onboarding (ENT-04), Settings (SET-02) and the Map prompt.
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

export function DisplayNameForm({
  initial = "",
  confirmLabel,
  save,
  onSaved,
  pinned = false,
  screen = false,
  icon = "arrowRight",
}: {
  /** Change username (design/journeys K01): the field, the rule, a visibility notice and Save name at the bottom. */
  screen?: boolean;
  /** Onboarding (design/journeys 41): "Player name" with its icon, the rule alone under the field, then the action. */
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
  if (screen)
    return (
      <View style={styles.screen}>
        <TextField
          label="Player name"
          leadingIcon="person"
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
          helper={error ? { text: error, tone: "error" } : undefined}
          testID="display-name"
        />
        <View style={styles.rule}>
          <AppText variant="explanation" tone="textSecondary" style={styles.ruleText}>{`Use ${DISPLAY_NAME_RULE_SHORT}`}</AppText>
        </View>
        <View style={styles.notice}>
          <InfoNotice icon="flag" minHeight={65} text={DISPLAY_NAME_SEEN} />
        </View>
        <View style={styles.save}>
          <Button label={confirmLabel} loading={busy} disabled={!valid} onPress={() => void submit()} />
        </View>
      </View>
    );
  return (
    <View style={pinned ? undefined : { gap: 14, alignSelf: "stretch" }}>
      <TextField
        hideLabel={false}
        // design/journeys 41 names the field "Player name"; Settings and the Map prompt keep "Username".
        label={pinned ? "Player name" : "Username"}
        leadingIcon={pinned ? "person" : undefined}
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
        helper={
          error
            ? { text: error, tone: "error" }
            : pinned
              ? { text: DISPLAY_NAME_RULE_SHORT, tone: "info" }
              : { text: `${DISPLAY_NAME_VISIBILITY} ${DISPLAY_NAME_RULE}`, tone: "info" }
        }
        testID="display-name"
      />
      {/* design/journeys 41: Save name at 683, 29 pt under the rule line's box. */}
      <View style={pinned ? { marginTop: 27 } : undefined}>
        <Button label={confirmLabel} icon={pinned ? undefined : icon} loading={busy} disabled={!valid} onPress={() => void submit()} />
      </View>
    </View>
  );
}

// design/journeys K01 (screen y): the field's label at 297, the rule centred in 396 to 456, the notice at 494 and
// Save name on the bottom margin.
const styles = StyleSheet.create({
  screen: { flexGrow: 1, alignSelf: "stretch" },
  rule: { marginTop: 15, minHeight: 60, justifyContent: "center" },
  ruleText: { lineHeight: 18, marginLeft: 2 },
  notice: { marginTop: 38 },
  save: { marginTop: "auto", paddingTop: 24, marginBottom: 17 },
});
