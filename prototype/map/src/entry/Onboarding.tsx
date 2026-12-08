// M2 onboarding after sign-in (AUTH-11): ENT-06 Location, then the intro (ENT-07
// Lift the fog, ENT-11 Your world awaits). ENT-04 Username and ENT-05 Specialization
// are not M2 (display names: D15 / m2-work-plan; specialization: M3), and ENT-10
// explains territory capture (M4), so none of them is shown. See onboardingState.ts.
import * as Location from "expo-location";
import React, { useEffect, useState, type ReactNode } from "react";
import { Image, StyleSheet, View, useWindowDimensions } from "react-native";
import { AppText, Button, Chip, PageDots, color, layout } from "../ui";
import { PlacedAvatar, entryArt } from "./EntryArt";
import { EntryScaffold, FeatureRow, InlineLink, entryStyles, useDesignScale } from "./EntryScaffold";
import {
  nextOnboardingStep,
  recordStep,
  type LocationChoice,
  type OnboardingState,
  type OnboardingStep,
} from "./onboardingState";
import { readOnboarding, writeOnboarding } from "./onboardingStorage";

/**
 * Shows onboarding for this account until every M2 step is finished, then the app.
 * `loading` is shown while the stored progress is read (a local read, no network).
 */
export function OnboardingGate({
  accountId,
  loading,
  children,
}: {
  accountId: string;
  loading: ReactNode;
  children: ReactNode;
}) {
  const [state, setState] = useState<OnboardingState | null>(null);
  useEffect(() => {
    let current = true;
    void readOnboarding(accountId).then((value) => current && setState(value));
    return () => {
      current = false;
    };
  }, [accountId]);
  if (!state) return <>{loading}</>;
  const step = nextOnboardingStep(state);
  if (!step) return <>{children}</>;
  const record = async (done: OnboardingStep, result: LocationChoice | "done") => {
    const next = recordStep(state, done, result);
    await writeOnboarding(accountId, next);
    setState(next);
  };
  return step === "location" ? (
    <LocationStep onChoice={(choice) => record("location", choice)} />
  ) : (
    <Intro onDone={() => record("intro", "done")} />
  );
}

/** Card width and its scale against the 350 pt design card. */
function useCard(aspect: number) {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width, 430) - layout.screenMargin * 2;
  return { width: cardWidth, height: cardWidth / aspect, k: cardWidth / 350 };
}

/** ENT-06 Location permissions. */
function LocationStep({ onChoice }: { onChoice: (choice: LocationChoice) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const card = useCard(350 / 262);
  async function allow() {
    if (busy) return;
    setBusy(true);
    let choice: LocationChoice = "declined";
    try {
      // Permission only: no position is read here. A fix is taken only when the
      // player starts an adventure (LIFE-01, GPS rules).
      const permission = await Location.requestForegroundPermissionsAsync();
      choice = permission.granted ? "allowed" : "declined";
    } catch {
      choice = "declined";
    }
    await onChoice(choice);
  }
  return (
    <EntryScaffold backdrop={{ kind: "glow" }} testID="onboarding-location">
      <View style={[entryStyles.body, styles.fill, { marginTop: 22 }]}>
        <AppText variant="onboardingTitle" accessibilityRole="header">
          Walk the world, privately.
        </AppText>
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
        <View style={{ gap: 22, marginTop: 10 }}>
          <FeatureRow icon="walk" title="Only while you adventure" detail="Used when you start one, never to browse." />
          <FeatureRow icon="shieldCheck" title="Your route stays private" detail="Friends see only zone snapshots you share." />
          <FeatureRow icon="settings" title="You stay in control" detail="Change it any time in your phone's Settings." />
        </View>
        <View style={styles.fill} />
        <Button label="Allow location access" icon="location" onPress={() => void allow()} loading={busy} />
        <InlineLink
          label="Not now"
          variant="quietLink"
          tone="textSecondary"
          align="center"
          disabled={busy}
          onPress={() => {
            setBusy(true);
            void onChoice("postponed");
          }}
        />
      </View>
    </EntryScaffold>
  );
}

/** ENT-07 and ENT-11. ENT-10 (Close the loop) is M4 and is left out. */
function Intro({ onDone }: { onDone: () => Promise<void> }) {
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const finish = () => {
    if (busy) return;
    setBusy(true);
    void onDone();
  };
  return page === 1 ? (
    <IntroFog onNext={() => setPage(2)} onSkip={finish} busy={busy} />
  ) : (
    <IntroWorld onEnter={finish} busy={busy} />
  );
}

const TOTAL_PAGES = 2;

function IntroFog({ onNext, onSkip, busy }: { onNext: () => void; onSkip: () => void; busy: boolean }) {
  const card = useCard(350 / 336);
  return (
    <EntryScaffold
      backdrop={{ kind: "glow" }}
      testID="onboarding-intro-fog"
      topRight={<InlineLink label="Skip" tone="textSecondary" onPress={onSkip} disabled={busy} accessibilityLabel="Skip intro" />}
    >
      <View style={[entryStyles.body, styles.fill, { marginTop: 6 }]}>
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
        <View style={{ gap: 8, marginTop: 8 }}>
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
        <Button label="Next" icon="arrowRight" onPress={onNext} disabled={busy} />
      </View>
    </EntryScaffold>
  );
}

function IntroWorld({ onEnter, busy }: { onEnter: () => void; busy: boolean }) {
  const k = useDesignScale();
  return (
    <EntryScaffold backdrop={{ kind: "stage", scene: "character" }} testID="onboarding-intro-world">
      {/* The design's "Trailkeeper · Walker" chip needs a display name and specialization (not M2). */}
      <View style={[entryStyles.body, styles.fill, { marginTop: Math.max(0, 452 * k - 102) }]}>
        <View style={{ gap: 8 }}>
          <AppText variant="entryTitle" align="center" accessibilityRole="header">
            Your world awaits.
          </AppText>
          <AppText variant="introBody" tone="textSecondary" align="center" style={{ paddingHorizontal: 10 }}>
            Fog covers the map. Every step reveals a little more.
          </AppText>
        </View>
        <View style={{ gap: 16, marginTop: 4 }}>
          <FeatureRow icon="shield" title="Walk safely and respect private land." />
          <FeatureRow icon="verified" title="Panning the map earns nothing. Only real, valid movement counts." />
        </View>
        <View style={styles.fill} />
        <View style={styles.dots}>
          <PageDots total={TOTAL_PAGES} current={2} />
        </View>
        <Button label="Enter the world" icon="compass" onPress={onEnter} loading={busy} />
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
  dots: { alignItems: "center", paddingVertical: 14 },
});
