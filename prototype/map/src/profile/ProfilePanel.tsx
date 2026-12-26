// The top of the Profile and its ways on (design/places/wardrobe): one low panel with the level, the name, the coins and
// Settings, what stands between it and the numbers while progress can't be shown or waits to sync, a box in its own colour
// for each page, and the three numbers on paper.
import type { ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useLargeText } from "../places/PlaceScreen";
import { PlaceRow } from "../places/Camp";
import { AppText, Button, Coin, Icon, MapImage, PixelBox, Tap, color, haptics, placeThemes, places, useCountTo, xpBarSegments, type PixelBoxKind } from "../ui";
import type { ProfileModel } from "./profileModel";

const art = {
  pencil: { source: require("../../assets/places/wardrobe/pencil-small.png"), width: 18, height: 18 },
  gear: { source: require("../../assets/places/wardrobe/gear-small.png"), width: 22.5, height: 22.5 },
  customize: { source: require("../../assets/places/wardrobe/shirt-big.png"), width: 72, height: 70 },
  shop: { source: require("../../assets/places/wardrobe/market-big.png"), width: 72, height: 70 },
  stats: { source: require("../../assets/places/wardrobe/bars-big.png"), width: 68, height: 70 },
  collection: { source: require("../../assets/places/wardrobe/cup-big.png"), width: 64, height: 72 },
} as const;

/** Who you are, how far you are, your coins and Settings. A level nobody confirmed isn't shown, not even as zero. */
export function ProfilePanel({ name, model, balance, onName, onLevel, onCoins, onSettings }: {
  name: string | null | undefined; model: ProfileModel; balance: number | null;
  onName: () => void;
  /** Opens the level's page; absent while progression is not available. */
  onLevel?: () => void;
  onCoins: () => void; onSettings: () => void;
}) {
  const shown = useCountTo(balance);
  const ready = model.kind === "ready" ? model : null;
  const press = (open: () => void) => () => {
    haptics.selection();
    open();
  };
  return (
    <PixelBox kind="plum" style={styles.panel}>
      <View style={styles.who}>
        {ready ? (
          <Tap disabled={!onLevel} accessibilityRole={onLevel ? "button" : "text"} accessibilityLabel={`Level ${ready.level}, ${ready.remainingLabel}`} accessibilityHint={onLevel ? "Opens your level rewards" : undefined}
            onPress={press(() => onLevel?.())} style={StyleSheet.absoluteFill} />
        ) : null}
        {ready ? (
          <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <PixelBox kind="gold" outline={places.boxes.outline} style={styles.badge}><AppText testID="profile-level" variant="noteTitle" tone="textInk" chrome numberOfLines={1}>{String(ready.level)}</AppText></PixelBox>
          </View>
        ) : null}
        <View style={styles.words} pointerEvents="box-none">
          <Tap testID="profile-username" accessibilityRole="button" accessibilityLabel={name ? `Username: ${name}. Change` : "Choose a username"} hitSlop={{ top: 8, bottom: ready ? 4 : 10 }} onPress={press(onName)} style={styles.name}>
            <AppText variant="railTitle" accessibilityRole="header" chrome numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={styles.shrink}>{name || "Profile"}</AppText>
            <MapImage {...art.pencil} />
          </Tap>
          {ready ? (
            <View pointerEvents="none">
              <View accessible accessibilityRole="progressbar" accessibilityLabel={ready.accessibilityLabel} style={styles.track}><Confirmed model={ready} /></View>
              <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <AppText testID="profile-xp" variant="caption" tone="textSecondary" chrome numberOfLines={1} style={styles.xp}>{ready.remainingLabel}</AppText>
              </View>
            </View>
          ) : null}
        </View>
      </View>
      <View style={styles.divider} />
      <Tap testID="coin-balance" press="control" accessibilityRole="button" accessibilityHint="Opens your coin history" accessibilityLabel={balance === null ? "Coins not loaded yet" : `${balance.toLocaleString("en")} coins`}
        onPress={press(onCoins)} style={styles.coins}>
        <Coin size={20} />
        <AppText variant="noteValue" tone="textAccent" chrome numberOfLines={1}>{shown === null ? "–" : shown.toLocaleString("en")}</AppText>
      </Tap>
      <View style={styles.divider} />
      <Tap testID="open-settings" press="control" accessibilityRole="button" accessibilityLabel="Settings" onPress={press(onSettings)} style={styles.gear}><MapImage {...art.gear} /></Tap>
    </PixelBox>
  );
}

function Confirmed({ model }: { model: Extract<ProfileModel, { kind: "ready" }> }) {
  const { confirmed } = xpBarSegments(model);
  return <View style={[styles.done, { width: `${confirmed * 100}%` }]}><View style={styles.shine} /></View>;
}

/** Why progress can't be shown, or what waits to sync: an estimate of its own that never joins the confirmed bar. */
export function ProfileNotice({ model, onPending, onRetry }: { model: ProfileModel; onPending: () => void; onRetry: () => void }) {
  if (model.kind === "ready")
    return model.pending ? (
      <PlaceRow testID="profile-pending" icon="cloudUpload" rule={false} title={`Waiting to sync (${model.pending.adventures})`} accessibilityLabel={model.pending.label}
        value={model.pending.estimatedXp ? `≈ +${model.pending.estimatedXp.toLocaleString("en")} XP` : undefined} valueTone="textAccent" accessibilityHint="Opens Activity" onPress={onPending} />
    ) : null;
  const waiting = model.kind === "loading" && !model.offline;
  return (
    <PixelBox kind="plum" style={styles.message}>
      <View testID="profile-state" style={styles.messageRow}>
        <View style={styles.messageIcon}>
          {waiting ? <ActivityIndicator color={color.accent} /> : <Icon name={model.kind === "failed" ? "warning" : "cloudOff"} size={21} color={placeThemes.camp.icon} />}
        </View>
        <View style={styles.messageText}>
          <AppText variant="cardTitle" accessibilityRole="header">{model.title}</AppText>
          <AppText variant="rowDetail" tone="textSecondary" style={styles.messageBody}>{model.body}</AppText>
          {model.kind === "failed" ? <Button variant="secondary" label="Try again" icon="retry" onPress={onRetry} style={styles.messageAction} /> : null}
        </View>
      </View>
    </PixelBox>
  );
}

export type ProfileWay = { page: "customize" | "shop" | "stats" | "collection"; word: string; label?: string; testID?: string; onPress: () => void };

/** One box for each page, in its own colour and with a symbol a little too large for it; under one another at large text sizes. */
export function ProfileWays({ ways }: { ways: readonly ProfileWay[] }) {
  const large = useLargeText();
  return (
    <View style={styles.ways}>
      {ways.map(({ page, word, label = word, testID, onPress }) => (
        <View key={page} style={large ? styles.wayAlone : styles.way}>
          <Tap testID={testID} press="control" accessibilityRole="button" accessibilityLabel={label}
            onPress={() => {
              haptics.selection();
              onPress();
            }}>
            <PixelBox kind={page satisfies PixelBoxKind} style={styles.wayBox}><AppText variant="noteTitle" chrome numberOfLines={1}>{word}</AppText></PixelBox>
            <View style={styles.waySymbol} pointerEvents="none"><MapImage {...art[page]} /></View>
          </Tap>
        </View>
      ))}
    </View>
  );
}

export type ProfileTotal = { label: string; value: string; spoken?: string; art: ReactNode };
/** What the player has done, on paper, each with what it counts. */
export function ProfileTotals({ totals }: { totals: readonly ProfileTotal[] }) {
  const large = useLargeText();
  return (
    <PixelBox kind="paper" outline={places.boxes.outline} style={[styles.totals, large && styles.totalsLarge]}>
      {totals.map(({ label, value, spoken = value, art: picture }, i) => (
        <View key={label} accessible accessibilityLabel={`${label}: ${spoken}`} style={[large ? styles.totalLarge : styles.total, i > 0 && (large ? styles.under : styles.beside)]}>
          <View style={styles.totalArt}>{picture}</View>
          <View style={large ? styles.totalWords : undefined}>
            <AppText variant="stripTitle" tone="textInk" align={large ? "left" : "center"} numberOfLines={1}>{value}</AppText>
            <AppText variant="adventureUnit" align={large ? "left" : "center"} numberOfLines={1} style={styles.totalLabel}>{label}</AppText>
          </View>
        </View>
      ))}
    </PixelBox>
  );
}

// Frame y: the panel 54 to 114, the ways from 466 every 76, the numbers 630 to 730.
const styles = StyleSheet.create({
  panel: { minHeight: 60, flexDirection: "row", alignItems: "center" },
  who: { flex: 1, minHeight: 60, flexDirection: "row", alignItems: "center", gap: 10, paddingLeft: 11, paddingRight: 12, paddingBottom: 2 },
  badge: { minWidth: 38, minHeight: 36, alignItems: "center", justifyContent: "center", paddingHorizontal: 6, paddingBottom: 2 },
  words: { flex: 1 },
  name: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", maxWidth: "100%" },
  shrink: { flexShrink: 1 },
  track: { height: 6, backgroundColor: places.boxes.outline },
  done: { height: 6, backgroundColor: color.accent },
  shine: { height: 2, backgroundColor: places.wardrobe.shine },
  xp: { marginTop: 1 },
  divider: { width: 2, height: 32, backgroundColor: placeThemes.camp.button },
  coins: { minWidth: 54, minHeight: 60, alignItems: "center", justifyContent: "center", gap: 1, paddingHorizontal: 6, paddingBottom: 2 },
  gear: { width: 46, minHeight: 60, alignItems: "center", justifyContent: "center", paddingBottom: 2 },
  message: { minHeight: 104 },
  messageRow: { flexDirection: "row", paddingHorizontal: 14, paddingTop: 14, paddingBottom: 18 },
  messageIcon: { width: 34, paddingTop: 1 },
  messageText: { flex: 1 },
  messageBody: { marginTop: 7, lineHeight: 20 },
  messageAction: { marginTop: 12, minHeight: 44 },
  ways: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -3, rowGap: 6 },
  way: { width: "50%", paddingHorizontal: 3 },
  wayAlone: { width: "100%", paddingHorizontal: 3 },
  wayBox: { minHeight: 56, marginTop: 14, alignItems: "center", justifyContent: "center", paddingLeft: 78, paddingRight: 8, paddingBottom: 2 },
  waySymbol: { position: "absolute", left: 6, bottom: 4, width: 72, alignItems: "center" },
  totals: { minHeight: 100, flexDirection: "row", paddingHorizontal: 8, paddingTop: 9, paddingBottom: 11 },
  totalsLarge: { flexDirection: "column" },
  total: { flex: 1, alignItems: "center" },
  totalLarge: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 6, paddingHorizontal: 8 },
  totalWords: { flex: 1 },
  beside: { borderLeftWidth: 2, borderLeftColor: places.wardrobe.noteRule },
  under: { borderTopWidth: 2, borderTopColor: places.wardrobe.noteRule },
  totalArt: { height: 40, minWidth: 44, alignItems: "center", justifyContent: "center" },
  totalLabel: { color: places.map.words },
});
