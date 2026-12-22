// design/pets 04 and 05: what the unicorn does, whether it is with the player, and the way to it before level 5.
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useEconomy } from "../economy/EconomyProvider";
import { grouped } from "../economy/model";
import { OfflineNotice } from "../economy/OfflineNotice";
import { PushedScreen } from "../navigation/TabScreen";
import { levelXp } from "../progression/rules";
import { AppText, Button, ProgressTrack, haptics } from "../ui";
import { capturesLeft } from "./model";
import { PetHero } from "./PetArt";
import { PetFact } from "./PetFact";
import { useServerNow } from "./useServerNow";

export function PetScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const view = economy.pets;
  const unicorn = view?.pets.find((entry) => entry.id === "unicorn");
  const now = useServerNow(economy.petCapture?.offset ?? 0);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/profile"));
  if (!view || !unicorn)
    return (
      <PushedScreen title="Unicorn" testID="pet-screen" onBack={back}>
        <OfflineNotice />
      </PushedScreen>
    );

  if (!unicorn.owned) {
    const goal = levelXp(unicorn.unlockLevel);
    const away = `${grouped(Math.max(0, goal - view.xp))} XP to level ${unicorn.unlockLevel}`;
    return (
      <PushedScreen title="Unicorn" testID="pet-screen" onBack={back}>
        <PetHero backdrop={economy.backdrop} locked />
        <AppText variant="dialogTitle" align="center" accessibilityRole="header" style={styles.reach}>{`Reach level ${unicorn.unlockLevel}`}</AppText>
        <AppText variant="explanation" tone="textSecondary" align="center" style={styles.promise}>
          Your unicorn captures the ground around you, wherever you stand.
        </AppText>
        <View style={styles.track}>
          <ProgressTrack height={7} value={view.xp} max={goal} label={away} />
        </View>
        <View style={styles.ends}>
          <AppText variant="explanation" tone="textSecondary">{`Level ${view.level}`}</AppText>
          <AppText variant="explanation" tone="textSecondary">{away}</AppText>
        </View>
        <View style={styles.actions}>
          <Button variant="secondary" label="See level rewards" onPress={() => router.push("/profile/level-rewards")} style={styles.grow} />
        </View>
      </PushedScreen>
    );
  }

  const withYou = economy.pet === "unicorn";
  const move = async (pet: "unicorn" | null) => {
    setSaving(true);
    setError(null);
    const result = await economy.savePet(pet);
    setSaving(false);
    if (result?.status === "ok") return haptics.confirmed();
    haptics.failure();
    setError(result?.status === "conflict" ? "Changed on another phone. Try again." : "Couldn’t save. Check your connection and try again.");
  };
  const { capture } = view;
  return (
    <PushedScreen title="Unicorn" testID="pet-screen" onBack={back}>
      <PetHero backdrop={economy.backdrop} />
      <AppText variant="rowTitle" align="center" tone={withYou ? "textSuccess" : "textSecondary"} style={styles.state} testID="pet-state" accessibilityLiveRegion="polite">
        {withYou ? "With you" : "At home"}
      </AppText>
      <AppText variant="explanation" align="center" tone={error ? "textDanger" : "textSecondary"} style={styles.note} accessibilityLiveRegion="polite">
        {error ?? (!capture ? "Your unicorn stands beside you on the map and your profile."
          : withYou ? "Stand where you want to capture, then tap the unicorn on the map."
            : "Bring your unicorn to capture the ground around you.")}
      </AppText>
      <View style={styles.facts}>
        {capture ? (
          <>
            <PetFact icon="reach" label="Reach" value={`${capture.reachM} m around you`} />
            <PetFact icon="sparkles" label="Free captures today" value={`${capturesLeft(capture, now)} of ${capture.limit}`} testID="pet-today" />
          </>
        ) : null}
        <PetFact icon="award" label="Unlocked" value={`Level ${unicorn.unlockLevel}`} last />
      </View>
      <View style={styles.actions}>
        {withYou ? (
          <>
            <Button label="Go to map" icon="map" onPress={() => router.navigate("/")} style={styles.grow} />
            <Button variant="secondary" label="Leave at home" loading={saving} onPress={() => void move(null)} style={styles.home} />
          </>
        ) : (
          <Button label="Bring your unicorn" loading={saving} onPress={() => void move("unicorn")} style={styles.grow} />
        )}
      </View>
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  // From the title row: the scene at 109, "With you" 362 to 390, the note 390 to 434, the facts from 440, the actions at 670.
  state: { marginTop: -1, lineHeight: 28 },
  note: { marginTop: -10, minHeight: 44, marginHorizontal: 14, lineHeight: 21 },
  facts: { marginTop: -4 },
  // 05: "Reach level 5" 372 to 408, the line 412 to 456, the track at 486, its ends at 500.
  reach: { marginTop: 9, lineHeight: 36 },
  promise: { marginTop: -6, marginHorizontal: 14, minHeight: 44, lineHeight: 21 },
  track: { marginTop: 20, marginHorizontal: 2 },
  ends: { flexDirection: "row", justifyContent: "space-between", marginHorizontal: 2, marginTop: -2, minHeight: 30, alignItems: "center" },
  actions: { marginTop: "auto", flexDirection: "row", gap: 10 },
  grow: { flex: 1 },
  home: { width: 144, paddingHorizontal: 8 },
});
