// The notes on the village notice board (design/places goals 01 to 11). Sizes are the frames'; every note grows with its text.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, Animated, Easing, Image, Platform, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { LoosePin, PIN_SPACE, Paper, PaperTrack, SHADOW, pixelated } from "../places/Paper";
import { useLargeText } from "../places/PlaceScreen";
import { AppText, Button, Icon, Tap, color, haptics, places, useReduceMotion, type PaperKind } from "../ui";
import { objectiveIcon } from "../progression/MasteryScreens";
import type { Objective } from "../progression/model";
import { PATH_NAMES, PATH_RULES } from "../progression/rules";
import { SYMBOL_ICONS } from "../showcase/sources.generated";
import { goalIcon } from "./goalIcons";
import { collectBy, facts, rewardText } from "./goalText";
import { countsPlaces, goalHeading, goalPaper, progressLabel, timeLeft, type CollectProblem, type GoalCard } from "./model";
import { usePendingPlaces } from "./serverTime";

const nativeDriver = Platform.OS !== "web";

function Art({ source, size }: { source: ImageSourcePropType; size: number }) {
  return <Image source={source} resizeMode="contain" style={[{ width: size, height: size }, pixelated]} accessibilityIgnoresInvertColors />;
}

type NoteShape = "note" | "wide" | "large";

/**
 * One note. `note` is half the board: the task, a line, the bar, the value and the reward. `wide` goes across it: a line
 * above the task, the art on the right. `large` is one column for large text.
 */
function Note({ kind, shape, testID, label, onPress, above, title, line, art, value, max, pending = 0, figure, extra, reward }: {
  kind: PaperKind;
  shape: NoteShape;
  testID: string;
  label: string;
  onPress: () => void;
  /** The coloured line above a wide or large note's task. */
  above?: string;
  title: string;
  line: string;
  art: ImageSourcePropType;
  value: number;
  max: number;
  pending?: number;
  figure?: string;
  extra?: string;
  reward?: string;
}) {
  const track = <PaperTrack value={value} max={max} pending={pending} colour={places.bar[kind]} height={shape === "large" ? 11 : 8} label={label} />;
  const tone = kind === "pinned" ? "textInkPinned" : "textInkSoft";
  return (
    <Tap testID={testID} press="card" accessibilityRole="button" accessibilityLabel={label} style={[styles.tap, styles.grow, shape === "note" && styles.half]}
      onPress={() => {
        haptics.selection();
        onPress();
      }}>
      <Paper kind={kind} style={styles.grow}>
        {shape === "wide" ? (
          <View style={styles.wide}>
            {above ? <AppText variant="noteKicker" tone={tone}>{above}</AppText> : null}
            <AppText variant="stripTitle" tone="textInk" style={styles.wideTitle}>{title}</AppText>
            <AppText variant="stripLine" tone="textInkSoft" style={styles.wideLine}>{line}</AppText>
            <View style={styles.wideTrack}>{track}</View>
            <View style={styles.wideArt}><Art source={art} size={63} /></View>
          </View>
        ) : shape === "large" ? (
          <View style={styles.large}>
            <View style={styles.largeHead}>
              <View style={styles.grow}>
                {above ? <AppText variant="noteKicker" tone={tone}>{above}</AppText> : null}
                <AppText variant="noteTitle" tone="textInk">{title}</AppText>
                {above ? null : <AppText variant="noteLine" tone="textInkSoft" style={styles.largeLine}>{line}</AppText>}
              </View>
              <Art source={art} size={48} />
            </View>
            <View style={styles.largeTrack}>{track}</View>
            <View style={styles.largeFoot}>
              {figure ? <AppText variant="noteValue" tone="textInk">{figure}</AppText> : null}
              {extra ? <AppText variant="noteExtra" tone="textInkPlaces">{extra}</AppText> : null}
              {reward ? <AppText variant="noteLine" tone="textInkSoft">{reward}</AppText> : null}
            </View>
          </View>
        ) : (
          <View style={styles.note}>
            <AppText variant="noteTitle" tone="textInk" style={styles.noteTitle}>{title}</AppText>
            <AppText variant="noteLine" tone="textInkSoft" style={styles.noteLine}>{line}</AppText>
            <View style={styles.noteArt}><Art source={art} size={28} /></View>
            {/* Two notes in a row share a height, so their bars and rewards stay level. */}
            <View style={styles.noteFoot}>
              {track}
              {figure ? (
                <View style={styles.figures}>
                  <AppText variant="noteValue" tone="textInk">{figure}</AppText>
                  {extra ? <AppText variant="noteExtra" tone="textInkPlaces">{extra}</AppText> : null}
                </View>
              ) : null}
              {reward ? <AppText variant="noteLine" tone="textInkSoft" style={styles.noteReward}>{reward}</AppText> : null}
            </View>
          </View>
        )}
      </Paper>
    </Tap>
  );
}

export function GoalNote({ card, now, wide, onOpen }: { card: GoalCard; now: number; wide: boolean; onOpen: () => void }) {
  const { goal, window } = card;
  const syncing = usePendingPlaces(window);
  const large = useLargeText();
  const pending = countsPlaces(goal) ? Math.min(syncing, goal.target - Math.min(goal.progress, goal.target)) : 0;
  const { title, detail } = goalHeading(goal, true);
  const figure = progressLabel(goal);
  const left = `${timeLeft(window.end, now)} left`;
  const extra = pending ? `+${pending} to sync` : undefined;
  const shape = large ? "large" : wide ? "wide" : "note";
  return (
    <Note testID={`goal-${goal.id}`} kind={goalPaper(goal)} shape={shape} onPress={onOpen}
      label={[title, detail, figure, pending ? `${pending} waiting to sync` : null, left, `reward ${goal.xp} XP and ${goal.coins} coins`].filter(Boolean).join(", ")}
      above={shape === "wide" ? left : undefined} title={title} line={shape === "wide" ? facts(...[figure, extra, rewardText(goal)].filter((part) => part !== undefined)) : left}
      art={goalIcon(goal.icon)} value={goal.progress} max={goal.target} pending={pending} figure={figure} extra={extra} reward={rewardText(goal)} />
  );
}

/** The one private pin: its path, what to do, the days and the prize it leads to. */
export function PinnedNote({ item, wide, onOpen }: { item: Objective; wide: boolean; onOpen: () => void }) {
  const large = useLargeText();
  const path = item.path ? PATH_NAMES[item.path] : "Compass trials";
  const title = item.path ? PATH_RULES[item.path].action : item.title;
  const days = item.done ? "Completed" : item.path ? `${item.value} of ${item.max} days` : null;
  const shape = large ? "large" : wide ? "wide" : "note";
  return (
    <Note testID="goals-pinned" kind="pinned" shape={shape} onPress={onOpen}
      label={["Pinned", path, title, days, item.path ? item.title : item.detail].filter(Boolean).join(", ")}
      above={shape === "note" ? undefined : facts("Pinned", path)} title={title}
      line={shape === "wide" ? facts(...[days, item.path ? item.title : item.detail].filter((part) => part !== null)) : path}
      art={(shape === "wide" || !item.path ? objectiveIcon(item) : SYMBOL_ICONS[item.path]) as ImageSourcePropType} value={item.value} max={item.max}
      figure={item.path && !item.done && shape === "note" ? `${item.value} / ${item.max} days` : (days ?? undefined)} reward={item.path ? item.title : item.detail} />
  );
}

const PROBLEM: Record<CollectProblem, { title: string; line: string; action: string | null }> = {
  unreachable: { title: "Couldn’t reach Wayborn", line: "Try again. A reward is never paid twice.", action: "Try again" },
  closed: { title: "Couldn’t collect", line: "The time to collect this reward has passed.", action: null },
  unconfirmed: { title: "Couldn’t collect", line: "Wayborn hasn’t confirmed enough progress for this goal yet.", action: "Try again" },
};
/** The tilt a finished note settles at: the first swings on its pin, the next ones hang the other way (04). */
const TILT = [-2, 1, -1] as const;

/**
 * A finished goal: it swings loose once, waits on the server when collected, and drops only when the reward is confirmed
 * (design/places goals 03, 10, M01). With Reduce Motion it fades.
 */
export function ReadyNote({ card, now, index, stage, problem, blocked, onOpen, onCollect, onDropped }: {
  card: GoalCard;
  now: number;
  index: number;
  stage: "asking" | "paid" | null;
  problem?: CollectProblem;
  /** Another goal is being collected. */
  blocked: boolean;
  onOpen: () => void;
  onCollect: () => void;
  onDropped: () => void;
}) {
  const { goal } = card;
  const reduce = useReduceMotion();
  const large = useLargeText();
  const [swing] = useState(() => new Animated.Value(reduce ? 1 : 0));
  const [drop] = useState(() => new Animated.Value(0));
  const tilt = TILT[index % TILT.length];
  useEffect(() => {
    if (reduce) {
      swing.setValue(1);
      return;
    }
    const motion = Animated.timing(swing, { toValue: 1, duration: 300, easing: Easing.out(Easing.back(3)), useNativeDriver: nativeDriver });
    motion.start();
    return () => motion.stop();
  }, [swing, reduce]);
  const dropped = useRef(onDropped);
  useEffect(() => {
    dropped.current = onDropped;
  }, [onDropped]);
  useEffect(() => {
    if (stage !== "paid") return;
    const motion = Animated.timing(drop, { toValue: 1, duration: reduce ? 150 : 400, easing: reduce ? Easing.linear : Easing.in(Easing.quad), useNativeDriver: nativeDriver });
    motion.start(() => dropped.current());
    return () => motion.stop();
  }, [stage, drop, reduce]);

  const title = goalHeading(goal, true).title;
  const by = collectBy(card, now);
  const trouble = problem ? PROBLEM[problem] : null;
  const action = trouble ? trouble.action : "Collect";
  const button = action ? (
    <Tap testID={`collect-${goal.id}`} press="control" dim={false} accessibilityRole="button" accessibilityLabel={`${action === "Collect" ? "Collect" : "Try again to collect"} ${title}`}
      accessibilityState={{ disabled: stage !== null || blocked, busy: stage === "asking" }} disabled={stage !== null || blocked}
      onPress={() => {
        haptics.primaryAction();
        onCollect();
      }}
      style={[styles.collect, large && styles.collectLarge, stage === "asking" && styles.collectBusy]}>
      {stage === "asking" ? <ActivityIndicator color={places.ink} /> : <AppText variant="primaryButton" tone="textOnGold" chrome>{action}</AppText>}
    </Tap>
  ) : null;
  return (
    <View style={styles.ready}>
      {index === 0 ? <LoosePin style={styles.loosePin} /> : null}
      <Animated.View testID={`goal-${goal.id}`} style={{
        opacity: drop.interpolate({ inputRange: [0, reduce ? 0 : 0.6, 1], outputRange: [1, 1, 0] }),
        transform: reduce ? [{ rotate: `${tilt}deg` }] : [
          { translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [0, 260] }) },
          { rotate: Animated.add(swing.interpolate({ inputRange: [0, 1], outputRange: [0, tilt] }), drop.interpolate({ inputRange: [0, 1], outputRange: [0, 12] }))
            .interpolate({ inputRange: [-360, 360], outputRange: ["-360deg", "360deg"] }) },
        ],
      }}>
        <Paper kind="ready" pinned={false}>
          <View style={large ? undefined : styles.readyRow}>
            <Tap accessibilityRole="button" style={[styles.readyText, !large && styles.grow]}
              accessibilityLabel={`${title}, ${trouble ? `${trouble.title}. ${trouble.line}` : "finished"}, reward ${goal.xp} XP and ${goal.coins} coins, ${by}`}
              onPress={() => {
                haptics.selection();
                onOpen();
              }}>
              <AppText variant="noteKicker" tone={trouble ? "textInkFailed" : "textInkDone"} accessibilityRole={trouble ? "alert" : undefined} accessibilityLiveRegion="polite">
                {trouble ? trouble.title : "Finished"}
              </AppText>
              <AppText variant="stripTitle" tone="textInk" style={styles.wideTitle}>{title}</AppText>
              {trouble ? (
                <AppText variant="stripLine" tone="textInkSoft" style={styles.readyReward}>{trouble.line}</AppText>
              ) : (
                <>
                  <AppText variant="stripReward" tone="textInkSoft" style={styles.readyReward}>{rewardText(goal)}</AppText>
                  <AppText variant="noteLine" tone="textInkSoft" style={styles.readyBy}>{stage === "asking" ? "Collecting" : by}</AppText>
                </>
              )}
            </Tap>
            {button}
          </View>
        </Paper>
      </Animated.View>
    </View>
  );
}

/** What stays of a collected goal until its window ends (05). */
export function CollectedStub({ card, onOpen }: { card: GoalCard; onOpen: () => void }) {
  const title = goalHeading(card.goal, true).title;
  return (
    <Tap testID={`goal-${card.goal.id}`} accessibilityRole="button" accessibilityLabel={`${title}, collected`} style={styles.stub}
      onPress={() => {
        haptics.selection();
        onOpen();
      }}>
      <Paper kind="plain" torn>
        <View style={styles.stubLine}>
          <Icon name="check" size={18} color={color.textInkDone} />
          <AppText variant="stubTitle" tone="textInk" style={styles.grow}>{title}</AppText>
          <AppText variant="stripReward" tone="textInkDone">Collected</AppText>
        </View>
      </Paper>
    </Tap>
  );
}

/** The board before the goals arrive: the same notes, blank. */
export function BlankNotes() {
  return (
    <View testID="goals-loading" accessible accessibilityRole="progressbar" accessibilityLabel="Loading your goals">
      {([["distance", "places"], ["loop", "days"]] as const).map((row) => (
        <NoteRow key={row[0]}>
          {row.map((kind) => <View key={kind} style={[styles.tap, styles.grow, styles.half]}><Paper kind={kind} style={styles.blank} /></View>)}
        </NoteRow>
      ))}
    </View>
  );
}

export const NoteRow = ({ children }: { children: ReactNode }) => <View style={styles.row}>{children}</View>;

/** Offline with the last goals received (07), or nothing to show at all (08). */
export function BoardMessage({ kind, onRetry }: { kind: "stale" | "empty"; onRetry: () => void }) {
  if (kind === "stale")
    return (
      <View style={styles.message} testID="goals-offline">
        <Paper kind="plain">
          <View style={styles.stale}>
            <View style={styles.staleHead}>
              <Icon name="cloudOff" size={22} color={places.ink} />
              <AppText variant="stripTitle" tone="textInk">Offline</AppText>
            </View>
            <AppText variant="stripLine" tone="textInkSoft" style={styles.staleLine}>This is the last progress received.</AppText>
            <Button variant="secondary" label="Try again" icon="retry" onPress={onRetry} style={styles.staleButton} />
          </View>
        </Paper>
      </View>
    );
  return (
    <View testID="economy-state">
      <View style={[styles.message, styles.emptyMessage]}>
        <Paper kind="plain">
          <View style={styles.empty}>
            <AppText variant="messageTitle" tone="textInk" accessibilityRole="header">Can’t reach Wayborn</AppText>
            <AppText variant="sheetRow" tone="textInkSoft" style={styles.emptyLine}>Connect to the internet to load your goals. Your adventures stay saved.</AppText>
          </View>
        </Paper>
      </View>
      <Button label="Try again" icon="retry" onPress={onRetry} style={styles.emptyButton} />
    </View>
  );
}

/** Points between the frame's note boxes: a box has the pin above its paper and the shadow below it. */
const AFTER_NOTES = 4 + SHADOW;
const AFTER_STRIP = 6 + SHADOW;
const styles = StyleSheet.create({
  grow: { flex: 1 },
  row: { flexDirection: "row", gap: 11, marginRight: 1 },
  tap: { marginTop: PIN_SPACE, marginBottom: AFTER_STRIP, marginRight: SHADOW - 1 },
  half: { marginRight: 0, marginBottom: AFTER_NOTES },
  // 01: a 165 × 123 paper, text 14 in; the line 24 under the task, the bar at 63, the value at 77, the reward at 97.
  note: { flex: 1, minHeight: 123, paddingLeft: 14, paddingRight: 11, paddingTop: 10, paddingBottom: 9 },
  // The longest task, "Explore 20 places", stays on one line on a 390 pt phone.
  noteTitle: { letterSpacing: -0.35, marginRight: -8 },
  noteLine: { marginTop: 3, marginRight: 30 },
  noteArt: { position: "absolute", right: 10, bottom: 64 },
  noteFoot: { marginTop: "auto", paddingTop: 12 },
  figures: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 10, marginTop: 6 },
  noteReward: { marginTop: 2 },
  blank: { height: 123 },
  // 01: a 336 × 111 strip, the prize 63 pt at its right.
  wide: { minHeight: 111, paddingLeft: 18, paddingRight: 86, paddingTop: 10, paddingBottom: 18 },
  wideTitle: { marginTop: 2 },
  wideLine: { marginTop: 3 },
  wideTrack: { marginTop: 10 },
  wideArt: { position: "absolute", right: 15, top: 23 },
  large: { paddingHorizontal: 18, paddingTop: 11, paddingBottom: 14 },
  largeHead: { flexDirection: "row", gap: 12 },
  largeLine: { marginTop: 3 },
  largeTrack: { marginTop: 9 },
  largeFoot: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 24, rowGap: 2, marginTop: 8 },
  // 03: the pin 16 above the box, Collect 96 × 50 at 12 from the right.
  ready: { marginTop: PIN_SPACE, marginBottom: AFTER_STRIP, marginRight: SHADOW },
  loosePin: { position: "absolute", left: "50%", marginLeft: -9, top: -25 },
  readyRow: { flexDirection: "row", alignItems: "center", paddingRight: 12 },
  readyText: { minHeight: 111, paddingLeft: 18, paddingRight: 12, paddingTop: 11, paddingBottom: 13 },
  readyReward: { marginTop: 4 },
  readyBy: { marginTop: 5 },
  collect: { minWidth: 96, minHeight: 50, paddingHorizontal: 12, borderRadius: 12, borderWidth: 2, borderColor: places.ink, backgroundColor: color.actionPrimary, alignItems: "center", justifyContent: "center" },
  collectLarge: { alignSelf: "stretch", marginHorizontal: 18, marginBottom: 20 },
  collectBusy: { backgroundColor: "#e2ca88" },
  stub: { marginTop: PIN_SPACE, marginBottom: SHADOW, marginRight: SHADOW },
  stubLine: { flexDirection: "row", alignItems: "center", gap: 9, minHeight: 39, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 5 },
  message: { marginTop: PIN_SPACE, marginBottom: AFTER_STRIP, marginRight: SHADOW },
  stale: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 7 },
  staleHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  staleLine: { marginTop: 6 },
  staleButton: { alignSelf: "flex-start", minHeight: 44, borderRadius: 12, paddingHorizontal: 16, marginTop: 8, backgroundColor: places.woodButton },
  emptyMessage: { marginTop: 69 },
  empty: { minHeight: 123, paddingHorizontal: 18, paddingTop: 15, paddingBottom: 18 },
  emptyLine: { marginTop: 8 },
  emptyButton: { marginTop: 2, marginRight: SHADOW, borderWidth: 2, borderColor: places.ink },
});
