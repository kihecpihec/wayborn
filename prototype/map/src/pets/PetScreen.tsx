// The unicorn in its meadow (design/places profile 23): its name, what it does and whether it is with the player; and the
// way to it before level 5 (design/pets 05).
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useOpenTab } from "../navigation/useOpenTab";
import { useEconomy } from "../economy/EconomyProvider";
import { grouped } from "../economy/model";
import { OfflineNotice } from "../economy/OfflineNotice";
import { PushedScreen } from "../navigation/TabScreen";
import { PlaceNavHeader, PlaceScreen, UnderScene } from "../places/PlaceScreen";
import { levelXp } from "../progression/rules";
import { AppText, Button, HeaderIconButton, ProgressTrack, haptics } from "../ui";
import { clockTime } from "../scoreboard/model";
import { kmToGrow, tripsLeft } from "./model";
import { PetHero } from "./PetArt";
import { PetFact } from "./PetFact";
import { Meadow, meadow, meadowGround } from "./Meadow";
import { useServerNow } from "./useServerNow";

export function PetScreen() {
  const router = useRouter();
  const openTab = useOpenTab();
  const economy = useEconomy();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const view = economy.pets;
  const unicorn = view?.pets.find((entry) => entry.id === "unicorn");
  const now = useServerNow(economy.petTrip?.offset ?? 0);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/profile"));
  if (!view || !unicorn)
    return (
      <PushedScreen place="meadow" title="Unicorn" testID="pet-screen" onBack={back}>
        <OfflineNotice />
      </PushedScreen>
    );

  if (!unicorn.owned) {
    const goal = levelXp(unicorn.unlockLevel);
    const away = `${grouped(Math.max(0, goal - view.xp))} XP to level ${unicorn.unlockLevel}`;
    return (
      <PushedScreen place="meadow" title="Unicorn" testID="pet-screen" onBack={back}>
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
  // A server without names sends none: then there is nothing to change.
  const named = unicorn.givenName !== undefined;
  return (
    <PlaceScreen testID="pet-screen" place="meadow" headerPlace="meadow" ground={meadowGround} art={meadow(!!away)}
      header={
        <PlaceNavHeader title={unicorn.givenName ?? "Unicorn"} onBack={back} titleAction={named ? (
          <HeaderIconButton icon="edit" size={18} testID="pet-name" accessibilityLabel={unicorn.givenName ? "Change name" : "Name your unicorn"} onPress={() => router.push("/profile/pet-name")} />
        ) : undefined} />
      }>
      {(bottom) => (
        <UnderScene from={424} headerEnd={100} bottom={bottom}>
          <Meadow label={away ? null : unicorn.givenName ?? "Your unicorn"} />
          <AppText variant="rewardValue" align="center" tone={withYou ? "textSuccess" : "textSecondary"} testID="pet-state" accessibilityLiveRegion="polite">
            {away ? "On a trip" : withYou ? "With you" : "At home"}
          </AppText>
          <AppText variant="stripLine" align="center" tone={error ? "textDanger" : "textSecondary"} style={styles.note} accessibilityLiveRegion="polite">
            {error ?? (!trip || !growth ? "Your unicorn stands beside you on the map and at your camp."
              : away ? `Back at ${clockTime(away.dueAt - ahead)}. You can close Wayborn. It keeps going.`
                : !withYou ? "Bring your unicorn and send it to capture the ground around you."
                  : more ? `Go on adventures together and its reach grows, up to ${growth.maxReachM} m.` : "Fully grown. Send it from the map, wherever you stand.")}
          </AppText>
          {trip && growth ? (
            <View style={styles.growth}>
              <View style={styles.reachRow}>
                <AppText variant="rewardValue" testID="pet-reach">{`Reach ${growth.reachM} m`}</AppText>
                <AppText variant="stripLine" tone="textSecondary">{more ? `${more} to ${growth.reachM + 1} m` : "Fully grown"}</AppText>
              </View>
              <ProgressTrack height={8} value={growth.metres - growth.fromMetres} max={(growth.nextMetres ?? growth.metres) - growth.fromMetres || 1}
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
            <PetFact icon={unicorn.gift ? "gift" : "award"} label={unicorn.gift ? "Beta gift" : "Unlocked"} value={unicorn.gift ? "Yours to keep" : `Level ${unicorn.unlockLevel}`} last />
          </View>
          <View style={styles.meadowActions}>
            {withYou ? (
              <>
                <Button label="Go to map" icon="map" onPress={() => openTab("/")} style={[styles.action, styles.grow]} />
                {/* It can only stay at home once it is back. */}
                <Button variant="secondary" label="Leave at home" disabled={!!away} loading={saving} onPress={() => void move(null)} style={[styles.action, styles.home]} />
              </>
            ) : (
              <Button label="Bring your unicorn" loading={saving} onPress={() => void move("unicorn")} style={[styles.action, styles.grow]} />
            )}
          </View>
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

const styles = StyleSheet.create({
  // design/places profile 23: "With you" at 424, the note 450, the reach 500, its track 530, the facts from 546, the
  // actions 692.
  note: { marginTop: 5, marginHorizontal: 24, minHeight: 38, lineHeight: 20 },
  growth: { marginTop: 11 },
  reachRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 24, marginBottom: 6 },
  facts: { marginTop: 8 },
  meadowActions: { marginTop: "auto", paddingTop: 8, flexDirection: "row", gap: 10 },
  action: { minHeight: 50 },
  // 05: "Reach level 5" 372 to 408, the line 412 to 456, the track at 486, its ends at 500.
  reach: { marginTop: 9, lineHeight: 36 },
  promise: { marginTop: -6, marginHorizontal: 14, minHeight: 44, lineHeight: 21 },
  track: { marginTop: 20, marginHorizontal: 2 },
  ends: { flexDirection: "row", justifyContent: "space-between", marginHorizontal: 2, marginTop: -2, minHeight: 30, alignItems: "center" },
  actions: { marginTop: "auto", flexDirection: "row", gap: 10 },
  grow: { flex: 1 },
  home: { width: 144, paddingHorizontal: 8 },
});
