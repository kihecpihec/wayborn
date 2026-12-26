// The notes on the village notice board (design/places/goals/week, "The board"). A goal keeps its place whatever happens to
// it: it turns gold when it is finished, and is torn in two when the server has paid it. Every note grows with its text.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Image, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { FallenPaper, PIN_SPACE, Paper, PaperTrack, SHADOW, TEAR, TornPaper, pixelated } from "../places/Paper";
import { useLargeText, useSceneScale } from "../places/PlaceScreen";
import { AppText, Button, Coin, Icon, Tap, color, haptics, places, useReduceMotion } from "../ui";
import { typography } from "../ui/typography";
import type { Objective } from "../progression/model";
import { PATH_NAMES, PATH_RULES } from "../progression/rules";
import { goalIcon, tornIcon } from "./goalIcons";
import { leftFrom, spokenLeft } from "./goalText";
import { countsPlaces, goalHeading, goalPaper, grouped, progressLabel, timeLeft, type CollectProblem, type GoalCard } from "./model";
import { usePendingPlaces } from "./serverTime";
import type { Goal } from "./types";

const nativeDriver = Platform.OS !== "web";

/** On a phone narrower than the frames the display words of a column shrink with it, so they stay on one line. */
export function useColumnText() {
  const scale = Math.min(1, useSceneScale());
  const large = useLargeText();
  return (variant: "noteFigure" | "railTitle" | "railTime") =>
    large || scale === 1 ? null : { fontSize: typography[variant].fontSize * scale, lineHeight: typography[variant].lineHeight };
}

/** What a failed collect says. The first is short on the note and whole for screen readers; the others say why, because trying again may not help. */
export const PROBLEM: Record<CollectProblem, { title: string; line: string; shown: boolean; action: string | null }> = {
  unreachable: { title: "Couldn’t collect", line: "Couldn’t reach Wayborn. Try again. A reward is never paid twice.", shown: false, action: "Try again" },
  closed: { title: "Couldn’t collect", line: "The time to collect this reward has passed.", shown: true, action: null },
  unconfirmed: { title: "Couldn’t collect", line: "Wayborn hasn’t confirmed enough progress for this goal yet.", shown: true, action: "Try again" },
};

/** "40 XP (coin) 10". Screen readers hear "coins" from the note's own label. */
export function Reward({ goal, small = false, style }: { goal: Pick<Goal, "xp" | "coins">; small?: boolean; style?: StyleProp<ViewStyle> }) {
  const variant = small ? "noteLine" : "stripLine";
  return (
    <View style={[styles.reward, style]}>
      <AppText variant={variant} tone="textInkSoft">{`${grouped(goal.xp)} XP`}</AppText>
      <View style={small ? styles.coinSmall : styles.coin}><Coin size={16} /></View>
      <AppText variant={variant} tone="textInkSoft">{grouped(goal.coins)}</AppText>
    </View>
  );
}

export const CollectedMark = ({ style }: { style?: StyleProp<ViewStyle> }) => (
  <View style={[styles.collected, style]}>
    <Icon name="confirmed" size={17} color={color.textInkDone} />
    <AppText variant="noteState" tone="textInkDone">Collected</AppText>
  </View>
);

export function CollectButton({ card, title, again, asking, blocked, onCollect, style }: {
  card: GoalCard;
  title: string;
  again: boolean;
  /** The server has not answered yet. Nothing tears before it does. */
  asking: boolean;
  /** Another goal is being collected. */
  blocked: boolean;
  onCollect: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const off = asking || blocked;
  return (
    <Tap testID={`collect-${card.goal.id}`} press="control" dim={false} accessibilityRole="button" accessibilityLabel={`${again ? "Try again to collect" : "Collect"} ${title}`}
      accessibilityState={{ disabled: off, busy: asking }} disabled={off} style={[styles.collect, asking && styles.asking, style]}
      onPress={() => {
        haptics.primaryAction();
        onCollect();
      }}>
      <AppText variant="primaryButton" tone="textOnGold" chrome>{asking ? "Collecting" : again ? "Try again" : "Collect"}</AppText>
    </Tap>
  );
}

const RIP_MS = 280;
const FALL_MS = 500;
/** Paper that comes off the board: `rips` loosens it from left to right first. With Reduce Motion it only fades. */
export function Falling({ active = true, rips = true, onDone, style, children }: { active?: boolean; rips?: boolean; onDone: () => void; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const reduce = useReduceMotion();
  const [rip] = useState(() => new Animated.Value(0));
  const [fall] = useState(() => new Animated.Value(0));
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);
  useEffect(() => {
    if (!active) return;
    const drop = Animated.timing(fall, { toValue: 1, duration: reduce ? 150 : FALL_MS, easing: reduce ? Easing.linear : Easing.in(Easing.quad), useNativeDriver: nativeDriver });
    const motion = reduce || !rips ? drop : Animated.sequence([Animated.timing(rip, { toValue: 1, duration: RIP_MS, easing: Easing.linear, useNativeDriver: nativeDriver }), drop]);
    motion.start(({ finished }) => finished && done.current());
    return () => motion.stop();
  }, [active, rips, reduce, rip, fall]);
  return (
    <Animated.View pointerEvents={active ? "none" : "auto"} accessibilityElementsHidden={active} importantForAccessibility={active ? "no-hide-descendants" : "auto"}
      style={[style, styles.hinge, {
        opacity: fall.interpolate({ inputRange: [0, reduce ? 0 : 0.7, 1], outputRange: [1, 1, 0] }),
        transform: reduce ? [] : [
          { translateY: Animated.add(rip.interpolate({ inputRange: [0, 1], outputRange: [0, 5] }), fall.interpolate({ inputRange: [0, 1], outputRange: [0, 330] })) },
          { rotate: Animated.add(rip, Animated.multiply(fall, 2.5)).interpolate({ inputRange: [0, 3.5], outputRange: ["0deg", "-31deg"] }) },
        ],
      }]}>
      {children}
    </Animated.View>
  );
}

/** A batten over the notes under it, with the time that is left. */
export function Rail({ title, end, now }: { title: string; end: number; now: number }) {
  const large = useLargeText();
  const fit = useColumnText();
  return (
    <View style={styles.rail} accessible accessibilityRole="header" accessibilityLabel={`${title}, ${spokenLeft(end, now)}`}>
      {GRAIN.map(([left, top, width]) => <View key={left} style={[styles.grain, { left: `${left}%`, top: `${top}%`, width }]} />)}
      <AppText variant="railTitle" tone="textOnWood" chrome style={fit("railTitle")}>{title}</AppText>
      <AppText variant="railTime" chrome style={[styles.railTime, fit("railTime")]}>{`${timeLeft(end, now)}${large ? " left" : ""}`}</AppText>
    </View>
  );
}
const GRAIN = [[5, 72, 15], [14, 20, 9], [31, 80, 12], [43, 24, 15], [55, 66, 9], [68, 30, 12], [80, 76, 15], [90, 40, 9]] as const;

/** One of today's goals, in its place on the board. */
export function DayNote({ card, now, stage, problem, blocked, onOpen, onCollect, onTorn }: {
  card: GoalCard;
  now: number;
  /** null: this goal is not being collected. */
  stage: "asking" | "paid" | null;
  problem?: CollectProblem;
  blocked: boolean;
  onOpen: () => void;
  onCollect: () => void;
  /** The lower half is gone. */
  onTorn: () => void;
}) {
  const { goal, window } = card;
  const large = useLargeText();
  const fit = useColumnText();
  const syncing = usePendingPlaces(window);
  const { title, detail } = goalHeading(goal, true);
  const reward = `reward ${goal.xp} XP and ${goal.coins} coins`;
  const kind = goalPaper(goal);
  const pad = large ? styles.padLarge : styles.pad;
  const icon = large ? 60 : 45;
  // On a narrow phone the picture is smaller, and the smallest leave it out where the words need its place.
  const scale = useSceneScale();
  const narrow = scale < 1 && !large;
  const roomy = scale > 0.88 || large;
  const beside = narrow ? 36 : icon;
  const open = () => {
    haptics.selection();
    onOpen();
  };
  const heading = <AppText variant="noteTitle" tone="textInk" style={styles.title}>{title}</AppText>;

  if (stage === "paid" || (stage === null && goal.status === "claimed")) {
    const halves = tornIcon(goal.icon);
    const line = kind === "days" ? "distance" : kind;
    const half = (source: number) => halves && roomy ? <Image source={halves[source]} style={[styles.tornIcon, narrow && styles.tornIconSmall, pixelated]} accessibilityIgnoresInvertColors /> : null;
    return (
      <View style={[styles.slot, stage === "paid" ? styles.over : styles.bare]}>
        <Tap testID={`goal-${goal.id}`} press="card" accessibilityRole="button" accessibilityLabel={`${title}, collected, ${reward}`} onPress={open}>
          <TornPaper line={line} style={[pad, styles.torn]}>
            {half(0)}
            {heading}
            <CollectedMark style={styles.state} />
            <Reward goal={goal} style={[styles.stateReward, !roomy && styles.hidden]} />
          </TornPaper>
        </Tap>
        {stage === "paid" ? (
          <Falling onDone={onTorn} style={styles.fallen}>
            <FallenPaper line={line} style={styles.grow}>
              {halves && roomy ? <Image source={halves[1]} style={[styles.fallenIcon, narrow && styles.fallenIconSmall, pixelated]} accessibilityIgnoresInvertColors /> : null}
              <CollectButton card={card} title={title} again={false} asking blocked onCollect={() => {}} style={[styles.fallenButton, large && styles.buttonLarge]} />
            </FallenPaper>
          </Falling>
        ) : null}
      </View>
    );
  }

  if (stage === "asking" || goal.status === "complete") {
    const trouble = problem ? PROBLEM[problem] : null;
    const small = trouble && !large;
    return (
      <View testID={`goal-${goal.id}`} style={styles.slot}>
        <Paper kind="ready" style={styles.grow}>
          <Tap accessibilityRole="button" onPress={open} style={[pad, styles.grow]}
            accessibilityLabel={`${title}, ${trouble ? `${trouble.title}. ${trouble.line}` : "finished"}, ${reward}, ${spokenLeft(window.claimUntil, now)}`}>
            {heading}
            <View style={{ minHeight: icon }}>
              {trouble?.shown || !roomy ? null : (
                <Image source={goalIcon(goal.icon)} style={[styles.icon, { width: beside, height: beside }, small && styles.iconSmall, pixelated]} accessibilityIgnoresInvertColors />
              )}
              <AppText variant="noteState" tone={trouble ? "textInkFailed" : "textInkDone"} style={styles.finished} accessibilityRole={trouble ? "alert" : undefined} accessibilityLiveRegion="polite">
                {trouble ? trouble.title : "Finished"}
              </AppText>
              {trouble?.shown ? <AppText variant="noteLine" tone="textInkSoft">{trouble.line}</AppText> : <Reward goal={goal} style={styles.stateReward} />}
            </View>
          </Tap>
          {trouble && !trouble.action ? null : (
            <CollectButton card={card} title={title} again={!!trouble} asking={stage === "asking"} blocked={blocked} onCollect={onCollect} style={[styles.button, large && styles.buttonLarge]} />
          )}
        </Paper>
      </View>
    );
  }

  const pending = countsPlaces(goal) ? Math.min(syncing, goal.target - Math.min(goal.progress, goal.target)) : 0;
  const figure = progressLabel(goal);
  const label = [title, detail, figure, pending ? `${pending} waiting to sync` : null, `${timeLeft(window.end, now)} left`, reward].filter(Boolean).join(", ");
  return (
    <Tap testID={`goal-${goal.id}`} press="card" accessibilityRole="button" accessibilityLabel={label} style={styles.slot} onPress={open}>
      <Paper kind={kind} style={[styles.grow, pad]}>
        {heading}
        <View style={{ minHeight: icon, paddingRight: narrow ? beside : icon + 4 }}>
          <Image source={goalIcon(goal.icon)} style={[styles.icon, { width: beside, height: beside }, pixelated]} accessibilityIgnoresInvertColors />
          <AppText variant="noteFigure" tone="textInk" style={[pending ? styles.figureHigh : styles.figure, fit("noteFigure")]}>{figure}</AppText>
          {pending ? <AppText variant="noteExtra" tone="textInkPlaces" style={styles.extra}>{`+${pending} to sync`}</AppText> : null}
        </View>
        {/* The notes share the height of the week's view, so their bars stay at the bottom. */}
        <View style={[styles.foot, pending > 0 && styles.footClose]}>
          <PaperTrack value={goal.progress} max={goal.target} pending={pending} colour={places.bar[kind]} height={large ? 11 : 9} label={label} />
          <Reward goal={goal} style={styles.runningReward} />
        </View>
      </Paper>
    </Tap>
  );
}

/** The one private pin: one row across the bottom, with what to do and the days so far. */
export function PinnedRow({ item, onOpen }: { item: Objective; onOpen: () => void }) {
  const large = useLargeText();
  const path = item.path ? PATH_NAMES[item.path] : "Compass trials";
  const title = item.path ? PATH_RULES[item.path].action : item.title;
  const days = item.done ? "Completed" : item.path ? `${item.value} of ${item.max} days` : null;
  const label = ["Pinned", path, title, days, item.path ? item.title : item.detail].filter(Boolean).join(", ");
  return (
    <Tap testID="goals-pinned" press="card" accessibilityRole="button" accessibilityLabel={label} style={styles.pinned}
      onPress={() => {
        haptics.selection();
        onOpen();
      }}>
      <Paper kind="pinned" pinned={false} style={large ? styles.pinLarge : styles.pin}>
        <Icon name="pin" size={large ? 26 : 20} color={color.textInkPinned} />
        <View style={styles.grow}>
          <View style={large ? null : styles.pinLine}>
            <AppText variant="noteTitle" tone="textInk" style={large ? null : styles.grow}>{title}</AppText>
            {days ? <AppText variant="noteState" tone="textInkPinned">{days}</AppText> : null}
          </View>
          <View style={styles.pinTrack}><PaperTrack value={item.value} max={item.max} colour={places.bar.pinned} height={large ? 11 : 7} label={label} /></View>
        </View>
      </Paper>
    </Tap>
  );
}

/** A goal of the window before that was finished and never collected: a gold strip on top until its time runs out. */
export function EarlierStrip({ card, now, stage, problem, blocked, onOpen, onCollect, onTorn }: Parameters<typeof DayNote>[0]) {
  const { goal } = card;
  const { title } = goalHeading(goal, true);
  const trouble = problem ? PROBLEM[problem] : null;
  const left = leftFrom(card, now);
  return (
    <Falling active={stage === "paid"} rips={false} onDone={onTorn} style={[styles.strip, stage === "paid" && styles.over]}>
      <View testID={`goal-${goal.id}`}>
        <Paper kind="ready" pinned={false} style={styles.stripRow}>
          <Tap accessibilityRole="button" style={styles.stripText} onPress={() => {
            haptics.selection();
            onOpen();
          }}
            accessibilityLabel={`${title}, ${trouble ? `${trouble.title}. ${trouble.line}` : "finished"}, reward ${goal.xp} XP and ${goal.coins} coins, ${left}`}>
            <Image source={goalIcon(goal.icon)} style={[styles.stripIcon, pixelated]} accessibilityIgnoresInvertColors />
            <View style={styles.grow}>
              <AppText variant="noteTitle" tone="textInk">{title}</AppText>
              <AppText variant={trouble ? "noteState" : "stripLine"} tone={trouble ? "textInkFailed" : "textInkSoft"} accessibilityRole={trouble ? "alert" : undefined} accessibilityLiveRegion="polite">
                {trouble ? (trouble.shown ? trouble.line : trouble.title) : left}
              </AppText>
            </View>
          </Tap>
          {trouble && !trouble.action ? null : (
            <CollectButton card={card} title={title} again={!!trouble} asking={stage !== null} blocked={blocked} onCollect={onCollect} style={styles.stripButton} />
          )}
        </Paper>
      </View>
    </Falling>
  );
}

/** Offline with the last goals received: the same strip in plain paper. */
export function OfflineStrip({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={styles.strip} testID="goals-offline">
      <Paper kind="plain" pinned={false} style={styles.stripRow}>
        <View style={styles.stripText}>
          <View style={styles.cloud}><Icon name="cloudOff" size={26} color={places.ink} /></View>
          <View style={styles.grow}>
            <AppText variant="noteTitle" tone="textInk">Offline</AppText>
            <AppText variant="stripLine" tone="textInkSoft">Last progress received</AppText>
          </View>
        </View>
        <Tap press="control" accessibilityRole="button" accessibilityLabel="Try again" onPress={onRetry} style={[styles.collect, styles.stripButton, styles.retry]}>
          <AppText variant="noteTitle" tone="textOnWood" chrome>Try again</AppText>
        </Tap>
      </Paper>
    </View>
  );
}

/** Nothing was ever received, and nobody answers. */
export function EmptyBoard({ onRetry }: { onRetry: () => void }) {
  return (
    <View testID="economy-state">
      <View style={styles.emptyMessage}>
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

/** From the bottom of one note to the paper of the next: the shadow, and the pin of the next one. */
export const NOTE_GAP = 12;
const NOTE = 129;
const TORN = 93;
const styles = StyleSheet.create({
  grow: { flexGrow: 1, flexShrink: 1 },
  // 5: a 159 × 129 paper, text 12 in; the figure at 37, the bar at 84, the reward at 99. Finished: Collect 135 × 40 at 84.
  slot: { flexGrow: 1, minHeight: NOTE },
  /** The falling half passes in front of the notes under it. */
  over: { zIndex: 2 },
  /** The board where the lower half was: a longer title leaves the notes under it where they are. */
  bare: { paddingBottom: NOTE - TORN },
  pad: { paddingTop: 11, paddingHorizontal: 12 },
  padLarge: { paddingTop: 13, paddingHorizontal: 18 },
  title: { letterSpacing: -0.2, marginRight: -6, marginBottom: 1 },
  icon: { position: "absolute", right: 0, top: 0 },
  iconSmall: { width: 36, height: 36, right: -1, top: 13 },
  figure: { marginTop: 4 },
  figureHigh: { marginTop: 1 },
  extra: { marginTop: -1 },
  foot: { marginTop: "auto", paddingTop: 6, paddingBottom: 10 },
  footClose: { paddingTop: 2 },
  runningReward: { marginTop: 6 },
  reward: { flexDirection: "row", alignItems: "center", minHeight: 20 },
  coin: { marginLeft: 9, marginRight: 4 },
  coinSmall: { marginLeft: 6, marginRight: 3 },
  finished: { marginTop: 1 },
  state: { minHeight: 20 },
  /** Under the tear on the narrowest phones; the label still says it. */
  hidden: { opacity: 0 },
  stateReward: { marginTop: 1 },
  collected: { flexDirection: "row", alignItems: "center", gap: 4 },
  button: { marginHorizontal: 12, marginTop: 6, marginBottom: 5 },
  buttonLarge: { minHeight: 48, marginHorizontal: 18, marginBottom: 12 },
  collect: { minHeight: 40, paddingHorizontal: 8, borderRadius: 12, borderWidth: 2, borderColor: places.ink, backgroundColor: color.actionPrimary, alignItems: "center", justifyContent: "center" },
  asking: { backgroundColor: places.asking },
  // 6: the upper half is 93 high with its teeth; the picture is torn along the same line.
  torn: { minHeight: TORN, paddingBottom: 19 },
  tornIconSmall: { right: 10, bottom: 18, width: 36, height: 36 },
  fallenIconSmall: { right: 10, top: TEAR - 18 - 36, width: 36, height: 36 },
  tornIcon: { position: "absolute", right: 12, bottom: 15, width: 45, height: 45 },
  fallen: { flexGrow: 1, minHeight: NOTE - TORN + TEAR, marginTop: -TEAR },
  fallenIcon: { position: "absolute", right: 12, top: TEAR - 15 - 45, width: 45, height: 45 },
  fallenButton: { position: "absolute", left: 12, right: 12, bottom: 5 },
  hinge: { transformOrigin: "100% 0%" },
  rail: { minHeight: 36, marginBottom: PIN_SPACE, paddingHorizontal: 10, flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 4, backgroundColor: places.rail.fill, borderTopWidth: 3, borderBottomWidth: 3, borderTopColor: places.rail.light, borderBottomColor: places.rail.dark },
  railTime: { color: places.rail.time },
  grain: { position: "absolute", height: 3, backgroundColor: places.rail.grain },
  pinned: { marginTop: NOTE_GAP, marginBottom: SHADOW },
  pin: { minHeight: 54, flexDirection: "row", gap: 6, paddingLeft: 12, paddingRight: 16, paddingTop: 8, paddingBottom: 12 },
  pinLarge: { flexDirection: "row", gap: 8, paddingLeft: 14, paddingRight: 18, paddingTop: 11, paddingBottom: 16 },
  pinLine: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", columnGap: 10 },
  pinTrack: { marginTop: 5 },
  strip: { marginBottom: 18 },
  stripRow: { minHeight: 60, flexDirection: "row", alignItems: "center", paddingRight: 10 },
  stripText: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 10, paddingVertical: 7 },
  stripIcon: { width: 42, height: 42 },
  stripButton: { minWidth: 92, minHeight: 42 },
  cloud: { width: 38, alignItems: "center" },
  retry: { borderWidth: 0, backgroundColor: places.wood },
  emptyMessage: { marginTop: 78, marginBottom: 6 + SHADOW },
  empty: { minHeight: 123, paddingHorizontal: 18, paddingTop: 15, paddingBottom: 18 },
  emptyLine: { marginTop: 8 },
  emptyButton: { marginTop: 2, borderWidth: 2, borderColor: places.ink },
});
