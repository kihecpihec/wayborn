// The stone giant (design/places frontier/giant): he holds the first three, you and the next player of your league, or you
// alone after a round. He sleeps whenever there is nothing to show. Every picture is made of layers, so he can move.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Animated, Easing, Image, Platform, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { Sheet } from "../avatar/Sheet";
import { Emblem } from "../guild/parts";
import { restAt } from "../guild/hall";
import type { EmblemId } from "../guild/types";
import { at } from "../places/Camp";
import { pixelated } from "../places/Paper";
import { useSceneScale, type PlaceArt } from "../places/PlaceScreen";
import { Standing, useBeat, useSceneMoves } from "../places/Standing";
import { audio } from "../audio/audio";
import type { SoundId } from "../audio/catalog";
import { haptics, places } from "../ui";
import {
  FALL_FRAMES, FALL_FRAME_MS, GAIN_MS, GIANT_HEADER, HANDS, MIDDLE, PALMS, PASS_MS, PERSON_CELL, PROMOTION, ROWS, WAKE,
  fallen, gainAt, passAt, promotionAt, wakeAt, type Face, type GiantId, type Metal, type Pose,
} from "./giant";
import { giants, pieces, shells } from "./giantArt";
import { SHARDS, SHELL } from "./giantArt.generated";
import { Idle } from "./Idle";
import { leagueTier, type LeagueTierId } from "./leagueTier";

/** Points of a drawn pixel in the frame. */
const PX = 3;
const WIDE = 130;
const HEAD = { left: 33, above: 4, width: 64, height: 68 } as const;
const DUEL = { left: 36, above: 4, width: 58, height: 70 } as const;
const ARM = { half: 24, above: 9, width: 48, height: 97 } as const;
const FACES: Record<Face, number> = { asleep: 0, awake: 1, up: 2 };
const still = { left: 0, right: 0, first: 0, crown: 0 } as const;

/** Runs from 0 to `total` ms once, in steps of a twentieth of a second; at the end at once when nothing should move. */
function useTimeline(total: number, moves: boolean): number {
  const [ms, set] = useState(() => (moves ? 0 : total));
  useEffect(() => {
    if (!moves || !total) return;
    const start = Date.now();
    const timer = setInterval(() => {
      const now = Math.min(total, Date.now() - start);
      set(now);
      if (now >= total) clearInterval(timer);
    }, 50);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a scene plays once, when it appears
  }, []);
  return ms;
}

/** His sound belongs to the movement: it starts with it, and goes when the picture does. Without movement there is none. */
function useGiantSound(id: SoundId | null, moving: boolean) {
  const [sound] = useState(moving ? id : null);
  useEffect(() => {
    if (sound) audio.play(sound);
  }, [sound]);
  useEffect(() => (sound && moving ? () => audio.silence(sound) : undefined), [sound, moving]);
}

/** A layer at drawn pixels. */
function Layer({ source, x, y, width, height, opacity }: { source: ImageSourcePropType; x: number; y: number; width: number; height: number; opacity?: number }) {
  const scale = useSceneScale();
  return <Image source={source} resizeMode="stretch" accessibilityIgnoresInvertColors style={[at(scale, x * PX, y * PX, width * PX, height * PX), pixelated, opacity !== undefined && { opacity }]} />;
}
/** Moves what it holds by whole drawn pixels. */
function Shift({ x = 0, y = 0, children }: { x?: number; y?: number; children: ReactNode }) {
  const scale = useSceneScale();
  return <View style={[StyleSheet.absoluteFill, { transform: [{ translateX: x * PX * scale }, { translateY: y * PX * scale }] }]}>{children}</View>;
}

function Head({ giant, metal, top, face }: { giant: GiantId; metal?: Metal | null; top: number; face: Face }) {
  const cell = PX * useSceneScale();
  return <Sheet source={(metal && giants[giant].metal?.[metal]) || giants[giant].head} frame={FACES[face]} columns={3} frames={3} size={HEAD} cell={cell} left={HEAD.left * cell} top={(top - HEAD.above) * cell} />;
}
function Arm({ giant, side, x, palm }: { giant: GiantId; side: "left" | "right"; x: number; palm: number }) {
  return <Layer source={giants[giant][side]} x={x - ARM.half} y={palm - ARM.above} width={ARM.width} height={ARM.height} />;
}
/** Under the picture he fades into the screen; below `rows` there is only its colour. */
function Floor({ giant, rows }: { giant: GiantId; rows: number }) {
  const scale = useSceneScale();
  return (
    <>
      <Layer source={giants[giant].end} x={0} y={rows - 9} width={WIDE} height={9} />
      <View style={[at(scale, 0, rows * PX, 390, 500), { backgroundColor: places.giant[giant].ground }]} />
    </>
  );
}
const isLeague = (giant: GiantId) => giant !== "maribor" && giant !== "slovenia";
const COOL: readonly GiantId[] = ["silver", "diamond", "master"];
/** The light behind whoever leads. It also lies behind the header, so it is drawn with the sky. */
function Beams({ giant, y = 0, after = 0 }: { giant: GiantId; y?: number; after?: number }) {
  const moves = useSceneMoves();
  const ms = useTimeline(after, moves && after > 0);
  return ms < after ? null : <Layer source={COOL.includes(giant) ? pieces.beamsCool : pieces.beamsWarm} x={0} y={y} width={WIDE} height={186} opacity={COOL.includes(giant) ? 0.6 : undefined} />;
}

function base(giant: GiantId): Pick<PlaceArt, "source" | "width" | "height" | "anchor" | "above" | "scrolls"> {
  return { source: giants[giant].sky, width: 390, height: (isLeague(giant) ? ROWS.rest : ROWS.board) * PX, anchor: GIANT_HEADER, above: places.giant[giant].sky, scrolls: true };
}

/** Someone he holds: a player, or a guild's emblem. Without an appearance nobody stands there. */
export type Held = { look?: unknown; emblem?: EmblemId | null };
const drawn = (held: Held | null | undefined): held is Held => !!held && !!(held.emblem || held.look);
function Person({ held: { look, emblem }, x, palm, order, beat, moving}: { held: Held; x: number; palm: number; order: number; beat: number; moving: boolean }) {
  const scale = useSceneScale();
  if (emblem) return <View style={at(scale, x * PX - 48, palm * PX - 114, 96, 114)}><Emblem id={emblem} width={96 * scale} /></View>;
  return <Standing look={look} x={x * PX} feet={(palm + 1) * PX} px={PERSON_CELL} rest={moving ? restAt(order, beat) : "still"} moving={moving} />;
}
/** He blinks about every six seconds. */
const blinks = (beat: number) => beat % 41 === 40;

/** What happens on the board when it appears: he wakes up, or you have just gained the place you stand on. */
export type Arrival = "wakes" | "gained" | null;
const lasts = (arrival: Arrival) => (arrival === "wakes" ? WAKE.done : arrival === "gained" ? GAIN_MS : 0);

/** The first three of a board. `players`: undefined while it loads. */
export function boardArt(giant: GiantId, players: readonly (Held & { key: string; mine: boolean })[] | undefined, arrival: Arrival, asleep = false): PlaceArt {
  return {
    ...base(giant),
    layers: players ? <Beams giant={giant} after={arrival === "wakes" ? WAKE.crown : 0} /> : undefined,
    children: () => <Board key={players ? players.map(({ key }) => key).join("\n") : "waits"} giant={giant} players={players} arrival={arrival} asleep={asleep} />,
  };
}
function Board({ giant, players, arrival, asleep }: { giant: GiantId; players: readonly (Held & { mine: boolean })[] | undefined; arrival: Arrival; asleep: boolean }) {
  const moving = useSceneMoves();
  const beat = useBeat(moving);
  const ms = useTimeline(players ? lasts(arrival) : 0, moving);
  const place = (players?.findIndex(({ mine }) => mine) ?? -1) + 1;
  useGiantSound(!players ? null : arrival === "wakes" ? "giant-wakes" : arrival !== "gained" ? null : place === 1 ? "giant-first" : "giant-lifts", moving);
  const pose: Pose = !players ? { face: asleep ? "asleep" : "awake", left: null, right: null, first: null, crown: null }
    : arrival === "wakes" ? wakeAt(ms) : arrival === "gained" ? gainAt(place, ms) : { face: "up", ...still };
  const settled = ms >= lasts(arrival);
  const { left, right } = PALMS.board;
  const [first, second, third] = players ?? [];
  const person = (held: Held | undefined, x: number, palm: number, order: number) => (drawn(held) ? <Person held={held} x={x} palm={palm} order={order} beat={beat} moving={moving && settled} /> : null);
  return (
    <>
      <Layer source={giants[giant].shoulders} x={0} y={154} width={WIDE} height={32} />
      <Idle part="head">
        <Head giant={giant} metal="gold" top={102} face={settled && players && blinks(beat) ? "asleep" : pose.face} />
        {giant === "maribor" ? <Layer source={pieces.tree} x={80} y={86} width={18} height={20} /> : null}
      </Idle>
      {pose.left === null ? null : <Idle part="left"><Shift y={pose.left}><Arm giant={giant} side="left" x={HANDS.board.left} palm={left} />{person(second, HANDS.board.left, left, 1)}</Shift></Idle>}
      {pose.right === null ? null : <Idle part="right"><Shift y={pose.right}><Arm giant={giant} side="right" x={HANDS.board.right} palm={right} />{person(third, HANDS.board.right, right, 2)}</Shift></Idle>}
      {pose.first === null ? null : <Idle part="head"><Shift y={pose.first}>{person(first, MIDDLE, 102, 0)}</Shift></Idle>}
      {pose.crown === null || !first ? null : <Idle part="head"><Shift y={pose.crown}><Layer source={pieces.crown} x={60} y={36} width={10} height={5} /></Shift></Idle>}
      <Floor giant={giant} rows={ROWS.board} />
    </>
  );
}

/** Nobody stands on him. He sleeps when there is nothing to show, and is awake while a board waits for its first player. */
export function restArt(giant: GiantId, asleep = true): PlaceArt {
  return { ...base(giant), children: () => <Rest giant={giant} asleep={asleep} /> };
}
function Rest({ giant, asleep }: { giant: GiantId; asleep: boolean }) {
  const beat = useBeat(useSceneMoves());
  return (
    <>
      <Layer source={giants[giant].shoulders} x={0} y={126} width={WIDE} height={isLeague(giant) ? 38 : 32} />
      <Idle part="head">
        <Head giant={giant} metal={isLeague(giant) ? null : "gold"} top={72} face={asleep || blinks(beat) ? "asleep" : "awake"} />
        {giant === "maribor" ? <Layer source={pieces.tree} x={80} y={56} width={18} height={20} /> : null}
      </Idle>
      <Idle part="left"><Arm giant={giant} side="left" x={HANDS.board.left} palm={PALMS.rest.left} /></Idle>
      <Idle part="right"><Arm giant={giant} side="right" x={HANDS.board.right} palm={PALMS.rest.right} /></Idle>
      <Floor giant={giant} rows={ROWS.rest} />
    </>
  );
}

/** You alone on his head after a round: on gold, silver or bronze if you came first, second or third. */
export function aloneArt(giant: GiantId, held: Held, place: number | null): PlaceArt {
  return { ...base(giant), layers: place ? <Beams giant={giant} y={-6} /> : undefined, children: () => <Alone giant={giant} held={held} place={place} /> };
}
const METALS: readonly Metal[] = ["gold", "silver", "bronze"];
function Alone({ giant, held, place }: { giant: GiantId; held: Held; place: number | null }) {
  const moving = useSceneMoves();
  const beat = useBeat(moving);
  return (
    <>
      <Layer source={giants[giant].shoulders} x={0} y={142} width={WIDE} height={isLeague(giant) ? 38 : 32} />
      <Idle part="head">
        <Head giant={giant} metal={isLeague(giant) || !place ? null : METALS[place - 1]} top={96} face={moving && blinks(beat) ? "asleep" : "up"} />
        {giant === "maribor" ? <Layer source={pieces.tree} x={80} y={80} width={18} height={20} /> : null}
        {drawn(held) ? <Person held={held} x={MIDDLE} palm={96} order={0} beat={beat} moving={moving} /> : null}
        {place === 1 ? <Layer source={pieces.crown} x={60} y={30} width={10} height={5} /> : null}
      </Idle>
      <Floor giant={giant} rows={ROWS.rest} />
    </>
  );
}

/** You and the player just ahead, or just behind. `passed`: you have just passed them. */
export function duelArt(tier: LeagueTierId, me: Held, other: Held | null, ahead: boolean, passed: boolean): PlaceArt {
  return { ...base(tier), children: () => <DuelScene key={`${ahead} ${passed}`} tier={tier} me={me} other={other} ahead={ahead} passed={passed} /> };
}
function DuelScene({ tier, me, other, ahead, passed }: { tier: LeagueTierId; me: Held; other: Held | null; ahead: boolean; passed: boolean }) {
  const cell = PX * useSceneScale();
  const moving = useSceneMoves();
  const beat = useBeat(moving);
  const ms = useTimeline(passed ? PASS_MS : 0, moving);
  const pass = passed ? passAt(ms) : null;
  useGiantSound(passed ? "giant-passes" : null, moving);
  const settled = !passed || ms >= PASS_MS;
  const { high, low } = PALMS;
  // While you pass, both hands still start where they were.
  const [left, right] = pass ? [low - pass.raised, high + pass.raised] : ahead ? [high, low] : [low, high];
  const look = pass ? pass.look : ahead ? "left" : "right";
  return (
    <>
      <Layer source={giants[tier].shoulders} x={0} y={120} width={WIDE} height={38} />
      <Idle part="head">
        <Sheet source={giants[tier].duel!} frame={settled && blinks(beat) ? 0 : { ahead: 1, left: 2, right: 3 }[look]} columns={4} frames={4} size={DUEL} cell={cell} left={DUEL.left * cell} top={(50 - DUEL.above) * cell} />
      </Idle>
      <Idle part="left"><Shift y={left - low}>
        <Arm giant={tier} side="left" x={HANDS.duel.left} palm={low} />
        {drawn(me) ? <Shift y={-(pass?.hop ?? 0)}><Person held={me} x={HANDS.duel.left} palm={low} order={0} beat={beat} moving={moving} /></Shift> : null}
      </Shift></Idle>
      <Idle part="right"><Shift y={right - low}>
        <Arm giant={tier} side="right" x={HANDS.duel.right} palm={low} />
        {drawn(other) ? <Person held={other} x={HANDS.duel.right} palm={low} order={1} beat={beat} moving={moving} /> : null}
      </Shift></Idle>
      <Floor giant={tier} rows={ROWS.rest} />
    </>
  );
}

/** You move up a league: the old shell cracks and falls off, and the next metal is underneath. `onDone` when it is over. */
export function promotionArt(from: LeagueTierId, to: LeagueTierId, held: Held, onDone: () => void): PlaceArt {
  return {
    ...base(from),
    layers: <NewSky from={from} to={to} />,
    children: () => <Promoted from={from} to={to} held={held} onDone={onDone} />,
  };
}
const native = Platform.OS !== "web";
function useLater(delay: number, duration: number) {
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const motion = Animated.timing(value, { toValue: 1, delay, duration, easing: Easing.linear, useNativeDriver: native });
    motion.start();
    return () => motion.stop();
  }, [value, delay, duration]);
  return value;
}
/** The next league's sky and its light come up while the shell falls. */
function NewSky({ from, to }: { from: LeagueTierId; to: LeagueTierId }) {
  const opacity = useLater(PROMOTION.break, 900);
  return (
    <>
      <Beams giant={from} y={-6} />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity }]}>
        <Layer source={giants[to].sky} x={0} y={0} width={WIDE} height={ROWS.rest} />
        <Beams giant={to} y={-6} />
      </Animated.View>
    </>
  );
}
function Promoted({ from, to, held, onDone }: { from: LeagueTierId; to: LeagueTierId; held: Held; onDone: () => void }) {
  const cell = PX * useSceneScale();
  const moving = useSceneMoves();
  const ms = useTimeline(PROMOTION.done, moving);
  const beat = useBeat(moving);
  const { shell, cracks, shakes, face, hop } = promotionAt(ms);
  const broken = !shell;
  const over = ms >= PROMOTION.done;
  // The breaking shell ends in the league sound. Without the movement only that is heard (LeaguePanel).
  useGiantSound("giant-breaks", moving);
  useEffect(() => {
    if (broken) haptics.confirmed();
  }, [broken]);
  useEffect(() => {
    if (over) onDone();
  }, [over, onDone]);
  const giant = shell ? from : to;
  return (
    <>
      <Shift x={shakes}>
        <Layer source={giants[giant].shoulders} x={0} y={142} width={WIDE} height={38} />
        <Head giant={giant} top={96} face={face} />
        {cracks === null ? null : <Sheet source={pieces.cracks} frame={cracks} columns={1} frames={SHELL.stages} size={{ width: WIDE, height: ROWS.rest - SHELL.top }} cell={cell} left={0} top={SHELL.top * cell} />}
      </Shift>
      {broken && ms < PROMOTION.fallen && moving ? <Falling from={from} /> : null}
      <Shift x={shakes} y={-hop}>{drawn(held) ? <Person held={held} x={MIDDLE} palm={96} order={0} beat={beat} moving={false} /> : null}</Shift>
      <Floor giant={giant} rows={ROWS.rest} />
    </>
  );
}
/** The shell's shards, each falling on its own way. */
function Falling({ from }: { from: LeagueTierId }) {
  const cell = PX * useSceneScale();
  const time = useLater(0, FALL_FRAMES * FALL_FRAME_MS);
  const paths = useMemo(() => {
    const frames = Array.from({ length: FALL_FRAMES / 2 + 1 }, (_, i) => i * 2);
    const inputRange = frames.map((frame) => frame / FALL_FRAMES);
    return SHARDS.map((shard) => {
      const way = frames.map((frame) => fallen(frame, shard));
      return [
        { translateX: time.interpolate({ inputRange, outputRange: way.map(([x]) => x * cell) }) },
        { translateY: time.interpolate({ inputRange, outputRange: way.map(([, y]) => y * cell) }) },
      ];
    });
  }, [time, cell]);
  return SHARDS.map(([x, y, width, height, column, row], i) => (
    <Animated.View key={i} style={{ position: "absolute", left: x * cell, top: y * cell, width: width * cell, height: height * cell, overflow: "hidden", transform: paths[i] }}>
      <Image source={shells[from]!} resizeMode="stretch" accessibilityIgnoresInvertColors
        style={[{ position: "absolute", left: -column * cell, top: -row * cell, width: SHELL.atlas.width * cell, height: SHELL.atlas.height * cell }, pixelated]} />
    </Animated.View>
  ));
}

/** All leagues on top of each other, Legend first: only yours is awake and holds you out on a ledge. */
export const TOWER = { rows: 282, top: 38, step: 32, column: 78, height: 34 } as const;
export function towerArt(own: number | null, held: Held): PlaceArt {
  const tier = leagueTier(own);
  return {
    source: pieces.tower, width: 390, height: TOWER.rows * PX, anchor: GIANT_HEADER, above: "#0d1330", scrolls: true,
    children: () => (tier ? <Awake at={7 - tier.rank} held={held} /> : null),
  };
}
function Awake({ at: level, held }: { at: number; held: Held }) {
  const scale = useSceneScale();
  const cell = PX * scale;
  const moving = useSceneMoves();
  const beat = useBeat(moving);
  const top = TOWER.top + TOWER.step * level;
  return (
    <>
      {moving && blinks(beat) ? null : <Sheet source={pieces.towerAwake} frame={level} columns={7} frames={7} size={{ width: TOWER.column, height: TOWER.height }} cell={cell} left={0} top={top * cell} />}
      {held.emblem ? <View style={at(scale, 9, (top + 27) * PX - 78, 66, 78)}><Emblem id={held.emblem} width={66 * scale} /></View>
        : held.look ? <Standing look={held.look} x={14 * PX} feet={(top + 28) * PX} px={PERSON_CELL} rest={moving ? restAt(0, beat) : "still"} moving={moving} /> : null}
    </>
  );
}
