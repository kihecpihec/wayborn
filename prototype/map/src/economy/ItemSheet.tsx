// COS-04 Item preview and purchase. The server confirms price, funds and ownership; buying never equips.
import React, { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { itemIcon } from "../avatar/sprites";
import { AppText, Button, Capsule, CoinAmount, GlassRoundButton, Segmented, color, haptics, radius } from "../ui";
import { AvatarStage } from "./AvatarStage";
import { useEconomy } from "./EconomyProvider";
import { SLOT_LABELS, grouped, shortfall } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import { SheetFrame } from "./SheetFrame";
import type { PurchaseResult } from "./types";

function outcome(result: PurchaseResult | null): string | null {
  if (!result) return "Couldn't reach Wayborn. Try again; you won't be charged twice.";
  switch (result.status) {
    case "ok":
    case "already_owned":
      return null;
    case "insufficient_funds":
      return `You need ${grouped(result.shortfall)} more coins.`;
    case "price_changed":
      return `The price is now ${grouped(result.price)} coins. Nothing was charged.`;
    default:
      return "This item can't be bought right now. Nothing was charged.";
  }
}

export function ItemSheet() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const economy = useEconomy();
  const [view, setView] = useState<"preview" | "equipped">("preview");
  const [buying, setBuying] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const item = economy.state?.catalog.find((entry) => entry.id === id);
  const close = () => (router.canGoBack() ? router.back() : router.replace("/profile"));

  if (!item)
    return (
      <SheetFrame testID="item-sheet">
        <OfflineNotice what="this item" />
        <Button variant="secondary" label="Close" onPress={close} />
      </SheetFrame>
    );

  const owned = economy.owned.has(item.id);
  const balance = economy.balance ?? 0;
  const price = item.price ?? 0;
  const short = shortfall(price, balance);
  const look = view === "preview" ? { ...economy.look, [item.slot]: item.id } : economy.look;
  const forSale = item.source === "shop" && item.price !== null;

  const buy = async () => {
    setBuying(true);
    setMessage(null);
    const result = await economy.purchase(item.id, price);
    setBuying(false);
    setMessage(outcome(result));
    if (result?.status === "ok") haptics.confirmed();
    else haptics.failure();
  };

  return (
    <SheetFrame testID="item-sheet" scroll>
      <View style={styles.head}>
        <AppText variant="title" accessibilityRole="header" style={styles.grow} numberOfLines={2}>
          {item.name}
        </AppText>
        <GlassRoundButton icon="close" accessibilityLabel="Close" onPress={close} />
      </View>
      <View style={styles.chips}>
        <Capsule label={SLOT_LABELS[item.slot]} />
        <Capsule label="Appearance only" icon="sparkles" />
      </View>
      <AvatarStage
        look={look}
        stage="detail"
        chip={view === "preview" ? { label: "Preview", icon: "show" } : { label: "Equipped look", icon: "check" }}
      />
      <Segmented
        label="Shown look"
        value={view}
        onChange={setView}
        options={[
          { value: "preview", label: "Preview" },
          { value: "equipped", label: "Equipped look" },
        ]}
      />
      <AppText variant="body" tone="textSecondary">
        {item.description}
      </AppText>
      {owned ? (
        <>
          {item.source === "founder" ? (
            <View style={[styles.panel, styles.founder]} testID="founder-reward">
              <Image source={itemIcon(item.id)} resizeMode="contain" style={styles.founderIcon} accessibilityIgnoresInvertColors />
              <View style={styles.grow}>
                <AppText variant="sectionHeader" tone="textAccent">
                  Founder reward
                </AppText>
                <AppText variant="rowValue" tone="textSecondary">
                  Yours to keep. Not sold in the shop.
                </AppText>
              </View>
            </View>
          ) : null}
          <Capsule label="In your collection" icon="owned" testID="item-owned" />
          <Button
            label="Customize avatar"
            icon="shirt"
            onPress={() => {
              close();
              router.push("/profile/customize");
            }}
          />
        </>
      ) : forSale ? (
        <>
          <View style={styles.panel} testID="price-panel">
            <View style={styles.line}>
              <AppText variant="cardTitle" style={styles.grow}>
                Price
              </AppText>
              <CoinAmount amount={price} />
            </View>
            <View style={styles.line}>
              <AppText variant="rowValue" tone="textSecondary" style={styles.grow}>
                Your coins
              </AppText>
              <AppText variant="coinValue" tone="textSecondary">
                {grouped(balance)}
              </AppText>
            </View>
            <View style={[styles.line, styles.total]}>
              <AppText variant="cardTitle" style={styles.grow}>
                {short ? "Still needed" : "After purchase"}
              </AppText>
              <AppText variant="coinValue">{grouped(short || balance - price)}</AppText>
            </View>
          </View>
          <AppText variant="caption" tone="textSecondary">
            The server confirms the price when you buy. Buying does not equip it; you choose that in Customize.
          </AppText>
          <Button
            testID="buy-item"
            label={short ? `${grouped(short)} more coins needed` : `Buy for ${grouped(price)} coins`}
            disabled={short > 0 || economy.status !== "ready"}
            loading={buying}
            onPress={() => void buy()}
          />
        </>
      ) : (
        <Capsule label={item.unlockHint ?? "Not for sale"} icon="lock" testID="item-locked" />
      )}
      {message ? (
        <AppText accessibilityRole="alert" tone="textDanger" align="center">
          {message}
        </AppText>
      ) : null}
    </SheetFrame>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  grow: { flex: 1 },
  chips: { flexDirection: "row", gap: 8 },
  founder: { flexDirection: "row", alignItems: "center", gap: 14 },
  founderIcon: { width: 56, height: 56 },
  panel: { padding: 16, gap: 8, borderRadius: radius.card, backgroundColor: color.surfaceRaised },
  line: { flexDirection: "row", alignItems: "center" },
  total: { borderTopWidth: 1, borderTopColor: color.progressTrack, paddingTop: 10 },
});
