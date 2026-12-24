import { useEffect, useState, type ReactNode } from "react";
import { Animated, Image, StyleSheet, View } from "react-native";
import { AppText as T, AvatarPortrait, FlatRow, Icon, color as c, journeys, palette, radius, ListGroup, Tap, usePlaceTheme, type IconName } from "../ui";
import { PlayerPortrait } from "../social/parts";
import { Emblem } from "../guild/parts";
import { composedLargeUri, faceUri } from "../avatar/spriteUris";
import { dawn, dusk, crown } from "./art";
import type { EmblemId } from "../guild/types";
export type Entry = {
  name: string;
  score: number;
  rank?: number;
  emblem?: EmblemId;
  look?: object | null;
  mine?: boolean;
  detail?: string;
};

export const row = { flexDirection: "row", alignItems: "center", gap: 12 } as const;
export const center = { alignItems: "center", justifyContent: "center" } as const;
export const points = (n: number) => n.toLocaleString("en") + " pts";
export function WardrobeStage({height,children}: {height:number; children:ReactNode}) {
  return (
    <View style={[center, {height, overflow:"hidden", borderRadius:22}]}>
      <Image
        source={require("../../assets/ui/stage-wardrobe.png")}
        style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]}
        resizeMode="stretch"
      />
      {children}
    </View>
  );
}

export function Rise({
  children,
  delay = 0,
  still = false,
}: {
  children: ReactNode;
  delay?: number;
  still?: boolean;
}) {
  const [value] = useState(() => new Animated.Value(still ? 1 : 0));
  useEffect(() => {
    if (still) {
      value.setValue(1);
      return;
    }
    const motion = Animated.timing(value, { toValue: 1, delay, duration: 420, useNativeDriver: false });
    motion.start();
    return () => motion.stop();
  }, [value, delay, still]);
  return (
    <Animated.View
      style={{
        opacity: value,
        transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}
export function Scene({
  children,
  night = false,
  height = 200,
}: {
  children?: ReactNode;
  night?: boolean;
  height?: number;
}) {
  return (
    <View style={{ height, overflow: "hidden", borderRadius: radius.card, backgroundColor: c.backgroundDeep }}>
      <Image source={{ uri: night ? dusk : dawn }} resizeMode="stretch" style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}
/** The season's landscape card (design/journeys F01, F02, F04, 52, F05, F14): 354 × 173, 19 pt corners. */
export function SeasonHero({ night = false, style }: { night?: boolean; style?: object }) {
  const [width, setWidth] = useState(354);
  // The 160 × 96 art fills the width and is cropped top and bottom, as in the frames.
  const height = (width * 96) / 160;
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[{ height: 173, marginHorizontal: -2, overflow: "hidden", borderRadius: 19, backgroundColor: c.backgroundDeep }, style]}
    >
      <Image
        source={{ uri: night ? dusk : dawn }}
        resizeMode="stretch"
        style={[{ position: "absolute", left: 0, width, height, top: (173 - height) / 2 }, { imageRendering: "pixelated" } as object]}
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}
/**
 * A place in a race (design/journeys 52, F05 to F07): the rank in a 44 pt column, a 38 pt crest or 36 pt portrait,
 * the name over "Your guild" or "You" in mint, and the points, ruled from the name.
 */
export function RankRow({ entry, place: at, note }: { entry: Entry; place: number; note?: string | null }) {
  const place = usePlaceTheme();
  const sub = entry.mine ? (entry.emblem ? "Your guild" : "You") : null;
  const label = [entry.rank ? "#" + entry.rank : null, entry.name, sub, points(entry.score), note].filter(Boolean).join(", ");
  return (
    <View style={styles.rank} accessible accessibilityLabel={label}>
      <T variant="pairValue" tone="textSecondary" align="center" style={styles.rankNumber}>
        {entry.rank ?? at}
      </T>
      <View style={styles.rankArt}>
        {entry.emblem ? (
          <Emblem id={entry.emblem} width={32} />
        ) : (
          <PlayerPortrait look={entry.look ?? null} size={36} well={entry.mine ? journeys.portraitWell : undefined} />
        )}
      </View>
      <View style={styles.rankText}>
        <T variant="rowLabel" numberOfLines={1} style={styles.rankName}>
          {entry.name}
        </T>
        {sub ? (
          <T variant="rowNote" tone="textSuccess" style={styles.rankSub}>
            {sub}
          </T>
        ) : null}
      </View>
      <T variant="cutoffValue" style={styles.rankPoints}>
        {points(entry.score)}
      </T>
      <View style={[styles.rankRule, place && { backgroundColor: place.separator }]} />
    </View>
  );
}
/** A member's share of the guild total (design/journeys F08): 42 pt portrait, name and points in a 74 pt row. */
export function ContributionRow({ name, look, score, mine }: { name: string; look: object | null | undefined; score: number; mine: boolean }) {
  return (
    <FlatRow
      ruled
      small
      height={74}
      title={name}
      accessibilityLabel={[name, mine ? "You" : null, points(score)].filter(Boolean).join(", ")}
      leading={<PlayerPortrait look={look ?? null} well={mine ? journeys.portraitWell : undefined} />}
      trailing={
        <T variant="headNote" tone={mine ? "textSuccess" : "textPrimary"} style={styles.contributionPoints}>
          {points(score)}
        </T>
      }
    />
  );
}
export function Sprite({ entry, size = 32, full = false }: { entry: Entry; size?: number; full?: boolean }) {
  if (entry.emblem) return <Emblem id={entry.emblem} width={size} />;
  return full ? (
    <Image source={{ uri: composedLargeUri(entry.look) }} style={{ width: size, height: (size * 26) / 21 }} />
  ) : (
    <AvatarPortrait size={size} source={{ uri: faceUri(entry.look) }} />
  );
}
export function LinkRow({
  title,
  detail,
  icon,
  onPress,
  leading,
  extra,
}: {
  title: string;
  detail?: string;
  icon?: IconName;
  onPress: () => void;
  leading?: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <Tap
      accessibilityRole="button"
      onPress={onPress}
      style={[row, { minHeight: 60, paddingHorizontal: 14, paddingVertical: 10 }]}
    >
      {leading ?? (icon && <Icon name={icon} color={c.textSecondary} />)}
      <View style={{ flex: 1 }}>
        <T variant="cardTitle">{title}</T>
        {detail && (
          <T variant="subtitle" tone="textSecondary">
            {detail}
          </T>
        )}
      </View>
      {extra}
      <Icon name="chevronRight" size={18} color={c.textSecondary} />
    </Tap>
  );
}
export function RankList({ entries, offset = 0 }: { entries: Entry[]; offset?: number }) {
  return (
    <ListGroup>
      {entries.map((entry, i) => (
        <View
          key={i + ":" + entry.name}
          style={[
            row,
            { paddingHorizontal: 14, minHeight: 56, backgroundColor: entry.mine ? c.successTint : undefined },
          ]}
        >
          <T
            variant="level"
            align="center"
            style={{ width: 22 }}
            tone={entry.mine ? "textSuccess" : "textSecondary"}
          >
            {entry.rank ?? i + offset + 1}
          </T>
          <Sprite entry={entry} size={entry.emblem ? 24 : 34} />
          <View style={{ flex: 1 }}>
            <T variant="cardTitle">
              {entry.name}
              {entry.mine ? " · You" : ""}
            </T>
            {offset === 0 && entry.emblem && entry.score > 0 && entries[0].score > 0 && (
              <View style={{height:4, marginTop:5, backgroundColor:c.strokeGlass, borderRadius:2, overflow:"hidden"}}>
                <View style={{height:4,width:`${Math.min(100,entry.score / entries[0].score * 100)}%`,backgroundColor:entry.mine?c.success:c.textSecondary}}/>
              </View>
            )}
            {entry.detail && (
              <T tone="textSecondary" variant="captionStrong">
                {entry.detail}
              </T>
            )}
          </View>
          <T variant="level">{points(entry.score)}</T>
        </View>
      ))}
    </ListGroup>
  );
}
// A stepped stone plinth with a metal lip and an inset rank.
function Plinth({ place }: { place: number }) {
  const metal = [c.accent, palette.fog, palette.goldDeep][place - 1];
  return (
    <View style={{ alignItems: "center", marginTop: 4 }}>
      <View
        style={{ height: 6, width: 88, backgroundColor: metal, borderBottomWidth: 2, borderColor: c.shadowSheet }}
      />
      <View
        style={{
          height: [50, 32, 25][place - 1],
          width: 80,
          backgroundColor: c.surfaceCard,
          borderLeftWidth: 5,
          borderRightWidth: 5,
          borderLeftColor: c.strokeSheet,
          borderRightColor: c.shadowGlass,
          alignItems: "center",
        }}
      >
        {[0, 1].map((side) => (
          <View key={side} style={{ position: "absolute", top: 6, [side ? "right" : "left"]: 4, gap: 3 }}>
            <View style={{ width: 8, height: 3, backgroundColor: c.strokeSheet }} />
            <View style={{ width: 4, height: 3, backgroundColor: c.shadowGlass }} />
          </View>
        ))}
        <T variant={place === 1 ? "title" : "goalLevel"} style={{ color: metal }}>
          {place}
        </T>
      </View>
    </View>
  );
}
export function Podium({ entries, still, night = false }: { entries: Entry[]; still: boolean; night?: boolean }) {
  // The caller renders the remaining rows separately, starting at offset three.
  const leaders = entries.slice(0, 3);
  if (leaders.length < 3 || leaders.some((entry, i) => (entry.rank ?? i + 1) !== i + 1)) {
    return <RankList entries={leaders} />;
  }
  return (
    <View style={{ gap: 6 }}>
      <Scene night={night} height={206}>
        {night && <Glints still={still} />}
        <View
          style={{
            ...StyleSheet.absoluteFill,
            flexDirection: "row",
            alignItems: "flex-end",
            paddingHorizontal: 10,
          }}
        >
          {[1, 0, 2].map((i) => (
            <View key={i} style={{ flex: 1, alignItems: "center" }}>
              <Rise still={still} delay={[320, 160, 0][i]}>
                <View style={{ alignItems: "center" }}>
                  {i === 0 && <Image source={{ uri: crown }} style={{ width: 36, height: 24, marginBottom: 4 }} />}
                  <Sprite full entry={entries[i]} size={i === 0 ? 64 : 48} />
                  <Plinth place={i + 1} />
                </View>
              </Rise>
            </View>
          ))}
        </View>
      </Scene>
      <View style={{ flexDirection: "row", paddingHorizontal: 10 }}>
        {[1, 0, 2].map((i) => (
          <View key={i} style={{ flex: 1, alignItems: "center" }}>
            <T variant="sectionHeader" tone={entries[i].mine ? "textSuccess" : "textPrimary"}>
              {entries[i].name}
            </T>
            <T variant="status" tone="textSecondary">
              {points(entries[i].score)}
            </T>
          </View>
        ))}
      </View>
    </View>
  );
}
export function Countdown({ seconds }: { seconds: number }) {
  const [at] = useState(Date.now);
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const timer = setInterval(() => setLeft(Math.max(0, seconds - Math.floor((Date.now() - at) / 1000))), 1000);
    return () => clearInterval(timer);
  }, [at, seconds]);
  return (
    <View style={{ flexDirection: "row" }}>
      {["Days", "Hours", "Minutes", "Seconds"].map((unit, i) => (
        <View key={unit} style={{ alignItems: "center", flex: 1 }}>
          <T variant="profileName" tone="textAccent">
            {String(Math.floor(left / [86400, 3600, 60, 1][i]) % [100, 24, 60, 60][i]).padStart(2, "0")}
          </T>
          <T variant="captionStrong" tone="textSecondary">
            {unit}
          </T>
        </View>
      ))}
    </View>
  );
}

// A burst frames the winning crest or newly equipped items, then settles.
export function Glints({ still }: { still: boolean }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {[
        [0.14, 0.28],
        [0.28, 0.15],
        [0.77, 0.27],
        [0.84, 0.5],
        [0.25, 0.56],
        [0.69, 0.13],
        [0.72, 0.65],
        [0.19, 0.73],
      ].map(([x, y], i) => (
        <View key={i} style={{ position: "absolute", top: `${y * 100}%`, left: `${x * 100}%` }}>
          <Rise still={still} delay={350 + i * 48}>
            <View style={{ width: 12, height: 12, ...center, transform: [{ scale: i % 2 ? 0.65 : 1 }] }}>
              <View style={{ width: 12, height: 4, backgroundColor: c.accent }} />
              <View style={{ position: "absolute", height: 12, width: 4, backgroundColor: c.accent }} />
              <View style={{ position: "absolute", height: 4, width: 4, backgroundColor: c.textPrimary }} />
            </View>
          </Rise>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rank: { flexDirection: "row", alignItems: "center", height: 60, marginHorizontal: -4 },
  rankNumber: { width: 44 },
  rankArt: { width: 38, height: 38, marginLeft: 10, alignItems: "center", justifyContent: "center" },
  rankText: { flex: 1, marginLeft: 14, justifyContent: "center" },
  rankName: { lineHeight: 24 },
  rankSub: { marginTop: -2 },
  rankPoints: { marginLeft: 8, marginRight: 27, textAlign: "right" },
  rankRule: { position: "absolute", left: 106, right: 0, bottom: 0, height: 1, backgroundColor: c.separator },
  contributionPoints: { marginRight: 1 },
});
