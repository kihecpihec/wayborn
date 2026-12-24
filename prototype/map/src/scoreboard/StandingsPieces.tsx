// The pieces on the mountain (design/places frontier): the switch between the boards, the area and its round, the steps' names, your
// place on its card and the players around it. Shared by the boards, the leagues and the Map's standing peek.
import { useState, type ReactNode } from "react";
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { normalizeAvatar } from "../avatar/appearance";
import { miniSprite } from "../avatar/sprites";
import { pixelated } from "../places/Paper";
import { useLargeText, useSceneScale } from "../places/PlaceScreen";
import { AppText as T, Breathe, Fill, FlatRow, Icon, SlidingPill, Tap, color, haptics, journeys, places, usePlaceTheme, type IconName } from "../ui";
import type { PodiumPlace } from "./summit";

/** Scoreboard and Leagues over the tab bar, under the thumb that opened Frontier (design/places frontier/switch A1, A2). */
export function BoardSwitch<V extends string>({ options, value, onChange }: {
  /** `mark`: 28 pt or smaller, before the name. */
  options: readonly { value: V; label: string; mark: (tint: string) => ReactNode }[];
  value: V;
  onChange: (value: V) => void;
}) {
  const [track, setTrack] = useState(0);
  const width = track / options.length;
  return (
    <View style={styles.boards} accessibilityRole="tablist" accessibilityLabel="Board" onLayout={(event) => setTrack(event.nativeEvent.layout.width - 2 * BOARDS_INSET)}>
      {width > 0 ? <SlidingPill index={options.findIndex((option) => option.value === value)} count={options.length} width={width} style={styles.boardPill} /> : null}
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Tap key={option.value} accessibilityRole="tab" accessibilityState={{ selected: on }} aria-selected={on}
            // Until the track is measured the chosen one carries the pill itself.
            style={[styles.board, on && !width && styles.boardOn]}
            onPress={() => {
              if (on) return;
              haptics.selection();
              onChange(option.value);
            }}>
            <View style={styles.boardMark}>{option.mark(on ? journeys.onAccent : color.textPrimary)}</View>
            <T variant="boardSwitch" align="center" numberOfLines={1} chrome style={on ? styles.ink : null}>{option.label}</T>
          </Tap>
        );
      })}
    </View>
  );
}
const BOARDS_INSET = 4;

/** "Maribor ⌄", "Round 3 of 8", "6d 4h left" and the activity filter on the right. */
export function AreaHeader({ label, onArea, round, left, filter }: {
  label: string;
  onArea: () => void;
  round: string;
  /** The gold words: the deadline while the round runs, otherwise what the weather shows. */
  left?: string | null;
  filter: ReactNode;
}) {
  return (
    <View style={styles.area}>
      <View style={styles.areaText}>
        <Tap accessibilityRole="button" accessibilityLabel={`${label}. Change area`} onPress={onArea} style={styles.areaName} hitSlop={{ top: 6, bottom: 12, left: 8, right: 8 }}>
          <T variant="areaTitle" numberOfLines={1} chrome style={styles.shrink}>{label}</T>
          <Icon name="chevronDown" size={18} color={color.textPrimary} />
        </Tap>
        {round ? <T variant="roundMeta" chrome numberOfLines={1}>{round}</T> : null}
        {left ? <T variant="roundLeft" tone="textAccent" chrome numberOfLines={1}>{left}</T> : null}
      </View>
      {filter}
    </View>
  );
}

/** Upper edge of the number on each step, and its colour. Empty steps carry it a little lower. */
const PLATES = [
  { left: 137, top: 402, empty: 406, tint: journeys.gold },
  { left: 13, top: 436, empty: 440, tint: journeys.silver },
  { left: 261, top: 454, empty: 460, tint: journeys.bronze },
] as const;

export function RankBadge({ rank }: { rank: number }) {
  return (
    <View style={[styles.medal, { backgroundColor: PLATES[rank - 1]?.tint ?? journeys.silver }]}>
      <T variant="medal" align="center" chrome numberOfLines={1} style={styles.ink}>{rank}</T>
    </View>
  );
}

/** The words on the podium's steps. The players themselves stand in the scene. `headerEnd`: where the content starts in the frame. */
export function PodiumPlates({ players, headerEnd }: { players: readonly PodiumPlace[]; headerEnd: number }) {
  const scale = useSceneScale();
  return (
    <>
      {PLATES.map((plate, i) => {
        const player = players[i];
        const box = { position: "absolute" as const, left: plate.left * scale, top: ((player ? plate.top : plate.empty) - headerEnd) * scale, width: 116 * scale, alignItems: "center" as const };
        if (!player) return <View key={i} style={box} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><RankBadge rank={i + 1} /></View>;
        const name = player.mine ? "You" : player.name;
        return (
          <View key={i} style={box} accessible accessibilityLabel={`${i + 1}, ${name}, ${player.points} points`}>
            <RankBadge rank={i + 1} />
            <T variant="podiumName" chrome tone={player.mine ? "textSuccess" : "textPrimary"} align="center" numberOfLines={1} style={styles.plateName}>{name}</T>
            <T variant="podiumPoints" chrome align="center" numberOfLines={1}>{`${player.points} pts`}</T>
          </View>
        );
      })}
    </>
  );
}

/** Someone on their own small ledge, as the Map draws them. A private player's look is withheld, so they aren't drawn. */
function Mini({ look }: { look: unknown }) {
  const place = usePlaceTheme();
  if (!look) return <View style={styles.unseen}><Icon name="person" size={24} color={place?.textSecondary ?? color.textSecondary} /></View>;
  return <Image source={miniSprite(normalizeAvatar(look))} resizeMode="stretch" accessibilityIgnoresInvertColors style={[styles.mini, pixelated]} />;
}

/** Your place: mint while the round runs, ice blue while it is hidden for now or in review. The words always say why. */
export function PinnedPlace({ rank, name, look, line, points, progress, testID, accessibilityLabel, style, crest, tone = "mint", tight = false }: {
  tone?: "mint" | "ice";
  rank: string;
  name: string;
  look: unknown;
  /** Your guild's emblem, 32 pt wide, in place of you. */
  crest?: ReactNode;
  line: string;
  points: number;
  /** Share of the way to the next place, 0 to 1; none for the leader or a private place. */
  progress?: number | null;
  testID?: string;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  /** In a league's list. */
  tight?: boolean;
}) {
  const large = useLargeText();
  const bar = progress != null;
  const height = large ? (bar ? 96 : 84) : tight ? (bar ? 66 : 60) : bar ? 76 : 66;
  // With a bar under it, the row keeps the height it has without one.
  const row = bar ? height - (large ? 16 : tight ? 10 : 12) : height;
  return (
    <View style={[styles.pinned, { minHeight: height }, tone === "ice" && styles.ice, style]} testID={testID} accessible accessibilityRole="summary" accessibilityLabel={accessibilityLabel}>
      <View style={[styles.pinnedRow, { minHeight: row }]}>
        <T variant="pinnedFigure" align="center" chrome numberOfLines={1} adjustsFontSizeToFit style={[styles.ink, styles.pinnedRank]}>{rank}</T>
        <View style={styles.pinnedArt}>{crest ?? <Mini look={look ?? {}} />}</View>
        <View style={styles.pinnedText}>
          <T variant="pinnedName" chrome numberOfLines={1} style={styles.ink}>{name}</T>
          <T variant="pinnedLine" chrome numberOfLines={large ? 2 : 1} style={styles.ink}>{line}</T>
        </View>
        <View style={styles.pinnedPoints}>
          <T variant="pinnedFigure" chrome style={styles.ink}>{points.toLocaleString("en")}</T>
          <T variant="pinnedUnit" chrome style={styles.ink}>pts</T>
        </View>
      </View>
      {bar ? (
        <View style={styles.track} testID={testID ? testID + "-progress" : undefined}>
          <Fill share={progress} style={styles.progress} />
        </View>
      ) : null}
    </View>
  );
}

/** A player around you on their ledge, or a guild with its emblem. Opens the profile when you may see it. */
export function StandingRow({ rank, name, look, points, onOpen, detail, detailTone = "textSecondary", detailColor, note, testID, style, crest, ruled = true, tight = false }: {
  rank: number | string;
  name: string;
  look: unknown;
  /** A guild's emblem, 32 pt wide. */
  crest?: ReactNode;
  /** The movement's colour ("Moving up" in mint). */
  detailColor?: string;
  points: number;
  /** Absent across a block and for yourself: no chevron and no profile (SCOREBOARD-27). */
  onOpen?: () => void;
  detail?: string;
  detailTone?: "textSecondary" | "textAccent";
  /** Spoken after the detail, e.g. the points to pass. */
  note?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
  ruled?: boolean;
  /** In a league's list: 52 pt. */
  tight?: boolean;
}) {
  const large = useLargeText();
  const place = usePlaceTheme();
  const label = [`${rank}, ${name}, ${points} points`, detail, note].filter(Boolean).join(", ");
  const box = [styles.row, { minHeight: large ? 68 : tight ? 52 : 56 }, style];
  const content = (
    <>
      <T variant="standingRank" tone="textSecondary" align="center" chrome numberOfLines={1} adjustsFontSizeToFit style={styles.rowRank}>{rank}</T>
      {crest ? <View style={styles.rowCrest}>{crest}</View> : <View style={styles.rowLedge}><Mini look={look} /><View style={styles.ledge} /></View>}
      <View style={[styles.rowMain, !!crest && styles.rowMainCrest]}>
        <View style={styles.rowText}>
          <T variant="standingName" numberOfLines={1}>{name}</T>
          {detail ? <T variant="roundMeta" tone={detailTone} numberOfLines={1} style={detailColor ? { color: detailColor } : null}>{detail}</T> : null}
        </View>
        <T variant="standingPoints" style={styles.rowPoints}>{`${points.toLocaleString("en")} pts`}</T>
        {onOpen ? <Icon name="chevronRight" size={18} color={place?.textSecondary ?? color.textSecondary} /> : tight || !ruled ? <View style={styles.rowEnd} /> : <View style={styles.rowChevron} />}
        {ruled ? <View style={[styles.rowRule, { left: crest ? 0 : -7, backgroundColor: place?.separator ?? color.separator }]} /> : null}
      </View>
    </>
  );
  if (!onOpen) return <View testID={testID} style={box} accessible accessibilityLabel={label}>{content}</View>;
  return <Tap testID={testID} accessibilityRole="button" accessibilityLabel={label} accessibilityHint="Opens profile" onPress={onOpen} style={box}>{content}</Tap>;
}

/** A row that opens something on the mountain: 52 pt, the icon at the margin and the title 38 pt in. */
export function SummitRow({ icon, title, value, onPress, rule = false, testID, trailing }: {
  icon: IconName; title: string; value?: string; onPress?: () => void; rule?: boolean; testID?: string; trailing?: ReactNode;
}) {
  const place = usePlaceTheme();
  return (
    <FlatRow ruled small height={52} ruleInset={38} rule={rule} testID={testID} title={title} onPress={onPress}
      accessibilityLabel={[title, value].filter(Boolean).join(", ")}
      leading={<Icon name={icon} size={22} color={place?.icon ?? color.textSecondary} />}
      trailing={trailing ?? (value ? <T variant="fieldValue" tone="textSecondary" style={styles.rowValue}>{value}</T> : undefined)} />
  );
}

/** A state of the round: its title and one or two lines under the scene; the caller adds the way forward. */
export function SummitMessage({ title, line, testID, children, style }: { title: string; line: string; testID?: string; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View testID={testID} style={style}>
      <T variant="stateHeading" align="center" accessibilityRole="header">{title}</T>
      <View style={styles.messageLine}><T variant="placeLine" tone="textSecondary" align="center" style={styles.message}>{line}</T></View>
      {children}
    </View>
  );
}

/** A fresh read: never the previous board. */
export function StandingsLoading() {
  return (
    <View testID="standings-loading" accessibilityLabel="Loading the scoreboard">
      <T variant="placeLine" tone="textSecondary" align="center">Loading the scoreboard…</T>
      {[0, 1, 2].map((i) => (
        <Breathe key={i} low={0.55} style={[styles.skeleton, !i && styles.skeletonFirst]}>
          <View style={styles.skeletonFace} />
          <View style={styles.skeletonBar} />
          <View style={styles.skeletonScore} />
        </Breathe>
      ))}
    </View>
  );
}

/** You're hidden from this board; Settings changes it. */
export function HiddenLine({ scope, onPress }: { scope: string; onPress: () => void }) {
  const place = usePlaceTheme();
  return (
    <Tap accessibilityRole="link" accessibilityLabel={`Hidden from ${scope}. Change in Settings`} onPress={onPress} style={styles.hidden} testID="standings-hidden">
      <Icon name="hide" size={18} color={place?.textSecondary ?? color.textSecondary} />
      <T variant="hiddenLine" tone="textSecondary" style={styles.hiddenText} numberOfLines={1}>{`Hidden from ${scope}`}</T>
      <T variant="outlook" tone="textAccent">Change in Settings</T>
    </Tap>
  );
}

const styles = StyleSheet.create({
  shrink: { flexShrink: 1 },
  ink: { color: journeys.onAccent },
  ice: { backgroundColor: places.ice },
  // 366 x 54, 8 pt over the tab bar.
  boards: { marginBottom: 8, marginHorizontal: 12, minHeight: 54, padding: BOARDS_INSET, borderRadius: 27, flexDirection: "row", backgroundColor: color.surfaceCard },
  board: { flex: 1, minHeight: 46, borderRadius: 23, flexDirection: "row", gap: 9, alignItems: "center", justifyContent: "center" },
  boardOn: { backgroundColor: color.success },
  boardPill: { position: "absolute", left: BOARDS_INSET, top: BOARDS_INSET, bottom: BOARDS_INSET, borderRadius: 23, backgroundColor: color.success },
  boardMark: { minWidth: 20, height: 28, alignItems: "center", justifyContent: "center" },
  // The area at 196, the filter at 198.
  area: { flexDirection: "row", alignItems: "flex-start", paddingTop: 6, zIndex: 3 },
  areaText: { flex: 1, minWidth: 0, gap: 1, marginRight: 8 },
  areaName: { flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start", maxWidth: "100%" },
  medal: { width: 34, height: 30, borderRadius: 8, justifyContent: "center" },
  plateName: { marginTop: 4, alignSelf: "stretch" },
  mini: { width: 40, height: 46 },
  unseen: { width: 40, height: 46, alignItems: "center", justifyContent: "center" },
  // 358 pt wide from x 16: the number in its first 50, you at 54, the words at 106.
  pinned: { marginHorizontal: -4, borderRadius: 14, backgroundColor: color.success },
  pinnedRow: { flexDirection: "row", alignItems: "center", paddingRight: 14 },
  pinnedRank: { marginLeft: 8, width: 42 },
  pinnedArt: { marginLeft: 4, width: 40, alignItems: "center" },
  pinnedText: { flex: 1, minWidth: 0, marginLeft: 12, gap: 1 },
  pinnedPoints: { flexDirection: "row", alignItems: "center", gap: 4, marginLeft: 8 },
  track: { marginHorizontal: 14, height: 6, borderRadius: 3, backgroundColor: places.climbTrack, overflow: "hidden" },
  progress: { height: 6, borderRadius: 3, backgroundColor: journeys.onAccent },
  // Rows from x 16: the number, the climber at 54 on a ledge of 54, the name at 114 over its rule.
  row: { marginHorizontal: -4, flexDirection: "row", alignItems: "stretch" },
  rowRank: { marginLeft: 2, width: 42, alignSelf: "center", marginBottom: 4 },
  rowLedge: { marginLeft: 3, width: 54, alignItems: "center", justifyContent: "flex-end" },
  ledge: { alignSelf: "stretch", height: 4, backgroundColor: places.ledge },
  rowCrest: { marginLeft: 14, width: 32, marginBottom: 4, justifyContent: "center" },
  rowMain: { flex: 1, marginLeft: 13, flexDirection: "row", alignItems: "center", paddingBottom: 4 },
  rowMainCrest: { marginLeft: 24 },
  rowText: { flex: 1, minWidth: 0 },
  rowPoints: { marginLeft: 8, marginRight: 8 },
  rowChevron: { width: 18 },
  rowEnd: { width: 6 },
  rowRule: { position: "absolute", right: 0, bottom: 2, height: 1 },
  rowValue: { marginLeft: 12, marginRight: 10 },
  messageLine: { marginTop: 13, alignItems: "center" },
  message: { maxWidth: 330 },
  skeleton: { height: 40, marginTop: 22, marginHorizontal: 8, paddingLeft: 4, flexDirection: "row", alignItems: "center" },
  skeletonFirst: { marginTop: 21 },
  skeletonFace: { width: 40, height: 40, borderRadius: 20, backgroundColor: places.unloaded },
  skeletonBar: { marginLeft: 18, width: 130, height: 16, borderRadius: 8, backgroundColor: places.unloaded },
  skeletonScore: { marginLeft: "auto", width: 72, height: 16, borderRadius: 8, backgroundColor: places.unloaded },
  hidden: { height: 44, flexDirection: "row", alignItems: "center", gap: 8 },
  hiddenText: { flex: 1 },
});
