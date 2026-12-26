// The adventure result (design/places map 19 to 26): the campfire with the route in the stars, a full screen over the Map
// (src/app/(app)/adventure/[id].tsx). It appears only after the adventure and its queue entry
// are stored (finish() resolved), and reads everything from storage and sync state, so
// reopening it later shows the same adventure (NAV-02).
import { modeLabel, outingLabel, type ActivityMode } from "../activityMode";
import React, { useEffect, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useWalkSession } from "../WalkSession";
import { PushedScreen } from "../navigation/TabScreen";
import { useOwnTrail } from "../activity/useJournal";
import { ResultFire, type ResultSky } from "./ResultFire";
import { useSync } from "../SyncProvider";
import { useOnline } from "../useOnline";
import { useStoredAdventures } from "./useStoredAdventure";
import { newPlaces } from "./adventureSummary";
import { Timeline, dayTime } from "./Timeline";
import { groundFigure, rateFigure, timingOf, timingSeconds, type Timing } from "./timing";
import { resultModel, type ResultModel } from "./adventureResultModel";
import { useGuild } from "../guild/GuildProvider";
import { PENDING_CAPTURE, confirmedCaptureLine, heldNow, pendingCaptureLine } from "../territory/captureSummary";
import { AdventureStanding } from "../scoreboard/AdventureStanding";
import { ShareRow } from "../social/ShareRow";
import { AdventureRewards, TrialComparisonRow, useAdventureRewards } from "../progression/AdventureRewards";
import { summaryDistance } from "../progressDisplay";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import { audio } from "../audio/audio";
import {
  AppText,
  Button,
  Coin,
  MapSymbol,
  SymbolRow,
  Figures,
  FlatRow,
  Icon,
  LandscapeState,
  PlaceThemeProvider,
  ProgressTrack,
  Appear,
  Tap,
  color,
  confirmAction,
  haptics,
  placeThemes,
  radius,
  type Figure,
} from "../ui";

const grouped = (n: number) => n.toLocaleString("en");

export function AdventureResult({ id }: { id: string }) {
  const router = useRouter();
  const sync = useSync();
  const online = useOnline();
  const { walks, session, lastFinished, timings, capturePreview } = useWalkSession();
  const { mapLayer } = useGuild();

  // In a browser nothing is stored: the summary of this session's adventure is the only record.
  const sessionNumber = id.startsWith("session-") ? Number(id.slice(8)) : null;
  const sessionWalk = sessionNumber === null ? null : session.completed[sessionNumber - 1];
  const entry = walks.entries.find((e) => e.id === id) ?? null;
  const stored = useStoredAdventures(sessionNumber === null ? walks.store : null, [id])[id];
  const summary = stored?.summary ?? null;

  const isLatestSession = sessionNumber !== null && session.phase === "finished" && lastFinished?.number === sessionNumber;
  const estimatedPlaces =
    sessionNumber !== null
      ? isLatestSession
        ? [...session.discovery.cells].filter((c) => !walks.confirmed.has(c)).length
        : null
      : summary
        ? newPlaces(summary.cells, walks.confirmed)
        : null;
  const confirmedCapture = walks.results[id]?.capture;
  const captureCells = walks.captures[id];
  // A browser keeps nothing: only the latest adventure of this session still has its preview.
  const preview = sessionNumber === null
    ? (stored?.capture ?? null)
    : isLatestSession && lastFinished.capture
      ? { cells: [...capturePreview.cells], rejected: (capturePreview.oversized ? { too_large: 1 } : {}) as Record<string, number> }
      : null;
  const previewCells = preview?.cells ?? null;
  const captureLine = confirmedCapture
    ? confirmedCaptureLine(confirmedCapture)
    : entry?.state.state !== "confirmed" && preview
      ? pendingCaptureLine(preview, walks.territory.cells, mapLayer?.names)
      : null;
  // Cells confirmed by this adventure are now in the confirmed set; the estimate is only
  // meaningful before confirmation, so a confirmed result never compares against it.
  const model = resultModel({
    entry,
    result: walks.results[id],
    estimatedPlaces: entry?.state.state === "confirmed" ? null : estimatedPlaces,
    progress: walks.progress,
    capture: captureLine,
    available: sync.snapshot.availability !== "unavailable",
    online,
    formatTime: dayTime,
  });

  const meters = sessionWalk?.meters ?? walks.results[id]?.distanceM ?? summary?.meters ?? 0;
  const confirmed = walks.results[id];
  // Another phone's adventure has only its start and end here.
  const timing: Timing | null = sessionNumber !== null ? (timings[sessionNumber] ?? null)
    : summary ? timingOf(summary.spans)
      : confirmed ? { startedAt: confirmed.startedAt, endedAt: confirmed.finishedAt, activeSeconds: null, pauseAt: null } : null;
  // The mode the adventure was recorded in: the server result once confirmed, else this device's record.
  const mode: ActivityMode = sessionWalk?.mode ?? walks.results[id]?.mode ?? walks.modes[id] ?? "walk";

  // Success only when the server confirms while this sheet is open; error on a rejection.
  const previous = useRef(model.kind);
  useEffect(() => {
    if (previous.current !== model.kind) {
      if (model.kind === "confirmed") haptics.confirmed();
      if (model.kind === "rejected") haptics.failure();
      previous.current = model.kind;
    }
  }, [model.kind]);

  // The fog lifts once: the first time this phone shows the confirmed adventure.
  const lifted = model.kind === "confirmed" && (walks.results[id]?.newCellCount ?? 0) > 0;
  useEffect(() => {
    if (lifted) audio.playOnce(`fog ${id}`, "fog-lifts");
  }, [lifted, id]);

  const added = useAdventureRewards(id, model.kind === "confirmed");
  const trail = useOwnTrail(id);
  // design/journeys M18: right after finishing the adventure that made the player's first discoveries,
  // with no capture, the result celebrates them. Reopened later it is the usual result (29).
  const result = walks.results[id];
  const firstPlaces = model.kind === "confirmed" && !model.capture?.cells && !model.capture?.xp && !captureCells?.length
    && result && lastFinished?.id === id
    && result.newCellCount > 0 && walks.confirmed.size <= result.newCellCount ? result.newCellCount : null;

  const close = () => (router.canGoBack() ? router.back() : router.navigate("/"));
  if (!entry && !sessionWalk) {
    const loading = walks.status === "loading" || sync.snapshot.running;
    return (
      // design/journeys M20: a pushed screen with the beacon state; back returns to where it was opened.
      <PushedScreen place="campfire" testID="adventure-unavailable" title={loading ? "Loading adventure…" : "Recovery unavailable"} onBack={close}>
        {loading ? (
          <ActivityIndicator color={color.textSecondary} style={styles.loading} />
        ) : (
          <LandscapeState source={BACKDROP_STILLS.beacon} icon="cloudOff" style={styles.unavailable}
            title={`Can’t open this ${walks.modes[id] ? outingLabel(walks.modes[id]) : "adventure"}`}
            line="Check your connection and try again."
            action={<Button variant="tonal" label="Try again" onPress={() => {
              void walks.retry();
              sync.trigger("manual");
            }} />} />
        )}
      </PushedScreen>
    );
  }
  return (
    <AdventureResultView
      model={model}
      zone={captureCells ?? previewCells}
      sky={{ trail, captured: captureCells ?? [] }}
      held={captureCells?.length && !walks.territory.stale ? heldNow(captureCells, walks.territory.cells) : null}
      mode={mode}
      deviceOffline={!online}
      expeditionId={id}
      coins={added?.coins}
      rewards={added ? <AdventureRewards added={added} /> : null}
      trial={added?.compare ? <TrialComparisonRow /> : null}
      meters={meters}
      timing={timing}
      places={confirmed ? confirmed.newCellCount : estimatedPlaces}
      first={firstPlaces}
      onClose={close}
      retrying={sync.snapshot.running}
      onRetry={async () => {
        if (model.kind !== "clock" || await walks.retryClock(id)) sync.trigger("manual");
      }}
      discardDisabled={walks.busy}
      onDiscard={async () => {
        // design/journeys M09.
        const confirmed = await confirmAction({
          title: "Discard adventure?",
          message: `Your unsaved ${outingLabel(mode)} and its progress will be permanently removed from this device.`,
          confirmLabel: "Discard adventure",
          cancelLabel: `Keep ${outingLabel(mode)}`,
          destructive: true,
        });
        if (confirmed && (await walks.discardRejected(id))) close();
      }}
    />
  );
}

export type AdventureResultViewProps = {
  model: ResultModel;
  /** The captured zone's cells, for its share row. */
  zone?: string[] | null;
  /** What the sky over the fire shows. The showcase has neither player nor route, so no fire. */
  sky?: ResultSky;
  /** What the player holds of it now. */
  held?: string | null;
  /** Recorded activity; Walk when omitted. */
  mode?: ActivityMode;
  meters: number;
  /** Its start, end, active time and rest (ACTIVITY-01); null while it is read. */
  timing: Timing | null;
  /** New places, or their estimate before confirmation; null when not known. */
  places?: number | null;
  onClose: () => void;
  onRetry: () => void;
  retrying: boolean;
  onDiscard: () => void;
  discardDisabled: boolean;
  /** Showcase: draw the screen inline instead of filling the route. */
  inline?: boolean;
  /** The confirmed adventure's id, to choose who can see its zone. Absent in the showcase. */
  expeditionId?: string;
  /** The device reports no connection, so a failed upload is waiting for one (frame 47). */
  deviceOffline?: boolean;
  /** Coins this confirmed adventure paid. */
  coins?: number;
  /** Equipment, honors and mastery days of a confirmed adventure. */
  rewards?: React.ReactNode;
  /** The way to today's trial comparison, shown with the breakdown. */
  trial?: React.ReactNode;
  /** The player's first discoveries (design/places map 22): how many. */
  first?: number | null;
};

/** What a waiting, stopped or refused adventure says under the fire (design/places map 19, 23 to 26). */
type StateView = {
  title: string;
  body: string;
  /** The third figure; the ground it brought when absent. */
  state?: Figure;
  /** What it waits for, under the figures. */
  line?: { text: string; label?: string; tone?: "textAccent" };
};

const AFTER_CONFIRMATION = "XP and rewards update after confirmation.";

/** Presentational result screen (design/journeys 29, M11, 47, 48, M12); the showcase renders it with illustrative values. */
export function AdventureResultView({
  model,
  zone = null,
  sky,
  held = null,
  mode = "walk",
  meters,
  timing,
  places = null,
  onClose: close,
  onRetry,
  retrying,
  onDiscard,
  discardDisabled,
  inline = false,
  expeditionId,
  deviceOffline = false,
  coins = 0,
  rewards,
  trial,
  first = null,
}: AdventureResultViewProps) {
  const [open, setOpen] = useState(false);
  // S22: the standing card moves the rows below it; the share row then sits 42 pt under the breakdown.
  const [standing, setStanding] = useState(false);
  const outing = outingLabel(mode);
  const ground = (cells: number, confirmed: boolean): Figure => groundFigure({ cells, places, confirmed });
  const figures: Figure[] = [{ value: summaryDistance(meters), label: "Distance" }, rateFigure(mode, meters, timing && timingSeconds(timing))];
  const line = timing ? <View style={styles.timeline}><Timeline timing={timing} /></View> : null;

  if (model.kind === "confirmed") {
    const lv = model.level;
    // A smaller count than estimated, and an adventure that earned nothing, are explained straight away.
    const explain = model.xp === 0 || !!model.note?.startsWith("Estimated");
    const capture = model.capture;
    return (
      <ResultScreen testID="adventure-result" inline={inline} title={modeLabel(mode)}
        fire={sky && ((headerEnd) => <ResultFire sky={sky} look="confirmed" small={!first} headerEnd={headerEnd} />)}>
        {first ? (
          // 22: the count, the promise and the figures under the whole fire.
          <>
            <AppText variant="introTitle" tone="textAccent" align="center" accessibilityRole="header" testID="result-first" style={styles.stateTitle}>
              {`${grouped(first)} new ${first === 1 ? "place" : "places"}`}
            </AppText>
            <AppText variant="explanation" tone="textSecondary" align="center" style={styles.lines}>These discoveries stay on your map.</AppText>
            {line}
            <View style={styles.figures}>
              <Figures items={[...figures, { value: `+${model.xp}`, label: "XP", tone: "textAccent", testID: "result-sync", accessibilityLabel: `Confirmed at ${model.confirmedAt}: +${model.xp} XP` }]} />
            </View>
          </>
        ) : (
          // 20: the reward first, then the level it moved and the figures.
          <>
            <View style={styles.total} testID="result-sync" accessible accessibilityLabel={`Confirmed at ${model.confirmedAt}. +${model.xp} XP${coins ? `, +${coins} coins` : ""}`}>
              <AppText variant="resultTotal" tone="textAccent" testID="result-total">{`+${model.xp} XP`}</AppText>
              {coins ? <View style={styles.coins}><Coin size={20} /><AppText variant="rewardValue" tone="textAccent">{`+${coins}`}</AppText></View> : null}
            </View>
            <View style={styles.level}>
              <AppText variant="link">{`Level ${lv.level}`}</AppText>
              <AppText variant="rowDetail" tone="textSecondary">{`${grouped(Math.max(0, lv.end - lv.confirmedXp))} XP to level ${lv.level + 1}`}</AppText>
            </View>
            <ProgressTrack value={lv.confirmedXp - lv.start} max={lv.end - lv.start} height={7}
              label={`Level ${lv.level}, ${grouped(lv.confirmedXp)} of ${grouped(lv.end)} XP confirmed`} />
            {line}
            <View style={styles.figures}><Figures items={[...figures, ground(capture?.cells ?? 0, true)]} /></View>
            {explain && model.note ? <AppText variant="explanation" tone="textSecondary" style={styles.note}>{model.note}</AppText> : null}
          </>
        )}
        {open ? (
          // M11: the split replaces the reward rows; tapping its title folds it again.
          <Appear key="details" testID="result-details">
            <Tap testID="result-breakdown" accessibilityRole="button" accessibilityState={{ expanded: true }} aria-expanded
              accessibilityHint="Shows the rewards again" onPress={() => setOpen(false)} style={styles.breakdownHead}>
              <AppText variant="levelTitle" style={styles.breakdownTitle}>XP breakdown</AppText>
              <Icon name="chevronUp" size={20} color={color.textSecondary} />
            </Tap>
            <View style={styles.split}>
              <SplitRow testID="result-discovery" label="Discovery" value={`+${model.discoveryXp} XP`}
                accessibilityLabel={`Discovery, ${model.headline}, +${model.discoveryXp} XP`} />
              {capture ? (
                <SplitRow testID="result-capture" label={capture.xp > 0 ? "Capture" : capture.headline}
                  value={capture.xp > 0 ? `+${capture.xp} XP` : undefined}
                  accessibilityLabel={[capture.headline, held ?? capture.detail, capture.xp > 0 ? `+${capture.xp} XP` : null].filter(Boolean).join(", ")} />
              ) : null}
            </View>
            {!explain && model.note ? <AppText variant="explanation" tone="textSecondary" style={styles.note}>{model.note}</AppText> : null}
            {trial}
          </Appear>
        ) : (
          <Appear key="rows" style={styles.rows}>
            {expeditionId && !inline ? (
              <View style={standing ? styles.standing : null}>
                <AdventureStanding key={expeditionId} id={expeditionId} onShown={setStanding} />
              </View>
            ) : null}
            {rewards}
            <FlatRow ruled testID="result-breakdown" icon="star" title="XP breakdown" height={46} expanded={false}
              onPress={() => setOpen(true)} />
          </Appear>
        )}
        {/* M18 has no share row; reopened from Activity the result offers it (29). The breakdown stands alone. */}
        {expeditionId && !first && !open ? (
          <View style={standing ? styles.shareApart : null}>
            <ShareRow key={expeditionId} expeditionId={expeditionId} cells={zone ?? []} outing={outingLabel(mode)} />
          </View>
        ) : null}
        <View style={styles.push} />
        <SymbolRow style={styles.done}><MapSymbol symbol="check" label="Done" onPress={close} /></SymbolRow>
      </ResultScreen>
    );
  }

  if (model.kind === "rejected") {
    return (
      <ResultScreen testID="adventure-result" inline={inline} title={modeLabel(mode)}
        fire={sky && ((headerEnd) => <ResultFire sky={sky} look="refused" headerEnd={headerEnd} />)}>
        <StateBody testID="result-rejected-state" figures={figures} timeline={line} view={{
          title: `${modeLabel(mode)} not accepted`,
          body: `${model.reason} You can keep a local copy of this ${outing}.`,
          state: { value: "None", label: "Rewards", tone: "textDanger", accessibilityLabel: "Not accepted. No rewards added" },
        }} />
        <View style={styles.push} />
        {/* What happens to the adventure is a choice between two words, so these two keep them. */}
        <Button label="Keep on this device" onPress={close} style={styles.keep} />
        <QuietAction label="Discard adventure…" tone="textDanger" disabled={discardDisabled} onPress={onDiscard} />
      </ResultScreen>
    );
  }

  // Waiting for Wayborn: saved offline (47), interrupted (M12), the phone's clock (M2-10) or syncing.
  // Without a connection an upload that already failed is simply waiting, like one that never started.
  const offline = model.kind === "pending" && (model.sync.state === "offline" || (deviceOffline && model.sync.state === "retrying"));
  const interrupted = model.kind === "pending" && model.sync.state === "retrying" && !offline;
  const pending = model.kind === "pending" ? model : null;
  // The queue is running: this adventure is on its way, or next.
  const sending = !!pending && !offline && !interrupted && (pending.sync.state === "uploading" || (pending.sync.state === "waiting" && retrying));
  const saved = `Your ${outing} is saved`;
  const after = { text: AFTER_CONFIRMATION, label: pending ? `${pending.sync.label}. ${AFTER_CONFIRMATION}` : undefined };
  const view: StateView =
    model.kind === "clock"
      ? { title: "Check your phone’s time", body: "Set date and time to automatic in your phone’s settings.",
          line: { text: `Next try at ${model.retryAt}`, label: `Next automatic retry at ${model.retryAt}`, tone: "textAccent" } }
      : offline
        ? { title: "Saved offline", body: `${saved} on this device. Sync resumes when you’re online.`, line: after }
        : interrupted
          ? { title: "Sync interrupted", body: `${saved}. Check your connection and try again.`, line: after }
          : sending
            ? { title: `Sending your ${outing}`, body: `Every star is a part of your route. ${saved}, so you can leave this screen.`, line: after }
            : { title: pending!.title, body: pending!.note ?? `${saved} on this device.`,
                line: pending!.sync.state === "signin" ? { text: "Sign in again to send it.", label: pending!.sync.label, tone: "textAccent" } : after };
  const retryable = model.kind === "clock" || interrupted;
  const capture = model.kind === "pending" ? model.capture : undefined;
  // What a loop did not take is always said (CAPTURE-04); what it took is the third figure.
  const missed = capture && (!capture.cells || capture.detail !== PENDING_CAPTURE) ? `${capture.cells ? "" : `${capture.headline}. `}${capture.detail}` : null;
  return (
    <ResultScreen testID="adventure-result" inline={inline} title={modeLabel(mode)}
      fire={sky && ((headerEnd) => <ResultFire sky={sky} look="pending" sending={sending} headerEnd={headerEnd} />)}>
      <StateBody view={{ ...view, state: ground(capture?.cells ?? 0, false) }} figures={figures} timeline={line}>
        {missed ? <AppText variant="explanation" align="center" style={[styles.lines, styles.capture]} testID="result-capture">{missed}</AppText> : null}
      </StateBody>
      <View style={styles.push} />
      <SymbolRow style={styles.done}>
        <MapSymbol symbol={retryable ? "checkQuiet" : "check"} label="Done" onPress={close} />
        {retryable ? <MapSymbol symbol="retry" label="Try again now" loading={retrying} onPress={onRetry} /> : null}
      </SymbolRow>
    </ResultScreen>
  );
}

/** What the adventure is waiting for: the title, the explanation, its time, the figures and what follows. */
function StateBody({ view, figures, timeline, testID, children }: { view: StateView; figures: readonly Figure[]; timeline: ReactNode; testID?: string; children?: ReactNode }) {
  return (
    <View testID={testID}>
      <AppText variant="stateTitle" align="center" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.stateTitle}>{view.title}</AppText>
      <AppText variant="explanation" tone="textSecondary" align="center" style={styles.lines} accessibilityLiveRegion="polite">{view.body}</AppText>
      {timeline}
      <View style={styles.figures}><Figures items={view.state ? [...figures, view.state] : [...figures]} /></View>
      {children}
      {view.line ? <AppText variant="explanation" align="center" tone={view.line.tone} testID="result-sync" accessibilityLabel={view.line.label} style={styles.line}>{view.line.text}</AppText> : null}
    </View>
  );
}

/** M11: "Discovery  +600 XP" with a rule under it. */
function SplitRow({ label, value, testID, accessibilityLabel }: { label: string; value?: string; testID: string; accessibilityLabel: string }) {
  return (
    <View style={styles.splitRow} testID={testID} accessible accessibilityLabel={accessibilityLabel}>
      <AppText variant="body" tone="textSecondary" style={styles.grow} numberOfLines={1}>{label}</AppText>
      {value ? <AppText variant="link" tone="textSuccess">{value}</AppText> : null}
    </View>
  );
}

/** A plain text button in a 44 pt row: "Done", "Discard adventure…" (design/journeys 48, M12). */
function QuietAction({ label, onPress, tone = "textPrimary", disabled, style }: {
  label: string;
  onPress: () => void;
  tone?: "textPrimary" | "textDanger";
  disabled?: boolean;
  style?: object;
}) {
  return (
    <Tap accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled}
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      style={[styles.quiet, style, disabled && styles.disabled]}>
      <AppText variant="rowTitle" tone={tone}>{label}</AppText>
    </Tap>
  );
}

/** The full screen: the header stands in the night over the fire. The showcase draws it inline. */
function ResultScreen({ testID, inline = false, title, fire, children }: {
  testID: string; inline?: boolean; title: string; fire?: ((headerEnd: number) => ReactNode) | false; children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const header = (
    <View style={styles.header}>
      <AppText variant="resultTitle" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.grow}>{title}</AppText>
    </View>
  );
  // The story of an adventure keeps the campfire's colours, wherever it was opened (design/places activity).
  return (
    <PlaceThemeProvider place="campfire">
      {inline ? <View style={styles.inline} testID={testID}>{header}{children}</View> : (
        <View style={styles.screen} testID={testID}>
          <ScrollView bounces={false} contentContainerStyle={[styles.content, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
            {fire ? <View style={{ marginTop: -insets.top, paddingTop: insets.top + HEADER_HEIGHT }}>{fire(insets.top + HEADER_HEIGHT)}<View style={[styles.over, { top: insets.top }]}>{header}</View></View> : header}
            {children}
          </ScrollView>
        </View>
      )}
    </PlaceThemeProvider>
  );
}

const HEADER_HEIGHT = 52;
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: placeThemes.campfire.background },
  content: { paddingHorizontal: 20, flexGrow: 1 },
  inline: { padding: 20, backgroundColor: placeThemes.campfire.background, borderRadius: radius.sheet },
  grow: { flex: 1 },
  disabled: { opacity: 0.45 },
  // M20: the landscape at 134, the title at 354, the line at 398 and Try again at 493.
  unavailable: { marginTop: 21 },
  loading: { marginTop: 48 },
  // design/places map 19: "Walk" in the sky. The check mark at the end closes it.
  header: { height: 52, flexDirection: "row", alignItems: "center" },
  over: { position: "absolute", left: 0, right: 0 },
  // Under the fire: 20 the reward, 19 and 22 to 26 a title.
  stateTitle: { marginTop: 8 },
  lines: { lineHeight: 20 },
  line: { marginTop: 14, lineHeight: 20 },
  timeline: { marginTop: 14 },
  figures: { marginTop: 10, marginHorizontal: -4 },
  total: { marginTop: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  coins: { flexDirection: "row", alignItems: "center", gap: 6 },
  level: { marginTop: 6, marginBottom: 6, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  note: { marginTop: 12, paddingHorizontal: 2, lineHeight: 18 },
  rows: { marginTop: 10 },
  standing: { marginTop: 4, marginBottom: 12 },
  shareApart: { marginTop: 16 },
  // The buttons stand at the end of the screen when there is room.
  push: { flexGrow: 1 },
  done: { marginTop: 18 },
  keep: { marginTop: 18 },
  capture: { marginTop: 10 },
  breakdownHead: { marginTop: 14, flexDirection: "row", alignItems: "center", paddingHorizontal: 2 },
  breakdownTitle: { flex: 1, lineHeight: 29 },
  split: { marginTop: 4 },
  splitRow: {
    height: 42,
    marginBottom: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 2,
    borderBottomWidth: 1,
    borderBottomColor: placeThemes.campfire.separator,
  },
  quiet: { height: 44, alignItems: "center", justifyContent: "center", marginHorizontal: -2 },
});
