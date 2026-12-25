// The words around the giant (design/places frontier/giant): the title that says where you are, the names cut into the metal he
// holds, the players under him and the four stones above the tab bar.
import { type ReactNode } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";
import { Character } from "../avatar/Character";
import { pixelated } from "../places/Paper";
import { useLargeText, useSceneScale } from "../places/PlaceScreen";
import { AppText as T, Appear, Breathe, HeaderIconButton, Icon, Tap, color, haptics, places, type IconName, type TypographyVariant } from "../ui";
import { GAIN_MS, GIANT_HEADER, UNDER, WAKE, longName, type GiantId } from "./giant";
import type { Arrival } from "./GiantScene";
import { slabs } from "./giantArt";
import { Idle } from "./Idle";
import { ordinal } from "./model";

const lit = { textShadowColor: places.metalInk.light, textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 0 } as const;
const dark = { textShadowColor: "#080a1899", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 0 } as const;

/** "Maribor ⌄" and the round, over the picture. `mark` stands before the name, the round buttons after it. */
export function GiantHeader({ title, mark, onTitle, opens, hint, testID, round, left, loading, actions }: {
  title: string;
  mark?: ReactNode;
  /** Choose another municipality, or see every league. */
  onTitle?: () => void;
  opens?: "down" | "on";
  hint?: string;
  testID?: string;
  round?: string;
  /** Gold: the time that is left, or what the round is doing instead. */
  left?: string | null;
  /** The round is still being read. */
  loading?: boolean;
  actions: ReactNode;
}) {
  const name = (
    <>
      {mark ? <View style={styles.mark}>{mark}</View> : null}
      <T variant="giantTitle" numberOfLines={1} chrome accessibilityRole={onTitle ? undefined : "header"} style={[styles.titleText, dark]}>{title}</T>
      {onTitle ? <View style={styles.titleIcon}><Icon name={opens === "on" ? "chevronRight" : "chevronDown"} size={22} color={color.textPrimary} /></View> : null}
    </>
  );
  return (
    <View style={styles.header}>
      <View style={styles.headerText}>
        {onTitle ? (
          <Tap testID={testID} accessibilityRole="button" accessibilityLabel={[title, round, left].filter(Boolean).join(", ")} accessibilityHint={hint} onPress={onTitle} style={styles.title} hitSlop={{ top: 4, bottom: 22, left: 12, right: 8 }}>{name}</Tap>
        ) : <View testID={testID} style={styles.title}>{name}</View>}
        <View style={styles.round}>
          {loading ? <View style={styles.roundLoading} /> : null}
          {round ? <T variant="giantMeta" chrome numberOfLines={1} style={dark}>{round}</T> : null}
          {left ? <T variant="giantLeft" tone="textAccent" chrome numberOfLines={1} style={dark}>{left}</T> : null}
        </View>
      </View>
      <View style={styles.actions}>{actions}</View>
    </View>
  );
}
export function InfoButton({ onPress }: { onPress: () => void }) {
  return <HeaderIconButton filled icon="info" size={22} accessibilityLabel="Rules and rewards" testID="frontier-info" onPress={onPress} />;
}

export type Stone<V extends string> = { value: V; label: string; picture: ReactNode };
/** Four stones where the thumb is: your municipality, your country, your league and your guild's. The chosen one is lit. */
export function Stones<V extends string>({ options, value, onChange, ground }: { options: readonly Stone<V>[]; value: V; onChange: (value: V) => void; ground: string }) {
  const scale = useSceneScale();
  return (
    <View style={[styles.stones, { height: 70 * scale, backgroundColor: ground }]} accessibilityRole="tablist" accessibilityLabel="Frontier">
      {options.map(({ value: own, label, picture }, i) => {
        const on = own === value;
        return (
          <Tap key={own} press="control" dim={false} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: on }} aria-selected={on}
            style={{ width: 93 * scale, height: 63 * scale, marginTop: (on ? 0 : 6) * scale }}
            onPress={() => {
              haptics.selection();
              onChange(own);
            }}>
            <Image source={slabs[i][on ? 1 : 0]} resizeMode="stretch" accessibilityIgnoresInvertColors style={[StyleSheet.absoluteFill, { width: 93 * scale, height: 63 * scale }, pixelated]} />
            <View style={[styles.picture, { height: 36 * scale, marginTop: 3 * scale, transform: [{ scale }] }]}>{picture}</View>
            <T variant="stoneLabel" chrome align="center" numberOfLines={1} style={[styles.stoneLabel, { color: on ? places.stoneInk.chosen : places.stoneInk.other }]}>{label}</T>
          </Tap>
        );
      })}
    </View>
  );
}
export function StonePicture({ source, width, height }: { source: ImageSourcePropType; width: number; height: number }) {
  return <Image source={source} resizeMode="stretch" accessibilityIgnoresInvertColors style={[{ width, height }, pixelated]} />;
}

/** The part of a picture above the first words. Words placed in it use the frame's own coordinates. */
export function Under({ to, children }: { to: keyof typeof UNDER; children?: ReactNode }) {
  return <View style={[styles.stage, { height: (UNDER[to] - GIANT_HEADER) * useSceneScale() }]} pointerEvents="box-none">{children}</View>;
}
function Words({ x, y, width, children, label }: { x: number; y: number; width: number; children: ReactNode; label?: string }) {
  const scale = useSceneScale();
  return (
    <View accessible={!!label} accessibilityLabel={label} style={{ position: "absolute", left: (x - width / 2) * scale, top: (y - GIANT_HEADER) * scale, width: width * scale, alignItems: "stretch" }}
      accessibilityElementsHidden={!label} importantForAccessibility={label ? "yes" : "no-hide-descendants"}>
      {children}
    </View>
  );
}
function Cut({ variant, ink, children }: { variant: TypographyVariant; ink: string; children: ReactNode }) {
  return <T variant={variant} chrome align="center" numberOfLines={1} style={[{ color: ink }, lit]}>{children}</T>;
}

export type OnMetal = { name: string; points: number; mine: boolean };
const PLACES = [
  { part: "head", x: 195, y: 310, ink: places.metalInk.gold, at: WAKE.first + 250 },
  { part: "left", x: 63, y: 437, ink: places.metalInk.silver, at: WAKE.second + 400 },
  { part: "right", x: 327, y: 457, ink: places.metalInk.bronze, at: WAKE.third + 400 },
] as const;
/** Names and points on his forehead and his arms. A place nobody has yet keeps its number. */
export function MetalNames({ players, arrival }: { players: readonly OnMetal[]; arrival: Arrival }) {
  return PLACES.map(({ part, x, y, ink, at }, i) => {
    const player = players[i];
    const name = player ? (player.mine ? "You" : player.name) : null;
    const label = player ? `${i + 1}, ${name}, ${player.points} points` : undefined;
    const delay = arrival === "wakes" ? at : arrival === "gained" && player?.mine ? GAIN_MS / 2 : 0;
    const words = !player || !name ? (
      <Words x={x} y={y} width={92}><Cut variant="metalNumber" ink={ink}>{i + 1}</Cut></Words>
    ) : i === 0 ? (
      <Words x={x} y={y} width={156} label={label}>
        <Cut variant={longName(name, 11) ? "crownNameLong" : "crownName"} ink={ink}>{name}</Cut>
        <View style={styles.crownPlace}><Cut variant="crownPlace" ink={ink}>{`1st, ${player.points.toLocaleString("en")} pts`}</Cut></View>
      </Words>
    ) : (
      <Words x={x} y={y} width={80} label={label}>
        <Cut variant="metalNumber" ink={ink}>{i + 1}</Cut>
        <View style={styles.metalName}><Cut variant={longName(name, 9) ? "metalNameLong" : "metalName"} ink={ink}>{name}</Cut></View>
        <Cut variant="metalPoints" ink={ink}>{`${player.points.toLocaleString("en")} pts`}</Cut>
      </Words>
    );
    return <Idle key={part} part={part}>{delay ? <Appear delay={delay} rise={0} style={StyleSheet.absoluteFill}>{words}</Appear> : words}</Idle>;
  });
}
/** 1, 2 and 3 on his empty head and hands. */
export function EmptyMetal() {
  return ([["head", 195, 239, places.metalInk.gold], ["left", 63, 351, places.metalInk.silver], ["right", 327, 372, places.metalInk.bronze]] as const).map(([part, x, y, ink], i) => (
    <Idle key={part} part={part}><Words x={x} y={y} width={80}><Cut variant="metalNumber" ink={ink}>{i + 1}</Cut></Words></Idle>
  ));
}
/** Your place on his forehead, under you. */
export function CrownFigure({ children, ink }: { children: string; ink?: string }) {
  return <Idle part="head"><Words x={195} y={290} width={156}><T variant="duelNumber" chrome align="center" numberOfLines={1} style={ink ? [{ color: ink }, lit] : dark}>{children}</T></Words></Idle>;
}

/** In a league: the points between you, and both names under his hands. `after`: once you have passed them. */
export function DuelWords({ figure, unit, left, right, ahead, after = 0 }: {
  figure: string; unit: string; ahead: boolean; after?: number;
  left: { name: string; points: number | null }; right: { name: string; points: number | null } | null;
}) {
  const under = (who: { name: string; points: number | null }, x: number, high: boolean) => (
    <Words x={x} y={(high ? 336 : 378) + 32} width={118}>
      <T variant={longName(who.name, 11) ? "metalNameLong" : "metalName"} chrome align="center" numberOfLines={1} style={dark}>{who.name}</T>
      {who.points === null ? null : <T variant="duelPoints" chrome align="center" numberOfLines={1} style={dark}>{`${who.points.toLocaleString("en")} pts`}</T>}
    </Words>
  );
  return (
    <Appear key={figure + unit} rise={0} delay={after} style={StyleSheet.absoluteFill}>
      <Idle part="head"><Words x={195} y={156} width={260} label={[figure, unit].filter(Boolean).join(" ")}>
        <T variant="duelNumber" chrome align="center" numberOfLines={1} style={dark}>{figure}</T>
        {unit ? <T variant="giantLeft" chrome align="center" numberOfLines={1} style={[styles.unit, dark]}>{unit}</T> : null}
      </Words></Idle>
      <Idle part="left">{under(left, 66, ahead)}</Idle>
      {right ? <Idle part="right">{under(right, 324, !ahead)}</Idle> : null}
    </Appear>
  );
}

/** A player under the giant: head and shoulders, or a guild's emblem. Your own row lies on a plate and says what comes next. */
export function RaceRow({ giant, rank, name, look, crest, points, note, noteColor, mine = false, ice = false, league = false, line = true, onOpen, testID, label }: {
  giant: GiantId;
  rank: string;
  name: string;
  look?: unknown;
  /** A guild's emblem, 29 pt wide. */
  crest?: ReactNode;
  points: number | null;
  note?: string | null;
  noteColor?: string;
  mine?: boolean;
  /** While the round is in review. */
  ice?: boolean;
  /** League rows are 52 pt, the others 43. */
  league?: boolean;
  line?: boolean;
  /** Absent across a block and for yourself: no profile (SCOREBOARD-27). */
  onOpen?: () => void;
  testID?: string;
  label: string;
}) {
  const large = useLargeText();
  const tint = places.giant[giant];
  const own = mine ? (ice ? places.ice : color.success) : color.textPrimary;
  const box = [styles.row, { minHeight: (large ? 74 : league ? 52 : 43) - (mine ? 3 : 0) }, mine && [styles.mine, { backgroundColor: tint.line }]];
  const content = (
    <>
      <T variant="rowRank" align="center" chrome numberOfLines={1} adjustsFontSizeToFit style={[styles.rowRank, rank.length > 2 && styles.rankLong, { color: mine ? own : tint.dim }]}>{rank}</T>
      <View style={styles.bust}>
        {crest ?? (look ? <View style={styles.cropped}><Character look={look} cell={2} still /></View> : <View style={styles.unseen}><Icon name="person" size={24} color={tint.dim} /></View>)}
      </View>
      <View style={[styles.rowText, !mine && line && { borderBottomWidth: 1, borderBottomColor: tint.line }]}>
        <View style={styles.rowWords}>
          <T variant="rowName" numberOfLines={1} style={{ color: own }}>{name}</T>
          {note ? <T variant="rowLine" numberOfLines={large ? 2 : 1} style={{ color: noteColor ?? tint.words }}>{note}</T> : null}
        </View>
        {points === null ? null : <T variant="rowPoints" numberOfLines={1} style={{ color: own }}>{`${points.toLocaleString("en")} ${points === 1 ? "pt" : "pts"}`}</T>}
      </View>
    </>
  );
  if (!onOpen) return <View testID={testID} style={box} accessible accessibilityRole={mine ? "summary" : undefined} accessibilityLabel={label}>{content}</View>;
  return <Tap testID={testID} accessibilityRole="button" accessibilityLabel={label} accessibilityHint="Opens profile" onPress={onOpen} style={box}>{content}</Tap>;
}

/** What the round is doing, or what is missing, under the sleeping giant. */
export function GiantMessage({ giant, title, line, testID, children, style }: { giant: GiantId; title: string; line: string; testID?: string; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View testID={testID} style={[styles.message, style]}>
      <T variant="giantHeading" align="center" accessibilityRole="header">{title}</T>
      <T variant="giantLine" align="center" style={[styles.messageLine, { color: places.giant[giant].words }]}>{line}</T>
      {children ? <View style={styles.action}>{children}</View> : null}
    </View>
  );
}

/** A fresh read: never the previous board. */
export function LoadingRows({ giant, label, testID }: { giant: GiantId; label: string; testID?: string }) {
  const bar = { backgroundColor: places.giant[giant].line };
  return (
    <View testID={testID} accessible accessibilityLabel={label} style={styles.loading}>
      {[0, 1, 2].map((i) => (
        <Breathe key={i} low={0.55} style={styles.skeleton}>
          <View style={[styles.skeletonRank, bar]} />
          <View style={[styles.skeletonFace, bar]} />
          <View style={[styles.skeletonName, bar]} />
          <View style={[styles.skeletonPoints, bar]} />
        </Breathe>
      ))}
    </View>
  );
}

/** A quiet line that opens something: visibility settings, the agreement, your part of the guild's points. */
export function QuietLine({ giant, icon, text, action, onPress, testID, label }: { giant: GiantId; icon: IconName; text: string; action: string; onPress: () => void; testID?: string; label?: string }) {
  const tint = places.giant[giant];
  return (
    <Tap accessibilityRole="button" accessibilityLabel={label ?? `${text}. ${action}`} onPress={() => { haptics.selection(); onPress(); }} style={styles.quiet} testID={testID}>
      <Icon name={icon} size={18} color={tint.words} />
      <T variant="hiddenLine" numberOfLines={1} style={[styles.quietText, { color: tint.words }]}>{text}</T>
      <T variant="outlook" tone="textAccent" numberOfLines={1}>{action}</T>
    </Tap>
  );
}

export const placeWords = (rank: number | null, name: string, points: number | null, note?: string | null) =>
  [rank ? ordinal(rank) : "Not placed", name, points === null ? null : `${points} points`, note].filter(Boolean).join(", ");

const styles = StyleSheet.create({
  // The title at 46, the round at 81 and the buttons at 50, under a 47 pt status bar; the picture starts at 104.
  header: { minHeight: 57, paddingLeft: 20, paddingRight: 20, paddingBottom: 3, flexDirection: "row", alignItems: "flex-start" },
  headerText: { flex: 1, minWidth: 0, marginRight: 8 },
  title: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", maxWidth: "100%", marginTop: -4, marginBottom: -2 },
  titleText: { flexShrink: 1 },
  titleIcon: { marginLeft: 4 },
  mark: { width: 32, height: 34, marginLeft: -4, marginRight: 8, alignItems: "center", justifyContent: "center" },
  round: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 20 },
  roundLoading: { width: 150, height: 14, borderRadius: 5, backgroundColor: "#ffffff21" },
  actions: { flexDirection: "row", gap: 6, marginTop: 3 },
  stones: { flexDirection: "row", justifyContent: "center" },
  picture: { alignItems: "center", justifyContent: "center" },
  stoneLabel: { position: "absolute", left: 8, right: 8, bottom: 7 },
  // The picture is as wide as the phone; the words keep the margins.
  stage: { marginHorizontal: -20 },
  crownPlace: { marginTop: -4 },
  metalName: { marginTop: -8 },
  unit: { marginTop: -7 },
  // Rows from x 10: the number at 20, the player at 54, the words at 108.
  row: { marginHorizontal: -10, paddingLeft: 10, paddingRight: 10, flexDirection: "row", alignItems: "stretch" },
  mine: { borderRadius: 12, marginVertical: 1.5 },
  rowRank: { width: 38, marginLeft: -7, alignSelf: "center" },
  rankLong: { fontSize: 20 },
  bust: { width: 42, marginLeft: 3, justifyContent: "flex-end", alignItems: "center" },
  cropped: { width: 42, height: 36, overflow: "hidden" },
  unseen: { height: 36, justifyContent: "center" },
  rowText: { flex: 1, minWidth: 0, marginLeft: 12, flexDirection: "row", alignItems: "center", gap: 8 },
  rowWords: { flex: 1, minWidth: 0 },
  message: { paddingTop: 10 },
  messageLine: { marginTop: 3 },
  action: { marginTop: 24, gap: 10 },
  loading: { paddingTop: 14 },
  skeleton: { height: 60, flexDirection: "row", alignItems: "center" },
  skeletonRank: { width: 22, height: 14, borderRadius: 5, marginLeft: 4 },
  skeletonFace: { width: 34, height: 34, borderRadius: 5, marginLeft: 12 },
  skeletonName: { width: 120, height: 14, borderRadius: 5, marginLeft: 16 },
  skeletonPoints: { width: 50, height: 14, borderRadius: 5, marginLeft: "auto" },
  quiet: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 8 },
  quietText: { flex: 1 },
});
