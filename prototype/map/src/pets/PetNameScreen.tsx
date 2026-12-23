// Name your unicorn (design/places profile 26, 27). Visitors to the camp see the name, so the server refuses the words it
// refuses in usernames.
import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useEconomy } from "../economy/EconomyProvider";
import { OfflineNotice } from "../economy/OfflineNotice";
import { PlaceNavHeader, PlaceScreen, UnderScene } from "../places/PlaceScreen";
import { AppText, Button, Icon, InfoNotice, Tap, color, haptics, placeThemes, typography } from "../ui";
import { maxFontScale } from "../ui/typography";
import { Meadow, meadow, meadowGround } from "./Meadow";

const LONGEST = 16;

export function PetNameScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const unicorn = economy.pets?.pets.find((entry) => entry.id === "unicorn");
  const [typed, setTyped] = useState<string>();
  const [focused, setFocused] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<{ text: string; refused: boolean } | null>(null);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/profile/pet"));
  const name = typed ?? unicorn?.givenName ?? "";
  const change = (value: string) => {
    setError(null);
    setTyped(value);
  };
  const save = async () => {
    setSaving(true);
    setError(null);
    const result = await economy.renamePet("unicorn", name.trim());
    setSaving(false);
    if (result?.status === "ok") {
      haptics.confirmed();
      back();
      return;
    }
    haptics.failure();
    setError(!result ? { text: "Couldn’t save. Check your connection and try again.", refused: false }
      : result.status === "invalid" ? { text: "Use letters, numbers and spaces.", refused: true }
        : { text: "That name isn’t allowed.", refused: true });
  };
  const blocked = !name.trim() || error?.refused === true;
  return (
    <PlaceScreen testID="pet-name-screen" place="meadow" headerPlace="meadow" ground={meadowGround} art={meadow()} header={<PlaceNavHeader title="Name your unicorn" onBack={back} />}>
      {(bottom) => (
        <UnderScene from={440} headerEnd={100} bottom={bottom}>
          <Meadow label={unicorn?.givenName ?? "Your unicorn"} />
          {!unicorn?.owned ? <OfflineNotice what="your unicorn" /> : (
            <>
              <AppText variant="rowTitle" tone="textSecondary" style={styles.inset}>Name</AppText>
              <View style={[styles.field, focused && styles.focused, error && styles.wrong]}>
                <TextInput testID="pet-name-field" accessibilityLabel="Name" accessibilityHint={`Up to ${LONGEST} characters`} value={name} onChangeText={change} maxLength={LONGEST}
                  autoCorrect={false} autoCapitalize="words" returnKeyType="done" maxFontSizeMultiplier={maxFontScale.chrome}
                  selectionColor={color.accent} cursorColor={color.accent} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
                  onSubmitEditing={() => {
                    if (!blocked && !saving) void save();
                  }} style={styles.input} />
                {name ? (
                  <Tap press="control" testID="pet-name-clear" accessibilityRole="button" accessibilityLabel="Clear name" hitSlop={12} onPress={() => change("")}>
                    <Icon name="circleX" size={20} color={placeThemes.meadow.textSecondary} />
                  </Tap>
                ) : null}
              </View>
              <AppText variant={error ? "rowTitle" : "placeLine"} tone={error ? "textDanger" : "textSecondary"} accessibilityRole={error ? "alert" : undefined}
                accessibilityLiveRegion="polite" testID="pet-name-note" style={styles.note}>
                {error?.text ?? `Up to ${LONGEST} characters`}
              </AppText>
              <InfoNotice icon="tent" iconColor={placeThemes.meadow.icon} minHeight={64} text="Players who visit your camp see this name." />
              <View style={styles.actions}>
                <Button waiting testID="pet-name-save" label="Save name" disabled={blocked} loading={saving} onPress={() => void save()} style={styles.action} />
              </View>
            </>
          )}
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

const styles = StyleSheet.create({
  // 26: "Name" at 440, the field 466, its rule 532, who sees it 574, the button 684.
  inset: { marginLeft: 2 },
  field: { flexDirection: "row", alignItems: "center", gap: 10, height: 54, marginTop: 6, paddingHorizontal: 16, borderRadius: 14, borderWidth: 2, borderColor: "transparent", backgroundColor: placeThemes.meadow.button },
  focused: { borderColor: color.accent },
  wrong: { borderColor: color.danger },
  input: { ...typography.petNameValue, flex: 1, alignSelf: "stretch", color: color.textPrimary, padding: 0, outlineStyle: "none" } as object,
  note: { marginTop: 12, marginBottom: 20, marginLeft: 2 },
  actions: { marginTop: "auto", paddingTop: 16 },
  action: { minHeight: 50 },
});
