// design/pets T11 and 05: what the unicorn does, whether it is with the player, and the way to it before level 5.
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useEconomy } from "../economy/EconomyProvider";
import { grouped } from "../economy/model";
import { OfflineNotice } from "../economy/OfflineNotice";
import { PushedScreen } from "../navigation/TabScreen";
import { levelXp } from "../progression/rules";
import { AppText, Button, ProgressTrack, haptics } from "../ui";
import { clockTime } from "../scoreboard/model";
import { kmToGrow, tripsLeft } from "./model";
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
  const now = useServerNow(economy.petTrip?.offset ?? 0);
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
          Your unicorn captures the ground around you while you walk on.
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
  const { trip } = view;
  const { growth } = unicorn;
  const more = growth ? kmToGrow(growth) : null;
  const away = trip?.away && trip.away.dueAt > now ? trip.away : null;
  const ahead = economy.petTrip?.offset ?? 0;
  return (
    <PushedScreen title="Unicorn" testID="pet-screen" onBack={back}>
      <PetHero backdrop={economy.backdrop} />
      <AppText variant="rowTitle" align="center" tone={withYou ? "textSuccess" : "textSecondary"} style={styles.state} testID="pet-state" accessibilityLiveRegion="polite">
        {away ? "On a trip" : withYou ? "With you" : "At home"}
      </AppText>
      <AppText variant="explanation" align="center" tone={error ? "textDanger" : "textSecondary"} style={styles.note} accessibilityLiveRegion="polite">
        {error ?? (!trip || !growth ? "Your unicorn stands beside you on the map and your profile."
          : away ? `Back at ${clockTime(away.dueAt - ahead)}. You can close Wayborn. It keeps going.`
            : !withYou ? "Bring your unicorn and send it to capture the ground around you."
              : more ? `Go on adventures together and its reach grows, up to ${growth.maxReachM} m.` : "Fully grown. Send it from the map, wherever you stand.")}
      </AppText>
      {trip && growth ? (
        <View style={styles.growth}>
          <View style={styles.reachRow}>
            <AppText variant="rowTitle" testID="pet-reach">{`Reach ${growth.reachM} m`}</AppText>
            <AppText variant="explanation" tone="textSecondary">{more ? `${more} to ${growth.reachM + 1} m` : "Fully grown"}</AppText>
          </View>
          <ProgressTrack height={7} value={growth.metres - growth.fromMetres} max={(growth.nextMetres ?? growth.metres) - growth.fromMetres || 1}
            label={more ? `${more} together to reach ${growth.reachM + 1} m` : "Fully grown"} />
        </View>
      ) : null}
      <View style={styles.facts}>
        {trip ? (
          <>
            <PetFact icon="sparkles" label="Trips left today" value={`${tripsLeft(trip, now)} of ${trip.limit}`} testID="pet-today" />
            <PetFact icon="timer" label="Each trip" value={`${Math.round(trip.lastsMs / 60_000)} min`} />
          </>
        ) : null}
        <PetFact icon="award" label="Unlocked" value={`Level ${unicorn.unlockLevel}`} last />
      </View>
      <View style={styles.actions}>
        {withYou ? (
          <>
            <Button label="Go to map" icon="map" onPress={() => router.navigate("/")} style={styles.grow} />
            {/* It can only stay at home once it is back. */}
            <Button variant="secondary" label="Leave at home" disabled={!!away} loading={saving} onPress={() => void move(null)} style={styles.home} />
          </>
        ) : (
          <Button label="Bring your unicorn" loading={saving} onPress={() => void move("unicorn")} style={styles.grow} />
        )}
      </View>
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  // From the title row: the scene at 109, "With you" 362 to 390, the note 386 to 430, the actions at 670.
  state: { marginTop: -7, lineHeight: 28 },
  note: { marginTop: -10, minHeight: 44, marginHorizontal: 14, lineHeight: 21 },
  // T11: the reach 436 to 464, its track at 468, the facts from 488.
  growth: { marginTop: -6, marginHorizontal: 2 },
  reachRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 28, marginBottom: 4 },
  facts: { marginTop: 3 },
  // 05: "Reach level 5" 372 to 408, the line 412 to 456, the track at 486, its ends at 500.
  reach: { marginTop: 9, lineHeight: 36 },
  promise: { marginTop: -6, marginHorizontal: 14, minHeight: 44, lineHeight: 21 },
  track: { marginTop: 20, marginHorizontal: 2 },
  ends: { flexDirection: "row", justifyContent: "space-between", marginHorizontal: 2, marginTop: -2, minHeight: 30, alignItems: "center" },
  actions: { marginTop: "auto", flexDirection: "row", gap: 10 },
  grow: { flex: 1 },
  home: { width: 144, paddingHorizontal: 8 },
});
