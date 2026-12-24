// World Map (Map tab): M2-01, M2-03, M2-04, M2-05, M2-11, M2-11b, M2-12, M2-13, M2-14.
// The map fills the screen; native glass chrome floats above it. Recording state lives in
// WalkSessionProvider above the tabs, so nothing here can pause, finish or discard an
// adventure except the player's explicit actions.
import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { countdownText } from "../competition/model";
import { useMapStyle } from "../settings/MapStyle";
import { useGuild } from "../guild/GuildProvider";
import {
  AccessibilityInfo,
  Linking,
  Platform,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePathname, useRouter } from "expo-router";
import * as Location from "expo-location";
import MapView from "./MapView";
import type { PetMarks, TilesState } from "./mapMessages";
import { cellToBoundary, cellToLatLng } from "h3-js";
import { usePetTrip } from "../pets/usePetTrip";
import { PetTripSheet } from "../pets/PetTripSheet";
import { PetImage } from "../pets/PetArt";
import { leftLabel, quarters } from "../pets/model";
import { clearPetRequest, usePetRequest } from "../pets/petRequest";
import { clearMapFocus, useMapFocus } from "./mapFocus";
import { useEconomy } from "../economy/EconomyProvider";
import { goalBoard } from "../economy/model";
import { contextualLocationRequest } from "../location/locationExplanation";
import { useTerritoryProfile } from "../territory/TerritoryProfileProvider";
import { cellsArea, territoryOverlay } from "../territory/overlay";
import { FirstCaptureSheet } from "../territory/CaptureSheets";
import { CLOSE_HINT_M } from "../territory/preview";
import { explanationNeeded } from "../location/locationAccess";
import { markLocationExplained, wasLocationExplained } from "../location/locationExplained";
import { useWalkSession } from "../WalkSession";
import { useSpecialization } from "../specialization/SpecializationProvider";
import { modeLabel, modeStat, outingLabel, type ActivityMode } from "../activityMode";
import { useSync } from "../SyncProvider";
import { discoveryBoundaries } from "../discovery.ts";
import { mapScreen, PAUSE_NOTE, recordingGuidance, type RecordingGuidance } from "./mapScreen";
import { shownPosition } from "../location/idlePosition";
import { useIdlePosition } from "../location/useIdlePosition";
import { useOnline } from "../useOnline";
import { useStoredAdventures } from "../adventure/useStoredAdventure";
import { formatActiveTime, formatDistance, summaryDistance } from "../progressDisplay";
import {
  AppText,
  Button,
  Figures,
  Icon,
  MapCountdownPill,
  MapGoalsPill,
  MapPetButton,
  MapRoundButton,
  DecisionSheet,
  MapHud,
  MODE_ICON,
  MapSheet,
  ModeChooser,
  PlayerChip,
  SheetStatusLine,
  Appear,
  Breathe,
  Tap,
  color,
  confirmAction,
  haptics,
  useReduceMotion,
} from "../ui";
import { faceSprite } from "../avatar/sprites";
import { useProfileModel } from "../profile/ProfileScreen";

/** Keeps the guidance test IDs the capture and discovery checks rely on. */
const GUIDANCE_ID: Record<RecordingGuidance["kind"], string> = {
  "close-loop": "close-loop",
  capture: "capture-estimate",
  places: "discovery-estimate",
};
const tabular = { fontVariant: ["tabular-nums" as const] };

const NO_NAMES: ReadonlySet<string> = new Set();
const outline = (cell: string) => cellToBoundary(cell) as [number, number][];

/** What the player was doing, for "Wayborn closed during your …". */

/** Re-renders every second while `on` (paused time on M2-04). */
function useNow(on: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [on]);
  return now;
}

export default function MapHome() {
  const sync = useSync();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const online = useOnline();
  const { style: mapStyle, setStyle: setMapStyle, guildLayer } = useMapStyle();
  const pixel = mapStyle === "pixel";
  const [recenter, setRecenter] = useState(0);
  const focus = useMapFocus();
  const [retryingDiscovery, setRetryingDiscovery] = useState(false);
  const [controlsHeight, setControlsHeight] = useState(0);
  const [lowerHeight, setLowerHeight] = useState(0);
  // The basemap's state from the map document; "unavailable" opens the M05 sheet.
  const [tiles, setTiles] = useState<TilesState>("loading");
  const [retryTiles, setRetryTiles] = useState(0);
  const [busy, setBusy] = useState(false);
  // Mode selection (M2-02): open before an adventure starts; the choice lasts for that adventure only.
  const { defaultMode } = useSpecialization();
  const [choosing, setChoosing] = useState(false);
  const [chosen, setChosen] = useState<ActivityMode | null>(null);

  const {
    session: { phase, track, discovery, completed, signal, mode: sessionMode },
    notice,
    dispatch,
    start,
    finish,
    saving,
    canStart,
    saveError,
    walks,
    trail,
    capturePreview,
    held,
    activeWalkId,
  } = useWalkSession();

  // An adventure left by an earlier app run (M2-14). The one being recorded now is never offered.
  const draft = useMemo(
    () => walks.drafts.filter((d) => d.id !== activeWalkId).at(-1) ?? null,
    [walks.drafts, activeWalkId],
  );
  const stored = useStoredAdventures(walks.store, draft ? [draft.id] : []);
  const recovery = draft ? stored[draft.id] : undefined;

  const model = mapScreen({
    phase,
    notice,
    saving,
    saveError,
    storage: walks.status,
    online,
    discoveryIncomplete: walks.discoveryIncomplete || discovery.unavailable,
    recoveryDraft: draft !== null,
    hasFix: track.position !== null,
    signal: signal.state,
    signalAlert: signal.alert,
    outing: outingLabel(sessionMode),
  });
  const recovering = model.mode === "recovery";
  const { displayName, needsExplanation, markExplained } = useTerritoryProfile();
  const { look, pet, pets, goals } = useEconomy();
  const goalsReady = goals ? goalBoard(goals, false).ready.length : 0;
  // Idle level chip (owner request, 18 December 2026): confirmed values only; tapping it peeks at your standing.
  const profile = useProfileModel();
  const { mapLayer } = useGuild();
  const { frontier, territory: ground } = walks;
  const { season } = frontier;
  const territory = useMemo(
    () => territoryOverlay(ground.cells, ground.owners, look, guildLayer ? mapLayer : null),
    [ground, look, guildLayer, mapLayer],
  );
  // T01–T04: tapping revealed, occupied ground opens its owner's profile; your own ground opens
  // your own camp. Only while idle, as the in-map detail was: a recording keeps the map.
  const openTerritory = (owner: { name: string; mine: boolean }) => {
    if (model.mode !== "idle" || choosing) return;
    if (owner.mine) router.navigate("/profile");
    else router.push({ pathname: "/players/[name]", params: { name: owner.name, from: "territory" } });
  };
  // D21: the player is shown without an adventure too. Display only.
  const idle = useIdlePosition(model.mode);
  // The mode shown for the adventure on screen: the live one, or the interrupted draft being recovered.
  const shownMode: ActivityMode = recovering && draft ? (walks.modes[draft.id] ?? "walk") : sessionMode;
  const startMode = chosen ?? defaultMode;
  /**
   * ACCESS-03/04: onboarding explains location use; a player who chose "Not now" there hears the
   * same explanation here, before the system request, once per phone.
   */
  async function beginAdventure(mode: ActivityMode) {
    const undecided = await Location.getForegroundPermissionsAsync().then(
      (permission) => permission.status === Location.PermissionStatus.UNDETERMINED,
      () => true,
    );
    if (explanationNeeded(undecided, await wasLocationExplained())) {
      if (!(await confirmAction(contextualLocationRequest))) return;
      await markLocationExplained();
    }
    setChoosing(false);
    setChosen(null);
    start(mode);
  }

  const confirmed = useMemo(() => new Set([...walks.confirmed, ...walks.revealed]), [walks.confirmed, walks.revealed]);
  const confirmedRings = useMemo(() => discoveryBoundaries(confirmed), [confirmed]);
  const overlay = useMemo(() => {
    // Once finished, a stored adventure comes back through walks.provisional; without
    // durable storage (browser) the session's own cells are its only record.
    const sessionOnly = !(phase === "finished" && walks.status === "ready");
    const pending = new Set([
        ...walks.provisional,
        ...walks.provisionalCaptures,
        ...(sessionOnly ? discovery.cells : []),
        ...(sessionOnly ? capturePreview.cells : []),
    ]);
    return {confirmed:confirmedRings, provisional:discoveryBoundaries(pending, confirmed)};
  }, [confirmed, confirmedRings, walks.provisional, walks.provisionalCaptures, walks.status, discovery.cells,
    capturePreview.cells, phase]);

  // The unicorn's trips: their own sheet and their own position. Nothing here reaches the adventure being recorded.
  const petTrip = usePetTrip({ online, territory: ground.cells, guildNames: mapLayer?.names ?? NO_NAMES, revealed: confirmed });
  const petOpen = !!petTrip?.open;
  const [petSheet, setPetSheet] = useState(0);
  const [homeHeight, setHomeHeight] = useState(0);
  const petButton = useRef<ComponentRef<typeof View>>(null);

  // What the map shows: the live adventure, or the restored draft while recovery is offered.
  const recoveredTrail = recovering && recovery ? recovery.trail : null;
  const lastPoint = recoveredTrail?.at(-1)?.at(-1) ?? null;
  const position = shownPosition(model.mode, recoveredTrail ? lastPoint : track.position, idle.position);
  const petFix = petOpen ? petTrip.fix : null;
  // While the sheet is open without an adventure, the player stands where the unicorn would set off.
  const point = petFix && model.mode === "idle" ? petFix : position;
  const petLively = model.mode === "idle" || model.mode === "finished";
  const petMarks = useMemo((): PetMarks | null => {
    if (!petTrip || (!petOpen && !petTrip.away)) return null;
    const { state, preview, result, away, reachM } = petTrip;
    // Not a new object for each second that passes: the map document runs the trail on its own clock.
    const places = result ? (result.cells.length ? result.cells : result.asked) : (away?.cells ?? []);
    const middle = places.map((cell) => cellToLatLng(cell));
    const asking = !result && !away;
    const mine = new Set(result ? ground.cells.filter(([, , own]) => own).map(([cell]) => cell) : []);
    return {
      open: petOpen,
      center: petFix ?? (middle.length
        ? { latitude: middle.reduce((sum, [lat]) => sum + lat, 0) / middle.length, longitude: middle.reduce((sum, [, lng]) => sum + lng, 0) / middle.length }
        : position),
      reach: !petOpen || !asking || state === "offline" || state === "failed" ? null : petFix ? "solid" : "dashed",
      reachM,
      targets: petOpen && asking && (state === "ready" || state === "limit" || state === "checking") ? (preview?.targets ?? []).map(outline) : [],
      away: petOpen && away && !result ? away.cells.map(outline) : [],
      captured: petOpen && result ? result.cells.filter((cell) => !mine.has(cell)).map(outline) : [],
      sparks: petOpen && !!result?.cells.length,
      trail: result
        ? { id: result.id, rings: places.map(outline), sentAt: result.sentAt, dueAt: result.at, closed: true, whole: result.cells.length > 0 && !result.faster.length, open: true, lively: petLively }
        : away
          ? { id: away.id, rings: places.map(outline), sentAt: away.sentAt, dueAt: away.dueAt, closed: false, whole: false, open: petOpen, lively: petLively }
          : null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the trip object is new on every render; these are its parts
  }, [petOpen, petTrip?.state, petTrip?.preview, petTrip?.result, petTrip?.away?.id, petTrip?.away?.dueAt, petTrip?.reachM, petFix, position, ground.cells, petLively]);
  const petWasOpen = useRef(false);
  useEffect(() => {
    // Focus returns to the unicorn (PET_CAPTURE-09); a browser does this itself.
    if (petWasOpen.current && !petOpen && petButton.current && Platform.OS !== "web")
      AccessibilityInfo.sendAccessibilityEvent(petButton.current, "focus");
    petWasOpen.current = petOpen;
  }, [petOpen]);
  const openPet = async () => {
    haptics.selection();
    if (!position && !idle.granted && !petTrip?.away && !petTrip?.waiting) {
      await idle.askToLocate();
      const allowed = await Location.getForegroundPermissionsAsync().then((permission) => permission.granted, () => false);
      if (!allowed) return;
    }
    petTrip?.show();
  };

  const meters = recovering ? (recovery?.summary?.meters ?? 0) : track.meters;
  const seconds = recovering
    ? (recovery?.summary?.activeSeconds ?? 0)
    : track.elapsed;
  const distance = formatDistance(meters);
  const rate = modeStat(shownMode, meters, seconds);
  const activeTime = formatActiveTime(seconds);
  const rateName = shownMode === "cycle" ? "Speed" : "Pace";

  // The pending capture of the adventure on screen (D22).
  const underway = model.mode === "recording" || model.mode === "paused" || model.mode === "interrupted";
  const loopStart = underway && capturePreview.open && capturePreview.open.distanceM <= CLOSE_HINT_M
    ? capturePreview.open : null;
  const captureMarks = useMemo(
    () => (underway ? { loops: capturePreview.loops, start: loopStart?.start ?? null } : undefined),
    [underway, capturePreview.loops, loopStart?.start],
  );

  const sessionPlaces = [...discovery.cells].filter(
    (c) => !walks.confirmed.has(c),
  ).length;

  const now = useNow(model.mode === "paused" || model.mode === "interrupted");
  const heldMs =
    held.totalMs + (held.since === null ? 0 : Math.max(0, now - held.since));

  async function finishAdventure() {
    const id = activeWalkId ?? `session-${completed.length + 1}`;
    if (!saveError) {
      const confirmed = await confirmAction({
        title: "Finish adventure?",
        message: `${summaryDistance(meters)} ${outingLabel(shownMode)} in ${activeTime}\n${walks.status === "unavailable" ? "It stays in this browser session only." : "Saved here first, then synced when online."} You can’t resume after this.`,
        confirmLabel: "Finish adventure",
        cancelLabel: "Cancel",
      });
      if (!confirmed) return;
      haptics.primaryAction();
    }
    // Only an adventure with an accepted fix is stored; never show a result for nothing.
    const recorded = track.position !== null;
    if ((await finish()) && recorded)
      router.push({ pathname: "/adventure/[id]", params: { id } });
  }

  async function settleDraft(action: "recover" | "discard") {
    if (!draft) return;
    if (action === "discard") {
      const confirmed = await confirmAction({
        // design/journeys M09
        title: "Discard adventure?",
        message: `Your unsaved ${outingLabel(shownMode)} and its progress will be permanently removed from this device.`,
        confirmLabel: "Discard adventure",
        cancelLabel: `Keep ${outingLabel(shownMode)}`,
        destructive: true,
      });
      if (!confirmed) return;
    }
    setBusy(true);
    const done = await walks
      .settle(action, draft.id)
      .finally(() => setBusy(false));
    if (done && action === "recover") {
      sync.trigger("finished");
      router.push({ pathname: "/adventure/[id]", params: { id: draft.id } });
    }
  }

  function openChooser() {
    setChosen(null);
    setChoosing(true);
  }

  function onNoticeAction(
    id: NonNullable<NonNullable<typeof model.notice>["action"]>["id"],
  ) {
    if (id === "settings") void Linking.openSettings();
    else if (id === "retry-storage") void walks.retry();
    else if (id === "retry-save") void finishAdventure();
    else if (id === "play") openChooser();
    else if (id === "cancel-search") dispatch({ type: "cancel" });
    else {
      setRetryingDiscovery(true);
      void walks.refresh().finally(() => setRetryingDiscovery(false));
    }
  }

  const top = insets.top + 4;
  // The completion sheet (a route above the tabs) covers the lower part of the Map; keep the
  // player visible above it, as on M2-06 to M2-08.
  const reduceMotion = useReduceMotion();
  const path = usePathname();
  const sheetRoute = path.startsWith("/adventure/");
  const { height: windowHeight } = useWindowDimensions();
  const sheetCover = sheetRoute ? Math.round(windowHeight * 0.6) : 0;
  const bottomPad = Math.max(insets.bottom, 12) + 8;
  const onControlsLayout = (e: LayoutChangeEvent) =>
    setControlsHeight(e.nativeEvent.layout.height);

  const showToast =
    (model.mode === "recording" ||
      model.mode === "paused" ||
      model.mode === "interrupted") &&
    sessionPlaces > 0;

  const finishButton = (
    <Button
      label="Finish"
      accessibilityLabel="Finish adventure"
      icon="flag"
      variant="secondary"
      loading={saving}
      onPress={() => void finishAdventure()}
      style={styles.finish}
    />
  );
  // design/journeys 10 and 46: the gold action 213 pt wide and Finish 129 pt, 10 pt apart, at y 673.
  const actionRow = (primary: ReactNode, style?: StyleProp<ViewStyle>) => (
    <View style={[styles.row, style]}>
      {primary}
      {finishButton}
    </View>
  );
  const resumeButton = <Button style={styles.grow} label="Resume" icon="play" onPress={() => start()} disabled={!canStart} />;
  // design/journeys 46: "Paused" with the paused time on the right, then the note.
  const stoppedHead = (title: string, aside?: string) => (
    <View style={styles.stoppedHead}>
      <AppText variant="levelTitle" accessibilityRole="header" numberOfLines={1} style={styles.stoppedTitle}>
        {title}
      </AppText>
      {aside ? (
        <AppText variant="sheetStatus" tone="textAccent" style={[styles.stoppedAside, tabular]} accessibilityLabel={`Paused for ${aside}`}>
          {aside}
        </AppText>
      ) : null}
    </View>
  );
  const sheetNote = (text: string, style?: StyleProp<TextStyle>) => (
    <AppText variant="explanation" tone="textSecondary" style={[styles.note, style]}>
      {text}
    </AppText>
  );

  const panel = (() => {
    switch (model.mode) {
      case "paused":
        return (
          <MapSheet testID="adventure-paused" bottom={bottomPad} gap={0}>
            {stoppedHead("Paused", formatActiveTime(heldMs / 1000).padStart(5, "0"))}
            <View style={styles.stoppedBody}>
              {sheetNote(PAUSE_NOTE)}
              {walks.status === "ready" ? null : sheetNote("This browser keeps your trail for this session only.")}
            </View>
            {actionRow(resumeButton, styles.stoppedActions)}
          </MapSheet>
        );
      case "interrupted":
        if (model.notice) return null;
        return (
          <MapSheet testID="adventure-interrupted" bottom={bottomPad} gap={0}>
            {stoppedHead("Recording interrupted")}
            <View style={styles.stoppedBody}>
              {sheetNote(
                notice === "background"
                  ? "Wayborn went into the background, so recording stopped. Time away never counts."
                  : "Recording stopped at your last accepted point. Time away never counts.",
              )}
            </View>
            {actionRow(resumeButton, styles.stoppedActions)}
          </MapSheet>
        );
      case "recovery":
        // design/journeys 12: the restored draft, finished and saved or discarded.
        return (
          <MapSheet testID="adventure-recovery" bottom={bottomPad} gap={0}>
            <AppText variant="unavailableTitle" align="center" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={styles.recoveryTitle}>
              {`${modeLabel(shownMode)} interrupted`}
            </AppText>
            <AppText variant="explanation" tone="textSecondary" align="center" style={styles.recoveryNote}>
              {`Wayborn closed during your ${outingLabel(shownMode)}.`}
            </AppText>
            <View style={styles.recoveryFigures}>
              <Figures
                items={[
                  { value: summaryDistance(meters), label: "Recorded" },
                  { value: activeTime, label: "Active time" },
                ]}
              />
            </View>
            <Button
              label="Finish and save"
              icon="check"
              loading={busy}
              disabled={walks.busy}
              onPress={() => void settleDraft("recover")}
              style={styles.save}
            />
            <Tap
              accessibilityRole="button"
              disabled={busy || walks.busy}
              onPress={() => {
                haptics.selection();
                void settleDraft("discard");
              }}
              style={[styles.discard, (busy || walks.busy) && styles.disabled]}
            >
              <AppText variant="rowTitle" tone="textDanger" align="center" chrome>
                Discard adventure…
              </AppText>
            </Tap>
          </MapSheet>
        );
      default:
        return null;
    }
  })();

  // Weak or lost GPS is said on the recording and searching sheets themselves (design/journeys 11, M01).
  const sheetNotice =
    model.mode === "recording" && (model.notice?.kind === "weak-gps" || model.notice?.kind === "gps-lost")
      ? model.notice
      : null;
  const guidance = recordingGuidance({
    openLoop: loopStart,
    capturedM2: underway && capturePreview.cells.size ? cellsArea(capturePreview.cells) : 0,
    places: showToast ? sessionPlaces : 0,
    outing: outingLabel(shownMode),
  });
  // M15, M16: a run or ride with good GPS shows its pace or speed; a loop to close and signal
  // messages keep the walking layout (10, M02).
  const rateSheet = shownMode !== "walk" && model.gps?.state === "good" && !sheetNotice && (!guidance || guidance.kind === "places");

  const idleControls = model.mode === "idle" || model.mode === "finished";
  const playButton = (style?: StyleProp<ViewStyle>) => (
    <Button label="Play" icon="play" disabled={!canStart} onPress={openChooser} style={style} />
  );
  const pauseButton = <Button style={styles.grow} label="Pause" icon="pause" onPress={() => dispatch({ type: "pause" })} />;
  // A decision replaces the Play button or the adventure's controls (design/journeys M04 to M08,
  // E01 to E04). Weak or lost GPS while recording stays on the recording sheet (11, M01).
  const decision = ((): { title: string; body: string; testID: string; actions: ReactNode } | null => {
    const n = model.notice;
    if (n && !sheetNotice && model.mode !== "recovery" && (model.mode !== "paused" || n.action?.id === "retry-save")) {
      const action = n.action;
      const label = action?.id === "retry-discovery" && retryingDiscovery ? "Retrying…" : action?.label;
      const primary = (style?: StyleProp<ViewStyle>) =>
        !action || action.id === "play"
          ? playButton(style)
          : <Button label={label!} onPress={() => onNoticeAction(action.id)} style={style} />;
      const actions =
        action?.id === "retry-save" || action?.id === "cancel-search" || idleControls
          ? primary()
          : model.mode === "recording"
            ? actionRow(pauseButton)
            : model.mode === "interrupted"
              ? actionRow(action?.id === "settings" ? primary(styles.grow) : resumeButton)
              : primary();
      return { title: n.title, body: n.body, testID: "map-notice", actions };
    }
    if (tiles === "unavailable" && !n && (model.mode === "recording" || (idleControls && !choosing)))
      // M05: recording carries on without the basemap.
      return model.mode === "recording"
        ? {
            title: "Map unavailable",
            body: `Your ${outingLabel(shownMode)} is still recording. Map tiles need a connection.`,
            testID: "map-unavailable",
            actions: actionRow(pauseButton),
          }
        : {
            title: "Map unavailable",
            body: "Map tiles need a connection. You can still start an adventure.",
            testID: "map-unavailable",
            actions: (
              <View style={styles.nameRow}>
                <Button variant="secondary" label="Try again" onPress={() => setRetryTiles((n) => n + 1)} style={styles.nameButton} />
                {playButton(styles.namePlay)}
              </View>
            ),
          };
    if (model.mode === "recording" && capturePreview.oversized && !n)
      // Said while recording, so no effort is lost without the player knowing (D22).
      return {
        title: "Loop too large",
        body: "Try smaller loops under 4 km². Stay on safe paths.",
        testID: "capture-too-large",
        actions: actionRow(pauseButton),
      };
    if (model.mode === "idle" && !choosing && displayName === null)
      // M07: exploring works without a name; capture needs one.
      return {
        title: "Choose a name to capture",
        body: "You can start exploring now. Choose a public name to claim territory.",
        testID: "choose-name",
        actions: (
          <View style={styles.nameRow}>
            <Button variant="secondary" label="Choose a name" onPress={() => router.push("/username")} style={styles.nameButton} />
            {playButton(styles.namePlay)}
          </View>
        ),
      };
    return null;
  })();
  // The HUD stays over a live, paused or interrupted adventure (design/journeys 10, 46); a restored
  // draft shows its own figures (12).
  const showHud = model.top === "hud" && model.mode !== "recovery";
  const chromeTop = showHud ? top + 10 + 78 + 8 : top + 32 + 8;
  // A sheet covers the lower map while choosing, searching, recording, paused or recovering.
  // design/journeys M17: before any adventure, the idle Map says what Play does.
  const firstMap = model.mode === "idle" && !choosing && !decision && walks.status === "ready"
    && walks.confirmed.size === 0 && walks.entries.length === 0;
  const sheetUp =
    !!decision || firstMap || (choosing && idleControls) || model.mode === "searching" || model.mode === "recording" || !!panel;
  // The map buttons sit above the Play button and the searching and recording sheets only (05, 45, 10).
  // A decision sheet stands alone over the map (M04 to M06): no map buttons, level chip or countdown.
  // The name prompt (M07) only invites: recenter, map style and the level chip stay usable there.
  const blocking = !!decision && decision.testID !== "choose-name";
  const showSide =
    !petOpen && !blocking && ((idleControls && !choosing) || model.mode === "searching" || model.mode === "recording");
  // "Reset in 2d 6h": only on the idle Map.
  const showReset = !petOpen && model.mode === "idle" && !choosing && !blocking && !!season?.endsAt;
  const showChip = !petOpen && model.mode === "idle" && !choosing && !panel && !blocking;
  const showPet = !!petTrip && !!displayName && !blocking && ((idleControls && !choosing) || model.mode === "recording");
  // The unicorn is back: its result opens by itself on the calm idle Map, a moment after anything else that is waiting. A
  // tapped notification opens it at once, also during an adventure.
  const asked = usePetRequest();
  const petNews = petTrip?.waiting ?? null;
  const petCalm = path === "/" && model.mode === "idle" && !choosing && !decision && !petOpen;
  const showPetSheet = petTrip?.show;
  useEffect(() => {
    if (!petNews || !petCalm || !showPetSheet) return;
    const timer = setTimeout(showPetSheet, 900);
    return () => clearTimeout(timer);
  }, [petNews, petCalm, showPetSheet]);
  const petKnown = !!pets;
  const petOut = !!petTrip?.away || !!petNews;
  useEffect(() => {
    if (!asked) return;
    if (petOut) showPetSheet?.();
    if (petOut || petKnown) clearPetRequest();
  }, [asked, petOut, petKnown, showPetSheet]);
  // The unicorn's sheet is measured from the window's edge, the map from the top of the tab bar where there is one below it.
  const petCover = petSheet - Math.max(0, windowHeight - (homeHeight || windowHeight));
  // Frontier review 08: on the idle Map the providers fit one line under Play, so no strip crosses the terrain.
  const compactCredit = !petOpen && model.mode === "idle" && !sheetUp && !decision;

  return (
    <View testID="map-home" style={styles.home} onLayout={(e) => setHomeHeight(e.nativeEvent.layout.height)}>
      <View testID="map-screen" style={StyleSheet.absoluteFill}>
        <MapView
          look={look}
          pet={pet}
          petTrip={petMarks}
          point={point}
          path={recoveredTrail ? [] : track.path}
          segments={recoveredTrail ?? trail}
          phase={recovering ? "interrupted" : model.mode === "idle" ? "idle" : phase}
          weak={
            model.mode === "recording" &&
            (signal.state === "weak" || signal.state === "lost")
          }
          insets={petOpen ? {
            top: showHud ? chromeTop : insets.top + 70,
            bottom: petCover + 8,
            attribution: petCover + 10,
          } : {
            top: chromeTop,
            bottom: Math.max(controlsHeight + 8, sheetCover),
            // 05: the attribution bar ends 43 pt above the action.
            // 05: 43 pt above the action. 09 to 12: 10 pt above the sheet, whose negative margin
            // cancels `bottomPad`.
            // Review 08: the credit line ends 6 pt above the lower edge, under Play.
            attribution: compactCredit ? bottomPad - 6 : lowerHeight + bottomPad + (sheetUp ? 10 : 43),
            compact: compactCredit,
          }}
          recenter={recenter + idle.openings}
          focus={focus}
          pixel={pixel}
          discovery={overlay}
          territory={territory}
          capture={captureMarks}
          onTerritoryPress={openTerritory}
          onTilesChange={setTiles}
          retryTiles={retryTiles}
          reduceMotion={reduceMotion}
        />
      </View>

      {/* design/journeys 05: a navy band under the status bar and a fade into navy above the tabs. */}
      <View pointerEvents="none" style={[styles.statusBand, { height: insets.top }]} />
      {/* Review 08: the map document draws the idle fade under its credit line. */}
      {compactCredit || petOpen ? null : <View pointerEvents="none" style={styles.fade} />}

      <View style={[styles.top, { top }]} pointerEvents="box-none">
        {showChip ? (
          <Appear rise={-8} style={styles.playerChip}>
            <Tap
              press="control"
              testID="map-player-chip"
              accessibilityRole="button"
              accessibilityHint="Shows the players just above and below you"
              hitSlop={6}
              onPress={() => {
                haptics.selection();
                router.push("/standing-peek");
              }}
            >
              <PlayerChip
                portrait={faceSprite(look)}
                level={profile.kind === "ready" ? profile.level : null}
                confirmedXp={profile.kind === "ready" ? profile.confirmedXp : 0}
                levelStartXp={profile.kind === "ready" ? profile.levelStartXp : 0}
                levelEndXp={profile.kind === "ready" ? profile.levelEndXp : 1}
              />
            </Tap>
          </Appear>
        ) : null}
        {/* Goals opens from here (decided 24 December 2026); it hides and returns with the chip. */}
        {showChip ? (
          <Appear rise={-8} style={styles.goals}>
            <MapGoalsPill testID="map-goals" ready={goalsReady} onPress={() => router.push("/goals")} />
          </Appear>
        ) : null}
        {showReset && season?.endsAt ? (
          <Appear rise={-8} style={[styles.reset, showChip && styles.resetBeside]}>
            <MapCountdownPill
              label={ground.stale || season.endsAt <= frontier.now
                ? "Refreshing territory"
                : `Reset in ${countdownText(season.endsAt - frontier.now).replace(/ 0(?=\d)/, " ")}`}
              accessibilityHint="Opens the season"
              onPress={() => router.push({ pathname: "/frontier/[page]", params: { page: "season" } })}
            />
          </Appear>
        ) : null}
        {showHud ? (
          <>
            <Appear rise={-12} style={styles.hud}>
              <MapHud
                testID="map-hud"
                distance={distance}
                activeTime={activeTime}
                status="walk"
                statusLabel={modeLabel(shownMode)}
                activityIcon={MODE_ICON[shownMode]}
              />
            </Appear>
          </>
        ) : null}
      </View>

      <View
        style={[styles.bottom, { paddingBottom: bottomPad }]}
        pointerEvents="box-none"
        onLayout={onControlsLayout}
      >
        <View
          // This view and the unicorn's button stay mounted: focus returns to that button when its sheet closes.
          style={[styles.side, compactCredit && styles.sideOverCredit, sheetUp && (firstMap ? styles.sideOverFirst : styles.sideOverSheet), !showSide && styles.hidden]}
          pointerEvents={showSide ? "box-none" : "none"}
        >
          {showPet ? (
            <View style={styles.petPlace}>
              <MapPetButton
                ref={petButton}
                testID="map-pet"
                left={petTrip.left}
                trip={petTrip.waiting || petTrip.away?.due ? { quarters: [1, 1, 1, 1], label: "Back" }
                  : petTrip.away ? { quarters: quarters(petTrip.away.share), label: `${petTrip.away.minutes} min` } : null}
                accessibilityLabel={petTrip.waiting || petTrip.away?.due ? "Unicorn. It is back. Show what it captured"
                  : petTrip.away ? `Unicorn. Away, ${petTrip.away.minutes} min to go. Show its trip`
                    : `Unicorn. ${leftLabel(petTrip.left)}. Send it to capture around you`}
                onPress={() => void openPet()}
              >
                <PetImage art="face" cell={petTrip.waiting || petTrip.away ? 1.74 : 1.9} />
              </MapPetButton>
            </View>
          ) : null}
          {/* A new key each time the buttons come back, so they fade in where the sheet left them room. */}
          <Appear key={showSide ? "shown" : "hidden"} rise={0} style={styles.sideButtons} pointerEvents="box-none">
          <MapRoundButton
            icon="layers"
            accessibilityLabel={
              pixel
                ? "Map style: pixel. Switch to standard map"
                : "Map style: standard. Switch to pixel map"
            }
            testID="map-style"
            onPress={() => {
              haptics.selection();
              setMapStyle(pixel ? "standard" : "pixel");
            }}
          />
          <MapRoundButton
            icon="locate"
            accessibilityLabel={
              point ? "Recenter on your position" : "Recenter the map"
            }
            testID="map-recenter"
            onPress={() => {
              clearMapFocus();
              setRecenter((value) => value + 1);
              // Recenter works without an adventure; without permission it explains and asks.
              if (!point && !idle.granted) void idle.askToLocate();
            }}
          />
          </Appear>
        </View>
        <View
          style={[styles.lower, compactCredit && styles.lowerOverCredit, petOpen && styles.hidden]}
          pointerEvents="box-none"
          onLayout={(e) => setLowerHeight(e.nativeEvent.layout.height)}
        >
          {decision ? (
            <DecisionSheet testID={decision.testID} title={decision.title} body={decision.body} bottom={bottomPad}>
              {decision.actions}
            </DecisionSheet>
          ) : null}
          {idleControls &&
            (choosing && !decision ? (
              <ModeChooser
                testID="mode-chooser"
                bottom={bottomPad}
                selected={startMode}
                defaultMode={defaultMode}
                onSelect={setChosen}
                onBegin={() => void beginAdventure(startMode)}
                onCancel={() => {
                  setChoosing(false);
                  setChosen(null);
                }}
                disabled={!canStart}
              />
            ) : decision ? null : firstMap ? (
              <View testID="first-map" style={[styles.firstMap, { marginBottom: -bottomPad, paddingBottom: bottomPad + 2 }]}>
                <AppText variant="firstMapTitle" align="center" accessibilityRole="header" style={styles.firstMapTitle}>
                  Move to lift the fog
                </AppText>
                <AppText variant="firstMapLine" tone="textSecondary" align="center" style={styles.firstMapLine}>
                  Places you discover stay visible.
                </AppText>
                {playButton(styles.firstMapPlay)}
              </View>
            ) : (
              playButton()
            ))}
          {model.mode === "searching" && !decision && (
            // design/journeys 45: the locate icon beside "Finding GPS", then the cancel action.
            <MapSheet testID="gps-search" bottom={bottomPad} gap={0}>
              <View style={styles.search} testID="gps-status" accessible accessibilityRole="text">
                <View style={styles.searchIcon}>
                  <Breathe>
                    <Icon name="locate" size={29} color={color.info} />
                  </Breathe>
                </View>
                <View style={styles.searchText}>
                  <AppText variant="statusHeading" numberOfLines={1} style={styles.searchTitle}>
                    Finding GPS
                  </AppText>
                  <AppText variant="explanation" tone="textSecondary" style={styles.searchBody}>
                    {model.gps?.label ?? "Recording hasn’t started."}
                  </AppText>
                </View>
              </View>
              <Button
                variant="secondary"
                label="Cancel GPS search"
                style={[styles.sheetAction, styles.searchCancel]}
                onPress={() => dispatch({ type: "cancel" })}
              />
            </MapSheet>
          )}
          {model.mode === "recording" && !decision && (
            // design/journeys 10, 11, M01, M02: the GPS line, then the weak-signal message or the
            // loop guidance, then Pause and Finish.
            <MapSheet testID="adventure-recording" bottom={bottomPad} gap={0}>
              {rateSheet ? (
                // design/journeys M15, M16: a run or ride with good GPS leads with its pace or speed.
                <>
                  <AppText variant="sectionLabel" tone="textSuccess" testID="gps-status" numberOfLines={1}
                    accessibilityLabel={model.gps?.label} style={styles.rateKicker}>
                    {"Recording   /   GPS good"}
                  </AppText>
                  <View style={styles.rateRow} testID="mode-rate" accessible accessibilityRole="text"
                    accessibilityLabel={`${rateName}, ${rate ? rate.value : "not yet"}`}>
                    <AppText variant="recordingRate">{rateName}</AppText>
                    <View style={styles.rateRule} />
                    <AppText variant="recordingRate" style={tabular}>{rate ? rate.value.replace(" /km", " / km") : "—"}</AppText>
                  </View>
                </>
              ) : (
              <>
              <SheetStatusLine
                testID="gps-status"
                tone={model.gps?.state === "good" && !sheetNotice ? "good" : "warning"}
                label={sheetNotice?.title ?? model.gps?.label ?? ""}
              />
              {sheetNotice ? (
                <View style={styles.message} testID="map-notice">
                  <AppText variant="sheetMessage" style={styles.messageText}>
                    {sheetNotice.body}
                  </AppText>
                </View>
              ) : guidance ? (
                <View testID={GUIDANCE_ID[guidance.kind]} accessible accessibilityLabel={`${guidance.headline}. ${guidance.detail}`}>
                  <AppText variant="statusHeading" numberOfLines={1} adjustsFontSizeToFit style={styles.guideHeadline}>
                    {guidance.headline}
                  </AppText>
                  <AppText variant="rowDetail" tone="textSecondary" numberOfLines={1} style={styles.guideDetail}>
                    {guidance.detail}
                  </AppText>
                </View>
              ) : null}
              </>
              )}
              {actionRow(
                pauseButton,
                rateSheet ? styles.rateActions : sheetNotice || guidance ? styles.recordingActions : styles.recordingActionsAlone,
              )}
            </MapSheet>
          )}
          {decision && model.mode !== "paused" ? null : panel}
        </View>
      </View>
      {petOpen ? <PetTripSheet trip={petTrip} recording={underway} onHeight={setPetSheet} /> : null}
      {!petOpen && needsExplanation && displayName && underway && capturePreview.loops.length > 0 && (
        <FirstCaptureSheet name={displayName} onDone={markExplained} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  home: { flex: 1, backgroundColor: color.background },
  statusBand: { position: "absolute", top: 0, left: 0, right: 0, backgroundColor: color.background },
  // Frame y 633 to 744: clear to navy, ending where the tab bar begins.
  fade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 114,
    backgroundImage: `linear-gradient(180deg, ${color.background}00, ${color.background})`,
  },
  top: { position: "absolute", left: 16, right: 16, gap: 10 },
  // design/journeys 05: the chip at 14 pt and the countdown at 16 pt below the safe area, 16 and 17 pt in.
  reset: { alignSelf: "flex-end", marginTop: 12, marginRight: -1 },
  // Beside the level chip: the chip keeps its place top left and the countdown stays top right.
  resetBeside: { position: "absolute", right: -1, top: 12, marginTop: 0 },
  playerChip: { alignSelf: "flex-start", marginTop: 10 },
  goals: { alignSelf: "flex-start", marginTop: -2 },
  bottom: { position: "absolute", left: 20, right: 20, bottom: 0, gap: 12 },
  // 05: two 46 pt buttons 6 pt apart, 17 pt from the edge, 85 pt above the action; the
  // attribution bar sits between them.
  side: { flexDirection: "row", justifyContent: "flex-end", alignItems: "flex-end", marginRight: -3, marginBottom: 73 },
  sideButtons: { gap: 6 },
  // design/pets 06, 09: 12 pt from the edge, its circle level with the lower map button.
  petPlace: { position: "absolute", left: -8, bottom: -4 },
  lower: { gap: 12 },
  // Review 08: Play at 650, 22 pt higher, with the credit line between it and the tabs; the map buttons stay put.
  lowerOverCredit: { marginBottom: 22 },
  sideOverCredit: { marginBottom: 51 },
  // The dark capsules of the Map read over pale fog.
  darkCapsule: { backgroundColor: color.surfacePanel },
  row: { flexDirection: "row", gap: 10, marginHorizontal: -1 },
  grow: { flex: 1 },
  finish: { width: 129, paddingHorizontal: 14, backgroundColor: color.surfaceSheetAction },
  notice: { marginHorizontal: -4, marginBottom: 2 },
  sheetAction: { backgroundColor: color.surfaceSheetAction },
  // M07: "Choose a name" 168 pt and Play 178 pt, 8 pt apart, from x 18 at y 672.
  nameRow: { flexDirection: "row", gap: 8, marginHorizontal: -2, marginTop: -1 },
  nameButton: { width: 168, paddingHorizontal: 12 },
  namePlay: { flex: 1 },
  hidden: { display: "none" },
  disabled: { opacity: 0.45 },
  // design/journeys 10: the HUD card 12 pt under the safe area.
  hud: { marginTop: 10 },
  // 45, 10: the map buttons end 43 pt above the sheet; the attribution bar sits between.
  sideOverSheet: { marginBottom: 31 },
  // M17: a navy band from 598 under the attribution, the title at 609, the line at 637 and Play at 671.
  sideOverFirst: { marginBottom: 37 },
  firstMap: { marginHorizontal: -20, paddingHorizontal: 20, paddingTop: 11, backgroundColor: color.background },
  firstMapTitle: { height: 26, lineHeight: 26 },
  firstMapLine: { marginTop: 2, height: 20, lineHeight: 20 },
  firstMapPlay: { marginTop: 14 },
  // 45, from the handle (575): the icon at 594, "Finding GPS" 583 to 615, the line 618 to 644, the
  // button at 673. Single lines keep a natural line height and are centred in their frame box.
  search: { flexDirection: "row", paddingLeft: 3 },
  searchIcon: { width: 29, height: 29, marginTop: 19 },
  searchText: { flex: 1, marginLeft: 17 },
  searchTitle: { marginTop: 8, height: 32, lineHeight: 32 },
  searchBody: { marginTop: 7, marginBottom: 4, lineHeight: 18 },
  searchCancel: { marginTop: 29 },
  // 10 and M02, from the status line (608): the headline 613 to 642, the detail 643 to 665, the
  // buttons at 673. 11 and M01: the message centred in 611 to 666.
  guideHeadline: { marginTop: 5, height: 29, lineHeight: 29 },
  guideDetail: { marginTop: 1, height: 22, lineHeight: 22 },
  message: { marginTop: 3, marginBottom: -1, minHeight: 55, justifyContent: "center" },
  messageText: { lineHeight: 19 },
  recordingActions: { marginTop: 8 },
  recordingActionsAlone: { marginTop: 16 },
  // M15, M16: the kicker at 590, the rate at 620 (35 pt line), Pause and Finish at 673.
  rateKicker: { marginTop: 7, height: 18, lineHeight: 18 },
  rateRow: { marginTop: 12, height: 35, flexDirection: "row", alignItems: "center", gap: 10 },
  rateRule: { width: 1, height: 22, backgroundColor: color.textPrimary, opacity: 0.52 },
  rateActions: { marginTop: 18 },
  // 46, from the handle (497): "Paused" 522 to 551, the note centred in 560 to 636, the buttons at 673.
  stoppedHead: { flexDirection: "row", alignItems: "center", height: 29, marginTop: 25, paddingHorizontal: 2 },
  stoppedTitle: { flex: 1, lineHeight: 29 },
  stoppedAside: { lineHeight: 29 },
  stoppedBody: { marginTop: 9, minHeight: 76, justifyContent: "center", paddingHorizontal: 2, gap: 8 },
  note: { lineHeight: 18 },
  stoppedActions: { marginTop: 37 },
  // 12, from the handle (414): the title 433 to 475, the line 481 to 510, the figures 525 to 592,
  // the button at 606 and the discard action 675 to 719.
  recoveryTitle: { marginTop: 19, height: 42, lineHeight: 42, marginHorizontal: -4 },
  recoveryNote: { marginTop: 11.5, marginBottom: 5.5, lineHeight: 18 },
  recoveryFigures: { marginTop: 15, marginHorizontal: -4, minHeight: 67 },
  save: { marginTop: 14 },
  discard: { minHeight: 44, marginTop: 15, marginBottom: 8, justifyContent: "center" },
});
