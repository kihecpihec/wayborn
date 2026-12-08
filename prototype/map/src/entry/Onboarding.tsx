// M2 onboarding after sign-in (AUTH-11): ENT-06 Location, then the intro (ENT-07
// Lift the fog, ENT-11 Your world awaits). ENT-04 Username and ENT-05 Specialization
// are not M2 (display names: D15 / m2-work-plan; specialization: M3), and ENT-10
// explains territory capture (M4), so none of them is shown. See onboardingState.ts.
//
// Each step is a route in src/app/onboarding on a native stack. Finishing a step is
// saved with the account (AuthSession.completeStep) before the next step appears;
// finishing the last one makes the root layout open the app.
import * as Location from "expo-location";
import { locationUse, safetyLine } from "../locationExplanation";
import { router } from "expo-router";
import React, { useState, type ReactNode } from "react";
import { Image, StyleSheet, View, useWindowDimensions } from "react-native";
import { AppText, Button, Chip, PageDots, color, layout } from "../ui";
import { useAuthSession } from "./AuthSession";
import { PlacedAvatar, entryArt } from "./EntryArt";
import { EntryScaffold, FeatureRow, InlineLink, entryStyles, useDesignScale, useHeaderBottom } from "./EntryScaffold";

/** Card width and its scale against the 350 pt design card. */
function useCard(aspect: number) {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width, 430) - layout.screenMargin * 2;
  return { width: cardWidth, height: cardWidth / aspect, k: cardWidth / 350 };
}

/** One action at a time; the step stays busy until the next screen takes over. */
function useStepAction() {
  const [busy, setBusy] = useState(false);
  const run = (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    void action().catch(() => setBusy(false));
  };
  return { busy, run };
}

/** ENT-06 Location permissions. */
export function LocationRoute() {
  const { completeStep } = useAuthSession();
  const { busy, run } = useStepAction();
  const card = useCard(350 / 262);
  const next = async () => {
    await completeStep("location");
    // Replace: the explanation is finished, so swiping back does not return to it.
    router.replace("/onboarding/intro");
  };
  const allow = () =>
    run(async () => {
      try {
        // Permission only, on this device: no position is read and nothing about the
        // answer is stored with the account. A fix is taken only when the player starts
        // an adventure (LIFE-01, GPS rules); a refusal is handled there as before.
        await Location.requestForegroundPermissionsAsync();
      } catch {
        // The start flow asks again and explains a refusal.
      }
      await next();
    });
  return (
    <EntryScaffold backdrop={{ kind: "glow" }} testID="onboarding-location" bottomSpace={4}>
      <View style={[styles.column, { marginTop: 22 }]}>
        <AppText variant="onboardingTitle" accessibilityRole="header">
          Walk the world, privately.
        </AppText>
        <View style={{ marginTop: 8 }}>
          <StoryCard width={card.width} height={card.height}>
            <View
              style={[
                styles.pulse,
                { left: 197 * card.k, top: 98 * card.k, width: 92 * card.k, height: 30 * card.k },
              ]}
            />
            <PlacedAvatar x={192} y={62} k={card.k} />
            <Chip label="You are here" icon="location" iconTone="accent" style={styles.chipTop} />
          </StoryCard>
        </View>
        <View style={{ gap: 22, marginTop: 26 }}>
          <FeatureRow icon="walk" title={locationUse.title} detail={locationUse.detail} />
          <FeatureRow icon="shieldCheck" title="Your route stays private" detail="Friends see only zone snapshots you share." />
          <FeatureRow icon="settings" title="You stay in control" detail="Change it any time in your phone's Settings." />
        </View>
        <View style={styles.fill} />
        <Button label="Allow location access" icon="location" onPress={allow} loading={busy} style={{ marginTop: 24 }} />
        <InlineLink
          label="Not now"
          variant="quietLink"
          tone="textSecondary"
          align="center"
          disabled={busy}
          onPress={() => run(next)}
        />
      </View>
    </EntryScaffold>
  );
}

const TOTAL_PAGES = 2;

/** ENT-07 Lift the fog (intro page 1 of 2 in M2). */
export function IntroRoute() {
  const { completeStep } = useAuthSession();
  const { busy, run } = useStepAction();
  const card = useCard(350 / 336);
  // Skipping finishes onboarding; the root layout then opens the app.
  const skip = () => run(() => completeStep("intro"));
  return (
    <EntryScaffold
      backdrop={{ kind: "glow" }}
      testID="onboarding-intro-fog"
      bottomSpace={48}
      topRight={<InlineLink label="Skip" tone="textSecondary" onPress={skip} disabled={busy} accessibilityLabel="Skip intro" />}
    >
      <View style={[styles.column, { marginTop: 6 }]}>
        <StoryCard width={card.width} height={card.height}>
          <PlacedAvatar x={227} y={92} k={card.k} />
          <Chip label="Fog hides the unknown" icon="fogHidden" iconTone="textSecondary" style={styles.chipTop} />
          <Chip
            label="Discovered · yours forever"
            icon="compass"
            surface="gold"
            style={{ position: "absolute", left: 24 * card.k, top: 284 * card.k }}
          />
        </StoryCard>
        <View style={{ gap: 8, marginTop: 24 }}>
          <AppText variant="heroTitle" accessibilityRole="header">
            Lift the fog.
          </AppText>
          <AppText variant="introBody" tone="textSecondary">
            Walk and the map reveals itself. Everything you discover stays yours, forever.
          </AppText>
        </View>
        <View style={styles.fill} />
        <View style={styles.dots}>
          <PageDots total={TOTAL_PAGES} current={1} />
        </View>
        <Button label="Next" icon="arrowRight" onPress={() => router.push("/onboarding/world")} disabled={busy} />
      </View>
    </EntryScaffold>
  );
}

/** ENT-11 Your world awaits (intro page 2 of 2 in M2). Swipe back returns to page 1. */
export function WorldRoute() {
  const { completeStep } = useAuthSession();
  const { busy, run } = useStepAction();
  const k = useDesignScale();
  const headerBottom = useHeaderBottom();
  return (
    <EntryScaffold backdrop={{ kind: "stage", scene: "character" }} testID="onboarding-intro-world" bottomSpace={40}>
      {/* The design's "Trailkeeper · Walker" chip needs a display name and specialization (not M2). */}
      <View style={[styles.column, { marginTop: Math.max(0, 452 * k - headerBottom) }]}>
        <View style={{ gap: 8 }}>
          <AppText variant="entryTitle" align="center" accessibilityRole="header">
            Your world awaits.
          </AppText>
          <AppText variant="introBody" tone="textSecondary" align="center" style={{ paddingHorizontal: 10 }}>
            Fog covers the map. Every step reveals a little more.
          </AppText>
        </View>
        <View style={{ gap: 16, marginTop: 20 }}>
          <FeatureRow icon="shield" title={safetyLine} />
          <FeatureRow icon="verified" title="Panning the map earns nothing. Only real, valid movement counts." />
        </View>
        <View style={styles.fill} />
        {/* ENT-11 draws the dots 26 pt above the button (ENT-07: 34 pt). */}
        <View style={[styles.dots, { marginBottom: 26 }]}>
          <PageDots total={TOTAL_PAGES} current={2} />
        </View>
        <Button label="Enter the world" icon="compass" onPress={() => run(() => completeStep("intro"))} loading={busy} />
      </View>
    </EntryScaffold>
  );
}

/** Rounded illustration card over the onboarding map art (intro-fog.png, cover). */
function StoryCard({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  return (
    <View
      style={[styles.card, { width, height }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image source={entryArt.introFog} resizeMode="cover" style={{ width, height }} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flexGrow: 1 },
  card: {
    alignSelf: "center",
    borderRadius: 28,
    borderWidth: 1,
    borderColor: color.strokeSheet,
    overflow: "hidden",
    backgroundColor: color.backgroundDeep,
  },
  chipTop: { position: "absolute", left: 14, top: 14 },
  pulse: {
    position: "absolute",
    borderRadius: "50%",
    borderWidth: 3,
    borderStyle: "dashed",
    borderColor: color.locationPulse,
  },
  column: { ...entryStyles.body, gap: 0, flexGrow: 1 },
  dots: { alignItems: "center", marginTop: 12, marginBottom: 34 },
});
