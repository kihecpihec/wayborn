// The rows of Customize (design/places/wardrobe): every tile, what a thing looks like on it, the tag of what isn't yours yet
// and the buttons of the categories, which show what you have on.
import type { ComponentRef, ReactNode, Ref } from "react";
import { Image, StyleSheet, View, useWindowDimensions, type ImageSourcePropType } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BARE_HEAD, putOn, type Look } from "../avatar/appearance";
import { PIECES, type Avatar } from "../avatar/character";
import { cellFor } from "../avatar/itemCells";
import { itemIcon } from "../avatar/sprites";
import { PACK_TILE, hairUri, packUri, shirtTile, shirtUri } from "../avatar/spriteUris";
import { GearArt } from "../places/Gear";
import { pixelated } from "../places/Paper";
import { SYMBOL_ICONS } from "../showcase/sources.generated";
import { AppText, Coin, Icon, MapImage, PixelBox, Tap, color, haptics, placeThemes, places } from "../ui";
import { grouped } from "./model";
import type { CatalogItem } from "./types";
import type { Way } from "./wardrobe";

const art = {
  lock: { source: require("../../assets/places/wardrobe/lock.png"), width: 13.5, height: 16.5 },
  cup: { source: require("../../assets/places/wardrobe/cup.png"), width: 13, height: 13 },
  what: { source: require("../../assets/places/wardrobe/what.png"), width: 18, height: 26 },
} as const;
const drawn = (uri: string, width: number, height: number, foot = false) =>
  <Image source={{ uri }} resizeMode="stretch" accessibilityIgnoresInvertColors style={[{ width, height }, foot && styles.foot, pixelated]} />;

/** The margins of the list, and the room between its tiles. */
const MARGIN = 20;
const GAP = 8;
/** How wide a tile is when so many stand in a row. */
export function useTileWidth(columns: number) {
  const insets = useSafeAreaInsets();
  return Math.floor(((useWindowDimensions().width - insets.left - insets.right - 2 * MARGIN - GAP * (columns - 1)) / columns) * 2) / 2;
}
export const Row = ({ children }: { children: ReactNode }) => <View style={styles.row}>{children}</View>;

/** The drawn size of a season's pictures: they are square nowhere. */
const SECRET = { cap: [21, 9], laurel: [21, 9], pennant: [10, 16] } as const;
/** Only its shape, a little lighter than the tile, and a question mark on it. */
export function Secret({ id, room = 70 }: { id: string; room?: number }) {
  const [width, height] = SECRET[id.replace(/^s\d+_/, "") as keyof typeof SECRET] ?? [15, 15];
  const cell = Math.floor((room / Math.max(width, height)) * 2) / 2;
  return (
    <View style={styles.middle}>
      <Image source={itemIcon(id)} resizeMode="stretch" tintColor={places.wardrobe.shape} accessibilityIgnoresInvertColors style={[{ width: width * cell, height: height * cell }, pixelated]} />
      <View style={[StyleSheet.absoluteFill, styles.middle]}><MapImage {...art.what} /></View>
    </View>
  );
}

/** A thing the way it is worn (the shirt on their own arms, the pack on their own back), everything else as it lies there. */
export function Piece({ item: { id, slot }, look, room = 78 }: { item: Pick<CatalogItem, "id" | "slot">; look: Avatar; room?: number }) {
  // Their own hair says what they get back.
  if (id === BARE_HEAD) return drawn(hairUri(look, 4), room < 60 ? 42 : 63, room < 60 ? 34 : 51, true);
  // A cape hangs behind the arms, so its own picture says more.
  if (id === "wind_cape") return <GearArt id={id} cell={room < 60 ? 2 : 3.5} />;
  const worn = putOn<Look & Avatar>(look, { slot, itemId: id });
  if (slot === "outfit") {
    const tile = shirtTile(id);
    const cell = Math.floor((room / tile.width) * 2) / 2;
    return drawn(shirtUri(worn), tile.width * cell, tile.height * cell);
  }
  if (slot === "pack" && PIECES.onBack[id]) {
    const cell = room < 60 ? 2 : 3.5;
    return drawn(packUri({ ...worn, head: BARE_HEAD }), PACK_TILE.width * cell, PACK_TILE.height * cell);
  }
  return <GearArt id={id} cell={cellFor(id, Math.min(slot === "pants" || slot === "shoes" ? 6 : 4, room / 12), room)} />;
}

/** The gold line round what is chosen. */
const Ring = () => <View style={styles.ring} />;

/** One tile. `height`: 80 for what is yours, 92 with a tag under the picture. */
export function Tile({ testID, label, hint, chosen, saved = false, width, height = 80, faded = false, secret = false, over = false, tag, disabled, innerRef, onPress, children }: {
  testID: string; label: string; hint?: string; chosen: boolean;
  /** Part of the saved look: a small check on it. */
  saved?: boolean;
  width: number; height?: number; faded?: boolean; secret?: boolean;
  /** The tag lies over the picture instead of under it. */
  over?: boolean; tag?: ReactNode; disabled?: boolean; innerRef?: Ref<ComponentRef<typeof View>>;
  onPress: () => void; children: ReactNode;
}) {
  return (
    <View ref={innerRef} collapsable={false} style={{ width }}>
      <Tap press="control" testID={testID} accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} accessibilityState={{ selected: chosen, disabled }} aria-selected={chosen} disabled={disabled}
        onPress={() => {
          haptics.selection();
          onPress();
        }}>
        <View style={[styles.tile, { height }, secret && styles.secret, chosen && (secret ? styles.secretChosen : styles.chosen)]}>
          <View style={[styles.art, tag && !over ? styles.artOverTag : null, faded && !chosen && styles.faded]}>{children}</View>
          {tag}
          {faded ? <MapImage {...art.lock} style={styles.lock} /> : null}
          {saved ? <View style={styles.saved}><Icon name="confirmed" size={20} color={color.accent} /></View> : null}
        </View>
        {chosen ? <Ring /> : null}
      </Tap>
    </View>
  );
}

/** What it costs or takes, on the lower edge of its tile. */
export function WayTag({ way, done }: { way: Way; done: number | null }) {
  if (way.kind === "owned" || way.kind === "secret") return null;
  if (way.kind === "shop")
    return (
      <View style={[styles.tag, styles.price]}>
        <Coin size={14} />
        <AppText variant="noteExtra" tone="textInk" chrome numberOfLines={1}>{grouped(way.price)}</AppText>
      </View>
    );
  if (way.kind === "level")
    return <View style={styles.tag}><AppText variant="noteExtra" chrome numberOfLines={1} style={styles.tagWords}>{`Level ${way.level}`}</AppText></View>;
  return (
    <View style={styles.tag}>
      {way.kind === "path" ? <MapImage source={SYMBOL_ICONS[way.path]} width={16} height={16} /> : <MapImage {...art.cup} />}
      {done === null ? null : <View style={styles.track}><View style={[styles.done, { width: `${Math.round(done * 100)}%` }]} /></View>}
    </View>
  );
}

/** The heading over some rows: its words, how many there are, a line to the edge and what stands at its end. */
export function RowsHead({ title, count, children }: { title: string; count?: number; children?: ReactNode }) {
  return (
    <View style={styles.head}>
      <AppText variant="skyCaption" accessibilityRole="header">{title}</AppText>
      {count === undefined ? null : <AppText variant="stripLine" tone="textSecondary">{grouped(count)}</AppText>}
      <View style={styles.rule} />
      {children}
    </View>
  );
}

export type ColourChoice = { id: string; colour: string; label: string };
/** Eight colours in a row, all of them in view. */
export function Colours({ options, chosen, testPrefix, onChoose }: { options: readonly ColourChoice[]; chosen: string; testPrefix: string; onChoose: (id: string) => void }) {
  return (
    <View style={styles.colours}>
      {options.map(({ id, colour, label }) => (
        <View key={id} style={styles.colourRoom}>
          <Tap press="control" testID={`${testPrefix}-${id}`} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: id === chosen }} aria-selected={id === chosen} hitSlop={5}
            onPress={() => {
              haptics.selection();
              onChoose(id);
            }}>
            <View style={[styles.colour, { backgroundColor: colour }]} />
            {id === chosen ? <View style={styles.colourRing} /> : null}
          </Tap>
        </View>
      ))}
    </View>
  );
}

const Dot = () => <View style={styles.dot} />;

/** You, Clothes and Camp. */
export function GroupButton({ label, chosen, marked, onPress }: { label: string; chosen: boolean; marked: boolean; onPress: () => void }) {
  return (
    <Tap press="control" accessibilityRole="tab" accessibilityLabel={marked ? `${label}, unsaved change` : label} accessibilityState={{ selected: chosen }} aria-selected={chosen} style={styles.group}
      onPress={() => {
        haptics.selection();
        onPress();
      }}>
      <PixelBox kind={chosen ? "gold" : "plum"} outline={places.boxes.outline} style={styles.groupBox}>
        <AppText variant="noteTitle" tone={chosen ? "textInk" : "textPrimary"} chrome numberOfLines={1}>{label}</AppText>
      </PixelBox>
      {marked && !chosen ? <Dot /> : null}
    </Tap>
  );
}

/** A category: what you have on is its picture. */
export function SlotButton({ label, chosen, marked, onPress, children }: { label: string; chosen: boolean; marked: boolean; onPress: () => void; children: ReactNode }) {
  return (
    <Tap press="control" accessibilityRole="tab" accessibilityLabel={marked ? `${label}, unsaved change` : label} accessibilityState={{ selected: chosen }} aria-selected={chosen} style={styles.slot}
      onPress={() => {
        haptics.selection();
        onPress();
      }}>
      <PixelBox kind={chosen ? "lit" : "plum"} outline={chosen ? color.accent : undefined} style={styles.slotBox}>
        <View style={styles.slotArt}>{children}</View>
      </PixelBox>
      <AppText variant="noteExtra" align="center" tone={chosen ? "textAccent" : "textSecondary"} chrome numberOfLines={1}>{label}</AppText>
      {marked ? <Dot /> : null}
    </Tap>
  );
}

export const view = (source: ImageSourcePropType, width: number | "100%", height: number, foot = false) =>
  <Image source={source} resizeMode={foot ? "stretch" : "cover"} accessibilityIgnoresInvertColors style={[{ width, height }, foot && styles.foot, pixelated]} />;

const fill = { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 } as const;
const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: GAP },
  foot: { alignSelf: "flex-end" },
  middle: { alignItems: "center", justifyContent: "center" },
  tile: { borderRadius: 12, backgroundColor: placeThemes.camp.surface },
  chosen: { backgroundColor: placeThemes.camp.button },
  secret: { backgroundColor: places.wardrobe.secret },
  secretChosen: { backgroundColor: placeThemes.camp.surface },
  art: { ...fill, borderRadius: 12, overflow: "hidden", flexDirection: "row", alignItems: "center", justifyContent: "center" },
  artOverTag: { bottom: 20 },
  faded: { opacity: 0.5 },
  lock: { position: "absolute", right: 6, top: 6 },
  saved: { position: "absolute", right: 4, top: 4, borderRadius: 10, backgroundColor: placeThemes.camp.background },
  ring: { position: "absolute", left: -2, right: -2, top: -2, bottom: -2, borderRadius: 14, borderWidth: 2, borderColor: color.accent, pointerEvents: "none" },
  tag: { position: "absolute", left: 4, right: 4, bottom: 4, minHeight: 22, borderRadius: 4, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, paddingHorizontal: 4, backgroundColor: places.wardrobe.tag },
  price: { backgroundColor: places.priceTag.paper, borderWidth: 2, borderColor: places.boxes.outline, left: 2, right: 2, bottom: 2, minHeight: 26 },
  tagWords: { color: places.wardrobe.tagWords },
  track: { flex: 1, maxWidth: 38, height: 6, backgroundColor: places.wardrobe.track },
  done: { height: 6, backgroundColor: color.accent },
  head: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 16, marginBottom: 8 },
  rule: { flex: 1, height: 2, backgroundColor: placeThemes.camp.separator },
  colours: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -3.5, rowGap: 7 },
  colourRoom: { width: "12.5%", paddingHorizontal: 3.5 },
  colour: { height: 34, borderRadius: 8, borderWidth: 2, borderColor: places.boxes.outline },
  colourRing: { position: "absolute", left: -3, right: -3, top: -3, bottom: -3, borderRadius: 11, borderWidth: 3, borderColor: color.accent, pointerEvents: "none" },
  dot: { position: "absolute", right: -3, top: -3, width: 12, height: 12, borderWidth: 2, borderColor: places.boxes.outline, backgroundColor: color.accent },
  group: { flex: 1 },
  groupBox: { minHeight: 40, alignItems: "center", justifyContent: "center", paddingHorizontal: 8, paddingBottom: 2 },
  slot: { flexGrow: 0, flexShrink: 1, width: 62, gap: 3 },
  slotBox: { height: 58 },
  slotArt: { ...fill, left: 4, right: 4, top: 4, bottom: 4, flexDirection: "row", alignItems: "center", justifyContent: "center", overflow: "hidden" },
});
