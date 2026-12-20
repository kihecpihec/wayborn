// Onboarding after sign-in (AUTH-11, design/journeys 41 to 44 and 61): name (step 1),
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
import { Image, StyleSheet, View, useWindowDimensions, type ImageSourcePropType } from "react-native";
import { specializationLabel, type Specialization } from "../activityMode";
import { saveFirstSpecialization } from "../specialization/storage";
import { TRAVEL_CHOICES } from "../specialization/choices";
import { DisplayNameForm } from "../territory/DisplayNameForm";
import { saveDisplayName } from "../territory/profileStorage";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { AppText, Button, ChoiceRows, FlatRow, Icon, InfoNotice, LandscapeHero, color, layout, radius } from "../ui";
import { useAuthSession } from "./AuthSession";
import { entryArt } from "./EntryArt";
import { EntryScaffold, FooterAction, InlineLink, SetupHeader, entryStyles } from "./EntryScaffold";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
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



/** ENT-04 Choose username (new players only, D22), design/journeys 41. The name is what territory shows. */
export function UsernameRoute() {
  const { accountId, completeStep } = useAuthSession();
  const { busy, run } = useStepAction();
  const next = async () => {
    await completeStep("username");
    router.replace("/onboarding/specialization");
  };
  return (
    // Placed from the top; the small bottom space keeps it fixed under a 59 pt status bar too.
    <EntryScaffold backdrop={{ kind: "plain" }} bare testID="onboarding-username" bottomSpace={4}>
      <View style={styles.page}>
        <SetupHeader step={1} />
        <SceneShowcase bleed cell={6} containerStyle={styles.nameScene} look={STARTER} backdrop="sunward" />
        <AppText variant="setupTitle" align="center" accessibilityRole="header" style={styles.nameTitle}>
          Choose a name
        </AppText>
        <AppText variant="explanation" tone="textSecondary" align="center" style={styles.nameLine}>
          Players who reveal your territory can see your name.
        </AppText>
        <View style={styles.nameForm}>
          <DisplayNameForm
            pinned
            confirmLabel="Save name"
            save={(name) => (accountId ? saveDisplayName(accountId, name) : Promise.resolve({ status: "offline" as const }))}
            onSaved={() => run(next)}
          />
        </View>
        <FooterAction label="Choose later" disabled={busy} onPress={() => run(next)} style={styles.nameLater} />
      </View>
    </EntryScaffold>
  );
}

/** Travel rows of design/journeys 42: the specialization's icon, its name and a check on the chosen one. */

/** ENT-05 Choose specialization (new players only), design/journeys 42. */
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
    <EntryScaffold backdrop={{ kind: "plain" }} bare testID="onboarding-specialization" bottomSpace={15}>
      <View style={styles.page}>
        <SetupHeader step={2} />
        <LandscapeHero source={BACKDROP_STILLS.harvest} height={193} fadeTop={73.3} fadeBottom={96.5} style={styles.travelArt}>
          <Image source={entryArt.character} resizeMode="stretch" style={[styles.travelFigure, { imageRendering: "pixelated" } as object]} />
        </LandscapeHero>
        <AppText variant="choiceHeading" align="center" accessibilityRole="header" style={styles.travelTitle}>
          How do you travel?
        </AppText>
        <AppText variant="explanation" tone="textSecondary" align="center" style={styles.travelLine}>
          Your default for new adventures.
        </AppText>
        <View style={styles.travelRows}>
          <ChoiceRows options={TRAVEL_CHOICES} value={chosen} onChange={setChosen} disabled={busy} />
        </View>
        <View style={styles.travelActions}>
          <Button label={`Continue as ${specializationLabel(chosen)}`} onPress={keep} loading={busy} />
          <FooterAction label="Use Walker for now" disabled={busy} onPress={() => run(finish)} style={styles.footerGap} />
        </View>
      </View>
    </EntryScaffold>
  );
}

/** ENT-06 Location permissions, design/journeys 43. */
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
    <EntryScaffold backdrop={{ kind: "plain" }} bare testID="onboarding-location" bottomSpace={12}>
      <View style={styles.page}>
        {/* A player who onboarded before M3 has no specialization step, so no step count. */}
        {choseSpecialization ? <SetupHeader step={3} /> : <View style={styles.setupSpace} />}
        <MapCard aspect={350 / 245} style={styles.placeCard} />
        <AppText variant="promptTitle" align="center" accessibilityRole="header" style={styles.placeTitle}>
          {locationUse.title}
        </AppText>
        <AppText variant="explanation" tone="textSecondary" style={styles.placeLine}>
          Only adventures record your route, even with the screen locked. Your route stays private.
        </AppText>
        <View style={styles.notice}>
          <InfoNotice icon="friends" iconColor={color.success} minHeight={78} text="Friends can see summaries and zone shapes by default. Change this in Settings." />
        </View>
        <View style={styles.placeActions}>
          <Button label="Allow location access" icon="locate" onPress={allow} loading={busy} />
          <FooterAction label="Not now" disabled={busy} onPress={() => run(next)} style={styles.notNow} />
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
  // S18: the location is in a country without standings yet.
  const abroad = hint && !settings.value?.supported.includes(hint.country) ? hint : null;
  const home = supported.length === 1 ? countryName(supported[0]) : settings.value?.country ? countryName(settings.value.country) : null;
  if (choosing)
    return (
      <EntryScaffold backdrop={{ kind: "plain" }} testID="onboarding-area" bottomSpace={19}>
        <View style={[styles.column, styles.stepped]}>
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
        </View>
      </EntryScaffold>
    );
  // design/journeys S17, S27, S18: the step at 68, the explorer in Sunward at 128, the title at 369, the line at 421,
  // the rows from 510, the suggestion under them, Continue at 698 and Choose later at 762.
  return (
    <EntryScaffold backdrop={{ kind: "plain" }} bare testID="onboarding-area" bottomSpace={12}>
      <View style={styles.page}>
        {choseSpecialization ? <SetupHeader step={4} /> : <View style={styles.setupSpace} />}
        <LandscapeHero source={BACKDROP_STILLS.sunward} height={250} fadeTop={95} fadeBottom={125} style={styles.areaArt}>
          <Image source={entryArt.character} resizeMode="stretch" style={[styles.areaFigure, { imageRendering: "pixelated" } as object]} />
        </LandscapeHero>
        <AppText variant="setupTitle" accessibilityRole="header" style={styles.areaTitle}>
          Where do you play?
        </AppText>
        <View style={styles.areaLine}>
          <AppText variant="explanation" tone="textSecondary">
            {suggestion || abroad
              ? "Choose which standings open first. You score where you capture territory."
              : "Choose a country, then a municipality. You can do this without sharing your location."}
          </AppText>
        </View>
        {settings.value === undefined ? null : supported.length ? (
          <View style={styles.areaRows}>
            <FlatRow ruled height={61} icon="globe" title="Country" value={abroad ? countryName(abroad.country) : (home ?? "Choose country")}
              onPress={() => setChoosing(true)} testID="onboarding-area-country" />
            {abroad ? null : (
              <FlatRow ruled height={61} icon="location" title="Municipality" value={chosen ?? suggestion?.label ?? "Choose"}
                onPress={() => setChoosing(true)} testID="onboarding-area-pick" accessibilityLabel={`Municipality, ${chosen ?? suggestion?.label ?? "not chosen"}`} />
            )}
            {(suggestion && !chosen) || abroad ? (
              <View style={abroad ? styles.suggestedAbroad : styles.suggested}>
                <Icon name="locate" size={17} color={color.success} />
                <AppText variant="suggested" tone="textSuccess">Suggested from your location</AppText>
              </View>
            ) : null}
            {abroad ? (
              <View style={styles.abroadNote}>
                <AppText variant="explanation" tone="textSecondary">
                  {`${countryName(abroad.country)} has no standings yet. You can still explore, capture and browse ${countryName(supported[0])}.`}
                </AppText>
              </View>
            ) : null}
          </View>
        ) : (
          <AppText variant="explanation" tone="textSecondary" style={styles.areaRows}>
            Standings aren’t available in your country yet. You can still explore and capture, and choose an area later in Settings.
          </AppText>
        )}
        <View style={styles.areaActions}>
          {saveError && <AppText tone="textDanger" style={styles.saveError}>Couldn’t save your area. Try again or choose later.</AppText>}
          <Button label="Continue" onPress={() => next(true)} loading={busy} testID="onboarding-area-continue" />
          {supported.length > 0 && !chosen ? (
            <FooterAction label="Choose later" disabled={busy} onPress={() => next(false)} style={styles.chooseLater} />
          ) : null}
        </View>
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

/** ENT-07 Lift the fog (intro page 1 of 2), design/journeys 61. */
export function IntroRoute() {
  const { completeStep } = useAuthSession();
  const { busy, run } = useStepAction();
  // Skipping finishes onboarding; the root layout then opens the app.
  const skip = () => run(() => completeStep("intro"));
  return (
    <EntryScaffold backdrop={{ kind: "plain" }} bare testID="onboarding-intro-fog" bottomSpace={18}>
      <View style={styles.page}>
        <View style={styles.introTop}>
          <InlineLink label="Skip" variant="rewardTitle" onPress={skip} disabled={busy} accessibilityLabel="Skip intro" />
        </View>
        <IntroBody art={entryArt.introFog} title="Lift the fog" line="Walk, run or cycle to reveal the world. The places you discover stay visible." />
        <View style={styles.introActions}>
          <Button label="Next" icon="arrowRight" onPress={() => router.push("/onboarding/world")} disabled={busy} />
        </View>
      </View>
    </EntryScaffold>
  );
}

/** ENT-11 Make your mark (intro page 2 of 2), design/journeys 44. Swipe back returns to page 1. */
export function WorldRoute() {
  const { completeStep } = useAuthSession();
  const { busy, run } = useStepAction();
  return (
    <EntryScaffold backdrop={{ kind: "plain" }} bare testID="onboarding-intro-world" bottomSpace={18}>
      <View style={styles.page}>
        <View style={styles.introTop} />
        <IntroBody art={entryArt.introCapture} title="Make your mark" line="Close a loop to claim territory. Ownership can change. Discoveries stay yours." />
        <AppText variant="introNote" tone="textSecondary" align="center" style={styles.safety}>
          {safetyLine}
        </AppText>
        <View style={styles.introActions}>
          <Button label="Enter the world" icon="compass" onPress={() => run(() => completeStep("intro"))} loading={busy} />
        </View>
      </View>
    </EntryScaffold>
  );
}

/** The intro pages' full-width art (390 × 328 at 126, fading at both ends), title and sentence. */
function IntroBody({ art, title, line }: { art: ImageSourcePropType; title: string; line: string }) {
  return (
    <>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <LandscapeHero source={art} height={328} fadeTop={55} fadeBottom={88} style={styles.introArt} />
      </View>
      <AppText variant="introTitle" align="center" accessibilityRole="header" style={styles.introTitle}>
        {title}
      </AppText>
      <AppText variant="introLine" align="center" style={styles.introLine}>
        {line}
      </AppText>
    </>
  );
}

/** Rounded illustration card: the onboarding map art (intro-fog.png, cover), 350 pt wide at 390. */
function MapCard({ aspect, style }: { aspect: number; style?: object }): ReactNode {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width, 430) - layout.screenMargin * 2;
  return (
    <View style={[styles.card, { width: cardWidth, height: cardWidth / aspect }, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={entryArt.introFog} resizeMode="cover" style={[{ width: cardWidth, height: cardWidth / aspect }, { imageRendering: "pixelated" } as object]} />
    </View>
  );
}


// Positions from the 390 × 844 frames of design/journeys page 05, measured from the bottom of the
// frame's 48 pt status area: the setup label at 68, its segments at 98. Actions sit at the bottom
// (their frame position on an iPhone 14); the space above them shrinks first on smaller screens.
const styles = StyleSheet.create({
  page: { ...entryStyles.body, gap: 0, flexGrow: 1 },
  setupSpace: { height: 55 },
  footerGap: { marginTop: 16 },
  // 41: scene at 133, title at 405, line at 454 (57 pt box), field label at 533, "Choose later" at 751.
  nameScene: { marginTop: 30 },
  nameTitle: { marginTop: 28.2, lineHeight: 45 },
  nameLine: { marginTop: 4, lineHeight: 18, paddingVertical: 10.5, paddingHorizontal: 2 },
  nameForm: { marginTop: 22 },
  nameLater: { marginTop: 14 },
  // 42: harvest at 123 (193 tall), the explorer at 188, title at 322, line at 371, rows at 438, 505, 572,
  // the button at 681 and "Use Walker for now" at 751.
  travelArt: { marginTop: 20 },
  travelFigure: { position: "absolute", top: 65, left: "50%", marginLeft: -41.3, width: 82.6, height: 102 },
  travelTitle: { marginTop: 6, lineHeight: 44 },
  travelLine: { marginTop: 5, lineHeight: 32 },
  travelRows: { marginTop: 35 },
  travelActions: { marginTop: "auto", paddingTop: 24 },
  // 43: card at 132, title at 409, explanation at 471 (75 pt box), notice at 566, button at 687, "Not now" at 754.
  placeCard: { marginTop: 29, borderRadius: 18 },
  placeTitle: { marginTop: 32, lineHeight: 40 },
  placeLine: { marginTop: 22, lineHeight: 18, paddingVertical: 19.5, paddingHorizontal: 2 },
  notice: { marginTop: 20 },
  placeActions: { marginTop: "auto", paddingTop: 24 },
  notNow: { marginTop: 13 },
  // 61, 44: Skip at 61, art at 126 (328 tall), title at 480, sentence at 546 (79 pt box), the safety line at 637
  // (60 pt box) and the button at 738.
  introTop: { marginTop: 13, height: 44, alignItems: "flex-end", justifyContent: "center", marginRight: 2 },
  introArt: { marginTop: 21 },
  introTitle: { marginTop: 26, lineHeight: 48 },
  introLine: { marginTop: 18, lineHeight: 21, paddingVertical: 18.5 },
  safety: { marginTop: 12, lineHeight: 17, paddingVertical: 13, paddingHorizontal: 2 },
  introActions: { marginTop: "auto", paddingTop: 24 },
  // S17, S27, S18 (Where do you play?).
  column: { ...entryStyles.body, gap: 20, flexGrow: 1 },
  stepped: { marginTop: 12 },
  areaPicker: { flex: 1, marginTop: 16 },
  areaArt: { marginTop: 25 },
  areaFigure: { position: "absolute", top: 73, left: "50%", marginLeft: -49.8, width: 99.6, height: 123 },
  areaTitle: { marginTop: -9, height: 45, lineHeight: 45 },
  areaLine: { marginTop: 7, minHeight: 71, marginHorizontal: 2, justifyContent: "center" },
  areaRows: { marginTop: 18 },
  suggested: { marginTop: 11, height: 28, flexDirection: "row", alignItems: "center", gap: 10, paddingLeft: 4 },
  suggestedAbroad: { marginTop: 6, height: 28, flexDirection: "row", alignItems: "center", gap: 10, paddingLeft: 4 },
  abroadNote: { marginTop: 7, minHeight: 74, marginHorizontal: 2, justifyContent: "center" },
  areaActions: { marginTop: "auto", paddingTop: 24 },
  saveError: { marginBottom: 12 },
  chooseLater: { marginTop: 10 },
  card: { alignSelf: "center", borderRadius: radius.card, overflow: "hidden", backgroundColor: color.backgroundDeep },
  grow: { flex: 1 },
  pressed: { opacity: 0.82 },
});
