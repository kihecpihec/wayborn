// World Map (Map tab): M2-01, M2-03, M2-04, M2-05, M2-11, M2-11b, M2-12, M2-13, M2-14.
// The map fills the screen; native glass chrome floats above it. Recording state lives in
// WalkSessionProvider above the tabs, so nothing here can pause, finish or discard an
// adventure except the player's explicit actions.
import { useEffect, useMemo, useState } from "react";
import { countdownText } from "../competition/model";
import { useMapStyle } from "../settings/MapStyle";
import { useGuild } from "../guild/GuildProvider";
import {
  Linking,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type StyleProp,
  type TextStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePathname, useRouter } from "expo-router";
import * as Location from "expo-location";
import MapView from "./MapView";
import { clearMapFocus, useMapFocus } from "./mapFocus";
import { useEconomy } from "../economy/EconomyProvider";
import { contextualLocationRequest } from "../location/locationExplanation";
import { useTerritoryProfile } from "../territory/TerritoryProfileProvider";
import { cellsArea, territoryDetail, territoryOverlay } from "../territory/overlay";
import { FirstCaptureSheet, TerritoryPanel } from "../territory/CaptureSheets";
import { CLOSE_HINT_M } from "../territory/preview";
import { explanationNeeded } from "../location/locationAccess";
import { markLocationExplained, wasLocationExplained } from "../location/locationExplained";
import { useWalkSession } from "../WalkSession";
import { useSpecialization } from "../specialization/SpecializationProvider";
import { modeLabel, modeStat, type ActivityMode } from "../activityMode";
import { useSync } from "../SyncProvider";
import { discoveryBoundaries } from "../discovery.ts";
import { mapScreen, hudStatusLabel, PAUSE_NOTE } from "./mapScreen";
import { shownPosition } from "../location/idlePosition";
import { useIdlePosition } from "../location/useIdlePosition";
import { useOnline } from "../useOnline";
import { useStoredAdventures } from "../adventure/useStoredAdventure";
import {
  ESTIMATED_XP_PER_PLACE,
  formatActiveTime,
  formatArea,
  formatDistance,
  summaryDistance,
} from "../progressDisplay";
import {
  AppText,
  Button,
  DiscoveryEstimateChip,
  Figures,
  GlassRoundButton,
  GpsStatusChip,
  MapHud,
  MapPill,
  MapSheet,
  ModeChooser,
  MapNotice,
  PlayerChip,
  TextAction,
  color,
  confirmAction,
  haptics,
  useReduceMotion,
} from "../ui";
import { faceSprite } from "../avatar/sprites";
import { useProfileModel } from "../profile/ProfileScreen";

/** What the player was doing, for "Wayborn closed during your …". */
const OUTING: Record<ActivityMode, string> = { walk: "walk", run: "run", cycle: "ride" };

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
  });
  const recovering = model.mode === "recovery";
  const { displayName, needsExplanation, markExplained } = useTerritoryProfile();
  const { look } = useEconomy();
  // Idle level chip (owner request, 18 December 2026): confirmed values only; tapping it peeks at your standing.
  const profile = useProfileModel();
  const [selected, setSelected] = useState<{ name: string; mine: boolean } | null>(null);
  const { mapLayer } = useGuild();
  const { frontier, territory: ground } = walks;
  const { season } = frontier;
  const territory = useMemo(
    () => territoryOverlay(ground.cells, ground.owners, look, guildLayer ? mapLayer : null),
    [ground, look, guildLayer, mapLayer],
  );
  const detail = selected && territoryDetail(ground.cells, selected);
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

  // What the map shows: the live adventure, or the restored draft while recovery is offered.
  const recoveredTrail = recovering && recovery ? recovery.trail : null;
  const lastPoint = recoveredTrail?.at(-1)?.at(-1) ?? null;
  const point = shownPosition(model.mode, recoveredTrail ? lastPoint : track.position, idle.position);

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
  const captureMarks = useMemo(
    () => (underway ? { loops: capturePreview.loops, start: loopStart?.start ?? null } : undefined),
    [underway, capturePreview.loops, loopStart?.start],
  );
  const capturedArea = underway && capturePreview.cells.size ? formatArea(cellsArea(capturePreview.cells)) : null;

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
        message: `${modeLabel(shownMode)} · ${summaryDistance(meters)} · ${activeTime} active\n${walks.status === "unavailable" ? "It stays in this browser session only." : "Saved on this device first, then synced when online."} You can’t resume after this.`,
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
        title: "Discard this adventure?",
        message:
          "Its recorded trail and pending places are deleted from this device. This can't be undone.",
        confirmLabel: "Discard adventure",
        cancelLabel: "Keep it",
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

  function onNoticeAction(
    id: NonNullable<NonNullable<typeof model.notice>["action"]>["id"],
  ) {
    if (id === "settings") void Linking.openSettings();
    else if (id === "retry-storage") void walks.retry();
    else if (id === "retry-save") void finishAdventure();
    else {
      setRetryingDiscovery(true);
      void walks.refresh().finally(() => setRetryingDiscovery(false));
    }
  }

  const top = insets.top + 4;
  // The completion sheet (a route above the tabs) covers the lower part of the Map; keep the
  // player visible above it, as on M2-06 to M2-08.
  const reduceMotion = useReduceMotion();
  const sheetRoute = usePathname().startsWith("/adventure/");
  const { height: windowHeight } = useWindowDimensions();
  const sheetCover = sheetRoute ? Math.round(windowHeight * 0.6) : 0;
  const bottomPad = Math.max(insets.bottom, 12) + 8;
  const onControlsLayout = (e: LayoutChangeEvent) =>
    setControlsHeight(e.nativeEvent.layout.height);

  const placesLabel = `${sessionPlaces} new ${sessionPlaces === 1 ? "place" : "places"}  ·  ≈ +${sessionPlaces * ESTIMATED_XP_PER_PLACE} XP pending`;
  const showGuidance = !model.notice && (!model.gps || model.gps.state === "good");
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
      compact
      onPress={() => void finishAdventure()}
      style={styles.finish}
    />
  );
  const resumeRow = (
    <View style={styles.row}>
      <Button style={styles.grow} label="Resume" icon="play" onPress={() => start()} disabled={!canStart} />
      {finishButton}
    </View>
  );
  const sheetTitle = (title: string, tone: "textAccent" | "textPrimary" = "textPrimary") => (
    <AppText variant={tone === "textAccent" ? "stat" : "sheetTitle"} tone={tone} align="center" accessibilityRole="header"
      numberOfLines={1} adjustsFontSizeToFit style={tone === "textAccent" ? styles.pausedTitle : styles.stoppedTitle}>
      {title}
    </AppText>
  );
  const sheetNote = (text: string, style?: StyleProp<TextStyle>) => (
    <AppText variant="cardTitle" tone="textSecondary" align="center" style={style}>
      {text}
    </AppText>
  );

  const panel = (() => {
    switch (model.mode) {
      case "paused":
        return (
          <MapSheet testID="adventure-paused" bottom={bottomPad}>
            {sheetTitle("Paused", "textAccent")}
            <View style={styles.pausedFigures}>
              <Figures
                items={[
                  { value: summaryDistance(meters), label: "Distance" },
                  { value: activeTime, label: "Active time" },
                  { value: formatActiveTime(heldMs / 1000).padStart(5, "0"), label: "Paused" },
                ]}
              />
            </View>
            {sheetNote(PAUSE_NOTE, styles.pausedNote)}
            {walks.status === "ready" ? null : sheetNote("This browser keeps your trail for this session only.")}
            <View style={styles.pausedActions}>{resumeRow}</View>
          </MapSheet>
        );
      case "interrupted":
        if (model.notice) return null;
        return (
          <MapSheet testID="adventure-interrupted" bottom={bottomPad}>
            {sheetTitle("Adventure interrupted")}
            {sheetNote(
              notice === "background"
                ? "Wayborn went into the background, so recording stopped."
                : "Recording stopped at your last accepted point.",
              styles.stoppedNote,
            )}
            <View style={styles.stoppedFigures}>
              <Figures
                items={[
                  { value: summaryDistance(meters), label: "Distance" },
                  { value: activeTime, label: "Active time" },
                  { value: formatActiveTime(heldMs / 1000), label: "Stopped" },
                ]}
              />
            </View>
            {sheetNote("Time away never counts.")}
            {resumeRow}
          </MapSheet>
        );
      case "recovery":
        return (
          <MapSheet testID="adventure-recovery" bottom={bottomPad}>
            {sheetTitle("Adventure interrupted")}
            {sheetNote(`Wayborn closed during your ${OUTING[shownMode]}.`, styles.stoppedNote)}
            <View style={styles.stoppedFigures}>
              <Figures
                items={[
                  { value: summaryDistance(meters), label: "Recorded" },
                  { value: activeTime, label: "Active time" },
                ]}
              />
            </View>
            <View style={styles.save}>
              <Button
                label="Finish and save"
                icon="check"
                loading={busy}
                disabled={walks.busy}
                onPress={() => void settleDraft("recover")}
              />
            </View>
            <View style={styles.discard}>
              <TextAction
                large
                label="Discard adventure…"
                tone="textDanger"
                disabled={busy || walks.busy}
                onPress={() => void settleDraft("discard")}
              />
            </View>
          </MapSheet>
        );
      default:
        return null;
    }
  })();

  const idleControls = (model.mode === "idle" || model.mode === "finished") && !(model.mode === "idle" && detail);
  // The HUD belongs to a live adventure; a sheet shows its own figures.
  const showHud = model.top === "hud" && !panel;
  const chromeTop = showHud ? top + 77 + 10 + 34 + 8 : top + 32 + 8;
  // "Reset in 2d 6h": only on the idle Map.
  const showReset = model.mode === "idle" && !choosing && !!season?.endsAt;
  const showChip = model.mode === "idle" && !choosing && !panel;

  return (
    <View testID="map-home" style={styles.home}>
      <View testID="map-screen" style={StyleSheet.absoluteFill}>
        <MapView
          look={look}
          point={point}
          path={recoveredTrail ? [] : track.path}
          segments={recoveredTrail ?? trail}
          phase={recovering ? "interrupted" : model.mode === "idle" ? "idle" : phase}
          weak={
            model.mode === "recording" &&
            (signal.state === "weak" || signal.state === "lost")
          }
          insets={{
            top: chromeTop,
            bottom: Math.max(controlsHeight + 8, sheetCover),
            attribution: lowerHeight + bottomPad + 8,
          }}
          recenter={recenter + idle.openings}
          focus={focus}
          pixel={pixel}
          discovery={overlay}
          territory={territory}
          capture={captureMarks}
          onTerritoryPress={setSelected}
          reduceMotion={reduceMotion}
        />
      </View>

      <View style={[styles.top, { top }]} pointerEvents="box-none">
        {showChip ? (
          <Pressable
            testID="map-player-chip"
            accessibilityRole="button"
            accessibilityHint="Shows the players just above and below you"
            hitSlop={6}
            onPress={() => {
              haptics.selection();
              router.push("/standing-peek");
            }}
            style={({ pressed }) => [styles.playerChip, pressed && styles.pressed]}
          >
            <PlayerChip
              portrait={faceSprite(look)}
              level={profile.kind === "ready" ? profile.level : null}
              confirmedXp={profile.kind === "ready" ? profile.confirmedXp : 0}
              levelStartXp={profile.kind === "ready" ? profile.levelStartXp : 0}
              levelEndXp={profile.kind === "ready" ? profile.levelEndXp : 1}
            />
          </Pressable>
        ) : null}
        {showReset && season?.endsAt ? (
          <MapPill
            style={[styles.reset, showChip && styles.resetBeside]}
            label={ground.stale || season.endsAt <= frontier.now
              ? "Refreshing territory"
              : `Reset in ${countdownText(season.endsAt - frontier.now).replace(/ 0(?=\d)/, " ")}`}
            accessibilityHint="Opens the season"
            onPress={() => router.push({ pathname: "/frontier", params: { page: "season" } })}
          />
        ) : null}
        {showHud ? (
          <>
            <MapHud
              testID="map-hud"
              distance={distance}
              activeTime={activeTime}
              status={model.hudStatus}
              statusLabel={hudStatusLabel(model.hudStatus, shownMode)}
              activityIcon={shownMode}
            />
            {rate && (
              <MapPill testID="mode-rate" label={`${rate.label} ${rate.value}`} style={styles.chip} />
            )}
            {showGuidance && capturedArea && (
              <DiscoveryEstimateChip testID="capture-estimate" label={loopStart ? `${Math.round(loopStart.distanceM)} m to close  ·  Capture ≈ ${capturedArea}` : `Capture ≈ ${capturedArea}`} />
            )}
            {showGuidance && !capturedArea && loopStart && (
              <DiscoveryEstimateChip testID="close-loop" label={`${Math.round(loopStart.distanceM)} m to close the loop`} />
            )}
            {showGuidance && !loopStart && !capturedArea && showToast && (
              <DiscoveryEstimateChip
                testID="discovery-estimate"
                label={placesLabel}
              />
            )}
          </>
        ) : null}
      </View>

      <View
        style={[styles.bottom, { paddingBottom: bottomPad }]}
        pointerEvents="box-none"
        onLayout={onControlsLayout}
      >
        <View style={styles.side} pointerEvents="box-none">
          <GlassRoundButton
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
          <GlassRoundButton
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
        </View>
        <View
          style={styles.lower}
          pointerEvents="box-none"
          onLayout={(e) => setLowerHeight(e.nativeEvent.layout.height)}
        >
          {model.mode === "recording" && model.gps && !model.notice && (
            <View style={styles.status}>
              <GpsStatusChip
                testID="gps-status"
                state={model.gps.state}
                label={model.gps.label}
              />
            </View>
          )}
          {model.mode === "searching" && !model.notice && model.gps && (
            <View style={styles.searching}>
              <MapNotice
                testID="gps-status"
                kind="gps-lost"
                icon="locate"
                title="Finding GPS"
                body={model.gps.label}
              />
            </View>
          )}
          {model.notice &&
            model.mode !== "paused" &&
            model.mode !== "recovery" && (
              <View style={styles.notice}>
                <MapNotice
                  testID="map-notice"
                  kind={model.notice.kind}
                  title={model.notice.title}
                  body={model.notice.body}
                  urgent={model.mode === "recording" && (model.notice.kind === "weak-gps" || model.notice.kind === "gps-lost")}
                  action={
                    model.notice.action && {
                      label:
                        model.notice.action.id === "retry-discovery" &&
                        retryingDiscovery
                          ? "Retrying…"
                          : model.notice.action.label,
                      onPress: () => onNoticeAction(model.notice!.action!.id),
                    }
                  }
                />
              </View>
            )}
          {/* Said while recording, so no effort is lost without the player knowing (D22). */}
          {underway && capturePreview.oversized && !model.notice && model.mode !== "paused" && (
            <MapNotice
              testID="capture-too-large"
              // The page 03 "split" notice: the way out is to split the area.
              kind="sample-cap"
              title="Loop too large"
              body="Try smaller loops under 4 km². Stay on safe paths."
            />
          )}
          {model.mode === "idle" && !choosing && detail && (
            <TerritoryPanel detail={detail} onClose={() => setSelected(null)} />
          )}
          {model.mode === "idle" && !choosing && !detail && displayName === null && (
            <Button
              variant="secondary"
              label="Choose a username to capture"
              icon="flag"
              style={styles.darkCapsule}
              onPress={() => router.push("/username")}
            />
          )}
          {idleControls &&
            (choosing ? (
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
            ) : (
              <Button
                label="Play"
                icon="play"
                disabled={!canStart}
                onPress={() => {
                  setChosen(null);
                  setChoosing(true);
                }}
              />
            ))}
          {model.mode === "searching" && (
            <Button
              variant="secondary"
              label="Cancel GPS search"
              style={styles.cancelSearch}
              onPress={() => dispatch({ type: "cancel" })}
            />
          )}
          {model.mode === "recording" && (
            <View style={styles.row}>
              <Button style={styles.grow} label="Pause" icon="pause" onPress={() => dispatch({ type: "pause" })} />
              {finishButton}
            </View>
          )}
          {model.mode === "interrupted" && model.notice && resumeRow}
          {panel}
        </View>
      </View>
      {needsExplanation && displayName && underway && capturePreview.loops.length > 0 && (
        <FirstCaptureSheet name={displayName} onDone={markExplained} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  home: { flex: 1, backgroundColor: color.background },
  top: { position: "absolute", left: 16, right: 16, gap: 10 },
  reset: { alignSelf: "flex-end", marginTop: 10 },
  // Beside the level chip: the chip keeps its place top left and the countdown stays top right.
  resetBeside: { position: "absolute", right: 0, top: 4, marginTop: 0 },
  playerChip: { alignSelf: "flex-start" },
  pressed: { opacity: 0.7 },
  chip: { alignSelf: "flex-start" },
  bottom: { position: "absolute", left: 20, right: 20, bottom: 0, gap: 12 },
  // Room between the round buttons and the action for the map's attribution line.
  side: { alignSelf: "flex-end", gap: 10, marginBottom: 38 },
  lower: { gap: 12 },
  // The dark capsules of the Map read over pale fog.
  darkCapsule: { backgroundColor: color.surfacePanel },
  row: { flexDirection: "row", gap: 13 },
  grow: { flex: 1 },
  finish: { minWidth: 115, paddingHorizontal: 14, backgroundColor: color.backgroundDeep },
  // Spacing from the approved frames 10, 11, 12, 45 and 46; the sheets add 16 between blocks.
  status: { marginBottom: 5 },
  notice: { marginHorizontal: -4, marginBottom: 2 },
  searching: { marginHorizontal: -4, marginBottom: 8 },
  cancelSearch: { backgroundColor: color.surfaceSheet },
  pausedTitle: { marginTop: 3 },
  pausedFigures: { marginTop: 12 },
  pausedNote: { marginTop: 23 },
  pausedActions: { marginTop: 39 },
  stoppedTitle: { marginTop: 5 },
  stoppedNote: { marginTop: -5 },
  stoppedFigures: { marginTop: 15 },
  save: { marginTop: 11 },
  discard: { alignItems: "center", marginTop: 9, paddingBottom: 4 },
});
