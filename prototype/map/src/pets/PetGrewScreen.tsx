// design/pets T12: adventures together widened the unicorn's reach. Shown once for each new reach; closing it marks it seen.
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useEconomy } from "../economy/EconomyProvider";
import { Reveal } from "../progression/parts";
import { AppText, Button, Icon, PlaceThemeProvider, Tap, color, haptics, layout, placeThemes } from "../ui";
import { grownPet, kmToGrow, kmTogether } from "./model";
import { PetHero } from "./PetArt";
import { PetFact } from "./PetFact";

export function PetGrewScreen() {
  const router = useRouter();
  const { pets, pet, backdrop, seeGrowth } = useEconomy();
  // What is on screen stays put when the next answer already counts it as seen.
  const [growth] = useState(() => grownPet(pets));
  const reachM = growth?.reachM;
  useEffect(() => {
    if (!pet || !reachM) return;
    haptics.confirmed();
    // Any way of leaving (button, close, swipe) marks exactly what was shown.
    return () => seeGrowth(pet, reachM);
  }, [pet, reachM, seeGrowth]);
  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));
  if (!growth) return null;
  const more = kmToGrow(growth);
  return (
    <PlaceThemeProvider place="meadow">
    <SafeAreaView style={styles.safe} testID="pet-grew">
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.close}>
          <Tap press="control" accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} onPress={close}>
            <Icon name="close" size={21} color={color.textPrimary} />
          </Tap>
        </View>
        <AppText variant="playerName" tone="textAccent" align="center" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={styles.title}>
          Your unicorn grew!
        </AppText>
        <AppText variant="explanation" tone="textSecondary" align="center" style={styles.together}>{`${kmTogether(growth)} together`}</AppText>
        <View style={styles.scene}>
          <PetHero backdrop={backdrop} />
          <Reveal />
        </View>
        <AppText variant="title" align="center" style={styles.reach} testID="pet-grew-reach">{`Reach ${growth.reachM} m`}</AppText>
        <View style={styles.facts}>
          <PetFact icon="reach" label="Before" value={`${growth.seenReachM} m`} quiet last={!more} />
          {more ? (
            <>
              <PetFact icon="walk" label={`Next: ${growth.reachM + 1} m`} value={`${more} more`} />
              <PetFact icon="flag" label="Fully grown" value={`${growth.maxReachM} m`} last />
            </>
          ) : null}
        </View>
      </ScrollView>
      <View style={styles.actions}>
        <Button label="Continue" onPress={close} testID="pet-grew-continue" />
      </View>
    </SafeAreaView>
    </PlaceThemeProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: placeThemes.meadow.background },
  // As design/pets 01: the title 74 to 124, the line 122 to 146, the scene at 156, the reach 422 to 466, the facts from
  // 492 and the action at 682.
  content: { paddingHorizontal: layout.screenMargin, paddingBottom: 20, gap: 14 },
  close: { alignItems: "flex-end", paddingTop: 14, marginRight: 4 },
  title: { marginTop: -28, marginHorizontal: 16, lineHeight: 50 },
  together: { marginTop: -16, lineHeight: 24 },
  scene: { marginTop: -4 },
  reach: { marginTop: 8, lineHeight: 44 },
  facts: { marginTop: 11 },
  actions: { paddingHorizontal: layout.screenMargin, paddingBottom: 74 },
});
