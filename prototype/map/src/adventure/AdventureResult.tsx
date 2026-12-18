// Completion sheet content (M2-06, M2-07, M2-08, M2-10). Presented as a native form sheet
// over the Map (src/app/(app)/adventure/[id].tsx). It appears only after the adventure and
// its queue entry are stored (finish() resolved), and reads everything from storage and
// sync state, so reopening it later shows the same adventure (NAV-02).
import { modeLabel, modeStat, type ActivityMode } from "../activityMode";
import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { SheetFrame } from "../economy/SheetFrame";
import { useWalkSession } from "../WalkSession";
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
import { summaryDistance, summaryDuration } from "../progressDisplay";
import {
  AppText,
  Button,
  Figures,
  FlatRow,
  GlassRoundButton,
  Icon,
  InfoLine,
  ProgressTrack,
  Rule,
  TextAction,
  color,
  confirmAction,
  haptics,
  radius,
  syncStatusAppearance,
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

  const close = () => (router.canGoBack() ? router.back() : router.navigate("/"));
  if (!entry && !sessionWalk) {
    const loading = walks.status === "loading" || sync.snapshot.running;
    return (
      <SheetFrame testID="adventure-unavailable" scroll>
        <AppText variant="title" accessibilityRole="header">{loading ? "Loading adventure…" : "Adventure unavailable"}</AppText>
        {!loading && <Button variant="secondary" label="Try again" onPress={() => {
          void walks.retry();
          sync.trigger("manual");
        }} />}
        <Button label="Done" onPress={close} />
      </SheetFrame>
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
      onClose={close}
      retrying={sync.snapshot.running}
      onRetry={async () => {
        if (model.kind !== "clock" || await walks.retryClock(id)) sync.trigger("manual");
      }}
      discardDisabled={walks.busy}
      onDiscard={async () => {
        const confirmed = await confirmAction({
          title: "Discard this adventure?",
          message: "Its recorded trail is deleted from this device. This can't be undone.",
          confirmLabel: "Discard adventure",
          cancelLabel: "Keep it",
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
  /** Active and elapsed time, shown under the zone. */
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
  /** Showcase: draw the sheet inline instead of filling a form sheet route. */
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
};

/** Presentational sheet content (design/simplicity 29, 47, 48); the showcase renders it with illustrative values. */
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
}: AdventureResultViewProps) {
  const [open, setOpen] = useState(false);
  const rate = seconds === null ? null : modeStat(mode, meters, seconds);
  const figures = (distanceLabel: string) => (
    <Figures
      items={[
        { value: summaryDistance(meters), label: distanceLabel },
        { value: seconds === null ? "—" : summaryDuration(seconds * 1000), label: "Active time" },
      ]}
    />
  );
  const zoneDetail = !!zone?.length && (
    <>
      <ZoneImage cells={zone} label="Captured zone" compact />
      {duration ? <AppText variant="caption" tone="textSecondary" align="center">{duration}</AppText> : null}
    </>
  );
  // Without a connection an upload that already failed is simply waiting, like one that never started.
  const offline = model.kind === "pending" && (model.sync.state === "offline" || (deviceOffline && model.sync.state === "retrying"));
  const title = model.kind === "confirmed" ? modeLabel(mode)
    : model.kind === "rejected" ? `${modeLabel(mode)} not accepted`
    : offline ? "Saved offline" : model.title;

  let body: React.ReactNode;
  switch (model.kind) {
    case "confirmed": {
      const lv = model.level;
      // A smaller count than estimated, and an adventure that earned nothing, are explained straight away.
      const explain = model.xp === 0 || !!model.note?.startsWith("Estimated");
      const capture = model.capture;
      body = (
        <>
          <View style={styles.confirmedFigures}>{figures("Distance")}</View>
          <Rule style={styles.confirmedRule} />
          <View style={styles.total}>
            <AppText variant="resultTotal" tone="textAccent" testID="result-total">{`+${model.xp} XP`}</AppText>
            {coins ? <AppText variant="rewardValue" tone="textAccent">{`+${coins} coins`}</AppText> : null}
          </View>
          <View style={styles.confirmedLevel}>
            <AppText variant="fieldValue" tone="textSecondary">
              {`Level ${lv.level}  ·  ${grouped(Math.max(0, lv.end - lv.confirmedXp))} XP to level ${lv.level + 1}`}
            </AppText>
            <ProgressTrack value={lv.confirmedXp - lv.start} max={lv.end - lv.start}
              label={`Level ${lv.level}, ${grouped(lv.confirmedXp)} of ${grouped(lv.end)} XP confirmed`} />
          </View>
          {explain && model.note ? <AppText variant="rowValue" tone="textSecondary">{model.note}</AppText> : null}
          {expeditionId && !inline && <AdventureStanding key={expeditionId} id={expeditionId} />}
          {rewards}
          <View style={styles.after}>
            <Rule style={styles.breakdownRule} />
            <FlatRow testID="result-breakdown" icon="star" title="XP breakdown" height={68} expanded={open} onPress={() => setOpen((value) => !value)}
              detail={`Discovery +${model.discoveryXp}${capture ? `  ·  ${capture.xp ? `Capture +${capture.xp}` : capture.headline}` : ""}`} />
            {open ? (
              <View testID="result-details" style={styles.details}>
                <FlatRow testID="result-discovery" title={model.headline} detail={model.detail} value={`+${model.discoveryXp} XP`} valueTone="textAccent" />
                {capture ? (
                  <FlatRow testID="result-capture" title={capture.headline} detail={held ?? capture.detail}
                    value={capture.xp > 0 ? `+${capture.xp} XP` : undefined} valueTone="textAccent" />
                ) : null}
                {rate ? <AppText variant="rowValue" tone="textSecondary">{`${rate.label} ${rate.value}`}</AppText> : null}
                {zoneDetail}
                {!explain && model.note ? <AppText variant="rowValue" tone="textSecondary">{model.note}</AppText> : null}
                {trial}
              </View>
            ) : null}
            {expeditionId ? (
              <View style={styles.share}>
                <ShareRow key={expeditionId} expeditionId={expeditionId} cells={zone ?? []} />
              </View>
            ) : null}
          </View>
          <View style={styles.bottom}>
            <Button label="Done" icon="check" onPress={close} />
          </View>
        </>
      );
      break;
    }
    case "pending": {
      // "Waiting to sync" for the two resting states; anything else says what is happening.
      const resting = offline || model.sync.label === "Saved on this device · waiting to sync";
      const capture = model.capture;
      body = (
        <>
          <View style={styles.status} testID="result-sync">
            <Icon name={offline ? "cloudOff" : syncStatusAppearance[model.sync.state].icon} size={29} color={color.accent} />
            <AppText variant="statusHeading" tone="textAccent" style={styles.grow}>
              {resting ? "Waiting to sync" : model.sync.label}
            </AppText>
          </View>
          <View style={styles.pendingFigures}>{figures(modeLabel(mode))}</View>
          <Rule style={styles.pendingRule} />
          <AppText variant="estimate" testID="result-total" style={styles.estimate}>{model.xpLabel === "≈ … XP" ? "≈ … XP" : `≈ ${model.totalXp} XP`}</AppText>
          <AppText variant="paragraph" tone="textSecondary" style={styles.estimateNote}>
            Estimated only. Your level and rewards update after confirmation.
          </AppText>
          {capture ? (
            // What a loop did or did not take is always said (CAPTURE-04).
            <View>
              <FlatRow testID="result-discovery" title={model.headline} detail={model.detail} />
              <FlatRow testID="result-capture" title={capture.headline} detail={held ?? capture.detail}
                value={capture.xp > 0 ? `≈ +${capture.xp} XP` : undefined} valueTone="textAccent" />
              {zoneDetail}
            </View>
          ) : null}
          <AppText variant="paragraph" tone="textSecondary" style={capture ? undefined : styles.savedNote}>
            {model.note ?? (offline ? "Saved on this device. Sync resumes when you’re online." : resting ? "Saved on this device." : "Your adventure is saved on this device.")}
          </AppText>
          <View style={styles.bottom}>
            <Button label="Done" icon="check" onPress={close} />
          </View>
        </>
      );
      break;
    }
    case "clock":
      body = (
        <>
          <View style={styles.after}>
            <InfoLine icon="shieldCheck" text="Your adventure is saved on this device." />
          </View>
          <View>
            {(
              [
                ["settings", "Set date and time to automatic in your phone's settings."],
                ["retry", `Next automatic retry · ${model.retryAt}`],
              ] as const
            ).map(([icon, text]) => (
              <View key={icon} style={styles.step}>
                <Icon name={icon} size={20} color={color.accent} />
                <AppText variant="body" style={styles.grow}>
                  {text}
                </AppText>
              </View>
            ))}
          </View>
          <View style={styles.bottom}>
            <Button label="Try again now" icon="retry" loading={retrying} onPress={onRetry} />
          </View>
        </>
      );
      break;
    case "rejected":
      body = (
        <>
          <View style={styles.rejectedFigures}>{figures("Recorded")}</View>
          <Rule style={styles.rejectedRule} />
          <View style={styles.rejected} testID="result-rejected-state">
            <AppText variant="placeholderTitle" tone="textAccent">No rewards added</AppText>
            <AppText variant="paragraph" tone="textSecondary">{`${model.reason}\nYou can keep the recording on this device.`}</AppText>
          </View>
          <View style={[styles.bottom, styles.rejectedActions]}>
            <Button label="Keep on this device" icon="archive" onPress={close} />
            <View style={styles.discard}>
              <TextAction large label="Discard adventure…" tone="textDanger" disabled={discardDisabled} onPress={onDiscard} />
            </View>
          </View>
        </>
      );
      break;
  }

  const content = (
    <>
      <View style={styles.head}>
        <AppText variant="pushedTitle" accessibilityRole="header" style={styles.grow} numberOfLines={2}>{title}</AppText>
        {model.kind === "confirmed" ? (
          <AppText variant="link" tone="textSuccess" testID="result-sync" style={styles.confirmedNote} accessibilityLabel={`Confirmed at ${model.confirmedAt}`}>Confirmed</AppText>
        ) : null}
        <GlassRoundButton icon="close" accessibilityLabel="Close" onPress={close} />
      </View>
      {body}
    </>
  );
  if (inline) return <View style={styles.inline}>{content}</View>;
  return <SheetFrame testID="adventure-result" scroll>{content}</SheetFrame>;
}

const styles = StyleSheet.create({
  inline: { padding: 16, gap: 14, backgroundColor: color.surfaceSheet, borderRadius: radius.sheet },
  head: { flexDirection: "row", alignItems: "center", gap: 14 },
  confirmedNote: { marginRight: 12 },
  grow: { flex: 1 },
  // Spacing from the approved frames 29, 47 and 48; the sheet adds 12 between blocks.
  confirmedFigures: { marginTop: 39 },
  confirmedRule: { marginTop: 18 },
  total: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 15 },
  confirmedLevel: { gap: 14, marginTop: 6 },
  after: { marginTop: 8 },
  breakdownRule: { marginBottom: 8 },
  share: { marginTop: 17 },
  pendingFigures: { marginTop: 49 },
  pendingRule: { marginTop: 29 },
  estimate: { marginTop: 35 },
  estimateNote: { marginTop: 19 },
  savedNote: { marginTop: 73 },
  rejectedFigures: { marginTop: 49 },
  rejectedRule: { marginTop: 41 },
  rejected: { gap: 33, marginTop: 31 },
  details: { paddingLeft: 40, gap: 6, paddingBottom: 8 },
  status: { flexDirection: "row", alignItems: "center", gap: 19, marginTop: 53 },
  step: { flexDirection: "row", alignItems: "flex-start", gap: 14, minHeight: 44 },
  bottom: { marginTop: "auto", paddingTop: 12, gap: 14 },
  rejectedActions: { gap: 38 },
  discard: { alignItems: "center", paddingBottom: 17 },
});
