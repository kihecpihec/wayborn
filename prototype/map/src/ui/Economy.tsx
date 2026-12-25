// Coin, cosmetic and goal components (page 07 PRF-01 and COS-01..04, page 09 GOL-01..05).
// Presentational: they take display values and callbacks only.
import { useState } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";
import { AppText } from "./AppText";
import { Fill, Pop, SlidingPill, Tap, useCountTo } from "./motion";
import { haptics } from "./haptics";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { usePlaceTheme } from "./placeTheme";
import { color, radius } from "./tokens";

const art = { coin: require("../../assets/ui/coin.png") };

export function Coin({ size = 20 }: { size?: number }) {
  return <Image source={art.coin} style={{ width: size, height: size }} accessibilityIgnoresInvertColors />;
}

/** Coin balance: the coin and the figure. "–" until the server has answered once on this device. */
export function CoinBalance({
  balance,
  onPress,
  size = "regular",
  testID = "coin-balance",
}: {
  balance: number | null;
  onPress?: () => void;
  /** place: a 44 pt capsule on the place's own colour (design/places profile 01). */
  size?: "regular" | "small" | "place";
  testID?: string;
}) {
  const place = usePlaceTheme();
  const value = balance === null ? "–" : balance.toLocaleString("en");
  // A claim or a purchase counts to the new balance; assistive technology hears the exact one.
  const shown = useCountTo(balance);
  return (
    <Tap
      testID={testID}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : "text"}
      accessibilityLabel={balance === null ? "Coins not loaded yet" : `${value} coins`}
      accessibilityHint={onPress ? "Opens your coin history" : undefined}
      hitSlop={8}
      press="control"
      onPress={onPress}
      style={[styles.balance, size === "small" && styles.balanceSmall, size === "place" && [styles.balancePlace, { backgroundColor: place?.surface }]]}
    >
      <Coin size={size === "small" ? 16 : 20} />
      <AppText variant={size === "small" ? "coinSmall" : "balanceValue"} tone="textAccent" chrome style={tabular}>
        {shown === null ? "–" : shown.toLocaleString("en")}
      </AppText>
    </Tap>
  );
}

export function CoinAmount({ amount, size = 20, muted = false }: { amount: number; size?: number; muted?: boolean }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${amount} coins`}>
      <Coin size={size} />
      <AppText variant="pairValue" tone={muted ? "textTertiary" : "textAccent"} chrome>
        {amount.toLocaleString("en")}
      </AppText>
    </View>
  );
}

const TRACK_INSET = 3;
const tabular = { fontVariant: ["tabular-nums" as const] };

/** Native segmented control look (PRF-01 segments, COS category tabs). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  role = "tab",
}: {
  options: readonly { value: T; label: string; marked?: boolean; testID?: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  /** "radio" for a setting (design/journeys 63 "Friends / Private"); "tab" switches views. */
  role?: "tab" | "radio";
}) {
  const radio = role === "radio";
  const place = usePlaceTheme();
  const chosen = place && place.button !== place.surface ? { backgroundColor: place.button } : null;
  const [track, setTrack] = useState(0);
  // Divided here, so a switch that changes its options keeps the right pill.
  const width = track / options.length;
  // Six kinds of things in Customize and the Shop (design/places/characters 07): 14 pt words.
  const many = options.length > 5;
  const at = options.findIndex((option) => option.value === value);
  return (
    <View
      style={[styles.segmented, place && { backgroundColor: place.surface }]}
      accessibilityRole={radio ? "radiogroup" : "tablist"}
      accessibilityLabel={label}
      onLayout={(event) => setTrack(event.nativeEvent.layout.width - 2 * TRACK_INSET)}
    >
      {width > 0 && at >= 0 ? <SlidingPill index={at} count={options.length} width={width} style={[styles.pill, chosen]} /> : null}
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Tap
            key={option.value}
            testID={option.testID}
            accessibilityRole={radio ? "radio" : "tab"}
            accessibilityLabel={option.marked ? `${option.label}, unsaved change` : undefined}
            accessibilityState={radio ? { checked: selected } : { selected }}
            aria-selected={radio ? undefined : selected}
            aria-checked={radio ? selected : undefined}
            onPress={() => {
              haptics.selection();
              onChange(option.value);
            }}
            // Until the track is measured the chosen segment carries the pill itself.
            style={[styles.segment, many && styles.segmentMany, selected && !width && [styles.segmentSelected, chosen]]}
          >
            <AppText variant={many ? "headNote" : "segmentLabel"} tone={selected ? "textPrimary" : "textSecondary"} chrome>
              {option.label}
            </AppText>
            {option.marked ? <Pop><View style={[styles.mark, many && styles.markMany]} /></Pop> : null}
          </Tap>
        );
      })}
    </View>
  );
}

/** Capsule chip: gold for a state that matters (Preview, Equipped), glass for information. */
export function Capsule({
  label,
  icon,
  tone = "glass",
  testID,
  style,
}: {
  label: string;
  icon?: IconName;
  /** accent and success: the glass pill with coloured text (preview, level and saved-state chips). */
  tone?: "glass" | "gold" | "accent" | "success";
  testID?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const gold = tone === "gold";
  return (
    <View testID={testID} style={[styles.capsule, gold && styles.capsuleGold, style]}>
      {icon && <Icon name={icon} size={15} color={gold ? color.textOnGold : tone === "success" ? color.success : color.accent} />}
      <AppText variant="linkSmall" tone={gold ? "textOnGold" : tone === "accent" ? "textAccent" : tone === "success" ? "textSuccess" : "textPrimary"} chrome>
        {label}
      </AppText>
    </View>
  );
}

export type ItemTileState = "equipped" | "owned" | "preview" | "for_sale" | "locked" | "unaffordable";

/** Inventory slot: equipped (green check), owned, preview (gold), locked (dashed). */
export function ItemTile({
  source,
  name,
  caption,
  state,
  onPress,
  size = "regular",
  testID,
}: {
  source: ImageSourcePropType;
  name: string;
  caption?: string;
  state: ItemTileState;
  onPress?: () => void;
  /** small: Customize and PRF-01 rows, name read by screen readers only. */
  size?: "regular" | "small";
  testID?: string;
}) {
  const small = size === "small";
  const locked = state === "locked";
  return (
    <Tap
      testID={testID}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : "image"}
      accessibilityLabel={caption ? `${name}, ${caption}` : name}
      accessibilityState={onPress ? { selected: state === "preview" || state === "equipped" } : undefined}
      press="control"
      onPress={onPress}
      style={small ? styles.slotSmall : styles.slot}
    >
      <View
        style={[
          styles.tile,
          small && styles.tileSmall,
          state === "equipped" && styles.tileEquipped,
          state === "preview" && styles.tilePreview,
          locked && styles.tileLocked,
        ]}
      >
        <Image
          source={source}
          resizeMode="contain"
          style={[small ? styles.itemSmall : styles.item, locked && styles.itemLocked]}
          accessibilityIgnoresInvertColors
        />
        {locked && (
          <View style={styles.lock}>
            <Icon name="lock" size={22} color={color.textSecondary} />
          </View>
        )}
        <Pop show={state === "equipped"} style={styles.check}>
          <Icon name="check" size={13} color={color.textPrimary} weight="bold" />
        </Pop>
        {!small && (
          <>
            <AppText variant="link" align="center" numberOfLines={2} chrome tone={locked ? "textSecondary" : "textPrimary"}>
              {name}
            </AppText>
            {caption ? (
              <AppText
                variant="caption"
                align="center"
                numberOfLines={1}
                chrome
                tone={state === "equipped" ? "textSuccess" : locked ? "textAccent" : "textSecondary"}
              >
                {caption}
              </AppText>
            ) : null}
          </>
        )}
      </View>
      {small && caption ? (
        <AppText
          variant="captionStrong"
          align="center"
          numberOfLines={1}
          chrome
          tone={state === "equipped" ? "textSuccess" : state === "preview" ? "textAccent" : "textSecondary"}
        >
          {caption}
        </AppText>
      ) : null}
    </Tap>
  );
}

/** Goal and achievement progress. `pending` is waiting to sync: dashed and never counted. */
export function ProgressTrack({
  value,
  max,
  pending = 0,
  tone = "gold",
  label,
  height,
}: {
  value: number;
  max: number;
  pending?: number;
  /** Gold by default; the mastery paths are gold, mint and blue (design/journeys 03). */
  tone?: "gold" | "green" | "info" | "muted";
  label: string;
  /** 8 pt by default; the result and level-up tracks are 7 (design/journeys 29, 30). */
  height?: number;
}) {
  const ground = usePlaceTheme()?.track;
  const share = (n: number) => (max > 0 ? Math.min(1, Math.max(0, n / max)) : 0);
  return (
    <View
      style={[styles.track, height !== undefined && { height, borderRadius: height / 2 }, ground ? { backgroundColor: ground } : null]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max, now: Math.min(value, max) }}
    >
      {pending > 0 && <View style={[styles.pendingFill, { width: `${share(value + pending) * 100}%` }]} />}
      <Fill
        share={share(value)}
        style={[
          styles.fill,
          { minWidth: value > 0 ? 6 : 0, backgroundColor: tone === "green" ? color.success : tone === "info" ? color.info : tone === "muted" ? color.textSecondary : color.accent },
        ]}
      />
    </View>
  );
}

/**
 * Appearance option (COS-05 to COS-07): a pixel portrait on a tile, gold border when chosen. `large` is the base character
 * pair, `small` the 4-up rows. Presentational.
 */
export function OptionTile({
  source,
  label,
  selected,
  onPress,
  size = "small",
  showLabel = false,
  testID,
}: {
  source: ImageSourcePropType;
  label: string;
  selected: boolean;
  onPress: () => void;
  size?: "small" | "large";
  /** Large tiles name themselves below the tile; small ones are named by screen readers only. */
  showLabel?: boolean;
  testID?: string;
}) {
  const large = size === "large";
  const place = usePlaceTheme();
  return (
    <Tap
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      aria-selected={selected}
      press="control"
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      style={large ? styles.optionLarge : styles.optionSmall}
    >
      <View style={[styles.optionTile, large ? styles.optionTileLarge : styles.optionTileSmall, place && { backgroundColor: selected ? place.button : place.surface }, selected && !place && styles.optionChosen]}>
        <Image source={source} resizeMode="contain" style={[large ? styles.portraitLarge : styles.portraitSmall, { imageRendering: "pixelated" } as object]} accessibilityIgnoresInvertColors />
      </View>
      {showLabel ? (
        <AppText variant="rowValue" align="center" chrome tone={selected ? "textAccent" : "textSecondary"}>
          {label}
        </AppText>
      ) : null}
    </Tap>
  );
}

/** Colour choice (skin tone, hair colour, eyes): a 44 pt disc inside a 48 pt touch target. */
export function Swatch({
  colour,
  label,
  selected,
  onPress,
  testID,
  checkColour,
  small = false,
}: {
  colour: string;
  label: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
  /** Draws the small disc of the simplified screens, with this tick inside the chosen one. */
  checkColour?: string;
  /** 36 pt discs every 58 pt, on one line with their name (design/places/characters 12). */
  small?: boolean;
}) {
  const place = usePlaceTheme();
  return (
    <Tap
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      aria-selected={selected}
      press="control"
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      style={checkColour ? styles.swatchCompactTarget : small ? styles.swatchSmallTarget : place?.well ? styles.swatchPlaceTarget : styles.swatchTarget}
    >
      {checkColour ? (
        <View style={[styles.swatchCompact, { backgroundColor: colour }]}>
          <Pop show={selected}>
            <Icon name="check" size={18} color={checkColour} weight="bold" />
          </Pop>
        </View>
      ) : (
        <View style={small ? styles.swatchRing : place?.well ? styles.swatchPlaceRing : styles.swatchRing}>
          <Pop show={selected} style={small ? styles.swatchSmallSelected : place?.well ? styles.swatchPlaceSelected : styles.swatchRingSelected}><View /></Pop>
          <View style={[small ? styles.swatchSmall : place?.well ? styles.swatchPlace : styles.swatch, { backgroundColor: colour }]} />
        </View>
      )}
    </Tap>
  );
}

const styles = StyleSheet.create({
  optionSmall: { width: 79, gap: 4 },
  optionLarge: { flex: 1, gap: 6 },
  // design/journeys P02, P03: 79 × 68 tiles (r13) with a 62 pt portrait 3 from the top; the chosen one is raised.
  optionTile: { borderRadius: 13, backgroundColor: color.surfaceRaised, alignItems: "center", overflow: "hidden" },
  optionTileSmall: { width: 79, height: 68, justifyContent: "flex-end" },
  optionTileLarge: { height: 100, justifyContent: "center" },
  optionChosen: { backgroundColor: color.surfaceSelected },
  // 21 x 17 drawn pixels at 3 pt, standing on the tile's edge.
  portraitSmall: { width: 63, height: 51 },
  portraitLarge: { width: 85, height: 85 },
  // design/journeys 21, P02: 34 pt discs every 57 pt; the chosen one sits in a 42 pt white disc.
  swatchTarget: { width: 57, height: 42, alignItems: "center", justifyContent: "center" },
  swatchRing: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  swatchRingSelected: { position: "absolute", width: 42, height: 42, borderRadius: 21, backgroundColor: color.textPrimary },
  swatch: { width: 34, height: 34, borderRadius: 17 },
  // design/places profile 16: 38 pt discs every 62 pt; the chosen one in a gold ring.
  swatchPlaceTarget: { width: 62, height: 56, alignItems: "center", justifyContent: "center" },
  swatchPlaceRing: { width: 52, height: 52, alignItems: "center", justifyContent: "center" },
  swatchPlaceSelected: { position: "absolute", width: 52, height: 52, borderRadius: 26, borderWidth: 3, borderColor: color.accent },
  swatchPlace: { width: 38, height: 38, borderRadius: 19 },
  swatchSmallTarget: { width: 58, height: 44, alignItems: "center", justifyContent: "center" },
  swatchSmallSelected: { position: "absolute", width: 42, height: 42, borderRadius: 21, borderWidth: 3, borderColor: color.accent },
  swatchSmall: { width: 36, height: 36, borderRadius: 18 },
  swatchCompactTarget: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  swatchCompact: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: "#ffffff26", alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  // Journeys "Open wallet": a 40 pt navy capsule, coin 20, ExtraBold 15 gold.
  balance: {
    height: 40,
    minWidth: 74,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingLeft: 9,
    paddingRight: 11,
    borderRadius: 20,
    backgroundColor: color.surfaceCard,
  },
  balancePlace: { height: 44, borderRadius: 22, gap: 7, paddingLeft: 13, paddingRight: 13 },
  balanceSmall: { height: 30, minWidth: 0, paddingLeft: 4, paddingRight: 4, backgroundColor: "transparent" },
  // design/journeys segmented controls: a 44 pt surface track (r16) with a raised 38 pt pill (r13) inset 3.
  segmented: { flexDirection: "row", padding: TRACK_INSET, borderRadius: 16, backgroundColor: color.surfaceRaised },
  segment: { flex: 1, minHeight: 38, borderRadius: 13, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center" },
  segmentMany: { gap: 4 },
  segmentSelected: { backgroundColor: color.surfaceSelectedPill },
  pill: { position: "absolute", left: TRACK_INSET, top: TRACK_INSET, bottom: TRACK_INSET, borderRadius: 13, backgroundColor: color.surfaceSelectedPill },
  mark: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.accent },
  markMany: { width: 6, height: 6, borderRadius: 3 },
  capsule: {
    alignSelf: "flex-start",
    height: 32,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: color.surfaceGlass,
    borderWidth: 1,
    borderColor: color.strokeGlass,
  },
  capsuleGold: { backgroundColor: color.accent, borderColor: color.accent },
  slot: { flex: 1 },
  slotSmall: { width: 76, gap: 6 },
  tile: {
    minHeight: 123,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: "#7c97c2",
    backgroundColor: "#3a5683",
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
  },
  tileSmall: { width: 76, height: 76, minHeight: 76, borderRadius: 18, padding: 2 },
  tileEquipped: { borderWidth: 2, borderColor: color.success },
  tilePreview: { borderWidth: 2.5, borderColor: color.accent },
  tileLocked: { backgroundColor: "transparent", borderStyle: "dashed", borderColor: "#ffffff4d" },
  item: { width: 72, height: 66, marginBottom: 4 },
  itemSmall: { width: 66, height: 66 },
  itemLocked: { opacity: 0.35 },
  lock: { position: "absolute", top: 30 },
  check: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#3f7a58",
    alignItems: "center",
    justifyContent: "center",
  },
  track: { height: 8, borderRadius: 4, backgroundColor: color.progressTrack, overflow: "hidden" },
  fill: { position: "absolute", left: 0, top: 0, bottom: 0, borderRadius: 4 },
  pendingFill: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 4,
    backgroundColor: color.accentEstimate,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: color.accent,
  },
});
