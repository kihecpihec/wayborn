// COS-03 Cosmetics shop. Prices and availability are the server catalog's.
import { useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { itemIcon } from "../avatar/sprites";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Coin, CoinBalance, Segmented, color, haptics } from "../ui";
import { FILTERS, type Filter } from "./CollectionScreen";
import { useEconomy } from "./EconomyProvider";
import { SLOT_LABELS, grouped, shortfall } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import type { CatalogItem } from "./types";

const awning = require("../../assets/ui/shop-awning.png");

export function ShopScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const [filter, setFilter] = useState<Filter>("all");
  const forSale = (economy.state?.catalog ?? []).filter(
    (item) => item.source === "shop" && (filter === "all" || item.slot === filter),
  );
  const balance = economy.balance ?? 0;

  const card = (item: CatalogItem) => {
    const owned = economy.owned.has(item.id);
    const price = item.price ?? 0;
    const short = owned ? 0 : shortfall(price, balance);
    return (
      <Pressable
        key={item.id}
        testID={`shop-${item.id}`}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${SLOT_LABELS[item.slot]}, ${
          owned ? "owned" : `${grouped(price)} coins${short ? `, ${grouped(short)} more needed` : ""}`
        }`}
        onPress={() => {
          haptics.selection();
          router.push(`/item/${item.id}`);
        }}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      >
        <View style={styles.tile}>
          <Image source={itemIcon(item.id)} resizeMode="contain" style={[styles.icon, pixelated]} accessibilityIgnoresInvertColors />
        </View>
        <AppText variant="headNote" align="center" numberOfLines={1} style={styles.name}>{item.name}</AppText>
        <View style={styles.price}>
          {owned ? (
            <AppText variant="balanceValue" tone="textSuccess" style={styles.priceText}>Owned</AppText>
          ) : (
            <>
              <Coin size={18} />
              <AppText variant="balanceValue" tone={short ? "textTertiary" : "textAccent"} style={styles.priceText}>{grouped(price)}</AppText>
            </>
          )}
        </View>
        {short > 0 ? <AppText variant="captionStrong" tone="textDanger" align="center">{`${grouped(short)} more`}</AppText> : null}
      </Pressable>
    );
  };

  return (
    <PushedScreen
      title="Shop"
      testID="shop-screen"
      onBack={() => router.back()}
      accessory={
        // design/journeys 27 places the balance 71 pt from the right edge.
        <View style={styles.balance}>
          <CoinBalance balance={economy.balance} onPress={() => router.push("/profile/wallet")} />
        </View>
      }
    >
      {/* design/journeys 27 fills the 58 pt band with the awning, cropped top and bottom. */}
      <Image source={awning} resizeMode="cover" style={[styles.awning, pixelated]} accessibilityElementsHidden />
      {!economy.state ? (
        <OfflineNotice what="the shop" />
      ) : (
        <>
          <View style={styles.filters}>
            <Segmented label="Item type" options={FILTERS} value={filter} onChange={setFilter} />
          </View>
          <View style={styles.grid}>{forSale.map(card)}</View>
        </>
      )}
    </PushedScreen>
  );
}

const pixelated = { imageRendering: "pixelated" } as object;

// design/journeys 27 (screen y): the awning at 108 (58 tall, full width), the switch 183, cards from 259: 110 × 134
// with 96 pt art 16 in, the name 8 under the card and the price under it, 10 apart and 15 between rows.
const styles = StyleSheet.create({
  balance: { marginRight: 53 },
  awning: { marginHorizontal: -20, width: 390, height: 58, marginTop: -3 },
  filters: { marginTop: 5 },
  grid: { flexDirection: "row", flexWrap: "wrap", columnGap: 10, rowGap: 15, marginTop: 22 },
  card: { width: 110, alignItems: "center" },
  tile: { width: 110, height: 134, borderRadius: 17, backgroundColor: color.surfaceRaised, alignItems: "center", paddingTop: 16 },
  pressed: { opacity: 0.82 },
  icon: { width: 96, height: 96 },
  name: { marginTop: 8, lineHeight: 23 },
  price: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 3, height: 28 },
  priceText: { lineHeight: 28 },
});
