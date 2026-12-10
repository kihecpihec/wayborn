// Onboarding after sign-in (AUTH-11): ENT-05 Specialization (new players only, M3), ENT-06
// Location, then the intro (ENT-07 Lift the fog, ENT-11 Your world awaits). ENT-04 Username is
// not built yet (display names: D15), and ENT-10 explains territory capture (M4), so neither is
// shown. See onboardingState.ts.
//
// Each step is a route in src/app/onboarding on a native stack. Finishing a step is
// saved with the account (AuthSession.completeStep) before the next step appears;
// finishing the last one makes the root layout open the app.
import * as Location from "expo-location";
import { locationUse, safetyLine } from "../locationExplanation";
import { markLocationExplained } from "../locationExplained";
import { router } from "expo-router";
import React, { useState, type ReactNode } from "react";
import { Image, Pressable, StyleSheet, View, useWindowDimensions, type ImageSourcePropType } from "react-native";
import { SPECIALIZATIONS, defaultModeFor, modeLabel, specializationLabel, type Specialization } from "../activityMode";
import { saveFirstSpecialization } from "../specialization/storage";
import { DisplayNameForm } from "../territory/DisplayNameForm";
import { saveDisplayName } from "../territory/profileStorage";
import { AppText, Button, Chip, Icon, PageDots, color, haptics, layout, radius } from "../ui";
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

// The activity pictograms on the ENT-05 tiles (the same files the mode chooser uses).
const specializationArt: Record<Specialization, ImageSourcePropType> = {
  walker: require("../../assets/ui/mode-walk.png"),
  runner: require("../../assets/ui/mode-run.png"),
  cyclist: require("../../assets/ui/mode-cycle.png"),
};

/** "Step 1 of 3" with its bar (username, specialization, location). */
function StepBar({ step }: { step: 1 | 2 | 3 }) {
  return (
    <View style={styles.stepBar} accessible={false}>
      {[1, 2, 3].map((n) => (
        <View key={n} style={[styles.stepSegment, n <= step && styles.stepDone]} />
      ))}
    </View>
  );
}

function StepCount({ step }: { step: 1 | 2 | 3 }) {
  return (
    <AppText variant="footnote" tone="textSecondary" style={styles.stepCount}>
      Step {step} of 3
    </AppText>
  );
}

/** ENT-04 Choose username (new players only, D22). The name is what territory shows. */
export function UsernameRoute() {
  const { accountId, completeStep } = useAuthSession();
  const { busy, run } = useStepAction();
  const next = async () => {
    await completeStep("username");
    router.replace("/onboarding/specialization");
  };
  return (
    <EntryScaffold
      backdrop={{ kind: "glow" }}
      testID="onboarding-username"
      topCenter={<StepBar step={1} />}
      topRight={<StepCount step={1} />}
      bottomSpace={4}
    >
      <View style={[styles.column, { marginTop: 22, gap: 18 }]}>
        <AppText variant="entryTitle" accessibilityRole="header">
          What will the world call you?
        </AppText>
        <DisplayNameForm
          confirmLabel="That's me"
          save={(name) => (accountId ? saveDisplayName(accountId, name) : Promise.resolve({ status: "offline" as const }))}
          onSaved={() => run(next)}
        />
        <View style={styles.fill} />
        <InlineLink
          label="Choose a name later"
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

/** ENT-05 Choose specialization (new players only). */
export function SpecializationRoute() {
  const { accountId, completeStep } = useAuthSession();
  const { busy, run } = useStepAction();
  const [chosen, setChosen] = useState<Specialization>("walker");
  const finish = async () => {
    await completeStep("specialization");
    router.replace("/onboarding/location");
  };
  const keep = () =>
    run(async () => {
      if (accountId) await saveFirstSpecialization(accountId, chosen);
      await finish();
    });
  return (
    <EntryScaffold
      backdrop={{ kind: "glow" }}
      testID="onboarding-specialization"
      topCenter={<StepBar step={2} />}
      topRight={<StepCount step={2} />}
      bottomSpace={4}
    >
      <View style={[styles.column, { marginTop: 22 }]}>
        <View style={{ gap: 7 }}>
          <AppText variant="entryTitle" accessibilityRole="header">
            Find your stride.
          </AppText>
          <AppText variant="entrySubtitle" tone="textSecondary">
            Choose how you like to move.
          </AppText>
        </View>
        <View accessibilityRole="radiogroup" style={styles.choices}>
          {SPECIALIZATIONS.map((value) => {
            const active = value === chosen;
            const activity = `Default activity: ${modeLabel(defaultModeFor(value))}`;
            return (
              <Pressable
                key={value}
                accessibilityRole="radio"
                aria-checked={active}
                accessibilityLabel={`${specializationLabel(value)}. ${activity}`}
                disabled={busy}
                onPress={() => {
                  haptics.selection();
                  setChosen(value);
                }}
                style={({ pressed }) => [styles.choice, active && styles.choiceActive, pressed && { opacity: 0.85 }]}
              >
                <Image source={specializationArt[value]} style={styles.choiceArt} resizeMode="stretch" />
                <View style={styles.choiceText}>
                  <AppText variant="cardTitle" tone={active ? "textAccent" : "textPrimary"}>
                    {specializationLabel(value)}
                  </AppText>
                  <AppText variant="featureDetail" tone="textSecondary">
                    {activity}
                  </AppText>
                </View>
                <View style={[styles.radio, active && styles.radioActive]}>
                  {active && <Icon name="check" size={16} color={color.textOnGold} />}
                </View>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.note} accessible>
          <View style={styles.noteTile}>
            <Icon name="switch" size={20} color={color.accent} />
          </View>
          <View style={styles.choiceText}>
            <AppText variant="featureTitle">Change it any time</AppText>
            <AppText variant="featureDetail" tone="textSecondary">
              In Profile settings. It sets your default activity only. Rewards, limits and progress stay the same.
            </AppText>
          </View>
        </View>
        <View style={styles.fill} />
        <Button label={`Continue as ${specializationLabel(chosen)}`} icon="arrowRight" onPress={keep} loading={busy} style={{ marginTop: 20 }} />
        <InlineLink
          label="Skip for now · you will start as Walker"
          variant="quietLink"
          tone="textSecondary"
          align="center"
          disabled={busy}
          onPress={() => run(finish)}
        />
      </View>
    </EntryScaffold>
  );
}

/** ENT-06 Location permissions. */
export function LocationRoute() {
  const { completeStep, choseSpecialization } = useAuthSession();
  const { busy, run } = useStepAction();
  const card = useCard(350 / 262);
  const next = async () => {
    await completeStep("location");
    // Replace: the explanation is finished, so swiping back does not return to it.
    router.replace("/onboarding/intro");
  };
  const allow = () =>
    run(async () => {
      await markLocationExplained(); // this screen is the explanation (ACCESS-04)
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
    <EntryScaffold
      backdrop={{ kind: "glow" }}
      testID="onboarding-location"
      bottomSpace={4}
      topCenter={choseSpecialization ? <StepBar step={3} /> : undefined}
      topRight={choseSpecialization ? <StepCount step={3} /> : undefined}
    >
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
  stepBar: { flexDirection: "row", gap: 6 },
  stepSegment: { width: 34, height: 5, borderRadius: 3, backgroundColor: color.strokeCard },
  stepDone: { backgroundColor: color.accent },
  stepCount: { minWidth: layout.glassButtonSize, textAlign: "right" },
  choices: { gap: 12, marginTop: 24 },
  choice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    padding: 11,
    paddingRight: 17,
    borderRadius: radius.card,
    borderWidth: 1.5,
    borderColor: color.strokeCard,
    backgroundColor: color.surfaceRaised,
  },
  choiceActive: { borderColor: color.accent, backgroundColor: color.accentTint },
  choiceArt: { width: 80, height: 80, borderRadius: radius.tile },
  choiceText: { flex: 1, gap: 3 },
  radio: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: color.strokeCard,
    alignItems: "center",
    justifyContent: "center",
  },
  radioActive: { borderColor: color.accent, backgroundColor: color.accent },
  note: {
    flexDirection: "row",
    gap: 14,
    padding: 16,
    marginTop: 22,
    borderRadius: radius.card,
    backgroundColor: color.surfaceRaised,
  },
  noteTile: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: color.accentTint,
    alignItems: "center",
    justifyContent: "center",
  },
});
