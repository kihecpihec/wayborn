// COS-03 Cosmetics shop. Prices and availability are the server catalog's.
import { useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { itemIcon } from "../avatar/sprites";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, CoinAmount, CoinBalance, Segmented, haptics } from "../ui";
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
        <Image source={itemIcon(item.id)} resizeMode="contain" style={styles.icon} accessibilityIgnoresInvertColors />
        <AppText variant="cardTitle" align="center" numberOfLines={2} style={styles.name}>{item.name}</AppText>
        <View style={styles.price}>
          {owned ? (
            <AppText variant="link" tone="textSuccess">Owned</AppText>
          ) : (
            <CoinAmount amount={price} muted={short > 0} />
          )}
        </View>
        {short > 0 ? <AppText variant="captionStrong" tone="textDanger">{`${grouped(short)} more`}</AppText> : null}
      </Pressable>
    );
  };

  return (
    <PushedScreen
      title="Shop"
      testID="shop-screen"
      onBack={() => router.back()}
      accessory={<CoinBalance balance={economy.balance} onPress={() => router.push("/profile/wallet")} />}
    >
      <Image source={awning} resizeMode="stretch" style={styles.awning} accessibilityElementsHidden />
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

const styles = StyleSheet.create({
  // Spacing from the approved frame 27.
  awning: { width: "100%", height: 68, borderTopLeftRadius: 14, borderTopRightRadius: 14 },
  filters: { marginTop: 6 },
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: 15, marginTop: 11 },
  card: { width: "50%", alignItems: "center", paddingHorizontal: 8 },
  pressed: { opacity: 0.82 },
  icon: { width: 98, height: 98 },
  name: { marginTop: -4 },
  price: { marginTop: 7, alignItems: "center" },
});
