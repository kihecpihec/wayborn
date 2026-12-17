// C05: the colours and entrance of one signature item (and the Atlas mantle's entrance preview).
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEconomy } from "../economy/EconomyProvider";
import { PushedScreen } from "../navigation/TabScreen";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { AppText, BlockHead, Button, Segmented, haptics, useReduceMotion } from "../ui";
import { SIGNATURES, signaturePath } from "./rules";
import { Actions } from "./parts";
import { CollectionStale, ProgressUnavailable } from "./states";

const ENTRANCE_NAMES = { loopkeeper: "Compass orbit", pathfinder: "Constellation", wayfarer: "Ribbons" };

export function SignatureScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const reduce = useReduceMotion();
  const { id } = useLocalSearchParams<{ id: string }>();
  const path = signaturePath(id ?? "");
  const view = economy.progression;
  const saved = view?.appearance.styles[id ?? ""];
  const [palette, setPalette] = useState<"original" | "alternate" | null>(null);
  const [entrance, setEntrance] = useState<"off" | "on" | null>(null);
  const [replay, setReplay] = useState(0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/profile"));

  if (!view || !path) {
    return (
      <PushedScreen title="Signature item" testID="signature-screen" onBack={back}>
        <ProgressUnavailable what="your signature items" />
      </PushedScreen>
    );
  }
  const signature = SIGNATURES[path];
  const slot = signature.slot.toLowerCase() as "head" | "outfit" | "pack";
  const savedPalette = saved?.palette ? "alternate" : "original";
  const savedEntrance = saved?.entrance ? "on" : "off";
  const shownPalette = palette ?? savedPalette;
  const shownEntrance = entrance ?? savedEntrance;
  const owned = economy.owned.has(signature.item);
  const hasPalette = view.honors.includes(`${path}:50`);
  const hasEntrance = view.honors.includes(`${path}:100`);
  const palettes = { ...economy.look.palettes };
  if (shownPalette === "alternate") palettes[signature.item] = signature.palette;
  else delete palettes[signature.item];
  const preview = { ...economy.look, [slot]: signature.item, palettes };
  const lockedChoice = (shownPalette === "alternate" && !hasPalette) || (shownEntrance === "on" && !hasEntrance);
  const variant = palettes[signature.item] ?? signature.item;

  const save = async () => {
    setSaving(true);
    setMessage(null);
    const result = await economy.saveAppearance({
      [slot]: signature.item,
      styles: {
        [signature.item]: {
          ...(hasPalette ? { palette: shownPalette === "alternate" ? signature.palette : null } : {}),
          // With Reduce Motion the entrance is not offered, so the saved choice is left as it is.
          ...(hasEntrance && !reduce ? { entrance: shownEntrance === "on" } : {}),
        },
      },
    });
    setSaving(false);
    if (result?.status === "ok") {
      haptics.confirmed();
      setPalette(null);
      setEntrance(null);
      setMessage("Saved");
    } else {
      if (result && ["not_owned", "wrong_slot", "unknown_item"].includes(result.status)) setStale(true);
      haptics.failure();
      setMessage("Couldn’t save. Your saved look hasn’t changed.");
    }
  };

  if (stale) {
    return (
      <PushedScreen title="Collection" testID="signature-screen" onBack={back}>
        <CollectionStale onRefreshed={() => {
          setStale(false);
          setMessage(null);
        }} />
      </PushedScreen>
    );
  }

  return (
    <PushedScreen title={signature.name} testID="signature-screen" onBack={back}>
      <SceneShowcase containerStyle={styles.scene} look={preview} backdrop={economy.backdrop}
        entrance={replay || shownEntrance === "on" ? variant : null} replay={replay} />
      <View style={styles.colors}>
        <BlockHead large title="Colors" {...(reduce ? {} : { action: "Play motion", onAction: () => setReplay((n) => n + 1) })} />
        <Segmented label="Colors" value={shownPalette} onChange={setPalette}
          options={[{ value: "original", label: "Original" }, { value: "alternate", label: signature.paletteName }]} />
        {hasPalette ? null : <AppText variant="rowValue" tone="textSecondary">Preview only · Unlocks at 50 days</AppText>}
      </View>
      {reduce ? (
        <AppText variant="paragraph" tone="textSecondary" testID="reduce-motion-note" style={styles.stillNote}>
          {hasEntrance
            ? "Reduce Motion is on. Your saved entrance will play when motion is enabled."
            : "Reduce Motion is on. This preview stays still."}
        </AppText>
      ) : (
        <View style={styles.entrance}>
          <BlockHead large title="Entrance" />
          <Segmented label="Entrance" value={shownEntrance} onChange={setEntrance}
            options={[{ value: "off", label: "Off" }, { value: "on", label: ENTRANCE_NAMES[path] }]} />
          {hasEntrance ? null : <AppText variant="rowValue" tone="textSecondary">Preview only · Unlocks at 100 days</AppText>}
        </View>
      )}
      <Actions>
        <Button label="Save appearance" icon="check" loading={saving} disabled={!owned || lockedChoice} onPress={() => void save()} />
        {!owned ? <AppText variant="rowValue" tone="textSecondary" align="center">Unlocks at 20 days.</AppText> : null}
        {message ? <AppText accessibilityRole="alert" tone={message === "Saved" ? "textSuccess" : "textDanger"} align="center">{message}</AppText> : null}
      </Actions>
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  // Spacing from the approved frame 51.
  scene: { marginTop: 4 },
  stillNote: { marginTop: 46 },
  colors: { gap: 14, marginTop: 9 },
  entrance: { gap: 17, marginTop: 37 },
});
