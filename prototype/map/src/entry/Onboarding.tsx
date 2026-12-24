// Onboarding after sign-in (AUTH-11, design/places onboarding 02 to 06, 15 to 21): name, how you travel, location, where you
// play, then the morning that says what the world is about. See onboardingState.ts.
//
// Each step is a route in src/app/onboarding under one road (Road.tsx). Finishing a step is saved with the account
// (AuthSession.completeStep) before the next step appears; finishing the last one makes the root layout open the app.
import * as Location from "expo-location";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AccountProvider } from "../AccountContext";
import { specializationLabel, type Specialization } from "../activityMode";
import { locationUse, safetyLine } from "../location/locationExplanation";
import { markLocationExplained } from "../location/locationExplained";
import { PlaceRow } from "../places/Camp";
import { scoreboardApi } from "../scoreboard/api";
import { countryName } from "../scoreboard/model";
import { StandingsArea } from "../scoreboard/StandingsScreens";
import type { StandingsSettings } from "../scoreboard/types";
import { useAreaHint } from "../scoreboard/useAreaHint";
import { saveFirstSpecialization } from "../specialization/storage";
import { useNameForm } from "../territory/DisplayNameForm";
import { DISPLAY_NAME_RULE_SHORT } from "../territory/displayName";
import { saveDisplayName } from "../territory/profileStorage";
import { AppText, Button, InfoNotice, NavHeader, PlaceThemeProvider, TextField, color, layout, places } from "../ui";
import { useAuthSession } from "./AuthSession";
import { FooterAction, FormNotice, RoadStep, useKeyboardShown } from "./EntryScaffold";
import { useRoad } from "./Road";
import { TravelTiles } from "./TravelTiles";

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

/** 02, 15 and 16 (new players only, D22): the name is what territory shows, and the board shows it while it is typed. */
export function UsernameRoute() {
  const { accountId, completeStep } = useAuthSession();
  const { busy, run } = useStepAction();
  const { write } = useRoad();
  const typing = useKeyboardShown();
  const next = async () => {
    await completeStep("username");
    router.replace("/onboarding/specialization");
  };
  const form = useNameForm({
    save: (name) => (accountId ? saveDisplayName(accountId, name) : Promise.resolve({ status: "offline" as const })),
    onSaved: () => run(next),
  });
  useEffect(() => write({ name: form.name }), [write, form.name]);
  return (
    <RoadStep testID="onboarding-username" step={1} title="Choose a name" line="Players who reveal your territory can see it."
      actions={
        <>
          <Button label="Save name" loading={form.busy || busy} disabled={!form.valid} onPress={form.submit} />
          {typing ? null : <FooterAction label="Choose later" disabled={form.busy || busy} style={styles.second} onPress={() => {
            // The board stays empty when the name is left for later.
            write({ name: "" });
            run(next);
          }} />}
        </>
      }>
      <View style={typing ? null : styles.name}>
        <TextField label="Player name" leadingIcon="person" {...form.field} helper={form.error ? { text: form.error, tone: "error" } : { text: DISPLAY_NAME_RULE_SHORT, tone: "info" }} />
      </View>
    </RoadStep>
  );
}

/** 03 and 21 (new players only). Walker is chosen until they pick another. */
export function SpecializationRoute() {
  const { accountId, completeStep } = useAuthSession();
  const { busy, run } = useStepAction();
  const [chosen, setChosen] = useState<Specialization>("walker");
  const keep = () =>
    run(async () => {
      if (accountId) await saveFirstSpecialization(accountId, chosen);
      await completeStep("specialization");
      router.replace("/onboarding/location");
    });
  return (
    <RoadStep testID="onboarding-specialization" step={2} title="How do you travel?" line="Your default for new adventures."
      actions={<Button label={`Continue as ${specializationLabel(chosen)}`} onPress={keep} loading={busy} />}>
      <View style={styles.travel}><TravelTiles value={chosen} onChange={setChosen} disabled={busy} /></View>
    </RoadStep>
  );
}

/** 04: what the app does with your location, before it asks. */
export function LocationRoute() {
  const { completeStep, choseSpecialization } = useAuthSession();
  const { busy, run } = useStepAction();
  const next = async () => {
    await completeStep("location");
    // Replace: the explanation is finished, so going back does not return to it.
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
    // A player who onboarded before M3 has no specialization step, so no step count.
    <RoadStep testID="onboarding-location" place="trail" step={choseSpecialization ? 3 : null} title={locationUse.title} longTitle
      line="Only adventures record your route, even with the screen locked. Your route stays private."
      actions={
        <>
          <Button label="Allow location access" icon="locate" onPress={allow} loading={busy} />
          <FooterAction label="Not now" disabled={busy} onPress={() => run(next)} style={styles.second} />
        </>
      }>
      <View style={styles.notice}>
        <InfoNotice icon="friends" iconColor={color.success} minHeight={74} text="Everyone can see summaries and zone shapes by default. Change this in Settings." />
      </View>
    </RoadStep>
  );
}

/**
 * Where do you play? (SCOREBOARD-20, 05 and 17 to 20). Suggest an area with permission and let the player choose.
 * The choice only opens the default boards: it never assigns captures or grants progress, and continuing without one is
 * always possible. Publication needs the separate agreement in Frontier.
 */
export function AreaRoute() {
  const { completeStep, choseSpecialization, accountId } = useAuthSession();
  const { busy, run } = useStepAction();
  const { write } = useRoad();
  const { value: settings, reload } = useAreaSettings();
  const [choosing, setChoosing] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const supported = settings?.supported ?? [];
  const chosen = settings?.municipalityLabel;
  const hint = useAreaHint(supported.length > 0 && !choosing && !settings?.municipality);
  const suggestion = !chosen && hint?.code && supported.includes(hint.country) ? hint : null;
  // The location is in a country without standings yet.
  const abroad = !chosen && hint && !supported.includes(hint.country) ? countryName(hint.country) : null;
  const municipality = chosen ?? suggestion?.label;
  const country = supported.length === 1 ? countryName(supported[0]) : settings?.country ? countryName(settings.country) : null;
  useEffect(() => write({ town: abroad ?? municipality ?? "" }), [write, abroad, municipality]);
  const next = (accept: boolean) =>
    run(async () => {
      if (accept && accountId && suggestion?.code) {
        const response = await scoreboardApi(accountId).select(suggestion.country, suggestion.code);
        if (response?.status !== "ok") {
          setSaveError(true);
          throw new Error("The area was not saved."); // the step is free again
        }
      }
      await completeStep("area");
      router.replace("/onboarding/intro");
    });
  if (choosing && accountId)
    return (
      <AccountProvider userId={accountId}>
        <Municipalities onDone={() => {
          setChoosing(false);
          reload();
        }} onBack={() => setChoosing(false)} />
      </AccountProvider>
    );
  const waiting = settings === undefined;
  const line = settings === null
    ? "Municipalities are unavailable. Check your connection."
    : !waiting && !supported.length
      ? "The scoreboard isn’t available in your country yet. You can still explore and capture, and choose an area later in Settings."
      : abroad
        ? `${abroad} has no scoreboard yet. You can still explore, capture and browse ${countryName(supported[0])}.`
        : municipality || waiting
          ? "Choose which scoreboard opens first. You score where you capture territory."
          : "Choose a country, then a municipality. You can do this without sharing your location.";
  // Only what a tap does is on the button: without a municipality there is nothing to continue with yet.
  const open = !municipality && !abroad && supported.length > 0;
  return (
    <RoadStep testID="onboarding-area" place="town" step={choseSpecialization ? 4 : null} title="Where do you play?" line={line}
      actions={
        <>
          {saveError ? <FormNotice text="Couldn’t save your area. Try again or choose later." style={styles.saveError} /> : null}
          {settings === null ? <Button label="Try again" onPress={reload} disabled={busy} testID="onboarding-area-retry" />
            : open ? <Button label="Choose municipality" onPress={() => setChoosing(true)} disabled={busy} testID="onboarding-area-choose" />
              : <Button label="Continue" onPress={() => next(true)} loading={busy || waiting} testID="onboarding-area-continue" />}
          {abroad || chosen || (!waiting && settings && !supported.length) ? null : <FooterAction label="Choose later" disabled={busy} onPress={() => next(false)} style={styles.second} />}
        </>
      }>
      {supported.length ? (
        <View style={styles.area}>
          <PlaceRow icon="globe" height={52} rule={!abroad} title="Country" value={abroad ?? country ?? "Choose"} onPress={() => setChoosing(true)} testID="onboarding-area-country"
            {...(abroad ? { detail: SUGGESTED, detailTone: "textSuccess" as const } : null)} />
          {abroad ? null : (
            <PlaceRow icon="location" height={52} rule={false} title="Municipality" value={municipality ?? "Choose"} onPress={() => setChoosing(true)} testID="onboarding-area-pick"
              accessibilityLabel={`Municipality, ${municipality ?? "not chosen"}${suggestion ? `, ${SUGGESTED}` : ""}`}
              {...(suggestion ? { detail: SUGGESTED, detailTone: "textSuccess" as const } : null)} />
          )}
        </View>
      ) : null}
    </RoadStep>
  );
}
const SUGGESTED = "Suggested from your location";

/** 18: the list on a plain page, over the road. */
function Municipalities({ onDone, onBack }: { onDone: () => void; onBack: () => void }) {
  const insets = useSafeAreaInsets();
  useEffect(() => {
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      onBack();
      return true;
    });
    return () => back.remove();
  }, [onBack]);
  return (
    <PlaceThemeProvider place="town">
      <View testID="onboarding-municipalities" style={[styles.list, { paddingTop: insets.top + 3 }]}>
        <NavHeader title="Municipality" onBack={onBack} />
        <View style={styles.listBody}><StandingsArea onDone={onDone} /></View>
      </View>
    </PlaceThemeProvider>
  );
}

/** What a player could choose from: undefined while it loads, null without a connection. */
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
  return {
    value,
    reload: () => {
      if (value === null) set(undefined);
      setAttempt((n) => n + 1);
    },
  };
}

/** 06: the morning, and what the world is about. Entering finishes the onboarding; the root layout then opens the app. */
export function IntroRoute() {
  const { completeStep } = useAuthSession();
  const { busy, run } = useStepAction();
  return (
    <RoadStep testID="onboarding-intro" place="town"
      actions={
        <>
          <Button label="Enter the world" icon="compass" onPress={() => run(() => completeStep("intro"))} loading={busy} />
          <AppText variant="roundMeta" tone="textSecondary" align="center" style={styles.safety}>{safetyLine}</AppText>
        </>
      }>
      <View style={styles.ways}>
        {WAYS.map(({ title, line }) => (
          <View key={title} style={styles.way}>
            <AppText variant="roadHeading" accessibilityRole="header">{title}</AppText>
            <AppText variant="explanation" tone="textSecondary">{line}</AppText>
          </View>
        ))}
      </View>
    </RoadStep>
  );
}
const WAYS = [
  { title: "Lift the fog", line: "Walk, run or cycle to reveal the world. The places you discover stay visible." },
  { title: "Make your mark", line: "Close a loop to claim territory. Ownership can change. Discoveries stay yours." },
];

// Positions from the 390 × 844 frames: the title at 488, one line under it to 548 and two to 568, the button at 690.
const styles = StyleSheet.create({
  second: { marginTop: 8 },
  name: { marginTop: 12 },
  travel: { marginTop: 26 },
  notice: { marginTop: 24 },
  area: { marginTop: 6 },
  saveError: { marginBottom: 10 },
  list: { flex: 1, backgroundColor: places.road.pages[4] },
  listBody: { flex: 1, paddingHorizontal: layout.screenMargin, marginTop: 13 },
  // 06: the two headings at 490 and 574, the safety line at 756.
  ways: { marginTop: 2, marginHorizontal: 4, gap: 11 },
  way: { gap: 3 },
  safety: { marginTop: 12 },
});
