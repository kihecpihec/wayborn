// The Frontier standings pieces (design/journeys S01 to S36): the section tabs, the area and round line, the podium
// in its landscape, the pinned place of the viewer and the rows around it. One component per piece, shared by the
// Local and National boards, the Map's standing peek (S30) and the confirmed adventure (S22).
import type { ReactNode } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";
import { largeSprite } from "../avatar/sprites";
import { normalizeAvatar, type Look } from "../avatar/appearance";
import { Rise } from "../competition/pieces";
import { PlayerPortrait } from "../social/parts";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import { AppText as T, Icon, LandscapeHero, color, haptics, journeys, type IconName } from "../ui";

const pixelated = { imageRendering: "pixelated" } as object;

/** design/journeys S01: Local, National, League and Guilds over a full-width baseline; the chosen one in mint. */
export function SectionTabs<V extends string>({ options, value, onChange }: {
  options: readonly { value: V; label: string }[];
  value: V;
  onChange: (value: V) => void;
}) {
  // Frontier review 01 to 04: two sections, 190 pt wide, each with a 96 pt mark.
  const pair = options.length === 2;
  return (
    <View style={[styles.tabs, pair && styles.tabsPair]} accessibilityRole="tablist">
      <View style={styles.baseline} />
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            aria-selected={on}
            onPress={() => {
              if (on) return;
              haptics.selection();
              onChange(option.value);
            }}
            style={styles.tab}
          >
            <T variant="sectionTab" tone={on ? "textSuccess" : "textSecondary"} align="center" numberOfLines={1}>{option.label}</T>
            {on ? <View style={[styles.tabMark, pair && styles.tabMarkPair]} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** S01: "Maribor ⌄", "Round 3 of 8  ◷ 6d 4h left" and the activity filter on the right. */
export function AreaHeader({ label, onArea, round, left, filter }: {
  label: string;
  onArea: () => void;
  round: string;
  /** The gold deadline ("6d 4h left"); absent when the round isn't running. */
  left?: string | null;
  filter: ReactNode;
}) {
  return (
    <View style={styles.area}>
      <View style={styles.areaText}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${label}. Change area`} onPress={onArea} style={styles.areaName}>
          <T variant="areaTitle" numberOfLines={1} style={styles.shrink}>{label}</T>
          <Icon name="chevronDown" size={18} color={color.success} />
        </Pressable>
        <View style={styles.roundLine}>
          {round ? <T variant="roundMeta" tone="textSecondary">{round}</T> : null}
          {left ? (
            <>
              <Icon name="time" size={15} color={color.accent} />
              <T variant="roundLeft" tone="textAccent" numberOfLines={1}>{left}</T>
            </>
          ) : null}
        </View>
      </View>
      <View style={styles.filter}>{filter}</View>
    </View>
  );
}

export type PodiumPlace = { name: string; points: number; look: Look | Record<string, unknown> | null; mine: boolean };

const PLACES = [
  // left, width, sprite top and size, plinth top; S01 "Top three".
  { left: 137, width: 116, spriteTop: 32, spriteW: 73.7, spriteH: 91, plinth: 119, tint: journeys.gold },
  { left: 24, width: 108, spriteTop: 76, spriteW: 58.3, spriteH: 72, plinth: 144, tint: journeys.silver },
  { left: 258, width: 108, spriteTop: 89, spriteW: 58.3, spriteH: 72, plinth: 157, tint: journeys.bronze },
] as const;

/** S01: the top three standing on their plinths in the scope's landscape; your own name reads "You" in mint. */
export function StandingsPodium({ places, source, still }: { places: PodiumPlace[]; source: ImageSourcePropType; still: boolean }) {
  return (
    <LandscapeHero source={source} height={240} fadeTop={91.2} fadeBottom={120} style={styles.podium}>
      {places.slice(0, 3).map((place, index) => {
        const spot = PLACES[index];
        return (
          <View key={index} style={[styles.place, { left: spot.left, width: spot.width }]}
            accessible accessibilityLabel={`${index + 1}, ${place.mine ? "You" : place.name}, ${place.points} points`}>
            <Rise still={still} delay={[160, 320, 0][index]}>
              <View style={[styles.placeArt, { width: spot.width }]}>
                {index === 0 ? <View style={styles.crown}><Icon name="crown" size={26} color={journeys.gold} /></View> : null}
                <Image source={largeSprite(normalizeAvatar(place.look ?? {}))} resizeMode="stretch" accessibilityIgnoresInvertColors
                  style={[{ position: "absolute", top: spot.spriteTop, left: (spot.width - spot.spriteW) / 2, width: spot.spriteW, height: spot.spriteH }, pixelated]} />
                <View style={[styles.plinth, { top: spot.plinth, height: 234 - spot.plinth, backgroundImage: `linear-gradient(180deg, ${spot.tint}42, ${journeys.background})` } as object]}>
                  <View style={[styles.plinthEdge, { backgroundColor: spot.tint }]} />
                  <T variant="podiumName" tone={place.mine ? "textSuccess" : "textPrimary"} align="center" numberOfLines={1} style={styles.placeName}>
                    {place.mine ? "You" : place.name}
                  </T>
                  <T variant="podiumPoints" align="center" style={{ color: spot.tint }}>{`${place.points} pts`}</T>
                </View>
                <View style={[styles.medal, { top: spot.plinth - 10, left: (spot.width - 28) / 2, backgroundColor: spot.tint }]}>
                  <T variant="medal" align="center" style={styles.medalText}>{index + 1}</T>
                </View>
              </View>
            </Rise>
          </View>
        );
      })}
    </LandscapeHero>
  );
}

/**
 * S01, S30: the viewer's place on a mint card: the rank, portrait, name and "YOU", what to do next and the points,
 * with the way to the next place underneath when there is one.
 */
export function PinnedPlace({ rank, name, look, line, points, progress, testID, accessibilityLabel, style, leading, guild = false, tone = "mint" }: {
  /** S06, S10: lavender while the place waits for players or for review. */
  tone?: "mint" | "lavender";
  rank: string;
  name: string;
  look: Look | Record<string, unknown> | null;
  /** S03: the guild's crest in place of the portrait. */
  leading?: ReactNode;
  /** S03: "Heron | Your guild" in place of the YOU badge. */
  guild?: boolean;
  line: string;
  points: number;
  /** Share of the points needed for the next place, 0 to 1; none for the leader or a private place. */
  progress?: number | null;
  testID?: string;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.pinned, progress != null && styles.pinnedTrack, tone === "lavender" && styles.lavender, style]} testID={testID} accessible accessibilityRole="summary"
      accessibilityLabel={accessibilityLabel}>
      <T variant="pinnedFigure" align="center" style={[styles.ink, styles.pinnedRank]}>{rank}</T>
      <View style={leading ? styles.pinnedCrest : styles.pinnedPortrait}>
        {leading ?? <PlayerPortrait look={normalizeAvatar(look ?? {})} size={40} well={journeys.portraitWell} />}
      </View>
      <View style={styles.pinnedText}>
        {guild ? (
          <View style={styles.pinnedNameRow}>
            <T variant="pinnedGuild" numberOfLines={1} style={[styles.ink, styles.shrink]}>{name}</T>
            <View style={styles.inkDivider} />
            <T variant="pinnedGuild" numberOfLines={1} style={[styles.ink, styles.keep]}>Your guild</T>
          </View>
        ) : (
          <View style={styles.pinnedNameRow}>
            <T variant="pinnedName" numberOfLines={1} style={[styles.ink, styles.shrink]}>{name}</T>
            <View style={styles.you}><T variant="youBadge" align="center" style={{ color: tone === "lavender" ? journeys.lavender : journeys.mint }}>YOU</T></View>
          </View>
        )}
        <T variant="pinnedLine" numberOfLines={1} style={[styles.ink, styles.pinnedLine]}>{line}</T>
      </View>
      <View style={styles.pinnedPoints}>
        <T variant="pinnedFigure" align="right" style={styles.ink}>{points}</T>
        <T variant="pinnedUnit" align="right" style={[styles.ink, styles.pinnedUnit]}>PTS</T>
      </View>
      {progress != null ? (
        <View style={styles.track} testID={testID ? testID + "-progress" : undefined}>
          <View style={[styles.progress, { width: `${Math.round(Math.min(1, Math.max(0, progress)) * 1000) / 10}%` }]} />
        </View>
      ) : null}
    </View>
  );
}

/** S01: a player around you: place, portrait, name and points, opening their profile when you may see it. */
export function StandingRow({ rank, name, look, points, onOpen, detail, detailTone = "textSecondary", detailColor, note, testID, style, leading }: {
  rank: number | string;
  name: string;
  look: Look | Record<string, unknown> | null;
  /** S03: a guild's crest in place of the portrait. */
  leading?: ReactNode;
  /** S23: the movement colour ("Moving up" in mint, "Moving down" in coral). */
  detailColor?: string;
  points: number;
  /** Absent across a block and for yourself: no chevron and no profile (SCOREBOARD-27). */
  onOpen?: () => void;
  /** S30: "3rd place", "4 pts behind you". */
  detail?: string;
  detailTone?: "textSecondary" | "textAccent";
  /** Spoken after the detail, e.g. the points to pass (S30). */
  note?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const label = [`${rank}, ${name}, ${points} points`, detail, note].filter(Boolean).join(", ");
  const content = (
    <>
      <T variant="standingRank" tone="textSecondary" align="center" style={styles.rowRank}>{rank}</T>
      <View style={leading ? styles.rowCrest : styles.rowPortrait}>
        {leading ?? <PlayerPortrait look={normalizeAvatar(look ?? {})} size={36} well={journeys.rule} />}
      </View>
      <View style={styles.rowMain}>
        <View style={styles.rowText}>
          <T variant="standingName" numberOfLines={1} style={detail ? styles.nameOver : null}>{name}</T>
          {detail ? <T variant="roundMeta" tone={detailTone} numberOfLines={1} style={detailColor ? { color: detailColor } : null}>{detail}</T> : null}
        </View>
        <T variant="standingPoints" style={styles.rowPoints}>{`${points} pts`}</T>
        {onOpen ? <Icon name="chevronRight" size={16} color={color.textSecondary} /> : <View style={styles.rowChevron} />}
      </View>
    </>
  );
  if (!onOpen) return <View testID={testID} style={[styles.row, style]} accessible accessibilityLabel={label}>{content}</View>;
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} accessibilityHint="Opens profile" onPress={onOpen}
      style={({ pressed }) => [styles.row, style, pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
}

/** S36: "Join the standings" on its highlight and the plain "Visibility settings" row. */
export function StandingsLink({ icon, title, onPress, highlight = false, testID, value, height, style }: {
  icon: IconName; title: string; onPress: () => void; highlight?: boolean; testID?: string;
  /** S03: "18 pts" before the chevron. */
  value?: string;
  /** The frame row's height; a highlight is drawn 2 pt shorter, centred in it. */
  height?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const size = height ? (highlight ? { height: height - 2 } : { height }) : null;
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={value ? `${title}, ${value}` : title} onPress={onPress}
      style={({ pressed }) => [styles.link, highlight ? styles.linkHighlight : styles.linkRuled, size, style, pressed && styles.pressed]}>
      <Icon name={icon} size={20} color={highlight ? color.success : color.textSecondary} />
      <T variant="link" tone={highlight ? "textSuccess" : "textPrimary"} style={styles.linkTitle} numberOfLines={1}>{title}</T>
      {value ? <T variant="linkValue" tone={highlight ? "textSuccess" : "textSecondary"} style={styles.linkValue}>{value}</T> : null}
      <Icon name="chevronRight" size={16} color={color.textSecondary} />
      {highlight ? null : <View style={styles.linkRule} />}
    </Pressable>
  );
}

/**
 * S06, S08, S09, S12, S28: a standings state under the area header: the landscape with its round symbol, a title and
 * one centred line; the caller adds the way forward.
 */
export function StandingsState({ source, icon, iconColor = journeys.lavender, title, line, testID, children }: {
  source: ImageSourcePropType;
  icon: IconName;
  iconColor?: string;
  title: string;
  line: string;
  testID?: string;
  children?: ReactNode;
}) {
  return (
    <View testID={testID} style={styles.state}>
      <LandscapeHero source={source} height={204} fadeTop={77.5} fadeBottom={102} icon={icon} mark={72} markTop={103} iconSize={34} iconColor={iconColor} />
      <T variant="standingsStateTitle" align="center" accessibilityRole="header" numberOfLines={1} style={styles.stateTitle}>{title}</T>
      <View style={styles.stateLine}>
        <T variant="explanation" tone="textSecondary" align="center">{line}</T>
      </View>
      {children}
    </View>
  );
}

/** S31: a fresh read: the landscape with a spinner, "Loading standings…" and three placeholder rows. */
export function StandingsLoading() {
  return (
    <View testID="standings-loading" accessibilityLabel="Loading standings" style={styles.loading}>
      <LandscapeHero source={BACKDROP_STILLS.sunward} height={236} fadeTop={89.7} fadeBottom={118} mark={68} markTop={123}
        markContent={<ActivityIndicator color={journeys.mint} />} />
      <T variant="explanation" tone="textSecondary" align="center" style={styles.loadingLine}>Loading standings…</T>
      {[131, 118, 105].map((width, i) => (
        <View key={width} style={[styles.skeleton, !i && styles.skeletonFirst]}>
          <View style={styles.skeletonPortrait} />
          <View style={[styles.skeletonBar, { width }]} />
          <View style={styles.skeletonScore} />
        </View>
      ))}
    </View>
  );
}

/** S07: you're hidden from this board; Settings changes it. */
export function HiddenLine({ scope, onPress }: { scope: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`Hidden from ${scope}. Change in Settings`} onPress={onPress}
      style={({ pressed }) => [styles.hidden, pressed && styles.pressed]} testID="standings-hidden">
      <Icon name="hide" size={17} color={color.textSecondary} />
      <T variant="hiddenLine" tone="textSecondary" style={styles.hiddenText} numberOfLines={1}>{`Hidden from ${scope}`}</T>
      <T variant="hiddenLine" tone="textSuccess" style={styles.hiddenAction}>Change in Settings</T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  lavender: { backgroundColor: journeys.lavender },
  // S06: the landscape at 241 (16 under the header), the title at 450, the line at 500 (80 pt box).
  state: { marginTop: 16 },
  stateTitle: { marginTop: 5, height: 52, marginHorizontal: -6 },
  stateLine: { minHeight: 80, marginHorizontal: 2, marginTop: -2, justifyContent: "center" },
  // S31: the landscape at 228, the line at 448, placeholders every 75 pt from 535.
  loading: { marginTop: 66 },
  loadingLine: { marginTop: -16, height: 32, lineHeight: 32 },
  skeleton: { height: 40, marginTop: 35, flexDirection: "row", alignItems: "center" },
  skeletonFirst: { marginTop: 55 },
  skeletonPortrait: { marginLeft: 9, width: 40, height: 40, borderRadius: 20, backgroundColor: journeys.surface },
  skeletonBar: { marginLeft: 19, height: 18, borderRadius: 8, backgroundColor: journeys.surface },
  skeletonScore: { marginLeft: "auto", marginRight: 9, width: 70, height: 18, borderRadius: 8, backgroundColor: journeys.surface },
  // S07: 40 pt at 551, the symbol at 24, the action ending at 366.
  hidden: { height: 40, marginTop: 9, flexDirection: "row", alignItems: "center", paddingLeft: 4, paddingRight: 4 },
  hiddenText: { flex: 1, marginLeft: 8 },
  hiddenAction: { marginLeft: 8 },
  shrink: { flexShrink: 1 },
  keep: { flexShrink: 0 },
  pressed: { opacity: 0.65 },
  ink: { color: journeys.onAccent },
  // S01: the tabs at 108 (labels 38 tall, the mark 3 pt at 148), the baseline at 150 across the screen.
  tabs: { height: 44, marginTop: -5, marginHorizontal: -20, paddingHorizontal: 10, flexDirection: "row" },
  baseline: { position: "absolute", left: 0, right: 0, top: 42, height: 1, backgroundColor: journeys.rule },
  tab: { flex: 1, height: 44, alignItems: "center" },
  tabMark: { position: "absolute", top: 40, width: 70, height: 3, borderRadius: 2, backgroundColor: color.success },
  tabsPair: { paddingHorizontal: 5 },
  tabMarkPair: { width: 96 },
  // S01: the area at 162 (32 pt), the round line at 198, the filter 141 × 42 at 168 from x 230.
  area: { flexDirection: "row", alignItems: "flex-start", height: 63, zIndex: 3 },
  areaText: { flex: 1, minWidth: 0 },
  areaName: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", height: 32, maxWidth: "100%" },
  roundLine: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4, height: 21 },
  filter: { marginTop: 6, marginRight: -1 },
  // S01: the landscape at 225, edge to edge, 240 tall; the places stand on plinths ending at 234.
  podium: { marginTop: 0 },
  place: { position: "absolute", top: 0, height: 237 },
  placeArt: { height: 237 },
  crown: { position: "absolute", top: 5, alignSelf: "center" },
  plinth: { position: "absolute", left: 0, right: 0, borderRadius: 8, overflow: "hidden", alignItems: "center", paddingTop: 20 },
  plinthEdge: { position: "absolute", top: 0, left: 1, right: 1, height: 3, borderRadius: 2 },
  placeName: { height: 22, alignSelf: "stretch", paddingHorizontal: 4 },
  medal: { position: "absolute", width: 28, height: 25, borderRadius: 8 },
  medalText: { color: journeys.onAccent, marginTop: -1 },
  // S01: 358 × 88 (70 without the track) from x 16; the rank in a 52 pt column, the portrait at 54, the text at 106.
  pinned: {
    height: 70,
    marginHorizontal: -4,
    borderRadius: 17,
    backgroundColor: color.success,
    flexDirection: "row",
  },
  pinnedTrack: { height: 88 },
  pinnedRank: { position: "absolute", left: 3, top: 7, width: 52, height: 54, lineHeight: 54 },
  pinnedPortrait: { position: "absolute", left: 54, top: 13 },
  pinnedCrest: { position: "absolute", left: 54, top: 12, width: 42, height: 42, alignItems: "center" },
  inkDivider: { width: 1, height: 15, marginHorizontal: 3.5, backgroundColor: journeys.onAccent, opacity: 0.52 },
  pinnedText: { position: "absolute", left: 106, right: 70, top: 11 },
  pinnedNameRow: { flexDirection: "row", alignItems: "center", gap: 7, height: 23 },
  you: { width: 38, height: 20, borderRadius: 5, backgroundColor: journeys.onAccent },
  pinnedLine: { marginTop: 0 },
  pinnedPoints: { position: "absolute", right: 17, top: 8, alignItems: "flex-end" },
  pinnedUnit: { marginTop: -5, marginRight: -1 },
  track: { position: "absolute", left: 16, right: 16, top: 68, height: 6, borderRadius: 4, backgroundColor: "#14182133", overflow: "hidden" },
  progress: { height: 6, borderRadius: 4, backgroundColor: journeys.onAccent },
  // S01: rows of 60 from x 16; the rank in 44, the portrait at 55, the name at 106, a rule from 106.
  row: { height: 60, marginHorizontal: -4, flexDirection: "row", alignItems: "center" },
  rowRank: { width: 44, lineHeight: 60 },
  rowPortrait: { marginLeft: 11, width: 36 },
  rowCrest: { marginLeft: 10, width: 38, height: 38, alignItems: "center" },
  rowMain: { flex: 1, alignSelf: "stretch", marginLeft: 15, flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderBottomColor: journeys.rule },
  rowText: { flex: 1, minWidth: 0 },
  nameOver: { lineHeight: 24 },
  rowPoints: { marginLeft: 8 },
  rowChevron: { width: 16 },
  // S36: 57 and 56 pt rows from x 20; the highlight 362 wide from x 14.
  link: { flexDirection: "row", alignItems: "center", gap: 15, paddingLeft: 6, paddingRight: 0 },
  linkHighlight: { height: 55, marginTop: 1, marginBottom: 1, marginHorizontal: -6, paddingLeft: 12, paddingRight: 6, borderRadius: 14, backgroundColor: journeys.surface },
  linkRuled: { height: 56, marginTop: 5 },
  linkRule: { position: "absolute", left: 41, right: 1, bottom: 0, height: 1, backgroundColor: journeys.rule },
  linkTitle: { flex: 1 },
  linkValue: { marginRight: -7 },
});
