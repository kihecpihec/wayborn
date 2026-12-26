// World Map (Map tab, design/places map). The map fills the screen; its boxes and pixel symbols stand on it, and the player's
// character says in a bubble what is going on. Recording state lives in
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
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePathname, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as Location from "expo-location";
import MapView from "./MapView";
import type { CaptureMarks, PetMarks, TilesState } from "./mapMessages";
import { cellToBoundary, cellToLatLng, cellsToMultiPolygon } from "h3-js";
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
import { territoryOverlay } from "../territory/overlay";
import { FirstCaptureSheet } from "../territory/CaptureSheets";
import { CLOSE_HINT_M } from "../territory/preview";
import { captureMoment, estimatedTaken } from "../territory/captureSummary";
import { flagUri } from "../territory/flagArt";
import { groundColour } from "../territory/flags";
import { explanationNeeded } from "../location/locationAccess";
import { markLocationExplained, wasLocationExplained } from "../location/locationExplained";
import { useWalkSession } from "../WalkSession";
import { useSpecialization } from "../specialization/SpecializationProvider";
import { modeLabel, modeStat, outingLabel, type ActivityMode } from "../activityMode";
import { useSync } from "../SyncProvider";
import { discoveryBoundaries } from "../discovery.ts";
import { finishWords, mapScreen, PAUSE_NOTE, recordingGuidance, type RecordingGuidance } from "./mapScreen";
import { shownPosition } from "../location/idlePosition";
import { useIdlePosition } from "../location/useIdlePosition";
import { useOnline } from "../useOnline";
import { useStoredAdventures } from "../adventure/useStoredAdventure";
import { discardWords, interruptedWords } from "../adventure/interrupted";
import { newPlaces } from "../adventure/adventureSummary";
import { dayTime } from "../adventure/Timeline";
import { useClock } from "../useClock";
import { formatActiveTime, formatDistance, summaryDistance, summaryDuration } from "../progressDisplay";
import {
  Appear,
  Breathe,
  MapCountdownBox,
  MapCredits,
  MapGoals,
  MapHud,
  MapImage,
  MapLevelBox,
  MapPetButton,
  MapSymbol,
  MapTalk,
  ModeChoices,
  SymbolRow,
  Tap,
  color,
  confirmAction,
  flags,
  haptics,
  places,
  startLabel,
  useReduceMotion,
  type ConfirmRequest,
  type MapSymbolName,
} from "../ui";
import { portraitSprite } from "../avatar/sprites";
import { useProfileModel } from "../profile/ProfileScreen";

/** Keeps the guidance test IDs the capture and discovery checks rely on. */
const GUIDANCE_ID: Record<RecordingGuidance["kind"], string> = {
  "close-loop": "close-loop",
  places: "discovery-estimate",
};
/** The symbol of what a message offers; `label` is its word. */
const ACTION_SYMBOL = { settings: "gear", "retry-storage": "retry", "retry-save": "retry", "retry-discovery": "retry", play: "play", "cancel-search": "cross" } as const satisfies Record<string, MapSymbolName>;
const GPS_BARS: Record<string, 0 | 1 | 2 | 3> = { good: 3, acquiring: 1, weak: 1 };

/** What the player's character says (design/places map 02 to 18), and the symbols under it. */
type Moment = {
  testID: string;
  actions: ReactNode;
  /** A second way on, left or right of Play (the unicorn stands on the left). It can come late, so it never moves Play. */
  before?: ReactNode;
  after?: ReactNode;
  /** No bubble: only symbols. */
  title?: string;
  body?: string;
  /** Something that stopped the adventure, or a question: large words, and nothing else to press on the map. */
  big?: boolean;
  /** Large words only: the map keeps its symbols. */
  loud?: boolean;
  aside?: string;
  asideLabel?: string;
  bubbleID?: string;
  bodyTestID?: string;
  looking?: boolean;
};

/** The credits' line with its gap, the symbols' row with its gap, and the room for the unicorn's question. */
const CREDITS = 22;
const CONTROLS = 88;
const PET_BUBBLE = 128;

const NO_NAMES: ReadonlySet<string> = new Set();
const outline = (cell: string) => cellToBoundary(cell) as [number, number][];
const NO_CELLS: readonly string[] = [];
/** How long a capture is celebrated once the player can see it. */
const CAPTURED_MS = 7000;

/** Re-renders every second while `on` (the paused time). */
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
  // The basemap's state from the map document; "unavailable" is said in the bubble (design/journeys M05).
  const [tiles, setTiles] = useState<TilesState>("loading");
  const [retryTiles, setRetryTiles] = useState(0);
  const [busy, setBusy] = useState<"continue" | "save" | null>(null);
  /** The interrupted adventure that could not be opened to go on. */
  const [unopened, setUnopened] = useState<string | null>(null);
  // Mode selection (M2-02): open before an adventure starts; the choice lasts for that adventure only.
  const { defaultMode } = useSpecialization();
  const [choosing, setChoosing] = useState(false);
  const [chosen, setChosen] = useState<ActivityMode | null>(null);

  const {
    session: { phase, track, discovery, completed, signal, mode: sessionMode, lastSample },
    notice,
    dispatch,
    start,
    finish,
    continueDraft,
    discard,
    saving,
    canStart,
    saveError,
    walks,
    trail,
    capturing,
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
  const { look, pet, pets, goals, flag } = useEconomy();
  const goalsReady = goals ? goalBoard(goals).ready.length : 0;
  // Idle level chip (owner request, 18 December 2026): confirmed values only; tapping it peeks at your standing.
  const profile = useProfileModel();
  const { mapLayer } = useGuild();
  const { frontier, territory: ground } = walks;
  const { season } = frontier;
  const territory = useMemo(
    () => territoryOverlay(ground.cells, ground.owners, look, guildLayer ? mapLayer : null, flag),
    [ground, look, guildLayer, mapLayer, flag],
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
    const closed = petWasOpen.current && !petOpen;
    petWasOpen.current = petOpen;
    if (!closed) return;
    // Focus returns to the unicorn (PET_CAPTURE-09), once its button is back on the screen.
    const frame = requestAnimationFrame(() => {
      if (!petButton.current) return;
      if (Platform.OS === "web") petButton.current.focus();
      else AccessibilityInfo.sendAccessibilityEvent(petButton.current, "focus");
    });
    return () => cancelAnimationFrame(frame);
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

  // The pending capture of the adventure on screen (D22).
  const underway = model.mode === "recording" || model.mode === "paused" || model.mode === "interrupted";
  const loopStart = underway && capturePreview.open && capturePreview.open.distanceM <= CLOSE_HINT_M
    ? capturePreview.open : null;
  const path = usePathname();
  // A loop that just closed is celebrated for some seconds, from when the player is on the Map (design/places map 36, 38).
  const { gained } = capturePreview;
  const [celebrated, setCelebrated] = useState(gained);
  const fresh = underway && gained !== celebrated ? gained : null;
  const onMap = path === "/";
  useEffect(() => {
    if (!fresh || !onMap) return;
    const timer = setTimeout(() => setCelebrated(fresh), CAPTURED_MS);
    return () => clearTimeout(timer);
  }, [fresh, onMap]);
  const mates = mapLayer?.names;
  /** The cells of the adventure on screen; the draft's own while it is offered. */
  const captured = recovering ? (recovery?.capture?.cells ?? NO_CELLS) : capturePreview.cells;
  const capturedCount = useMemo(() => estimatedTaken([...captured], ground.cells, mates).length, [captured, ground.cells, mates]);
  const colour = useMemo(() => groundColour(flag, "mine"), [flag]);
  // The ground keeps the player's color from the moment the loop closes until the server has it: also after finishing, and offline.
  const waiting = walks.provisionalCaptures;
  const sessionCells = underway || (model.mode === "finished" && walks.status !== "ready") ? capturePreview.cells : null;
  const captureMarks = useMemo((): CaptureMarks | null => {
    const held = new Set(ground.cells.filter(([, , mine]) => mine).map(([cell]) => cell));
    const cells = [...new Set([...waiting, ...captured, ...(sessionCells ?? [])])].filter((cell) => sessionCells?.has(cell) || !held.has(cell));
    if (!cells.length) return null;
    const last = gained?.cells ?? (captured === capturePreview.cells ? [...captured] : captured);
    const points = [...last].map((cell) => cellToLatLng(cell));
    const middle = [0, 1].map((i) => points.reduce((sum, point) => sum + point[i], 0) / points.length);
    const nearest = points.reduce((best, p) => (Math.hypot(p[0] - middle[0], p[1] - middle[1]) < Math.hypot(best[0] - middle[0], best[1] - middle[1]) ? p : best), points[0]);
    return {
      colour,
      shapes: cellsToMultiPolygon(cells) as [number, number][][][],
      cells: cells.map(outline),
      fresh: fresh ? { id: capturePreview.cells.size, cells: fresh.cells.map(outline), from: [fresh.at.latitude, fresh.at.longitude] } : null,
      flag: (underway || recovering) && nearest ? { uri: flagUri(colour), at: nearest as [number, number] } : null,
    };
  }, [waiting, captured, sessionCells, capturePreview.cells, gained, fresh, colour, ground.cells, underway, recovering]);

  const sessionPlaces = [...discovery.cells].filter(
    (c) => !walks.confirmed.has(c),
  ).length;

  const now = useNow(model.mode === "paused");
  // An adventure that was interrupted: the player goes on with it, saves it or throws it away (design/places map 32 to 34).
  const interrupted = recovering || model.mode === "interrupted";
  const clock = useClock(interrupted);
  const words = interruptedWords({
    outing: outingLabel(shownMode),
    endedAt: recovering ? (draft?.endedAt ?? null) : (lastSample?.timestamp ?? null),
    now: clock,
    closed: recovering,
    clock: dayTime,
  });
  const heldMs =
    held.totalMs + (held.since === null ? 0 : Math.max(0, now - held.since));

  const { height: windowHeight } = useWindowDimensions();
  const bottomPad = Math.max(insets.bottom, 4) + 1;
  /** "Finish adventure?" is on the Map: its own symbols wait. */
  const [asking, setAsking] = useState(false);
  /** The player's character asks, over the Map in the evening. */
  function ask(question: Omit<ConfirmRequest, "onMap">) {
    setAsking(true);
    return confirmAction({
      ...question,
      onMap: { face: portraitSprite(look), evening: model.mode !== "paused", bottom: Math.max(0, windowHeight - (homeHeight || windowHeight)) + bottomPad + CREDITS },
    }).finally(() => setAsking(false));
  }
  const askToFinish = () => ask({
    ...finishWords({
      summary: `${summaryDistance(meters)} ${outingLabel(shownMode)} in ${seconds < 60 ? activeTime : summaryDuration(seconds * 1000)}`,
      captured: capturedCount,
      openLoop: loopStart,
      outing: outingLabel(shownMode),
      keeps: walks.status === "unavailable" ? "It stays in this browser session only." : undefined,
    }),
    confirmLabel: "Finish adventure",
    cancelLabel: "Cancel",
  });
  async function finishAdventure() {
    const id = activeWalkId ?? `session-${completed.length + 1}`;
    if (!saveError) {
      if (!(await askToFinish())) return;
      haptics.primaryAction();
    }
    // Only an adventure with an accepted fix is stored; never show a result for nothing.
    const recorded = track.position !== null;
    if ((await finish()) && recorded)
      router.push({ pathname: "/adventure/[id]", params: { id } });
  }

  async function goOn() {
    if (!draft) return start();
    setBusy("continue");
    const opened = await continueDraft(draft.id).finally(() => setBusy(null));
    setUnopened(opened ? null : draft.id);
  }
  async function saveInterrupted() {
    if (!draft) return finishAdventure();
    if (!(await askToFinish())) return;
    haptics.primaryAction();
    setBusy("save");
    if (await walks.settle("recover", draft.id).finally(() => setBusy(null))) {
      sync.trigger("finished");
      router.push({ pathname: "/adventure/[id]", params: { id: draft.id } });
    }
  }
  async function throwAway() {
    const outing = outingLabel(shownMode);
    const places = recovering ? (newPlaces(recovery?.summary?.cells ?? null, walks.confirmed) ?? 0) : sessionPlaces;
    const confirmed = await ask({
      ...discardWords(outing, meters > 0 ? summaryDistance(meters) : null, places),
      confirmLabel: "Discard adventure",
      cancelLabel: `Keep ${outing}`,
      destructive: true,
    });
    if (!confirmed) return;
    haptics.attention();
    if (draft) await walks.settle("discard", draft.id);
    else await discard();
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

  // The completion sheet (a route above the tabs) covers the lower part of the Map; keep the
  // player visible above it, as on M2-06 to M2-08.
  const reduceMotion = useReduceMotion();
  const sheetRoute = path.startsWith("/adventure/");
  const sheetCover = sheetRoute ? Math.round(windowHeight * 0.6) : 0;

  const showToast =
    (model.mode === "recording" ||
      model.mode === "paused" ||
      model.mode === "interrupted") &&
    sessionPlaces > 0;

  // Every button is a pixel symbol without words (Ismar, 24 December 2026); `label` is what a screen reader says.
  const finishButton = <MapSymbol symbol="finish" label="Finish adventure" loading={saving} onPress={() => void finishAdventure()} />;
  const resumeButton = <MapSymbol symbol="play" label="Resume" onPress={() => start()} disabled={!canStart} />;
  const playButton = <MapSymbol symbol="play" label="Play" disabled={!canStart} onPress={openChooser} />;
  const recordingButtons = <><MapSymbol symbol="pause" label="Pause" onPress={() => dispatch({ type: "pause" })} />{finishButton}</>;
  const heldButtons = <>{resumeButton}{finishButton}</>;
  /** `first` goes before Save and the trash can: Continue, or what makes it possible. */
  const interruptedButtons = (first: ReactNode) => (
    <>
      {first}
      <MapSymbol symbol={first ? "checkQuiet" : "check"} label="Finish and save" loading={busy === "save" || saving} disabled={busy !== null || walks.busy} onPress={() => void saveInterrupted()} />
      <MapSymbol symbol="trash" label="Discard adventure" disabled={busy !== null || saving || walks.busy} onPress={() => void throwAway()} />
    </>
  );
  const continueButton = words.goOn ? (
    <MapSymbol symbol="play" label="Continue" loading={busy === "continue"} disabled={busy !== null || !canStart || walks.busy} onPress={() => void goOn()} />
  ) : null;

  const guidance = recordingGuidance({
    openLoop: loopStart,
    places: showToast ? sessionPlaces : 0,
    outing: outingLabel(shownMode),
  });
  const idleControls = model.mode === "idle" || model.mode === "finished";
  // Before any adventure, the idle Map says what Play does (design/journeys M17).
  const firstMap = model.mode === "idle" && walks.status === "ready" && walks.confirmed.size === 0 && walks.entries.length === 0;

  /** What a notice from the session says, and what can be done about it. */
  const noticeMoment = (n: NonNullable<typeof model.notice>): Moment => {
    const action = n.action;
    const offered = !action || action.id === "play" ? playButton : (
      <MapSymbol symbol={ACTION_SYMBOL[action.id]} label={action.label} loading={action.id === "retry-discovery" && retryingDiscovery} onPress={() => onNoticeAction(action.id)} />
    );
    const actions =
      action?.id === "retry-save" || action?.id === "cancel-search" || idleControls ? offered
        : model.mode === "recording" ? recordingButtons
          : model.mode === "interrupted" ? interruptedButtons(action?.id === "settings" && words.goOn ? offered : continueButton)
            : offered;
    return { testID: "map-notice", title: n.title, body: n.body, big: n.kind === "permission" || n.kind === "storage", actions };
  };
  const moment = ((): Moment => {
    const n = model.notice;
    const stopped: Moment = {
      testID: recovering ? "adventure-recovery" : "adventure-interrupted",
      big: true,
      title: `${modeLabel(shownMode)} interrupted`,
      body: draft && unopened === draft.id ? `Couldn’t open this ${outingLabel(shownMode)}. Try again, save it, or throw it away?` : words.body,
      actions: interruptedButtons(continueButton),
    };
    if (recovering) return stopped;
    // A capture is said before anything else: the player must never have to wonder. Only a failed save goes first.
    if (fresh && model.mode === "recording" && n?.kind !== "storage")
      return {
        testID: "adventure-recording", bubbleID: "loop-captured", loud: true, actions: recordingButtons,
        ...captureMoment({ gained: fresh.cells, captured: [...capturePreview.cells], territory: ground.cells, mates, outing: outingLabel(shownMode) }),
      };
    // Once location is allowed again in Settings, the player can go on.
    const allowedAgain = model.mode === "interrupted" && n?.kind === "permission" && idle.granted;
    if (n && !allowedAgain && (model.mode !== "paused" || n.action?.id === "retry-save")) return noticeMoment(n);
    switch (model.mode) {
      case "paused": {
        const time = formatActiveTime(heldMs / 1000).padStart(5, "0");
        return {
          testID: "adventure-paused",
          big: true,
          title: "Paused",
          aside: time,
          asideLabel: `Paused for ${time}`,
          body: `${PAUSE_NOTE}${walks.status === "ready" ? "" : " This browser keeps your trail for this session only."}`,
          actions: heldButtons,
        };
      }
      case "interrupted":
        return stopped;
      case "searching":
        return {
          testID: "gps-search",
          title: "Finding GPS…",
          body: model.gps?.label ?? "Recording hasn’t started.",
          bodyTestID: "gps-status",
          looking: true,
          actions: <MapSymbol symbol="cross" label="Cancel GPS search" onPress={() => dispatch({ type: "cancel" })} />,
        };
      case "recording": {
        const say = (words: Partial<Moment>): Moment => ({ testID: "adventure-recording", actions: recordingButtons, ...words });
        // M05: recording carries on without the basemap.
        if (tiles === "unavailable") return say({ bubbleID: "map-unavailable", title: "Map unavailable", body: `Your ${outingLabel(shownMode)} is still recording. Map tiles need a connection.` });
        // Said while recording, so no effort is lost without the player knowing (D22).
        if (capturePreview.oversized) return say({ bubbleID: "capture-too-large", title: "Loop too large", body: "Try smaller loops under 4 km². Stay on safe paths." });
        // A run or ride leads with its pace or speed until there is a loop to close (design/places map 07).
        if (shownMode !== "walk" && rate && (!guidance || guidance.kind === "places"))
          return say({ bubbleID: "mode-rate", title: rate.value, body: shownMode === "cycle" ? "Your average speed" : "Your average pace" });
        return guidance ? say({ bubbleID: GUIDANCE_ID[guidance.kind], title: guidance.headline, body: guidance.detail }) : say({});
      }
      default:
        if (tiles === "unavailable")
          return {
            testID: "map-unavailable",
            title: "Map unavailable",
            body: "Map tiles need a connection. You can still start an adventure.",
            after: <MapSymbol symbol="retry" label="Try again" onPress={() => setRetryTiles((count) => count + 1)} />,
            actions: playButton,
          };
        // M07: exploring works without a name; capture needs one.
        if (model.mode === "idle" && displayName === null)
          return {
            testID: "choose-name",
            title: "Choose a name to capture",
            body: "You can explore now. Claiming ground needs a public name.",
            before: <MapSymbol symbol="pencil" label="Choose a name" onPress={() => router.push("/username")} />,
            actions: playButton,
          };
        if (firstMap) return { testID: "first-map", title: "Move to lift the fog", body: "Places you discover stay visible.", actions: playButton };
        return { testID: "map-idle", actions: playButton };
    }
  })();

  // The HUD stays over a live, paused or interrupted adventure, also one that is still to be continued.
  const showHud = model.top === "hud" && (!recovering || !!recovery?.summary) && !petOpen;
  const boxTop = insets.top + 10;
  const chromeTop = boxTop + (showHud ? 54 : 38) + 8;
  const calm = !petOpen && !asking && !choosing;
  // A question or a stop leaves only its own symbols; everything else keeps the round of the Map's symbols.
  const showSide = calm && !moment.big;
  const showChip = calm && model.mode === "idle";
  const showReset = showChip && !!season?.endsAt;
  // Goals stays through the adventure (design/places map 05 to 09), under its figures.
  const showGoals = calm && !interrupted && model.mode !== "finished";
  const showPet = !!petTrip && !!displayName && !moment.big && (idleControls || model.mode === "recording");
  // The unicorn is back: its result opens by itself on the calm idle Map, a moment after anything else that is waiting. A
  // tapped notification opens it at once, also during an adventure.
  const asked = usePetRequest();
  const petNews = petTrip?.waiting ?? null;
  const petCalm = path === "/" && model.mode === "idle" && !choosing && !asking && !petOpen && (moment.testID === "map-idle" || moment.testID === "first-map");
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
  // The map stays where it is when a bubble comes or goes: only the symbols count, and the unicorn's question while it is open.
  const controls = bottomPad + CREDITS + CONTROLS;
  // The unicorn's question and trip dim the map around its ground (design/places map 29, 30).
  const petDims = petOpen && !!(petMarks?.targets.length || petMarks?.away.length);
  const veiled = choosing || asking;
  const dark = veiled || petDims || model.mode === "paused";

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
          insets={{ top: chromeTop, bottom: petOpen ? controls + PET_BUBBLE : Math.max(controls + 8, sheetCover) }}
          recenter={recenter + idle.openings}
          focus={focus}
          pixel={pixel}
          discovery={overlay}
          territory={territory}
          capture={captureMarks}
          loopStart={loopStart?.start}
          colour={colour}
          onTerritoryPress={openTerritory}
          onTilesChange={setTiles}
          retryTiles={retryTiles}
          reduceMotion={reduceMotion}
        />
      </View>

      {path === "/" ? <StatusBar style={dark ? "light" : "dark"} /> : null}

      <View style={[styles.top, { top: boxTop }]} pointerEvents="box-none">
        {showChip ? (
          <Appear rise={-8} style={styles.level}>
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
              <MapLevelBox
                portrait={portraitSprite(look)}
                level={profile.kind === "ready" ? profile.level : null}
                confirmedXp={profile.kind === "ready" ? profile.confirmedXp : 0}
                levelStartXp={profile.kind === "ready" ? profile.levelStartXp : 0}
                levelEndXp={profile.kind === "ready" ? profile.levelEndXp : 1}
              />
            </Tap>
          </Appear>
        ) : null}
        {showReset && season?.endsAt ? (
          <Appear rise={-8} style={styles.reset}>
            {(() => {
              const refreshing = ground.stale || season.endsAt <= frontier.now;
              const time = countdownText(season.endsAt - frontier.now).replace(/ 0(?=\d)/, " ");
              return (
                <MapCountdownBox testID="map-countdown" value={refreshing ? "Refreshing" : time} label={refreshing ? "Refreshing territory" : `Reset in ${time}`}
                  accessibilityHint="Opens the season"
                  onPress={() => router.push({ pathname: "/frontier/[page]", params: { page: "season" } })} />
              );
            })()}
          </Appear>
        ) : null}
        {showHud ? (
          <Appear rise={-12} style={styles.hud}>
            <MapHud testID="map-hud" distance={distance} activeTime={activeTime} mode={shownMode} modeLabel={modeLabel(shownMode)}
              captured={(recovering ? recovery?.capture : capturing) ? { cells: capturedCount, flag: { uri: flagUri(capturedCount ? colour : flags.none) }, fresh: !!fresh && capturedCount > 0 } : null}
              gps={model.gps ? { bars: GPS_BARS[model.gps.state] ?? 0, label: model.gps.label } : null} />
          </Appear>
        ) : null}
        {showGoals ? (
          <Appear key={showHud ? "adventure" : "idle"} rise={-8} style={[styles.goals, { top: showChip ? 46 : 60 }]}>
            <MapGoals testID="map-goals" ready={goalsReady} onPress={() => router.push("/goals")} />
          </Appear>
        ) : null}
      </View>

      {choosing ? <View style={[StyleSheet.absoluteFill, styles.veil]} /> : null}
      <View style={[styles.bottom, { paddingBottom: bottomPad }]} pointerEvents="box-none">
        <View pointerEvents="box-none">
          {asking ? <View style={styles.controls} /> : petOpen ? (
            <PetTripSheet trip={petTrip} recording={underway} />
          ) : choosing ? (
            <Appear testID="mode-chooser">
              <MapTalk face={portraitSprite(look)} title="How are you moving?" body="You can’t change it until you finish." />
              <View style={styles.modes}><ModeChoices selected={startMode} defaultMode={defaultMode} onSelect={setChosen} /></View>
              <SymbolRow style={styles.controls}>
                <MapSymbol testID="mode-cancel" symbol="cross" label="Cancel" onPress={() => {
                  setChoosing(false);
                  setChosen(null);
                }} />
                <MapSymbol testID="begin-adventure" symbol="play" label={startLabel[startMode]} disabled={!canStart} onPress={() => void beginAdventure(startMode)} />
              </SymbolRow>
            </Appear>
          ) : (
            <View testID={moment.testID} pointerEvents="box-none">
              {moment.title ? (
                <Appear key={`${moment.testID}:${moment.bubbleID ?? ""}`} rise={6} style={showSide && styles.besideSymbols} pointerEvents="none">
                  <MapTalk testID={moment.bubbleID} title={moment.title} body={moment.body} bodyTestID={moment.bodyTestID} big={moment.big || moment.loud} alert={moment.big && model.mode !== "paused"}
                    aside={moment.aside} asideLabel={moment.asideLabel}
                    face={moment.looking ? <Breathe><MapImage source={portraitSprite(look)} width={42} height={42} /></Breathe> : portraitSprite(look)} />
                </Appear>
              ) : null}
              <SymbolRow style={styles.controls} before={moment.before} after={moment.after}>{moment.actions}</SymbolRow>
            </View>
          )}
          {/* The unicorn's button stays mounted: focus returns to it when its question closes. */}
          <View style={[styles.petPlace, !showSide && styles.hidden]} pointerEvents="box-none">
            {showPet ? (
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
                <PetImage art="face" cell={1.74} />
              </MapPetButton>
            ) : null}
          </View>
          {showSide ? (
            <View style={styles.sideButtons} pointerEvents="box-none">
              <MapSymbol
                symbol="style"
                label={pixel ? "Map style: pixel. Switch to standard map" : "Map style: standard. Switch to pixel map"}
                testID="map-style"
                onPress={() => setMapStyle(pixel ? "standard" : "pixel")}
              />
              <MapSymbol
                symbol="locate"
                label={point ? "Recenter on your position" : "Recenter the map"}
                testID="map-recenter"
                onPress={() => {
                  clearMapFocus();
                  setRecenter((value) => value + 1);
                  // Recenter works without an adventure; without permission it explains and asks.
                  if (!point && !idle.granted) void idle.askToLocate();
                }}
              />
            </View>
          ) : null}
        </View>
        <View style={styles.credits}><MapCredits pixel={pixel} onDark={dark} /></View>
      </View>
      {!petOpen && needsExplanation && displayName && underway && capturePreview.cells.size > 0 && !fresh && (
        <FirstCaptureSheet name={displayName} onDone={markExplained} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  home: { flex: 1, backgroundColor: color.background },
  // design/places map 01: the level 14 pt in, the season on the right, Goals under them.
  top: { position: "absolute", left: 14, right: 14 },
  level: { alignSelf: "flex-start" },
  reset: { position: "absolute", right: 0, top: 0 },
  hud: { alignSelf: "center" },
  goals: { position: "absolute", left: -2 },
  veil: { backgroundColor: places.map.veil },
  bottom: { position: "absolute", left: 12, right: 12, bottom: 0 },
  controls: { height: 80, marginTop: 8 },
  modes: { marginTop: 22, marginBottom: 20 },
  // The bubble ends before the map style's symbol.
  besideSymbols: { marginRight: 56 },
  petPlace: { position: "absolute", left: 2, bottom: 4 },
  sideButtons: { position: "absolute", right: 0, bottom: 2, alignItems: "center", gap: 8 },
  credits: { paddingTop: CREDITS - 16 },
  hidden: { display: "none" },
});
