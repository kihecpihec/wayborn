// World Map (Map tab): M2-01, M2-03, M2-04, M2-05, M2-11, M2-11b, M2-12, M2-13, M2-14.
// The map fills the screen; native glass chrome floats above it. Recording state lives in
// WalkSessionProvider above the tabs, so nothing here can pause, finish or discard an
// adventure except the player's explicit actions.
import React, { useEffect, useMemo, useState } from "react";
import {useSeason} from "./competition/useSeason";
import {countdownText,territoryForSeason} from "./competition/model";
import {Pressable} from "react-native";
import { useMapStyle } from "./settings/MapStyle";
import { useGuild } from "./guild/GuildProvider";
import {
  Linking,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePathname, useRouter } from "expo-router";
import * as Location from "expo-location";
import MapView from "./MapView";
import { clearMapFocus, useMapFocus } from "./mapFocus";
import { faceSprite } from "./avatar/sprites";
import { useEconomy } from "./economy/EconomyProvider";
import { contextualLocationRequest } from "./locationExplanation";
import { useTerritoryProfile } from "./territory/TerritoryProfileProvider";
import { cellsArea, territoryDetail, territoryOverlay } from "./territory/overlay";
import { FirstCaptureSheet, TerritoryPanel } from "./territory/CaptureSheets";
import { CLOSE_HINT_M } from "./territory/preview";
import { explanationNeeded } from "./locationAccess";
import { markLocationExplained, wasLocationExplained } from "./locationExplained";
import { useWalkSession } from "./WalkSession";
import { useSpecialization } from "./specialization/SpecializationProvider";
import { modeLabel, modeStat, specializationLabel, type ActivityMode } from "./activityMode";
import { confirmedProgressKnown } from "./profile/profileModel";
import { useSync } from "./SyncProvider";
import { discoveryOverlay } from "./discovery.ts";
import { mapScreen, hudStatusLabel } from "./mapScreen";
import { shownPosition } from "./idlePosition";
import { useIdlePosition } from "./useIdlePosition";
import { useOnline } from "./useOnline";
import { useStoredAdventures } from "./useStoredAdventure";
import { newPlaces } from "./adventureSummary";
import {
  ESTIMATED_XP_PER_PLACE,
  formatActiveTime,
  formatArea,
  formatDistance,
  levelBounds,
} from "./progressDisplay";
import {
  AdventurePanel,
  Button,
  Chip,
  DiscoveryEstimateChip,
  GlassRoundButton,
  GlassSurface,
  GpsStatusChip,
  MapHud,
  ModeChooser,
  MapNotice,
  PlayerChip,
  color,
  confirmAction,
  haptics,
  layout,
  shadow,
  useReduceMotion,
} from "./ui";

const clock = (at: number) =>
  new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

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
  const { specialization, defaultMode } = useSpecialization();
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
  const [selected, setSelected] = useState<{ name: string; mine: boolean } | null>(null);
  const { mapLayer } = useGuild();
  const frontier = useSeason();
  const season = frontier?.season;
  // Without a server clock (offline) the app's own clock at mount decides whether the cached season is stale.
  const [mountedAt] = useState(() => Date.now());
  const ground = useMemo(() => territoryForSeason(walks.territory, frontier?.now ?? mountedAt, season?.id), [walks.territory, frontier, season, mountedAt]);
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

  const overlay = useMemo(() => {
    // Once finished, a stored adventure comes back through walks.provisional; without
    // durable storage (browser) the session's own cells are its only record.
    const sessionOnly = !(phase === "finished" && walks.status === "ready");
    return discoveryOverlay({
      // Ground revealed by captures looks like walked ground (D15); rewards stay separate.
      confirmed: new Set([...walks.confirmed, ...walks.revealed]),
      provisional: new Set([
        ...walks.provisional,
        ...walks.provisionalCaptures,
        ...(sessionOnly ? discovery.cells : []),
        ...(sessionOnly ? capturePreview.cells : []),
      ]),
    });
  }, [walks.confirmed, walks.revealed, walks.provisional, walks.provisionalCaptures, walks.status, discovery.cells,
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
  const recoveryPlaces = recovery?.summary
    ? newPlaces(recovery.summary.cells, walks.confirmed)
    : null;

  const now = useNow(model.mode === "paused" || model.mode === "interrupted");
  const heldMs =
    held.totalMs + (held.since === null ? 0 : Math.max(0, now - held.since));

  const level = Math.max(1, walks.progress.level);
  const bounds = levelBounds(level);
  // The chip shows confirmed values only; before the first progress download there are none.
  const progressKnown = confirmedProgressKnown({
    status: walks.status,
    progress: walks.progress,
    results: walks.results,
    sync: {
      availability: sync.snapshot.availability,
      downloaded: sync.snapshot.lastReport !== null && sync.snapshot.lastReport.paused === null,
    },
  });

  async function finishAdventure() {
    const id = activeWalkId ?? `session-${completed.length + 1}`;
    if (!saveError) {
      const confirmed = await confirmAction({
        title: "Finish this adventure?",
        message: `${modeLabel(shownMode)} · ${distance} · ${activeTime} active. It is saved on this device first and syncs when you are online. A finished adventure can't be resumed.`,
        confirmLabel: "Finish adventure",
        cancelLabel: "Keep going",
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
  const chromeTop =
    model.top === "hud" ? top + 66 + 10 + layout.chipHeight + 8 : top + 48 + 8;
  const onControlsLayout = (e: LayoutChangeEvent) =>
    setControlsHeight(e.nativeEvent.layout.height);

  const placesLabel = `${sessionPlaces} new ${sessionPlaces === 1 ? "place" : "places"} · ≈ +${sessionPlaces * ESTIMATED_XP_PER_PLACE} XP · pending`;
  const showGuidance = !model.notice && (!model.gps || model.gps.state === "good");
  const showToast =
    (model.mode === "recording" ||
      model.mode === "paused" ||
      model.mode === "interrupted") &&
    sessionPlaces > 0;

  const panel = (() => {
    switch (model.mode) {
      case "paused":
        return (
          <AdventurePanel
            testID="adventure-paused"
            title="Adventure paused"
            subtitle={
              walks.status === "ready"
                ? "Recording is stopped. Your trail is safe on this device."
                : "Recording is stopped. This browser keeps your trail for this session only."
            }
            stats={[
              { value: distance, label: "Distance" },
              { value: activeTime, label: "Active time" },
              {
                value: formatActiveTime(heldMs / 1000),
                label: "Paused, not counted",
                muted: true,
              },
            ]}
            info={{
              icon: "shieldCheck",
              text: "The paused gap never counts.",
            }}
          >
            <Button
              label="Resume"
              icon="play"
              onPress={() => start()}
              disabled={!canStart}
            />
            <Button
              variant="secondary"
              label="Finish adventure"
              icon="flag"
              loading={saving}
              onPress={() => void finishAdventure()}
            />
          </AdventurePanel>
        );
      case "interrupted":
        if (model.notice) return null;
        return (
          <AdventurePanel
            testID="adventure-interrupted"
            title="Adventure interrupted"
            subtitle={
              notice === "background"
                ? "Wayborn went into the background, so recording stopped."
                : "Recording stopped at your last accepted point."
            }
            stats={[
              { value: distance, label: "Distance" },
              { value: activeTime, label: "Active time" },
              {
                value: formatActiveTime(heldMs / 1000),
                label: "Stopped, not counted",
                muted: true,
              },
            ]}
            info={{
              icon: "shieldCheck",
              text: "Time away never counts.",
            }}
          >
            <Button
              label="Resume"
              icon="play"
              onPress={() => start()}
              disabled={!canStart}
            />
            <Button
              variant="secondary"
              label="Finish adventure"
              icon="flag"
              loading={saving}
              onPress={() => void finishAdventure()}
            />
          </AdventurePanel>
        );
      case "recovery":
        return (
          <AdventurePanel
            testID="adventure-recovery"
            title="Adventure interrupted"
            subtitle={`${modeLabel(shownMode)} from ${clock(recovery?.summary?.startedAt ?? draft!.at)}. Wayborn closed while it was recording.`}
            stats={[
              { value: distance, label: "Distance" },
              { value: activeTime, label: "Active time" },
              {
                value: recoveryPlaces === null ? "–" : String(recoveryPlaces),
                label: "New places (≈)",
                muted: true,
                accessibilityLabel: `About ${recoveryPlaces ?? 0} new places, estimate`,
              },
            ]}
            info={{
              icon: "shieldCheck",
              text: "Saved up to your last point. Time away never counts.",
            }}
          >
            <Button
              label="Finish and save"
              icon="flag"
              loading={busy}
              disabled={walks.busy}
              onPress={() => void settleDraft("recover")}
            />
            <Button
              variant="destructive"
              label="Discard adventure…"
              icon="trash"
              disabled={busy || walks.busy}
              onPress={() => void settleDraft("discard")}
            />
          </AdventurePanel>
        );
      default:
        return null;
    }
  })();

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
            attribution: lowerHeight + Math.max(insets.bottom, 12) + 16,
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
        {model.top === "player" ? (
          <>
          <PlayerChip
          portrait={faceSprite(look)}
            level={progressKnown ? level : null}
            confirmedXp={walks.progress.xp}
            levelStartXp={bounds.start}
            levelEndXp={bounds.end}
          />
          {season?.endsAt && frontier ? <Pressable hitSlop={8} accessibilityRole="button" onPress={()=>router.push({pathname:"/frontier",params:{page:"season"}})}>
            <Chip surface="glass" icon="timer" label={ground.stale?"Refreshing territory":"Reset in "+countdownText(season.endsAt-frontier.now)}/>
          </Pressable> : null}
          </>
        ) : (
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
              <Chip testID="mode-rate" label={`${rate.label} ${rate.value}`} icon="timer" surface="glass" />
            )}
            {showGuidance && capturedArea && (
              <DiscoveryEstimateChip testID="capture-estimate" label={loopStart ? `${Math.round(loopStart.distanceM)} m to close · Capture ≈ ${capturedArea}` : `Capture ≈ ${capturedArea}`} />
            )}
            {showGuidance && !capturedArea && loopStart && (
              <Chip testID="close-loop" label={`${Math.round(loopStart.distanceM)} m to close the loop`} icon="route" surface="gold" />
            )}
            {showGuidance && !loopStart && !capturedArea && showToast && (
              <DiscoveryEstimateChip
                testID="discovery-estimate"
                label={placesLabel}
              />
            )}
          </>
        )}
      </View>

      <View
        style={[
          styles.bottom,
          { paddingBottom: Math.max(insets.bottom, 12) + 8 },
        ]}
        pointerEvents="box-none"
        onLayout={onControlsLayout}
      >
        {!panel && (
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
        )}
        <View
          style={styles.lower}
          pointerEvents="box-none"
          onLayout={(e) => setLowerHeight(e.nativeEvent.layout.height)}
        >
          {model.gps && !model.notice && (
            <GpsStatusChip
              testID="gps-status"
              state={model.gps.state}
              label={model.gps.label}
            />
          )}
          {model.notice &&
            model.mode !== "paused" &&
            model.mode !== "recovery" && (
              <MapNotice
                testID="map-notice"
                kind={model.notice.kind}
                title={model.notice.title}
                body={model.notice.body}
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
          {panel}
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
          {(model.mode === "idle" || model.mode === "finished") && !(model.mode === "idle" && detail) &&
            (choosing ? (
              <ModeChooser
                testID="mode-chooser"
                selected={startMode}
                defaultMode={defaultMode}
                specializationLabel={specializationLabel(specialization)}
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
                label="Start adventure"
                icon="compass"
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
              style={styles.darkCapsule}
              icon="close"
              onPress={() => dispatch({ type: "cancel" })}
            />
          )}
          {(model.mode === "recording" ||
            (model.mode === "interrupted" && model.notice)) && (
            <View style={styles.row}>
              {model.mode === "recording" ? (
                <Button
                  style={styles.grow}
                  label="Pause"
                  icon="pause"
                  onPress={() => dispatch({ type: "pause" })}
                />
              ) : (
                <Button
                  style={styles.grow}
                  label="Resume"
                  icon="play"
                  onPress={() => start()}
                  disabled={!canStart}
                />
              )}
              <FinishFlag
                busy={saving}
                onPress={() => void finishAdventure()}
              />
            </View>
          )}
        </View>
      </View>
      {needsExplanation && displayName && underway && capturePreview.loops.length > 0 && (
        <FirstCaptureSheet name={displayName} onDone={markExplained} />
      )}
    </View>
  );
}

/** The flag button next to Pause (M2-03): opens the finish confirmation (M2-05). */
function FinishFlag({ onPress, busy }: { onPress: () => void; busy: boolean }) {
  return (
    <View style={styles.flagShadow}>
      <GlassSurface radius={28} tone="panel" style={styles.flag}>
        <Button
          variant="secondary"
          label=""
          accessibilityLabel="Finish adventure"
          icon={busy ? undefined : "flag"}
          loading={busy}
          onPress={onPress}
          style={styles.flagButton}
        />
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  home: { flex: 1, backgroundColor: color.background },
  top: { position: "absolute", left: 16, right: 16, gap: 10 },
  bottom: { position: "absolute", left: 16, right: 16, bottom: 0, gap: 12 },
  side: { alignSelf: "flex-end", gap: 10, marginBottom: 2 },
  lower: { gap: 12 },
  // M2-11 draws Cancel as a dark navy capsule so it reads over pale fog.
  darkCapsule: { backgroundColor: color.surfacePanel },
  row: { flexDirection: "row", gap: 12 },
  grow: { flex: 1 },
  flagShadow: { borderRadius: 28, boxShadow: shadow.glass },
  flag: { width: 64, height: layout.buttonHeight },
  flagButton: {
    minHeight: layout.buttonHeight,
    paddingHorizontal: 0,
    backgroundColor: "transparent",
    borderWidth: 0,
    boxShadow: "none",
    gap: 0,
  },
});
