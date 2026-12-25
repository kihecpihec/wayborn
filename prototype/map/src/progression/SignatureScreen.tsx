// C05: the colours and entrance of one signature item (and the Atlas mantle's entrance preview).
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { putOn } from "../avatar/appearance";
import { useEconomy } from "../economy/EconomyProvider";
import { PushedScreen } from "../navigation/TabScreen";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { audio } from "../audio/audio";
import { AppText, BlockHead, Button, InfoNotice, Segmented, color, haptics, useReduceMotion } from "../ui";
import { SIGNATURES, signaturePath } from "./rules";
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
      <PushedScreen place="camp" title="Signature item" testID="signature-screen" onBack={back}>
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
  const worn = putOn(economy.look, { slot, itemId: signature.item });
  const preview = { ...worn, palettes };
  const lockedChoice = (shownPalette === "alternate" && !hasPalette) || (shownEntrance === "on" && !hasEntrance);
  const variant = palettes[signature.item] ?? signature.item;

  const save = async () => {
    setSaving(true);
    setMessage(null);
    const result = await economy.saveAppearance({
      [slot]: signature.item,
      // Another outfit brings its own pants and shoes.
      pants: worn.pants,
      shoes: worn.shoes,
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
      audio.play("wear-it");
      setPalette(null);
      setEntrance(null);
      setMessage("Saved");
    } else {
      if (result && ["not_owned", "wrong_slot", "unknown_item"].includes(result.status)) setStale(true);
      haptics.failure();
      audio.play("not-now");
      setMessage("Couldn’t save. Your saved look hasn’t changed.");
    }
  };

  if (stale) {
    return (
      <PushedScreen place="camp" title="Collection" testID="signature-screen" onBack={back}>
        <CollectionStale onRefreshed={() => {
          setStale(false);
          setMessage(null);
        }} />
      </PushedScreen>
    );
  }

  // design/journeys 51 (60 with Reduce Motion): the item worn in the saved scene, its colors and entrance, Save.
  return (
    <PushedScreen place="camp" title={signature.name} testID="signature-screen" onBack={back}>
      <SceneShowcase containerStyle={styles.scene} look={preview} backdrop={economy.backdrop}
        entrance={replay || shownEntrance === "on" ? variant : null} replay={replay} />
      <View style={styles.colorsHead}>
        <BlockHead title="Colors" {...(reduce ? {} : { action: "Play motion", onAction: () => setReplay((n) => n + 1) })} />
      </View>
      <View style={styles.choice}>
        <Segmented label="Colors" value={shownPalette} onChange={setPalette}
          options={[{ value: "original", label: "Original" }, { value: "alternate", label: signature.paletteName }]} />
        {hasPalette ? null : <AppText variant="rowValue" tone="textSecondary" style={styles.lockedNote}>Preview only · Unlocks at 50 days</AppText>}
      </View>
      {reduce ? (
        <View style={styles.stillNote}>
          <InfoNotice testID="reduce-motion-note" icon="accessibility" iconColor={color.info} minHeight={92}
            text={hasEntrance
              ? "Reduce Motion is on. Your saved entrance will play when motion is enabled."
              : "Reduce Motion is on. This preview stays still."} />
        </View>
      ) : (
        <>
          <View style={styles.entranceHead}>
            <BlockHead title="Entrance" />
          </View>
          <View style={styles.choice}>
            <Segmented label="Entrance" value={shownEntrance} onChange={setEntrance}
              options={[{ value: "off", label: "Off" }, { value: "on", label: ENTRANCE_NAMES[path] }]} />
            {hasEntrance ? null : <AppText variant="rowValue" tone="textSecondary" style={styles.lockedNote}>Preview only · Unlocks at 100 days</AppText>}
          </View>
        </>
      )}
      <View style={styles.actions}>
        <Button label="Save appearance" icon="check" loading={saving} disabled={!owned || lockedChoice} onPress={() => void save()} />
        {!owned ? <AppText variant="rowValue" tone="textSecondary" align="center">Unlocks at 20 days.</AppText> : null}
        {message ? <AppText accessibilityRole="alert" tone={message === "Saved" ? "textSuccess" : "textDanger"} align="center">{message}</AppText> : null}
      </View>
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  // design/journeys 51: the scene at 116, "Colors" 368, its switch 411, "Entrance" 493, its switch 537, Save 670;
  // 60: the Reduce Motion note at 505. PushedScreen adds 10 between blocks.
  scene: { marginTop: 3 },
  colorsHead: { marginTop: 22, marginHorizontal: 2 },
  choice: { marginTop: 2, gap: 8 },
  lockedNote: { marginHorizontal: 2 },
  entranceHead: { marginTop: 26, marginHorizontal: 2 },
  stillNote: { marginTop: 40 },
  actions: { marginTop: "auto", paddingTop: 16, gap: 8 },
});
