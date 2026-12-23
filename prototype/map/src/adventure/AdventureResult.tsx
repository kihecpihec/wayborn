// The adventure result (design/journeys 29, M11, 47, 48, M12): a full screen over the Map
// (src/app/(app)/adventure/[id].tsx). It appears only after the adventure and its queue entry
// are stored (finish() resolved), and reads everything from storage and sync state, so
// reopening it later shows the same adventure (NAV-02).
import { modeLabel, modeStat, outingLabel, type ActivityMode } from "../activityMode";
import React, { useEffect, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, Image, ScrollView, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useWalkSession } from "../WalkSession";
import { PushedScreen } from "../navigation/TabScreen";
import { useEconomy } from "../economy/EconomyProvider";
import { largeSprite } from "../avatar/sprites";
import { useSync } from "../SyncProvider";
import { useOnline } from "../useOnline";
import { useStoredAdventures } from "./useStoredAdventure";
import { newPlaces } from "./adventureSummary";
import { resultModel, type ResultModel } from "./adventureResultModel";
import { confirmedCaptureLine, durationLabel, heldNow, pendingCaptureLine } from "../territory/captureSummary";
import { ZoneImage } from "../territory/ZoneImage";
import { AdventureStanding } from "../scoreboard/AdventureStanding";
import { ShareRow } from "../social/ShareRow";
import { AdventureRewards, TrialComparisonRow, useAdventureRewards } from "../progression/AdventureRewards";
import { formatArea, summaryDistance, summaryDuration } from "../progressDisplay";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import {
  AppText,
  Button,
  Figures,
  FlatRow,
  Icon,
  LandscapeHero,
  LandscapeState,
  PlaceThemeProvider,
  ProgressTrack,
  Rule,
  Appear,
  Tap,
  color,
  confirmAction,
  haptics,
  placeThemes,
  radius,
  type IconName,
} from "../ui";

const clock = (at: number) => new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const grouped = (n: number) => n.toLocaleString("en");

export function AdventureResult({ id }: { id: string }) {
  const router = useRouter();
  const sync = useSync();
  const online = useOnline();
  const { walks, session, lastFinished, capturePreview } = useWalkSession();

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
    ? confirmedCaptureLine(confirmedCapture, captureCells)
    : entry?.state.state !== "confirmed" && preview
      ? pendingCaptureLine(preview, walks.territory.cells)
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
    formatTime: clock,
  });

  const meters = sessionWalk?.meters ?? walks.results[id]?.distanceM ?? summary?.meters ?? 0;
  const seconds = sessionWalk?.elapsed ?? summary?.activeSeconds ?? null;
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

  const added = useAdventureRewards(id, model.kind === "confirmed");
  const { look } = useEconomy();
  // design/journeys M18: right after finishing the adventure that made the player's first discoveries,
  // with no capture, the result celebrates them. Reopened later it is the usual result (29).
  const result = walks.results[id];
  const firstPlaces = model.kind === "confirmed" && !model.capture?.areaM2 && !model.capture?.xp && !captureCells?.length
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
      duration={seconds === null ? null : walks.results[id] ? durationLabel(seconds, walks.results[id].finishedAt - walks.results[id].startedAt)
        : summary ? durationLabel(seconds, summary.endedAt - summary.startedAt) : null}
      held={captureCells?.length && !walks.territory.stale ? heldNow(captureCells, walks.territory.cells) : null}
      mode={mode}
      deviceOffline={!online}
      expeditionId={id}
      coins={added?.coins}
      rewards={added ? <AdventureRewards added={added} /> : null}
      trial={added?.compare ? <TrialComparisonRow /> : null}
      meters={meters}
      seconds={seconds}
      first={firstPlaces === null ? null : { places: firstPlaces, sprite: largeSprite(look) }}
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
  /** The captured zone's cells, drawn when there are any. */
  zone?: string[] | null;
  /** Active and elapsed time of the captured zone (ACTIVITY-01). */
  duration?: string | null;
  /** What the player holds of it now. */
  held?: string | null;
  /** Recorded activity; Walk when omitted. */
  mode?: ActivityMode;
  meters: number;
  seconds: number | null;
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
  /** The player's first discoveries (design/journeys M18): how many, and the player's character. */
  first?: { places: number; sprite: ImageSourcePropType } | null;
};

/** The state screens under the beacon landscape (design/journeys 47, 48, M12). */
type StateView = {
  icon: IconName;
  title: string;
  status: string;
  statusTone: "textAccent" | "textDanger";
  body: string;
  /** The white line under the body (47, M12) or the red one (48). */
  line: string;
  lineTone: "textPrimary" | "textDanger";
};

const AFTER_CONFIRMATION = "XP and rewards update after confirmation.";

/** Presentational result screen (design/journeys 29, M11, 47, 48, M12); the showcase renders it with illustrative values. */
export function AdventureResultView({
  model,
  zone = null,
  held = null,
  duration = null,
  mode = "walk",
  meters,
  seconds,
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
  const rate = seconds === null ? null : modeStat(mode, meters, seconds);
  const activeTime = seconds === null ? "—" : summaryDuration(seconds * 1000);

  if (model.kind === "confirmed") {
    const lv = model.level;
    // A smaller count than estimated, and an adventure that earned nothing, are explained straight away.
    const explain = model.xp === 0 || !!model.note?.startsWith("Estimated");
    const capture = model.capture;
    const captured = capture?.areaM2 ? formatArea(capture.areaM2) : null;
    return (
      <ResultScreen testID="adventure-result" inline={inline}>
        <ResultHeader title={modeLabel(mode)} status="Confirmed" statusTone="textSuccess"
          statusLabel={`Confirmed at ${model.confirmedAt}`} onClose={close} />
        {first ? (
          // M18: the player in the sunward landscape, the count, the promise, the figures.
          <>
            <LandscapeHero source={BACKDROP_STILLS.sunward} height={259} fadeTop={98.4} fadeBottom={129.5} style={styles.firstArt}>
              <Image source={first.sprite} resizeMode="stretch" accessibilityIgnoresInvertColors
                style={[styles.firstMe, { imageRendering: "pixelated" } as object]} />
            </LandscapeHero>
            <AppText variant="introTitle" tone="textAccent" align="center" accessibilityRole="header" testID="result-first"
              style={styles.firstTitle}>
              {`${grouped(first.places)} new ${first.places === 1 ? "place" : "places"}`}
            </AppText>
            <View style={styles.firstLine}>
              <AppText variant="explanation" tone="textSecondary" align="center" style={styles.lines}>
                These discoveries stay on your map.
              </AppText>
            </View>
            <View style={[styles.figures, styles.firstFigures]}>
              <Figures items={[{ value: summaryDistance(meters), label: "Distance" }, { value: activeTime, label: "Active time" }]} />
            </View>
          </>
        ) : null}
        {first ? null : <>
        {zone?.length ? (
          <View style={styles.zone}>
            <ZoneImage cells={zone} label="Captured zone" card />
          </View>
        ) : null}
        <View style={[styles.figures, styles.confirmedFigures]}>
          <Figures
            items={[
              { value: summaryDistance(meters), label: "Distance" },
              { value: activeTime, label: "Active time" },
              ...(captured ? [{ value: captured, label: "Captured" }] : []),
            ]}
          />
        </View>
        <Rule style={styles.confirmedRule} />
        <View style={styles.total}>
          <AppText variant="resultTotal" tone="textAccent" testID="result-total" style={styles.totalXp}>{`+${model.xp} XP`}</AppText>
          {coins ? <AppText variant="rewardValue" tone="textAccent">{`+${coins} coins`}</AppText> : null}
        </View>
        <View style={styles.level}>
          <AppText variant="link" style={styles.levelLine}>{`Level ${lv.level}`}</AppText>
          <AppText variant="rowDetail" tone="textSecondary" style={styles.levelLine}>
            {`${grouped(Math.max(0, lv.end - lv.confirmedXp))} XP to level ${lv.level + 1}`}
          </AppText>
        </View>
        <View style={styles.track}>
          <ProgressTrack value={lv.confirmedXp - lv.start} max={lv.end - lv.start} height={7}
            label={`Level ${lv.level}, ${grouped(lv.confirmedXp)} of ${grouped(lv.end)} XP confirmed`} />
        </View>
        {explain && model.note ? (
          <AppText variant="explanation" tone="textSecondary" style={styles.note}>{model.note}</AppText>
        ) : null}
        </>}
        {open ? (
          // M11: the split replaces the reward rows; tapping its title folds it again.
          <Appear key="details" testID="result-details">
            <Tap testID="result-breakdown" accessibilityRole="button" accessibilityState={{ expanded: true }} aria-expanded
              accessibilityHint="Shows the rewards again" onPress={() => setOpen(false)} style={styles.breakdownHead}>
              <AppText variant="levelTitle" style={styles.breakdownTitle}>XP breakdown</AppText>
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
            {[rate ? `${rate.label} ${rate.value}` : null, duration, !explain ? model.note : null]
              .filter(Boolean)
              .map((line) => (
                <AppText key={line} variant="explanation" tone="textSecondary" style={styles.note}>{line}</AppText>
              ))}
            {trial}
          </Appear>
        ) : (
          <Appear key="rows" style={first ? styles.firstRows : styles.rows}>
            {expeditionId && !inline ? (
              <View style={standing ? styles.standing : null}>
                <AdventureStanding key={expeditionId} id={expeditionId} onShown={setStanding} />
              </View>
            ) : null}
            {rewards}
            <FlatRow ruled testID="result-breakdown" icon="star" title="XP breakdown" height={56} expanded={false}
              onPress={() => setOpen(true)} />
          </Appear>
        )}
        {/* M18 has no share row; reopened from Activity the result offers it (29). */}
        {expeditionId && !first ? (
          <View style={open ? styles.shareAfterSplit : standing && !inline ? styles.shareAfterStanding : styles.share}>
            <ShareRow key={expeditionId} expeditionId={expeditionId} cells={zone ?? []} outing={outingLabel(mode)} />
          </View>
        ) : null}
        <Button label="Done" icon="check" onPress={close} style={first && !open ? styles.firstDone : styles.done} />
      </ResultScreen>
    );
  }

  if (model.kind === "rejected") {
    return (
      <ResultScreen testID="adventure-result" inline={inline}>
        <StateBody
          mode={mode}
          view={{
            icon: "alert",
            title: `${modeLabel(mode)} not accepted`,
            status: "Not accepted",
            statusTone: "textDanger",
            body: `${model.reason} You can keep a local copy of this ${outing}.`,
            line: "No rewards added",
            lineTone: "textDanger",
          }}
          meters={meters}
          activeTime={activeTime}
          onClose={close}
          testID="result-rejected-state"
        >
          <Button label="Keep on this device" onPress={close} style={styles.keep} />
          <QuietAction label="Discard adventure…" tone="textDanger" disabled={discardDisabled} onPress={onDiscard} style={styles.discard} />
        </StateBody>
      </ResultScreen>
    );
  }

  // Waiting for Wayborn: saved offline (47), interrupted (M12), the phone's clock (M2-10) or syncing.
  // Without a connection an upload that already failed is simply waiting, like one that never started.
  const offline = model.kind === "pending" && (model.sync.state === "offline" || (deviceOffline && model.sync.state === "retrying"));
  const interrupted = model.kind === "pending" && model.sync.state === "retrying" && !offline;
  const view: StateView =
    model.kind === "clock"
      ? {
          icon: "clock",
          title: "Check your phone’s time",
          status: "Waiting to sync",
          statusTone: "textAccent",
          body: "Set date and time to automatic in your phone's settings.",
          line: `Next automatic retry · ${model.retryAt}`,
          lineTone: "textPrimary",
        }
      : offline
        ? {
            icon: "cloudOff",
            title: "Saved offline",
            status: "Waiting to sync",
            statusTone: "textAccent",
            body: `Your ${outing} is saved on this device. Sync resumes when you’re online.`,
            line: AFTER_CONFIRMATION,
            lineTone: "textPrimary",
          }
        : interrupted
          ? {
              icon: "cloudUpload",
              title: "Sync interrupted",
              status: "Waiting to sync",
              statusTone: "textAccent",
              body: `Your ${outing} is saved. Check your connection and try again.`,
              line: AFTER_CONFIRMATION,
              lineTone: "textPrimary",
            }
          : {
              icon: "cloudUpload",
              title: model.title,
              // Not designed: syncing, waiting while online, and signing in again keep the 47 layout.
              status: model.sync.state === "uploading" ? "Syncing" : model.sync.state === "signin" ? "Sign in to sync" : "Waiting to sync",
              statusTone: "textAccent",
              body: model.note ?? `Your ${outing} is saved on this device.`,
              line: AFTER_CONFIRMATION,
              lineTone: "textPrimary",
            };
  const retryable = model.kind === "clock" || interrupted;
  const capture = model.kind === "pending" ? model.capture : undefined;
  return (
    <ResultScreen testID="adventure-result" inline={inline}>
      <StateBody mode={mode} view={view} meters={meters} activeTime={activeTime} onClose={close}
        statusLabel={model.kind === "pending" ? model.sync.label : undefined}
        extra={capture && model.kind === "pending" ? (
          // What a loop did or did not take is always said (CAPTURE-04), with the ground it found.
          // Not in 47 or M12, which show a walk without capture.
          <View style={styles.capture}>
            <AppText variant="explanation" align="center" style={styles.lines} testID="result-discovery">{model.headline}</AppText>
            <AppText variant="explanation" align="center" style={styles.lines} testID="result-capture">
              {`${capture.headline}. ${held ?? capture.detail}`}
            </AppText>
            {zone?.length ? <View style={styles.captureZone}><ZoneImage cells={zone} label="Captured zone" compact /></View> : null}
          </View>
        ) : null}
      >
        {retryable ? (
          <>
            <Button label="Try again now" loading={retrying} onPress={onRetry} style={styles.retry} />
            <QuietAction label="Done" onPress={close} style={styles.quietDone} />
          </>
        ) : (
          <Button label="Done" onPress={close} style={styles.stateDone} />
        )}
      </StateBody>
    </ResultScreen>
  );
}

/** design/journeys 29: "Walk", the sync status and the close button. */
function ResultHeader({ title, status, statusTone = "textAccent", statusLabel, onClose }: {
  title: string;
  status?: string;
  statusTone?: "textAccent" | "textSuccess" | "textDanger";
  statusLabel?: string;
  onClose: () => void;
}) {
  return (
    <View style={styles.header}>
      <AppText variant="resultTitle" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}
        style={styles.headerTitle}>
        {title}
      </AppText>
      {status ? (
        <AppText variant="rowTitle" tone={statusTone} testID="result-sync" accessibilityLabel={statusLabel ?? status} numberOfLines={1}
          style={styles.headerStatus}>
          {status}
        </AppText>
      ) : null}
      <Tap press="control" accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} onPress={onClose}
        style={styles.close}>
        <Icon name="close" size={21} color={color.textPrimary} />
      </Tap>
    </View>
  );
}

/** The beacon landscape, its state mark, title, figures and explanation (design/journeys 47, 48, M12). */
function StateBody({ mode, view, meters, activeTime, onClose, statusLabel, extra, testID, children }: {
  mode: ActivityMode;
  view: StateView;
  meters: number;
  activeTime: string;
  onClose: () => void;
  statusLabel?: string;
  extra?: ReactNode;
  testID?: string;
  children: ReactNode;
}) {
  return (
    <>
      <ResultHeader title={modeLabel(mode)} status={view.status} statusTone={view.statusTone} statusLabel={statusLabel} onClose={onClose} />
      <LandscapeHero source={BACKDROP_STILLS.beacon} height={244} fadeTop={92.7} fadeBottom={122} icon={view.icon}
        mark={74} markTop={158} style={styles.hero} />
      <View style={styles.stateTitle}>
        <AppText variant="stateTitle" align="center" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {view.title}
        </AppText>
      </View>
      <View style={[styles.figures, styles.stateFigures]}>
        <Figures items={[{ value: summaryDistance(meters), label: "Recorded" }, { value: activeTime, label: "Active time" }]} />
      </View>
      <View testID={testID}>
        <View style={styles.stateBody}>
          <AppText variant="explanation" tone="textSecondary" align="center" style={styles.lines}>{view.body}</AppText>
        </View>
        {extra}
        <View style={[view.lineTone === "textDanger" ? styles.dangerLine : styles.line, !!extra && styles.lineAfterExtra]}>
          <AppText variant="explanation" tone={view.lineTone} align="center" style={styles.lines}>{view.line}</AppText>
        </View>
      </View>
      {children}
    </>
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

/** The full screen; the showcase draws it inline. */
function ResultScreen({ testID, inline = false, children }: { testID: string; inline?: boolean; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  // The story of an adventure keeps the campfire's colours, wherever it was opened (design/places activity).
  return (
    <PlaceThemeProvider place="campfire">
      {inline ? <View style={styles.inline} testID={testID}>{children}</View> : (
        <View style={styles.screen} testID={testID}>
          <ScrollView bounces={false} contentContainerStyle={[styles.content, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
            {children}
          </ScrollView>
        </View>
      )}
    </PlaceThemeProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: placeThemes.campfire.background },
  content: { paddingHorizontal: 20, flexGrow: 1 },
  inline: { padding: 20, backgroundColor: placeThemes.campfire.background, borderRadius: radius.sheet },
  grow: { flex: 1 },
  disabled: { opacity: 0.45 },
  // M20: the landscape at 134, the title at 354, the line at 398 and Try again at 493.
  unavailable: { marginTop: 21 },
  loading: { marginTop: 48 },
  // design/journeys 29: a 48 pt header under the status bar; the title at 22, the status ending at 319, × at 343.
  header: { height: 48, flexDirection: "row", alignItems: "center" },
  headerTitle: { flex: 1, marginLeft: 2, top: 1, lineHeight: 48 },
  headerStatus: { marginLeft: 12, lineHeight: 48 },
  close: { width: 21, height: 21, marginLeft: 24, marginRight: 6 },
  // 29: silhouette at 117, figures at 286, rule at 365, XP at 381, level at 430, track at 467, rows at 488.
  zone: { marginTop: 17 },
  figures: { height: 67, marginHorizontal: -4 },
  confirmedFigures: { marginTop: 18 },
  confirmedRule: { marginTop: 12 },
  total: { height: 45, marginTop: 15, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 2, paddingRight: 3 },
  totalXp: { lineHeight: 45 },
  level: { height: 24, marginTop: 4, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 3 },
  levelLine: { lineHeight: 24 },
  track: { marginTop: 13, marginHorizontal: 2 },
  note: { marginTop: 12, paddingHorizontal: 2, lineHeight: 18 },
  rows: { marginTop: 14 },
  share: { marginTop: 2 },
  // S22: the standing card at 502 (28 under the level bar), the breakdown 12 below it, the share row at 685.
  standing: { marginTop: 14, marginBottom: 12 },
  shareAfterStanding: { marginTop: 42 },
  done: { marginTop: 25 },
  // M11: the title at 504, rows of 54 from 542, the share row at 685.
  breakdownHead: { marginTop: 30, alignSelf: "flex-start", paddingHorizontal: 2 },
  breakdownTitle: { lineHeight: 29 },
  split: { marginTop: 9 },
  splitRow: {
    height: 54,
    marginBottom: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 2,
    borderBottomWidth: 1,
    borderBottomColor: placeThemes.campfire.separator,
  },
  shareAfterSplit: { marginTop: 33 },
  // M18: landscape at 111 with the player at 186, the count at 373, the line at 427 (53 pt box), figures
  // at 519, the breakdown row at 627 and Done at 737.
  firstArt: { marginTop: 11 },
  firstMe: { position: "absolute", top: 75, alignSelf: "center", width: 112.6, height: 139 },
  firstTitle: { marginTop: 3, height: 48, lineHeight: 48 },
  firstLine: { minHeight: 53, marginTop: 6, paddingHorizontal: 2, justifyContent: "center" },
  firstFigures: { marginTop: 39 },
  firstRows: { marginTop: 41 },
  firstDone: { marginTop: 54 },
  // 47, 48, M12: landscape at 110, mark at 268, title at 361, figures at 433, body at 519.
  hero: { marginTop: 10 },
  stateTitle: { height: 43, marginTop: 7, marginHorizontal: -4, justifyContent: "center" },
  stateFigures: { marginTop: 29 },
  stateBody: { minHeight: 68, marginTop: 19, paddingHorizontal: 2, justifyContent: "center" },
  lines: { lineHeight: 18 },
  line: { minHeight: 56, marginTop: 26, paddingHorizontal: 2, justifyContent: "center" },
  dangerLine: { minHeight: 34, marginTop: 13, paddingHorizontal: 2, justifyContent: "center" },
  capture: { marginTop: 10, paddingHorizontal: 2 },
  captureZone: { marginTop: 8 },
  lineAfterExtra: { marginTop: 8 },
  stateDone: { marginTop: 78 },
  retry: { marginTop: 8 },
  quiet: { height: 44, alignItems: "center", justifyContent: "center", marginHorizontal: -2 },
  quietDone: { marginTop: 14 },
  keep: { marginTop: 36 },
  discard: { marginTop: 16 },
});
