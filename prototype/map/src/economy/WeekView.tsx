// This week on the notice board (design/places/goals/week): a carved frame with a land in it. A tent stands for every fifth
// of the goal and the fog lifts up to the next sign. When a camp is new since the board was last opened, the marker walks
// there once. Only confirmed progress is shown.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Animated, Easing, Image, Platform, StyleSheet, View, type ImageSourcePropType, type LayoutChangeEvent } from "react-native";
import { useIsFocused } from "expo-router";
import { useAccountId } from "../AccountContext";
import { readKey, writeKey } from "../audio/store";
import { Character } from "../avatar/Character";
import { pixelated } from "../places/Paper";
import { useLargeText } from "../places/PlaceScreen";
import { AppText, Tap, haptics, places, useReduceMotion } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { CollectButton, CollectedMark, Falling, PROBLEM, Reward } from "./GoalNotes";
import { spokenLeft, spokenProgress, weekFigure } from "./goalText";
import { goalHeading, type CollectProblem, type GoalCard } from "./model";
import { CAMPS, TENTS, VIEW, campSign, campsDone, seenCamps, trail, walk, walksFrom, weekLand, type Land, type View as Shape } from "./weekLands";

const nativeDriver = Platform.OS !== "web";

const LANDS: Record<`${Land}-${Shape}`, readonly ImageSourcePropType[]> = {
  "meadow-tall": [require("../../assets/places/goals/week/meadow-0.png"), require("../../assets/places/goals/week/meadow-1.png"), require("../../assets/places/goals/week/meadow-2.png"), require("../../assets/places/goals/week/meadow-3.png"), require("../../assets/places/goals/week/meadow-4.png"), require("../../assets/places/goals/week/meadow-5.png")],
  "autumn-tall": [require("../../assets/places/goals/week/autumn-0.png"), require("../../assets/places/goals/week/autumn-1.png"), require("../../assets/places/goals/week/autumn-2.png"), require("../../assets/places/goals/week/autumn-3.png"), require("../../assets/places/goals/week/autumn-4.png"), require("../../assets/places/goals/week/autumn-5.png")],
  "sea-tall": [require("../../assets/places/goals/week/sea-0.png"), require("../../assets/places/goals/week/sea-1.png"), require("../../assets/places/goals/week/sea-2.png"), require("../../assets/places/goals/week/sea-3.png"), require("../../assets/places/goals/week/sea-4.png"), require("../../assets/places/goals/week/sea-5.png")],
  "snow-tall": [require("../../assets/places/goals/week/snow-0.png"), require("../../assets/places/goals/week/snow-1.png"), require("../../assets/places/goals/week/snow-2.png"), require("../../assets/places/goals/week/snow-3.png"), require("../../assets/places/goals/week/snow-4.png"), require("../../assets/places/goals/week/snow-5.png")],
  "meadow-wide": [require("../../assets/places/goals/week/meadow-wide-0.png"), require("../../assets/places/goals/week/meadow-wide-1.png"), require("../../assets/places/goals/week/meadow-wide-2.png"), require("../../assets/places/goals/week/meadow-wide-3.png"), require("../../assets/places/goals/week/meadow-wide-4.png"), require("../../assets/places/goals/week/meadow-wide-5.png")],
  "autumn-wide": [require("../../assets/places/goals/week/autumn-wide-0.png"), require("../../assets/places/goals/week/autumn-wide-1.png"), require("../../assets/places/goals/week/autumn-wide-2.png"), require("../../assets/places/goals/week/autumn-wide-3.png"), require("../../assets/places/goals/week/autumn-wide-4.png"), require("../../assets/places/goals/week/autumn-wide-5.png")],
  "sea-wide": [require("../../assets/places/goals/week/sea-wide-0.png"), require("../../assets/places/goals/week/sea-wide-1.png"), require("../../assets/places/goals/week/sea-wide-2.png"), require("../../assets/places/goals/week/sea-wide-3.png"), require("../../assets/places/goals/week/sea-wide-4.png"), require("../../assets/places/goals/week/sea-wide-5.png")],
  "snow-wide": [require("../../assets/places/goals/week/snow-wide-0.png"), require("../../assets/places/goals/week/snow-wide-1.png"), require("../../assets/places/goals/week/snow-wide-2.png"), require("../../assets/places/goals/week/snow-wide-3.png"), require("../../assets/places/goals/week/snow-wide-4.png"), require("../../assets/places/goals/week/snow-wide-5.png")],
};
/** By height: a new camp, and an older one with its fire burning. */
const TENT: Record<number, readonly [ImageSourcePropType, ImageSourcePropType]> = {
  8: [require("../../assets/places/goals/week/tent-8.png"), require("../../assets/places/goals/week/tent-8-smoke.png")],
  9: [require("../../assets/places/goals/week/tent-9.png"), require("../../assets/places/goals/week/tent-9-smoke.png")],
  10: [require("../../assets/places/goals/week/tent-10.png"), require("../../assets/places/goals/week/tent-10-smoke.png")],
  11: [require("../../assets/places/goals/week/tent-11.png"), require("../../assets/places/goals/week/tent-11-smoke.png")],
};
const art = {
  sign: require("../../assets/places/goals/week/sign.png"),
  marker: require("../../assets/places/goals/week/marker.png"),
  corner: require("../../assets/places/goals/week/corner.png"),
  tornCaption: require("../../assets/places/goals/week/torn-caption.png"),
  fallenCaption: require("../../assets/places/goals/week/fallen-caption.png"),
};

/** The marker waits on the old camp before it leaves, walks, and then the tent goes up. */
const WAIT_MS = 700;
const WALK_MS = 1000;
/** How long after the marker arrives a tent is still growing, in camps. */
const RISE = 0.4;

type Walk = { of: string; from: number; to: number };

/** Where the marker walks from, once this phone has said what it already showed. */
function useCampWalk(card: GoalCard): Walk | null {
  const key = `wayborn.week-camp.v1.${useAccountId()}`;
  const [found, setFound] = useState<Walk | null>(null);
  const of = seenCamps(card);
  // A board under another screen waits, so the walk is seen.
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    let live = true;
    void readKey(key).then((seen) => {
      if (!live) return;
      setFound({ of, from: walksFrom(card, seen), to: campsDone(card.goal) });
      if (seen !== of) void writeKey(key, of);
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `of` changes with everything the walk depends on
  }, [key, of, focused]);
  return found;
}

/** The land, its camps and the player's marker, `cell` points to a drawn pixel. */
function Scene({ card, shape, cell, from, to }: { card: GoalCard; shape: Shape; cell: number; from: number; to: number }) {
  const { goal } = card;
  const { look } = useEconomy();
  const reduce = useReduceMotion();
  const land = weekLand(goal);
  const points = trail(land, shape);
  const size = { width: VIEW[shape].width * cell, height: VIEW[shape].height * cell };
  const [at] = useState(() => new Animated.Value(from));
  // With Reduce Motion the new picture fades in over the old one and nothing walks.
  const [fade] = useState(() => new Animated.Value(from === to ? 1 : 0));
  const walks = from < to && !reduce;
  useEffect(() => {
    if (from === to) return;
    const motion = reduce
      ? Animated.timing(fade, { toValue: 1, duration: 300, useNativeDriver: nativeDriver })
      : Animated.timing(at, { toValue: to + RISE, delay: WAIT_MS, duration: Math.min(3, to - from + RISE) * WALK_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: nativeDriver });
    motion.start();
    return () => motion.stop();
  }, [at, fade, from, to, reduce]);

  const first = walks ? from : to;
  const box = (x: number, y: number, width: number, height: number) => ({ position: "absolute" as const, left: x * cell, top: y * cell, width: width * cell, height: height * cell });
  const picture = (camps: number, opacity?: Animated.AnimatedInterpolation<number> | Animated.Value) => (
    <Animated.Image key={camps} source={LANDS[`${land}-${shape}`][camps]} resizeMode="stretch" style={[styles.at, size, pixelated, opacity ? { opacity } : null]} accessibilityIgnoresInvertColors />
  );
  /** 0 until the marker comes near this camp, 1 when it is there. */
  const near = (camp: number, start: number, end: number) => at.interpolate({ inputRange: [camp - 1 + start, camp - 1 + end], outputRange: [0, 1], extrapolate: "clamp" });
  const settled = (
    <>
      {picture(first)}
      {walks ? Array.from({ length: to - from }, (_, i) => picture(from + i + 1, near(from + i + 1, 0.2, 0.9))) : null}
      {TENTS.map((height, i) => {
        const camp = i + 1;
        const [x, y] = points[camp];
        const grows = walks && camp > from && camp <= to;
        const label = campSign(goal, camp);
        return (
          <View key={camp}>
            {camp <= to ? (
              <Animated.Image source={TENT[height][camp < to || to === CAMPS ? 1 : 0]} resizeMode="stretch" accessibilityIgnoresInvertColors
                style={[box(x - 15, y - 29, 31, 32), pixelated, styles.tent, grows && {
                  opacity: at.interpolate({ inputRange: [camp - 0.02, camp + 0.02], outputRange: [0, 1], extrapolate: "clamp" }),
                  transform: [{ scale: at.interpolate({ inputRange: [camp, camp + RISE * 0.6, camp + RISE], outputRange: [0.3, 1.15, 1], extrapolate: "clamp" }) }],
                }]} />
            ) : null}
            {camp > to || grows ? (
              <Animated.View style={[box(x - 7, y - 16, 15, 17), grows && { opacity: near(camp, 0.45, 0.6).interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]}>
                <Image source={art.sign} resizeMode="stretch" style={[styles.whole, pixelated]} accessibilityIgnoresInvertColors />
                <AppText variant={label.length < 3 ? "campNumber" : "campNumberLong"} tone="textInk" align="center" allowFontScaling={false} style={styles.number}>{label}</AppText>
              </Animated.View>
            ) : null}
          </View>
        );
      })}
      {(to > 0 && to < CAMPS) || walks ? <Marker look={look} cell={cell} points={points} from={first} to={to} at={at} /> : null}
    </>
  );
  return (
    <View style={size}>
      {from < to && reduce ? picture(from) : null}
      {from < to && reduce ? <Animated.View style={[styles.at, { opacity: fade }]}>{settled}</Animated.View> : settled}
    </View>
  );
}

/** The player's head in a gold pin whose tip touches the last camp. */
function Marker({ look, cell, points, from, to, at }: { look: unknown; cell: number; points: ReturnType<typeof trail>; from: number; to: number; at: Animated.Value }) {
  // On a camp the pin stands on the top of the tent; on the way it is just above the trail.
  const rest = to < 3 ? 11 : 9;
  const path = useMemo(() => {
    const steps = walk(points, from, to);
    const lift = (i: number) => (i === 0 || i === steps.length - 1 ? rest : 2);
    return { at: steps.map((step) => step.at), x: steps.map((step) => (step.x - 11) * cell), y: steps.map((step, i) => (step.y - lift(i) - 26) * cell) };
  }, [points, from, to, cell, rest]);
  const moves = path.at.length > 1;
  return (
    <Animated.View testID="week-marker" style={[styles.at, { width: 23 * cell, height: 27 * cell }, moves ? {
      // With the whole trail walked the view is finished, and nobody stands in front of it.
      opacity: to === CAMPS ? at.interpolate({ inputRange: [to, to + RISE], outputRange: [1, 0], extrapolate: "clamp" }) : 1,
      transform: [
        { translateX: at.interpolate({ inputRange: path.at, outputRange: path.x, extrapolate: "clamp" }) },
        { translateY: at.interpolate({ inputRange: path.at, outputRange: path.y, extrapolate: "clamp" }) },
      ],
    } : { transform: [{ translateX: path.x[0] }, { translateY: path.y[0] }] }]}>
      <Image source={art.marker} resizeMode="stretch" style={[styles.whole, pixelated]} accessibilityIgnoresInvertColors />
      <View style={{ position: "absolute", left: 3 * cell, top: 4 * cell, width: 17 * cell, height: 15 * cell, overflow: "hidden" }}>
        <Character look={look} cell={cell} left={-2 * cell} top={0} still />
      </View>
    </Animated.View>
  );
}

/** Rings of the carved frame from the outside in: the light comes from the upper left. */
const RINGS = [
  [places.frame.edge, places.frame.edge], [places.frame.light, places.frame.shade], [places.frame.middle, places.frame.shade],
  [places.frame.dark, places.frame.dark], [places.frame.inner, places.frame.light], [places.frame.edge, places.frame.edge],
] as const;
const RING = 2;
const EDGE = RINGS.length * RING;

function Frame({ children }: { children: ReactNode }) {
  const carved = RINGS.reduceRight<ReactNode>((inside, [light, shade]) => (
    <View style={[styles.ring, { borderTopColor: light, borderLeftColor: light, borderRightColor: shade, borderBottomColor: shade }]}>{inside}</View>
  ), <View style={styles.inside}>{children}</View>);
  return (
    <View style={styles.frame}>
      <View style={styles.shadow} />
      {carved}
      {(["topLeft", "topRight", "bottomLeft", "bottomRight"] as const).map((corner) => (
        <Image key={corner} source={art.corner} style={[styles.corner, styles[corner], pixelated]} accessibilityIgnoresInvertColors />
      ))}
    </View>
  );
}

/** The frame before the goals arrive. */
export const BlankWeek = () => <Frame><View style={styles.blank} /></Frame>;

/** Drawn pixels of the picture that a caption with a button, or a torn one, takes away: a few of the sky, the rest of the grass. */
const CUT = { top: 8, ready: 20, collected: 10 } as const;

/** The caption under the view: paper with a light upper edge and a dark lower one. The button continues the same paper. */
const Plate = ({ kind, upper = true, lower = true }: { kind: keyof typeof places.caption; upper?: boolean; lower?: boolean }) => (
  <View style={[StyleSheet.absoluteFill, { backgroundColor: places.caption[kind].fill }]} pointerEvents="none">
    {upper ? <View style={[styles.plateLine, { top: 0, backgroundColor: places.caption[kind].light }]} /> : null}
    {lower ? <View style={[styles.plateLine, { bottom: 0, backgroundColor: places.caption[kind].shade }]} /> : null}
  </View>
);

export function WeekView({ card, now, stage, problem, blocked, onOpen, onCollect, onTorn }: {
  card: GoalCard;
  now: number;
  /** null: this goal is not being collected. */
  stage: "asking" | "paid" | null;
  problem?: CollectProblem;
  blocked: boolean;
  onOpen: () => void;
  onCollect: () => void;
  onTorn: () => void;
}) {
  const { goal, window } = card;
  const large = useLargeText();
  const [width, setWidth] = useState(0);
  const found = useCampWalk(card);
  const shape: Shape = large ? "wide" : "tall";
  const cell = Math.max(0, width - 2 * EDGE) / VIEW[shape].width;
  const { title } = goalHeading(goal, true);
  const tearing = stage === "paid";
  const collected = !tearing && goal.status === "claimed" && stage === null;
  const ready = !tearing && !collected && (goal.status === "complete" || stage !== null);
  const trouble = problem ? PROBLEM[problem] : null;
  const button = ready && (!trouble || !!trouble.action);
  const reward = `reward ${goal.xp} XP and ${goal.coins} coins`;
  const label = collected || tearing ? `${title}, collected, ${reward}`
    : ready ? `${title}, ${trouble ? `${trouble.title}. ${trouble.line}` : "finished"}, ${reward}, ${spokenLeft(window.claimUntil, now)}`
      : `${title}, ${spokenProgress(goal)}, ${spokenLeft(window.end, now)}, ${reward}`;
  // The caption grows upwards over the picture, so the frame keeps its size. The wide view has room below.
  const cut = large ? 0 : ready || tearing ? CUT.ready : collected ? CUT.collected : 0;
  const line = large ? "stripTitle" : "weekTitle";
  return (
    <View testID={`goal-${goal.id}`} style={styles.week}>
      <Frame>
        <Tap press="row" accessibilityRole="button" accessibilityLabel={label} style={styles.open}
          onPress={() => {
            haptics.selection();
            onOpen();
          }}>
          <View onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width + 2 * EDGE)}
            style={[styles.view, { height: Math.max(0, VIEW[shape].height - cut) * cell }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {cell > 0 && found ? (
              <View style={{ marginTop: cut ? -CUT.top * cell : 0 }}>
                <Scene key={`${found.of}:${shape}`} card={card} shape={shape} cell={cell} from={found.from} to={found.to} />
              </View>
            ) : null}
            <View style={styles.veil} />
          </View>
          <View style={[styles.plateEdge, { backgroundColor: places.frame.edge }]} />
          {collected || tearing ? (
            <TornCaption title={title} line={line} tall={tearing} />
          ) : (
            <View style={[styles.plate, ready ? styles.readyPlate : large ? styles.widePlate : styles.runningPlate]}>
              <Plate kind={ready ? "ready" : "running"} lower={!button} />
              <AppText variant={line} tone="textInk" align={large && !ready ? "left" : "center"} style={large ? null : styles.title}>{title}</AppText>
              {ready ? (
                trouble ? (
                  <View accessibilityRole="alert" accessibilityLiveRegion="polite">
                    <AppText variant="noteState" tone="textInkFailed" align="center" style={styles.trouble}>{trouble.title}</AppText>
                    {trouble.shown ? <AppText variant="noteLine" tone="textInkSoft" align="center">{trouble.line}</AppText> : null}
                  </View>
                ) : <Reward goal={goal} style={styles.centred} />
              ) : (
                <View style={styles.foot}>
                  <AppText variant={large ? "noteFigure" : "weekFigure"} tone="textInk" chrome={!large}>{weekFigure(goal)}</AppText>
                  <Reward goal={goal} small />
                </View>
              )}
            </View>
          )}
        </Tap>
        {button ? (
          <View style={styles.button}>
            <Plate kind="ready" upper={false} />
            <CollectButton card={card} title={title} again={!!trouble} asking={stage === "asking"} blocked={blocked} onCollect={onCollect} style={styles.collect} />
          </View>
        ) : null}
        {tearing ? <FallingCaption title={title} card={card} onDone={onTorn} /> : null}
      </Frame>
    </View>
  );
}

/** The caption of a collected week: its lower half is gone and the dark back of the frame shows. */
function TornCaption({ title, line, tall }: { title: string; line: "stripTitle" | "weekTitle"; tall: boolean }) {
  return (
    <View style={[styles.torn, tall && styles.tornTall]}>
      <View style={styles.tornPaper}>
        <Plate kind="torn" lower={false} />
        <AppText variant={line} tone="textInk" align="center" style={line === "weekTitle" ? styles.title : null}>{title}</AppText>
        <CollectedMark style={styles.centred} />
      </View>
      <Image source={art.tornCaption} resizeMode="stretch" style={[styles.tear, pixelated]} accessibilityIgnoresInvertColors />
    </View>
  );
}

function FallingCaption({ title, card, onDone }: { title: string; card: GoalCard; onDone: () => void }) {
  return (
    <Falling onDone={onDone} style={styles.fallen}>
      <Image source={art.fallenCaption} resizeMode="stretch" style={[styles.tear, pixelated]} accessibilityIgnoresInvertColors />
      <View style={styles.fallenRest} />
      <CollectButton card={card} title={title} again={false} asking blocked onCollect={() => {}} style={styles.fallenButton} />
    </Falling>
  );
}

const TEAR = 28;
const CORNER = 14;
const styles = StyleSheet.create({
  week: { flexGrow: 1 },
  frame: { flexGrow: 1 },
  shadow: { position: "absolute", left: 6, top: 6, right: -6, bottom: -6, backgroundColor: places.paperShadow },
  ring: { flexGrow: 1, borderWidth: RING },
  inside: { flexGrow: 1, backgroundColor: places.frame.edge },
  corner: { position: "absolute", width: CORNER, height: CORNER },
  topLeft: { left: 0, top: 0 },
  topRight: { right: 0, top: 0 },
  bottomLeft: { left: 0, bottom: 0 },
  bottomRight: { right: 0, bottom: 0 },
  open: { flexGrow: 1 },
  blank: { flexGrow: 1, minHeight: 386, backgroundColor: places.frame.sky },
  view: { overflow: "hidden", backgroundColor: places.frame.sky },
  veil: { position: "absolute", left: 0, right: 0, top: 0, height: RING, backgroundColor: places.frame.veil },
  at: { position: "absolute", left: 0, top: 0 },
  whole: { width: "100%", height: "100%" },
  tent: { transformOrigin: "50% 88%" },
  number: { position: "absolute", left: -12, right: -12, top: 0 },
  // 5: the caption is 60 under a running week and 100 with its button.
  plateEdge: { height: RING },
  plate: { flexGrow: 1 },
  plateLine: { position: "absolute", left: 0, right: 0, height: RING },
  runningPlate: { minHeight: 58, justifyContent: "center", paddingHorizontal: 6, paddingTop: 4, paddingBottom: 3 },
  widePlate: { minHeight: 66, justifyContent: "center", paddingHorizontal: 12, paddingTop: 4, paddingBottom: 4 },
  readyPlate: { minHeight: 50, paddingHorizontal: 6, paddingTop: 4 },
  // The longest task, "Explore 100 places", stays on one line on a 390 pt phone.
  title: { letterSpacing: -0.3, marginHorizontal: -5 },
  foot: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 6, paddingLeft: 1 },
  trouble: { marginTop: 3 },
  centred: { justifyContent: "center", marginTop: 2 },
  button: { paddingHorizontal: 6, paddingTop: 1, paddingBottom: 5 },
  collect: { minHeight: 43 },
  // 6: the paper ends 46 under the picture, then the tear, then the back of the frame.
  torn: { flexGrow: 1, minHeight: 78, backgroundColor: places.rail.fill },
  tornTall: { minHeight: 98 },
  tornPaper: { paddingTop: 5, paddingHorizontal: 6, minHeight: 44 },
  tear: { width: "100%", height: TEAR },
  fallen: { position: "absolute", left: 0, right: 0, bottom: 0, height: 98 - 44 },
  fallenRest: { flexGrow: 1, backgroundColor: places.caption.ready.fill },
  fallenButton: { position: "absolute", left: 6, right: 6, bottom: 5, minHeight: 43 },
});
