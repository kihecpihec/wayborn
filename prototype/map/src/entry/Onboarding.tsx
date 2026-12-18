// Onboarding after sign-in (AUTH-11, design/simplicity 41 to 44 and 61): name (step 1),
// specialization (new players only, step 2), location (step 3), then the two-page intro.
// See onboardingState.ts.
//
// Each step is a route in src/app/onboarding on a native stack. Finishing a step is
// saved with the account (AuthSession.completeStep) before the next step appears;
// finishing the last one makes the root layout open the app.
import * as Location from "expo-location";
import { locationUse, safetyLine } from "../location/locationExplanation";
import { markLocationExplained } from "../location/locationExplained";
import { router } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { SPECIALIZATIONS, defaultModeFor, specializationLabel, type Specialization } from "../activityMode";
import { saveFirstSpecialization } from "../specialization/storage";
import { DisplayNameForm } from "../territory/DisplayNameForm";
import { saveDisplayName } from "../territory/profileStorage";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { AppText, Button, Icon, ModeArt, ProgressTrack, color, haptics, layout, radius } from "../ui";
import { useAuthSession } from "./AuthSession";
import { entryArt } from "./EntryArt";
import { EntryScaffold, InlineLink, entryStyles, useHeaderBottom } from "./EntryScaffold";
import { useAreaHint } from "../scoreboard/useAreaHint";
import { StandingsArea } from "../scoreboard/StandingsScreens";
import { AccountProvider } from "../AccountContext";
import { scoreboardApi } from "../scoreboard/api";
import { countryName } from "../scoreboard/model";
import type { StandingsSettings } from "../scoreboard/types";

/** The starter look and scene a new player has before any choice. */
const STARTER = { head: "gold_cap", outfit: "trail_jacket", pack: "daypack" } as const;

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

/** "1 / 4", in the header's trailing corner (design/scoreboard adds step 4, where you play). */
function StepCount({ step }: { step: 1 | 2 | 3 | 4 }) {
  return (
    <AppText variant="cardTitle" tone="textSecondary" style={styles.stepCount} accessibilityLabel={`Step ${step} of 4`}>
      {step} / 4
    </AppText>
  );
}

function StepBar({ step }: { step: 1 | 2 | 3 | 4 }) {
  return <ProgressTrack value={step} max={4} label={`Step ${step} of 4`} />;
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
    <EntryScaffold backdrop={{ kind: "plain" }} testID="onboarding-username" topRight={<StepCount step={1} />} bottomSpace={18}>
      <View style={[styles.column, styles.stepped]}>
        <StepBar step={1} />
        <SceneShowcase containerStyle={styles.nameScene} look={STARTER} backdrop="sunward" />
        <View style={[styles.titles, styles.nameTitles]}>
          <AppText variant="entryTitle" accessibilityRole="header" style={styles.nameTitle}>
            Choose a name
          </AppText>
          <AppText variant="entrySubtitle" tone="textSecondary">
            Players who reveal your territory see this name.
          </AppText>
        </View>
        <View style={styles.nameForm}>
          <DisplayNameForm
            pinned
            icon="check"
            confirmLabel="Save name"
            save={(name) => (accountId ? saveDisplayName(accountId, name) : Promise.resolve({ status: "offline" as const }))}
            onSaved={() => run(next)}
          />
        </View>
        <View style={styles.later}>
          <InlineLink label="Choose a name later" variant="cardTitle" tone="textPrimary" align="center" disabled={busy} onPress={() => run(next)} />
        </View>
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
    <EntryScaffold backdrop={{ kind: "plain" }} testID="onboarding-specialization" topRight={<StepCount step={2} />} bottomSpace={18}>
      <View style={[styles.column, styles.stepped]}>
        <StepBar step={2} />
        <View style={[styles.titles, styles.travel]}>
          <AppText variant="entryTitle" accessibilityRole="header" style={styles.travelTitle}>
            How do you travel?
          </AppText>
          <AppText variant="entrySubtitle" tone="textSecondary">
            Your default for new adventures.
          </AppText>
        </View>
        <View accessibilityRole="radiogroup">
          {SPECIALIZATIONS.map((value) => {
            const active = value === chosen;
            return (
              <Pressable
                key={value}
                accessibilityRole="radio"
                aria-checked={active}
                accessibilityState={{ checked: active }}
                accessibilityLabel={specializationLabel(value)}
                disabled={busy}
                onPress={() => {
                  haptics.selection();
                  setChosen(value);
                }}
                style={({ pressed }) => [styles.choice, pressed && styles.pressed]}
              >
                <View style={styles.choiceArt}>
                  <ModeArt mode={defaultModeFor(value)} size={58} />
                </View>
                <AppText variant="subheading" style={styles.grow}>
                  {specializationLabel(value)}
                </AppText>
                <View style={[styles.radio, active && styles.radioActive]}>
                  {active && <Icon name="check" size={14} color={color.accent} />}
                </View>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.actions}>
          <Button label={`Continue as ${specializationLabel(chosen)}`} icon="arrowRight" onPress={keep} loading={busy} />
          <InlineLink label="Use Walker for now" variant="cardTitle" tone="textSecondary" align="center" disabled={busy} onPress={() => run(finish)} />
        </View>
      </View>
    </EntryScaffold>
  );
}

/** ENT-06 Location permissions. */
export function LocationRoute() {
  const { completeStep, choseSpecialization } = useAuthSession();
  const { busy, run } = useStepAction();
  const next = async () => {
    await completeStep("location");
    // Replace: the explanation is finished, so swiping back does not return to it.
    router.replace("/onboarding/area");
  };
  const allow = () =>
    run(async () => {
      await markLocationExplained(); // this screen is the explanation (ACCESS-04)
      try {
        // This step asks for permission only. The Map can show an idle position
        // later, but only an adventure records a track.
        await Location.requestForegroundPermissionsAsync();
      } catch {
        // The start flow asks again and explains a refusal.
      }
      await next();
    });
  return (
    <EntryScaffold
      backdrop={{ kind: "plain" }}
      testID="onboarding-location"
      bottomSpace={19}
      topRight={choseSpecialization ? <StepCount step={3} /> : undefined}
    >
      <View style={[styles.column, styles.stepped]}>
        {choseSpecialization ? <StepBar step={3} /> : null}
        <View style={styles.placeMap}>
          <MapCard aspect={350 / 233} />
        </View>
        <View style={[styles.titles, styles.placeTitles]}>
          <AppText variant="entryTitle" accessibilityRole="header" style={styles.placeTitle}>
            {locationUse.title}
          </AppText>
          <AppText variant="paragraph">
            Only adventures record your route, even with the screen locked. Your route stays private.
          </AppText>
        </View>
        <AppText variant="paragraph" tone="textSecondary" style={styles.sharing}>
          Friends see summaries and zone shapes by default. Change sharing in Settings.
        </AppText>
        <View style={styles.actions}>
          <Button label="Allow location access" icon="location" onPress={allow} loading={busy} />
          <InlineLink label="Not now" variant="rewardValue" tone="textPrimary" align="center" disabled={busy} onPress={() => run(next)} />
        </View>
      </View>
    </EntryScaffold>
  );
}

/**
 * Where do you play? (SCOREBOARD-20, design/scoreboard S17, S18 and S27). Suggest an area with permission and let the player choose.
 * The choice only opens the default boards: it never assigns captures or grants progress, and continuing without one is
 * always possible. Publication needs the separate agreement in Frontier.
 */
export function AreaRoute() {
  const { completeStep, choseSpecialization, accountId } = useAuthSession();
  const { busy, run } = useStepAction();
  const settings = useAreaSettings();
  const [choosing, setChoosing] = useState(false);
  const hint = useAreaHint(!!settings.value?.supported.length && !choosing && !settings.value.municipality);
  const suggestion = hint?.code && settings.value?.supported.includes(hint.country) ? hint : null;
  const [saveError, setSaveError] = useState(false);
  const next = (accept: boolean) =>
    run(async () => {
      if (accept && accountId && suggestion?.code) {
        const response = await scoreboardApi(accountId).select(suggestion.country, suggestion.code);
        if (response?.status !== "ok") {
          setSaveError(true);
          return;
        }
      }
      await completeStep("area");
      router.replace("/onboarding/intro");
    });
  const supported = settings.value?.supported ?? [];
  const chosen = settings.value?.municipalityLabel;
  return (
    <EntryScaffold
      backdrop={{ kind: "plain" }}
      testID="onboarding-area"
      bottomSpace={19}
      topRight={choseSpecialization ? <StepCount step={4} /> : undefined}
    >
      <View style={[styles.column, styles.stepped]}>
        {choseSpecialization ? <StepBar step={4} /> : null}
        {choosing ? (
          <View style={styles.areaPicker}>
            {accountId && (
              <AccountProvider userId={accountId}>
                <StandingsArea
                  onDone={() => {
                    setChoosing(false);
                    settings.reload();
                  }}
                />
              </AccountProvider>
            )}
          </View>
        ) : (
          <>
            <View style={styles.placeMap}>
              <MapCard aspect={350 / 200} />
            </View>
            <View style={[styles.titles, styles.placeTitles]}>
              <AppText variant="entryTitle" accessibilityRole="header" style={styles.placeTitle}>
                Where do you play?
              </AppText>
              <AppText variant="paragraph">
                {suggestion
                  ? "From your location. Points count where you capture territory."
                  : hint
                    ? "Standings aren’t available in " + countryName(hint.country) + " yet. You can still browse Slovenia."
                    : "Choose a country, then a municipality. You don’t need location access."}
              </AppText>
            </View>
            {settings.value === undefined ? null : supported.length ? (
              <View style={styles.areaRows}>
                <AreaRow
                  label="Country"
                  value={
                    supported.length === 1
                      ? countryName(supported[0])
                      : settings.value?.country
                        ? countryName(settings.value.country)
                        : "Choose country"
                  }
                  onPress={() => setChoosing(true)}
                />
                <AreaRow
                  label="Municipality"
                  value={chosen ?? suggestion?.label ?? "Choose municipality"}
                  onPress={() => setChoosing(true)}
                  testID="onboarding-area-pick"
                />
              </View>
            ) : (
              <AppText variant="paragraph" tone="textSecondary">
                Standings aren’t available in your country yet. You can still explore and capture, and choose an area later in Settings.
              </AppText>
            )}
            <View style={styles.actions}>
              {saveError && <AppText tone="textDanger">Couldn’t save your area. Try again or choose later.</AppText>}
              <Button label="Continue" icon="check" onPress={() => next(true)} loading={busy} testID="onboarding-area-continue" />
              {supported.length > 0 && !chosen && (
                <InlineLink
                  label="Choose later"
                  variant="rewardValue"
                  tone="textPrimary"
                  align="center"
                  disabled={busy}
                  onPress={() => next(false)}
                />
              )}
            </View>
          </>
        )}
      </View>
    </EntryScaffold>
  );
}

function useAreaSettings() {
  const account = useAuthSession().accountId;
  const [value, set] = useState<StandingsSettings | null | undefined>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    if (!account) return;
    void scoreboardApi(account).settings().then((s) => live && set(s));
    return () => { live = false; };
  }, [account, attempt]);
  return { value, reload: () => setAttempt((n) => n + 1) };
}

/** ENT-07 Lift the fog (intro page 1 of 2 in M2). */
export function IntroRoute() {
  const { completeStep } = useAuthSession();
  const { busy, run } = useStepAction();
  // Skipping finishes onboarding; the root layout then opens the app.
  const skip = () => run(() => completeStep("intro"));
  return (
    <EntryScaffold
      backdrop={{ kind: "plain" }}
      testID="onboarding-intro-fog"
      bottomSpace={18}
      topRight={(
        <View style={styles.skip}>
          <InlineLink label="Skip" variant="cardTitle" onPress={skip} disabled={busy} accessibilityLabel="Skip intro" />
        </View>
      )}
    >
      <View style={[styles.column, styles.fog]}>
        <MapCard aspect={350 / 260} />
        <View style={[styles.centred, styles.fogWords]}>
          <AppText variant="heroTitle" accessibilityRole="header" align="center" style={styles.fogTitle}>
            Lift the fog
          </AppText>
          <AppText variant="rewardValue" tone="textSecondary" align="center">
            {"Walk, run or cycle to reveal the map.\nYour discoveries stay visible."}
          </AppText>
        </View>
        <View style={styles.actions}>
          <Button label="Next" icon="arrowRight" onPress={() => router.push("/onboarding/world")} disabled={busy} />
        </View>
      </View>
    </EntryScaffold>
  );
}

/** ENT-11 Your world awaits (intro page 2 of 2 in M2). Swipe back returns to page 1. */
export function WorldRoute() {
  const { completeStep } = useAuthSession();
  const { busy, run } = useStepAction();
  const { height } = useWindowDimensions();
  const headerBottom = useHeaderBottom();
  return (
    <EntryScaffold backdrop={{ kind: "plain" }} testID="onboarding-intro-world" bottomSpace={31}>
      <View style={[styles.column, { marginTop: Math.max(0, Math.min(101, height * 0.12) - headerBottom) }]}>
        <SceneShowcase bleed look={STARTER} backdrop="sunward" />
        <View style={[styles.centred, styles.markWords]}>
          <AppText variant="entryTitle" align="center" accessibilityRole="header" style={styles.markTitle}>
            Make your mark
          </AppText>
          <AppText variant="cardTitle" align="center">
            Close a loop to claim territory. Ownership can change. Discoveries stay yours.
          </AppText>
        </View>
        <View style={styles.safety} accessible accessibilityLabel={safetyLine}>
          <Icon name="shield" size={21} color={color.accent} />
          <AppText variant="rowValue" tone="textSecondary" style={styles.grow}>{safetyLine}</AppText>
        </View>
        <View style={styles.actions}>
          <Button label="Enter the world" icon="compass" onPress={() => run(() => completeStep("intro"))} loading={busy} />
        </View>
      </View>
    </EntryScaffold>
  );
}

/** Rounded illustration card: the onboarding map art (intro-fog.png, cover). */
function MapCard({ aspect }: { aspect: number }): ReactNode {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width, 430) - layout.screenMargin * 2;
  return (
    <View style={[styles.card, { width: cardWidth, height: cardWidth / aspect }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={entryArt.introFog} resizeMode="cover" style={{ width: cardWidth, height: cardWidth / aspect }} />
    </View>
  );
}

function AreaRow({ label, value, onPress, testID }: { label: string; value: string; onPress: () => void; testID?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${value}`} testID={testID} onPress={onPress} style={styles.areaRow}>
      <View style={styles.grow}>
        <AppText variant="captionStrong" tone="textSecondary">{label}</AppText>
        <AppText variant="cardTitle">{value}</AppText>
      </View>
      <Icon name="chevronRight" size={18} color={color.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  column: { ...entryStyles.body, gap: 20, flexGrow: 1 },
  stepped: { marginTop: 12 },
  fog: { marginTop: 48, gap: 40 },
  titles: { gap: 12 },
  // Spacing and title sizes from the approved frames 41 to 44 and 61.
  nameScene: { marginTop: 5 },
  nameTitles: { marginTop: 12, gap: 15 },
  nameTitle: { fontSize: 27, lineHeight: 35 },
  nameForm: { flexGrow: 1, marginTop: 23 },
  later: { marginTop: 3 },
  travel: { marginTop: 36, marginBottom: 10, gap: 20 },
  travelTitle: { fontSize: 29, lineHeight: 37 },
  placeMap: { marginTop: 9 },
  placeTitles: { marginTop: 2, gap: 27 },
  placeTitle: { fontSize: 25, lineHeight: 32 },
  sharing: { marginTop: 27 },
  centred: { gap: 24, paddingTop: 16, alignItems: "center" },
  fogWords: { paddingTop: 22, gap: 42 },
  fogTitle: { fontSize: 31, lineHeight: 40 },
  markWords: { paddingTop: 32, gap: 34 },
  markTitle: { fontSize: 30, lineHeight: 38 },
  actions: { marginTop: "auto", gap: 23, alignSelf: "stretch" },
  skip: { marginTop: 12, marginLeft: "auto" },
  areaPicker: { flex: 1, marginTop: 16 },
  areaRows: { gap: 12, marginTop: 20 },
  areaRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, paddingHorizontal: 18, borderRadius: 18, backgroundColor: color.surfaceRaised },
  stepCount: { minWidth: layout.glassButtonSize, textAlign: "right", marginLeft: "auto", marginTop: 14 },
  card: { alignSelf: "center", borderRadius: radius.card, overflow: "hidden", backgroundColor: color.backgroundDeep },
  choice: { flexDirection: "row", alignItems: "center", gap: 19, minHeight: 102, paddingRight: 9 },
  choiceArt: { width: 72, alignItems: "center", marginLeft: -2, marginRight: 2 },
  grow: { flex: 1 },
  pressed: { opacity: 0.82 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: color.textSecondary, alignItems: "center", justifyContent: "center" },
  radioActive: { borderColor: color.accent },
  safety: { flexDirection: "row", alignItems: "flex-start", gap: 14, paddingTop: 56, paddingHorizontal: 2 },
});
