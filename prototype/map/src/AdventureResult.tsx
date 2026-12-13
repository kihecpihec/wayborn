// Completion sheet content (M2-06, M2-07, M2-08, M2-10). Presented as a native form sheet
// over the Map (src/app/(app)/adventure/[id].tsx). It appears only after the adventure and
// its queue entry are stored (finish() resolved), and reads everything from storage and
// sync state, so reopening it later shows the same adventure (NAV-02).
import { modeLabel, modeStat, type ActivityMode } from "./activityMode";
import React, { useEffect, useRef } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useWalkSession } from "./WalkSession";
import { useSync } from "./SyncProvider";
import { useOnline } from "./useOnline";
import { useStoredAdventures } from "./useStoredAdventure";
import { newPlaces } from "./adventureSummary";
import { resultModel, type ResultModel } from "./adventureResult";
import { confirmedCaptureLine, durationLabel, heldNow, pendingCaptureLine } from "./territory/captureSummary";
import { ZoneImage } from "./territory/ZoneImage";
import { ShareRow } from "./social/ShareRow";
import { useTerritoryProfile } from "./territory/TerritoryProfileProvider";
import { formatActiveTime, formatDistance, formatXp } from "./progressDisplay";
import {
  AppText,
  Button,
  Chip,
  IconTile,
  InfoLine,
  Icon,
  RaisedSurface,
  StatRow,
  SyncStatusChip,
  XpBar,
  color,
  confirmAction,
  haptics,
  layout,
  radius,
} from "./ui";

const clock = (at: number) => new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const grouped = (n: number) => n.toLocaleString("en");

export function AdventureResult({ id }: { id: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const sync = useSync();
  const online = useOnline();
  const { walks, session, lastFinished, finishedAt, capturePreview } = useWalkSession();

  // In a browser nothing is stored: the summary of this session's adventure is the only record.
  const sessionNumber = id.startsWith("session-") ? Number(id.slice(8)) : null;
  const sessionWalk = sessionNumber === null ? null : session.completed[sessionNumber - 1];
  const entry = walks.entries.find((e) => e.id === id) ?? null;
  const stored = useStoredAdventures(sessionNumber === null ? walks.store : null, [id])[id];
  const summary = stored?.summary ?? null;

  const isLatestSession = sessionNumber !== null && lastFinished?.number === sessionNumber;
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
  const { displayName } = useTerritoryProfile();
  const preview = sessionNumber === null
    ? (stored?.capture ?? null)
    : isLatestSession && displayName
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
    entry: sessionNumber === null ? (entry ?? { state: { state: "pending" } }) : null,
    result: walks.results[id],
    estimatedPlaces: entry?.state.state === "confirmed" ? null : estimatedPlaces,
    progress: walks.progress,
    capture: captureLine,
    available: sync.snapshot.availability !== "unavailable",
    online,
    formatTime: clock,
  });

  const meters = sessionWalk?.meters ?? walks.results[id]?.distanceM ?? summary?.meters ?? 0;
  const seconds = sessionWalk?.elapsed ?? summary?.activeSeconds ?? 0;
  // The mode the adventure was recorded in: the server result once confirmed, else this device's record.
  const mode: ActivityMode = sessionWalk?.mode ?? walks.results[id]?.mode ?? walks.modes[id] ?? "walk";
  const startedAt = summary?.startedAt ?? entry?.finishedAt ?? (sessionNumber === null ? 0 : (finishedAt[sessionNumber] ?? 0));

  // Success only when the server confirms while this sheet is open; error on a rejection.
  const previous = useRef(model.kind);
  useEffect(() => {
    if (previous.current !== model.kind) {
      if (model.kind === "confirmed") haptics.confirmed();
      if (model.kind === "rejected") haptics.failure();
      previous.current = model.kind;
    }
  }, [model.kind]);

  const close = () => (router.canGoBack() ? router.back() : router.navigate("/"));
  return (
    <AdventureResultView
      model={model}
      zone={captureCells ?? previewCells}
      duration={walks.results[id] ? durationLabel(seconds, walks.results[id].finishedAt - walks.results[id].startedAt)
        : summary ? durationLabel(seconds, summary.endedAt - summary.startedAt) : null}
      held={captureCells?.length ? heldNow(captureCells, walks.territory.cells) : null}
      mode={mode}
      expeditionId={id}
      meters={meters}
      seconds={seconds}
      startedAt={startedAt}
      bottomInset={insets.bottom}
      onClose={close}
      retrying={sync.snapshot.running}
      onRetry={() => sync.trigger("manual")}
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
  seconds: number;
  startedAt: number;
  bottomInset: number;
  onClose: () => void;
  onRetry: () => void;
  retrying: boolean;
  onDiscard: () => void;
  discardDisabled: boolean;
  /** Showcase: draw the sheet inline instead of filling a form sheet route. */
  inline?: boolean;
  /** The confirmed adventure's id, to choose who can see its zone. Absent in the showcase. */
  expeditionId?: string;
};

/** Presentational sheet content; the showcase renders it with illustrative values. */
export function AdventureResultView({
  model,
  zone = null,
  held = null,
  duration = null,
  mode = "walk",
  meters,
  seconds,
  startedAt,
  bottomInset,
  onClose: close,
  onRetry,
  retrying,
  onDiscard,
  discardDisabled,
  inline = false,
  expeditionId,
}: AdventureResultViewProps) {
  const rate = modeStat(mode, meters, seconds);
  const summaryChip = `${modeLabel(mode)} · ${formatActiveTime(seconds)} active · ${formatDistance(meters)}${rate ? ` · ${rate.value}` : ""}`;

  let body: React.ReactNode;
  switch (model.kind) {
    case "pending":
    case "confirmed": {
      const pending = model.kind === "pending";
      const lv = model.level;
      body = (
        <>
          <Chip label={summaryChip} icon={mode} surface="outline" />
          {pending ? (
            <SyncStatusChip testID="result-sync" state={model.sync.state} label={model.sync.label} surface={model.sync.state === "waiting" ? "gold" : undefined} />
          ) : (
            <SyncStatusChip testID="result-sync" state="confirmed" label={`Confirmed by Wayborn · ${model.confirmedAt}`} />
          )}
          <View style={styles.reward} accessible accessibilityLabel={`${model.headline}. ${model.detail}. ${pending ? model.xpLabel : `+${model.xp} XP`}`}>
            <IconTile icon="compass" tone="neutral" />
            <View style={styles.rewardText}>
              <AppText variant="cardTitle" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                {model.headline}
              </AppText>
              <AppText variant="subtitle" tone="textSecondary">
                {model.detail}
              </AppText>
            </View>
            {pending ? (
              <AppText variant="rewardValue" tone="textAccent">
                {model.xpLabel}
              </AppText>
            ) : (
              <AppText variant="rewardValue" tone="textAccent">{`+${model.xp} XP`}</AppText>
            )}
          </View>
          {model.capture && (
            <View style={styles.reward} testID="result-capture" accessible accessibilityLabel={`${model.capture.headline}. ${model.capture.detail}. ${pending ? "about " : ""}${model.capture.xp} capture XP`}>
              <IconTile icon="flag" tone="neutral" />
              <View style={styles.rewardText}>
                <AppText variant="cardTitle" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                  {model.capture.headline}
                </AppText>
                <AppText variant="subtitle" tone="textSecondary">
                  {held ?? model.capture.detail}
                </AppText>
              </View>
              {model.capture.xp > 0 && (
                <AppText variant="rewardValue" tone="textAccent">{`${pending ? "≈ " : ""}+${model.capture.xp} XP`}</AppText>
              )}
            </View>
          )}
          {!!zone?.length && <ZoneImage cells={zone} label="Captured zone" compact />}
          {!!zone?.length && duration && (
            <AppText variant="caption" tone="textSecondary" align="center">{duration}</AppText>
          )}
          <View style={styles.total}>
            <AppText variant="overline" tone="textSecondary" style={styles.grow}>
              {pending ? "Total · estimate (≈)" : "Total · confirmed"}
            </AppText>
            <AppText variant="totalReward" tone="textAccent" testID="result-total">
              {`+${pending ? model.totalXp : model.xp} XP`}
            </AppText>
          </View>
          <View style={styles.levelBlock}>
            <XpBar
              levelStartXp={lv.start}
              levelEndXp={lv.end}
              confirmedXp={lv.confirmedXp}
              estimatedXp={lv.estimatedXp}
              accessibilityLabel={`Level ${lv.level}, ${grouped(lv.confirmedXp)} of ${grouped(lv.end)} XP confirmed${pending && lv.estimatedXp ? `, about ${lv.estimatedXp} XP pending` : ""}`}
            />
            <View style={styles.levelCaption}>
              <AppText variant="caption" tone="textSecondary" style={styles.grow} numberOfLines={1}>
                {`Level ${lv.level} · ${grouped(lv.confirmedXp)} / ${grouped(lv.end)} XP${pending ? " confirmed" : ""}`}
              </AppText>
              <AppText variant="caption" tone="textSecondary" numberOfLines={1}>
                {pending ? "estimate not added yet" : `${formatXp(Math.max(0, lv.end - lv.confirmedXp))} to level ${lv.level + 1}`}
              </AppText>
            </View>
          </View>
          {model.note && <InfoLine icon={pending ? "shieldCheck" : "info"} text={model.note} />}
          {!pending && expeditionId && zone?.length ? <ShareRow expeditionId={expeditionId} cells={zone} /> : null}
          <Button label="Done" icon="check" onPress={close} />
        </>
      );
      break;
    }
    case "clock":
      body = (
        <>
          <AppText variant="introBody" tone="textSecondary">
            {`Your phone's date and time look ahead of Wayborn's, so your adventure from ${clock(startedAt)} can't be confirmed yet. It is saved on this device.`}
          </AppText>
          <RaisedSurface style={styles.steps}>
            {(
              [
                ["settings", "Set date and time to automatic in your phone's settings."],
                ["retry", `We'll try again automatically at ${model.retryAt}, or when you tap Try again.`],
                ["shieldCheck", "Nothing is lost. The adventure is confirmed as soon as the clocks agree."],
              ] as const
            ).map(([icon, text]) => (
              <View key={icon} style={styles.step}>
                <Icon name={icon} size={20} color={color.accent} />
                <AppText variant="body" style={styles.grow}>
                  {text}
                </AppText>
              </View>
            ))}
          </RaisedSurface>
          <Button label="Try again now" icon="retry" loading={retrying} onPress={onRetry} />
        </>
      );
      break;
    case "rejected":
      body = (
        <>
          <AppText variant="body" tone="textSecondary">
            {`Adventure from ${clock(startedAt)}. It is still saved on this device.`}
          </AppText>
          <StatRow
            stats={[
              { value: formatDistance(meters), label: "Recorded" },
              { value: formatActiveTime(seconds), label: "Active time" },
              { value: "0", label: "Places added" },
            ]}
          />
          <InfoLine icon="alert" tone="textDanger" text={`${model.reason} Nothing was added, so its pending ground is fogged again.`} />
          <Button label="Keep on this device" icon="archive" onPress={close} />
          <Button variant="destructive" label="Discard adventure…" icon="trash" disabled={discardDisabled} onPress={onDiscard} />
        </>
      );
      break;
  }

  const content = (
    <View style={styles.content} testID="adventure-result">
      <AppText variant="title" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
        {model.title}
      </AppText>
      {body}
    </View>
  );

  if (inline)
    return (
      <View style={styles.webSheet}>
        <View style={styles.grabber} />
        {content}
      </View>
    );
  // A fitToContents form sheet sizes itself from this view (no flex or scroll container).
  if (Platform.OS !== "web")
    return <View style={[styles.native, { paddingBottom: Math.max(bottomInset, 16) }]}>{content}</View>;
  // The browser has no native form sheet: draw the sheet surface at the bottom.
  return (
    <View style={styles.webScrim}>
      <View style={styles.webSheet}>
        <View style={styles.grabber} />
        {content}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  native: { backgroundColor: color.surfaceSheet },
  content: { paddingHorizontal: layout.screenMargin, paddingTop: 26, gap: 14 },
  reward: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingLeft: 14,
    paddingRight: 16,
    borderRadius: radius.rewardCard,
    backgroundColor: color.surfaceRaised,
  },
  rewardText: { flex: 1, gap: 2 },
  total: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 4 },
  grow: { flex: 1 },
  levelBlock: { gap: 8 },
  levelCaption: { flexDirection: "row", gap: 8 },
  steps: { padding: 16, gap: 14 },
  step: { flexDirection: "row", alignItems: "flex-start", gap: 14 },
  webScrim: { flex: 1, justifyContent: "flex-end" },
  webSheet: {
    backgroundColor: color.surfaceSheet,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: color.strokeSheet,
    paddingBottom: 24,
  },
  grabber: { alignSelf: "center", marginTop: 9, width: 36, height: 5, borderRadius: 3, backgroundColor: color.grabber },
});
