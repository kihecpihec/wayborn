// A player's camp (design/places profile 01 to 08 and 18, activity 23 to 26): their backdrop, tent, honor shelf, character
// and pet. The same camp for its owner and for everyone who visits it.
import { useEffect, useState, type ReactNode } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { useIsFocused } from "expo-router";
import { normalizeAvatar } from "../avatar/appearance";
import type { Wearing } from "../avatar/sprites";
import type { Palettes } from "../avatar/character";
import { Emblem, isEmblem } from "../guild/parts";
import { LivingPet } from "../pets/PetArt";
import { knownPet } from "../pets/art";
import { honorName, titleName } from "../progression/model";
import type { BackdropId } from "../progression/rules";
import { CharacterShowcase, knownBackdrop } from "../showcase/CharacterShowcase";
import { SYMBOL_ICONS } from "../showcase/sources.generated";
import { useRecording } from "../WalkSession";
import { AppText, FlatRow, Icon, Tap, color, haptics, places, useReduceMotion, usePlaceTheme, type FlatRowProps, type IconName } from "../ui";
import { pixelated } from "./Paper";
import { useSceneScale, type PlaceArt } from "./PlaceScreen";

/** Where the words under a camp start, in the frame. */
export const UNDER_CAMP = 416;

const scenes: Record<BackdropId, { source: ImageSourcePropType; above: string; flag: ImageSourcePropType }> = {
  sunward: { source: require("../../assets/places/activity/camp-sunward.png"), above: "#273369", flag: require("../../assets/places/profile/flag-sunward.png") },
  beacon: { source: require("../../assets/places/activity/camp-beacon.png"), above: "#11193e", flag: require("../../assets/places/profile/flag-beacon.png") },
  frost: { source: require("../../assets/places/activity/camp-frost.png"), above: "#101635", flag: require("../../assets/places/profile/flag-frost.png") },
  bloom: { source: require("../../assets/places/activity/camp-bloom.png"), above: "#3b4151", flag: require("../../assets/places/profile/flag-bloom.png") },
  harvest: { source: require("../../assets/places/activity/camp-harvest.png"), above: "#2f5178", flag: require("../../assets/places/profile/flag-harvest.png") },
  hollow: { source: require("../../assets/places/activity/camp-hollow.png"), above: "#0c0c22", flag: require("../../assets/places/profile/flag-hollow.png") },
};
const pieces = {
  shelf: require("../../assets/places/profile/shelf.png"),
  trail: require("../../assets/places/profile/trail.png"),
  lantern: require("../../assets/places/profile/lantern-dim.png"),
  petShadow: require("../../assets/places/activity/shadow-pet.png"),
} satisfies Record<string, ImageSourcePropType>;
/** The four places on the shelf, filled in the order the honors were earned. */
const spots = [[13, 207], [74, 207], [13, 275], [74, 275]] as const;

export type CampLife = {
  look: Wearing & { palettes?: Palettes };
  backdrop?: string | null;
  /** Honor keys. null: no shelf at all, as others see the camp of someone without honors. */
  shelf: readonly string[] | null;
  pet?: string | null;
  /** The pet is out: its trail leads off instead. Only its own player ever sees this. */
  away?: boolean;
};

/** The camp as a scene. `anchor`: the frame's y of the header's lower edge, 100 or 144 with a switch. */
export function campArt(life: CampLife, anchor = 100): PlaceArt {
  const { source, above } = scenes[knownBackdrop(life.backdrop)];
  return { source, above, width: 392, height: 424, anchor, scrolls: true, children: () => <Life {...life} /> };
}
/** Ground nobody camps on. */
export const clearing: PlaceArt = { source: require("../../assets/places/activity/camp-gone.png"), above: "#101635", width: 392, height: 424, anchor: 100, scrolls: true };

const at = (scale: number, left: number, top: number, width: number, height: number) =>
  ({ position: "absolute" as const, left: left * scale, top: top * scale, width: width * scale, height: height * scale });

const TICK_MS = 150;
/** The flag waves every 600 ms and the lantern flickers about every 3 seconds, while the camp is on screen. */
function useCampMotion() {
  const moving = [useIsFocused(), !useReduceMotion(), !useRecording()].every(Boolean);
  const [state, setState] = useState({ flag: false, dim: false });
  useEffect(() => {
    if (!moving) return;
    let tick = 0;
    const timer = setInterval(() => {
      tick = (tick + 1) % 40;
      const next = { flag: Math.floor(tick / 4) % 2 === 1, dim: tick % 20 === 0 || tick % 20 === 2 };
      setState((old) => (old.flag === next.flag && old.dim === next.dim ? old : next));
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [moving]);
  return moving ? state : { flag: false, dim: false };
}

function Life({ look, backdrop, shelf, pet, away = false }: CampLife) {
  const scale = useSceneScale();
  const { flag, dim } = useCampMotion();
  const piece = (source: ImageSourcePropType, box: readonly [number, number, number, number], shown = true) => (
    <Image source={source} resizeMode="stretch" accessibilityIgnoresInvertColors style={[at(scale, ...box), pixelated, !shown && styles.gone]} />
  );
  return (
    <>
      {piece(scenes[knownBackdrop(backdrop)].flag, [291, 128, 36, 24], flag)}
      {piece(pieces.lantern, [283, 212, 20, 24], dim)}
      {shelf ? piece(pieces.shelf, [3, 200, 140, 152]) : null}
      {shelf?.slice(0, 4).map((key, i) => (
        <Image key={key} source={honorArt(key)} resizeMode="stretch" accessibilityIgnoresInvertColors style={[at(scale, spots[i][0], spots[i][1], 60, 60), pixelated]} />
      ))}
      <Figure look={look} x={191} feet={388} />
      {away ? piece(pieces.trail, [263, 372, 128, 24]) : knownPet(pet) ? (
        <>
          {piece(pieces.petShadow, [251, 372, 92, 20])}
          <LivingPet art="big" cell={4 * scale} style={{ position: "absolute", left: 241 * scale, top: 276 * scale }} />
        </>
      ) : null}
    </>
  );
}

export const honorArt = (key: string) => SYMBOL_ICONS[key.startsWith("trial:") ? "triple_compass" : key.split(":")[0]];

/** A character standing in a scene, with the quiet effects of what they wear. `x` is their middle, both in frame points. */
export function Figure({ look, x, feet, entrance = null }: { look: CampLife["look"]; x: number; feet: number; entrance?: string | null }) {
  const scale = useSceneScale();
  const cell = 4 * scale;
  return (
    <View style={{ position: "absolute", left: x * scale - 21 * cell, top: feet * scale - 34 * cell, width: 42 * cell }}>
      <CharacterShowcase look={normalizeAvatar(look)} scenery={false} height={34 * cell} footInset={0} cell={cell} entrance={entrance} />
    </View>
  );
}

/**
 * What stands on the shelf, for assistive technology: the picture itself is silent. Placed over the scene, so `headerEnd`
 * is the frame's y of the header's lower edge.
 */
export function ShelfLabel({ shelf, headerEnd = 100, box = [3, 200, 140, 152] }: { shelf: readonly string[]; headerEnd?: number; box?: readonly [number, number, number, number] }) {
  const scale = useSceneScale();
  return (
    <View testID="honor-shelf" accessible accessibilityRole="image" pointerEvents="none" style={at(scale, box[0], box[1] - headerEnd, box[2], box[3])}
      accessibilityLabel={shelf.length ? `Honors: ${shelf.map(honorName).join(", ")}` : "Honor shelf, empty"} />
  );
}

/** The title a player chose, under their name. Everyone who visits reads it. */
export function CampTitle({ title, visit = false }: { title: string | null | undefined; visit?: boolean }) {
  const scale = useSceneScale();
  const name = titleName(title);
  return name ? (
    <View testID="camp-title" accessible accessibilityLabel={`Title: ${name}`} pointerEvents="none" style={[styles.tag, styles.tagPlain, styles.titleTag, { top: 6 * scale, left: visit ? 53 : 20 }]}>
      <AppText variant="petTag" tone="textAccent" chrome numberOfLines={1}>{name}</AppText>
    </View>
  ) : null;
}

/**
 * The pet's name over it. For its player the name and the pet are one button; a trip shows its remaining time instead.
 * Visitors read the name only.
 */
export function PetTag({ name, onPress, trip, headerEnd = 100 }: { name: string; onPress?: () => void; trip?: string; headerEnd?: number }) {
  const scale = useSceneScale();
  const box = trip ? at(scale, 212, 326 - headerEnd, 178, 66) : at(scale, onPress ? 232 : 229, 244 - headerEnd, 158, 140);
  const words = (
    <View style={[styles.tag, !onPress && styles.tagPlain]}>
      <AppText variant="petTag" chrome numberOfLines={1} style={styles.shrink}>{trip ?? name}</AppText>
      {onPress ? <Icon name="chevronRight" size={14} color={color.textSecondary} /> : null}
    </View>
  );
  if (!onPress) return <View testID="camp-pet" accessible accessibilityRole="image" accessibilityLabel={`Pet: ${name}`} pointerEvents="none" style={[box, styles.tagRow]}>{words}</View>;
  return (
    <Tap testID="camp-pet" press="control" accessibilityRole="button" accessibilityLabel={trip ? `${name}: ${trip}` : name} accessibilityHint="Opens your unicorn"
      onPress={() => {
        haptics.selection();
        onPress();
      }} style={[box, styles.tagRow]}>
      {words}
    </Tap>
  );
}

export type Fact = { key: string; mark: (size: number) => ReactNode; text: string; label: string; testID: string; kind: string; quiet?: boolean; hint?: string; onPress?: () => void };

export const guildMark = (emblem: string) => function GuildMark(size: number) {
  return isEmblem(emblem) ? <Emblem id={emblem} width={size} /> : <Icon name="shield" size={size} color={color.textPrimary} />;
};

/** Guild, league and the rest under the camp: side by side, or one under the other with their kind at large text sizes. */
export function CampFacts({ facts, large = false }: { facts: readonly Fact[]; large?: boolean }) {
  const place = usePlaceTheme();
  return (
    <View style={large ? styles.factsLarge : [styles.facts, { gap: facts.length > 2 ? 7 : 8 }]} testID={large ? "camp-facts-large" : undefined}>
      {facts.map(({ key, mark, text, label, testID, kind, quiet, hint, onPress }) => (
        <Tap key={key} testID={testID} press="control" disabled={!onPress} accessibilityRole={onPress ? "button" : "text"} accessibilityLabel={label} accessibilityHint={hint}
          onPress={() => {
            haptics.selection();
            onPress?.();
          }}
          style={[large ? styles.factLarge : styles.fact, { backgroundColor: place?.surface }]}>
          {large ? <View style={styles.markLarge}>{mark(30)}</View> : mark(22)}
          <AppText variant="rowTitle" chrome={!large} numberOfLines={1} tone={quiet ? "textSecondary" : "textPrimary"} style={large ? styles.grow : styles.shrink}>{text}</AppText>
          {large ? (
            <>
              <AppText variant="pairLabel" tone="textSecondary">{kind}</AppText>
              {onPress ? <Icon name="chevronRight" size={20} color={place?.textSecondary ?? color.textSecondary} /> : null}
            </>
          ) : null}
        </Tap>
      ))}
    </View>
  );
}

/** A row that opens something, as the camp draws them: 48 pt, the icon at the margin and the title 35 pt in. */
export function PlaceRow({ icon, height = 48, value, valueTone = "textSecondary", ...row }: Omit<FlatRowProps, "icon" | "leading" | "trailing" | "ruled" | "small"> & { icon: IconName }) {
  const place = usePlaceTheme();
  return <FlatRow {...row} accessibilityLabel={row.accessibilityLabel ?? [row.title, value].filter(Boolean).join(", ")}
    trailing={value ? <AppText variant="headNote" tone={valueTone} align="right" style={styles.rowValue}>{value}</AppText> : undefined}
    ruled small height={height} ruleInset={35} leading={<Icon name={icon} size={21} color={place?.icon ?? color.textSecondary} />} />;
}

/** The ground colour below a camp. */
export const campGround = places.dusk;

const styles = StyleSheet.create({
  gone: { opacity: 0 },
  rowValue: { flexShrink: 1, marginLeft: 12, marginRight: 10 },
  tagRow: { alignItems: "center" },
  tag: { maxWidth: "100%", minHeight: 30, borderRadius: 15, flexDirection: "row", alignItems: "center", gap: 4, paddingLeft: 16, paddingRight: 12, backgroundColor: places.dusk },
  tagPlain: { paddingRight: 16 },
  titleTag: { position: "absolute", maxWidth: 250 },
  shrink: { flexShrink: 1 },
  grow: { flex: 1 },
  // The facts at 416, 44 high; at large text sizes 60 high and 6 apart.
  facts: { flexDirection: "row" },
  fact: { flex: 1, minHeight: 44, borderRadius: 14, flexDirection: "row", gap: 8, paddingHorizontal: 10, alignItems: "center", justifyContent: "center" },
  factsLarge: { gap: 6 },
  factLarge: { minHeight: 60, borderRadius: 14, flexDirection: "row", gap: 12, paddingHorizontal: 14, alignItems: "center" },
  markLarge: { width: 38, alignItems: "center" },
});
