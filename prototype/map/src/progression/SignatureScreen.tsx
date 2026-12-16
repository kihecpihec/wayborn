// C05: the colours and entrance of one signature item (and the Atlas mantle's entrance preview).
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEconomy } from "../economy/EconomyProvider";
import { OfflineNotice } from "../economy/OfflineNotice";
import { PushedScreen } from "../navigation/TabScreen";
import { CharacterShowcase } from "../showcase/CharacterShowcase";
import { AppText, Button, Capsule, Segmented, color, haptics, radius, useReduceMotion } from "../ui";
import { SIGNATURES, signaturePath } from "./rules";
import { SectionHead } from "./parts";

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
  const back = () => (router.canGoBack() ? router.back() : router.replace("/profile"));

  if (!view || !path) {
    return (
      <PushedScreen title="Signature item" testID="signature-screen" onBack={back}>
        <OfflineNotice what="this item" />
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
          ...(hasEntrance ? { entrance: shownEntrance === "on" } : {}),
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
      haptics.failure();
      setMessage("Couldn’t save. Your saved look hasn’t changed.");
    }
  };

  return (
    <PushedScreen title={signature.name} testID="signature-screen" onBack={back}>
      <CharacterShowcase look={preview} backdrop={economy.backdrop} height={233} footInset={30} cell={6}
        entrance={replay || shownEntrance === "on" ? variant : null} replay={replay}>
        <Capsule tone="accent" label="Preview" style={styles.chip} />
      </CharacterShowcase>
      <SectionHead title="Colors" action="Play motion" onPress={() => setReplay((n) => n + 1)} />
      <Segmented label="Colors" value={shownPalette} onChange={setPalette}
        options={[{ value: "original", label: "Original" }, { value: "alternate", label: signature.paletteName }]} />
      <AppText variant="caption" tone="textSecondary">{hasPalette ? "Unlocked at 50 days" : "Preview only · Unlocks at 50 days"}</AppText>
      <SectionHead title="Entrance" />
      <Segmented label="Entrance" value={shownEntrance} onChange={setEntrance}
        options={[{ value: "off", label: "Off" }, { value: "on", label: ENTRANCE_NAMES[path] }]} />
      <AppText variant="caption" tone="textSecondary">{hasEntrance ? "Stage only · Unlocked at 100 days" : "Preview only · Unlocks at 100 days"}</AppText>
      {reduce ? (
        <View style={styles.panel} testID="reduce-motion-note">
          <AppText variant="cardTitle">Reduce Motion is on</AppText>
          <AppText variant="caption" tone="textSecondary">Your showcases stay still. Your choices are still saved.</AppText>
        </View>
      ) : null}
      <Button label="Save appearance" icon="check" loading={saving} disabled={!owned || lockedChoice} onPress={() => void save()} />
      {!owned ? <AppText variant="caption" tone="textSecondary" align="center">Unlocks at 20 days.</AppText> : null}
      {message ? <AppText accessibilityRole="alert" tone={message === "Saved" ? "textSuccess" : "textDanger"} align="center">{message}</AppText> : null}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  chip: { position: "absolute", left: 12, top: 12 },
  panel: { padding: 14, gap: 4, borderRadius: radius.card, backgroundColor: color.surfaceRaised },
});
