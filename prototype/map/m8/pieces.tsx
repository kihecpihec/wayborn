import React, { useEffect, useState, type ReactNode } from "react";
import { Animated, Image, Pressable, StyleSheet, View } from "react-native";
import {
  AppText as T,
  AvatarPortrait,
  Icon,
  color as c,
  palette,
  radius,
  ListGroup,
  type IconName,
} from "../src/ui";
import { Emblem } from "../src/guild/parts";
import { composedLargeUri, faceUri, miniUri } from "../src/avatar/spriteUris";
import { dawn, dusk, crown } from "./art";
import type { Entry } from "./fixtures";

export const row = { flexDirection: "row", alignItems: "center", gap: 12 } as const;
export const center = { alignItems: "center", justifyContent: "center" } as const;
export const points = (n: number) => n.toLocaleString("en") + " pts";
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
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        row,
        { minHeight: 60, paddingHorizontal: 14, paddingVertical: 10, opacity: pressed ? 0.65 : 1 },
      ]}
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
    </Pressable>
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

export function ResetMap({ reset, still }: { reset: boolean; still: boolean }) {
  const [visible, setVisible] = useState(!reset || !still);
  useEffect(() => {
    if (!reset || still) return;
    const timer = setTimeout(() => setVisible(false), 1200);
    return () => clearTimeout(timer);
  }, [reset, still]);
  return (
    <View style={{ height: 210, borderRadius: radius.card, overflow: "hidden" }}>
      <Image
        source={require("../assets/ui/map-style-pixel.png")}
        style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]}
        resizeMode="cover"
      />
      {visible &&
        [
          [24, 46, 104],
          [190, 18, 112],
          [118, 122, 92],
        ].map(([left, top, width], i) => (
          <View
            key={i}
            style={[
              {
                position: "absolute",
                left,
                top,
                width,
                height: 82,
                backgroundColor: [
                  palette.territoryGuildFill,
                  palette.territoryRivalFill,
                  palette.territoryMineFill,
                ][i],
                ...center,
              },
              {
                clipPath:
                  "polygon(0 26%,12% 26%,12% 10%,32% 10%,32% 0,74% 0,74% 12%,90% 12%,90% 34%,100% 34%,100% 80%,84% 80%,84% 92%,55% 92%,55% 100%,16% 100%,16% 80%,0 80%)",
              } as object,
            ]}
          >
            {i < 2 && <Emblem id={i ? "northgate" : "heron"} width={32} />}
          </View>
        ))}
      <Image
        accessibilityLabel="Your character"
        source={{ uri: miniUri({}) }}
        style={{ position: "absolute", top: 144, left: 147, width: 33, height: 38 }}
      />
      <View
        style={{
          position: "absolute",
          left: 12,
          top: 12,
          borderRadius: 20,
          paddingHorizontal: 12,
          paddingVertical: 8,
          backgroundColor: c.surfacePanel,
        }}
      >
        <T variant="chip">{reset ? (visible ? "Before reset" : "After reset") : "Season 1 · Final week"}</T>
      </View>
      <View
        style={{ position: "absolute", bottom: 0, right: 0, paddingHorizontal: 6, backgroundColor: c.surfacePanel }}
      >
        <T variant="caption">© OpenStreetMap contributors</T>
      </View>
    </View>
  );
}
