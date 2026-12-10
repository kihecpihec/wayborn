// COS-03 Cosmetics shop. Prices and availability are the server catalog's.
import React, { useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { itemIcon } from "../avatar/sprites";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Capsule, CoinAmount, CoinBalance, Segmented, color, radius } from "../ui";
import { FILTERS, rows, type Filter } from "./CollectionScreen";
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
        onPress={() => router.push(`/item/${item.id}`)}
        style={({ pressed }) => [styles.card, short > 0 && styles.cardShort, pressed && styles.pressed]}
      >
        <View style={styles.cardHead}>
          <AppText variant="overline" tone="textSecondary">
            {SLOT_LABELS[item.slot]}
          </AppText>
          {short > 0 ? (
            <AppText variant="captionStrong" tone="textDanger">{`${grouped(short)} more`}</AppText>
          ) : null}
        </View>
        <View style={styles.art}>
          <View style={styles.platform} />
          <Image source={itemIcon(item.id)} resizeMode="contain" style={styles.icon} />
        </View>
        <AppText variant="cardTitle" align="center" numberOfLines={1} tone={short > 0 ? "textSecondary" : "textPrimary"}>
          {item.name}
        </AppText>
        {owned ? (
          <Capsule label="Owned" icon="check" style={styles.centred} />
        ) : (
          <View style={styles.price}>
            <CoinAmount amount={price} muted={short > 0} />
          </View>
        )}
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
      <AppText variant="windowHeading" accessibilityRole="header">
        {"Wayfarer's stall"}
      </AppText>
      {!economy.state ? (
        <OfflineNotice what="the shop" />
      ) : (
        <>
          <Segmented label="Item type" options={FILTERS} value={filter} onChange={setFilter} />
          {rows(forSale, 2).map((row) => (
            <View key={row[0].id} style={styles.row}>
              {row.map(card)}
              {row.length === 1 && <View style={styles.spacer} />}
            </View>
          ))}
          <AppText variant="caption" tone="textTertiary">
            Coins are earned by playing. Cosmetics change how you look, nothing else.
          </AppText>
        </>
      )}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  awning: { width: "100%", height: 68 },
  row: { flexDirection: "row", gap: 12 },
  spacer: { flex: 1 },
  card: {
    flex: 1,
    minHeight: 188,
    padding: 12,
    gap: 8,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: color.strokeSheet,
    backgroundColor: "#2c456e",
  },
  cardShort: { backgroundColor: color.surfaceRaised },
  pressed: { opacity: 0.82 },
  cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 18 },
  art: { height: 72, alignItems: "center", justifyContent: "center" },
  platform: { position: "absolute", bottom: 0, width: 100, height: 22, borderRadius: "50%", backgroundColor: color.surfaceRaised },
  icon: { width: 68, height: 68 },
  centred: { alignSelf: "center" },
  price: {
    alignSelf: "center",
    height: 32,
    justifyContent: "center",
    paddingHorizontal: 18,
    borderRadius: 16,
    backgroundColor: color.surfaceRaised,
  },
});
